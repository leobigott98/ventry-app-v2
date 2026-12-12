import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireApiCommunityContext } from "@/lib/auth/api";
import { issueIntercomToken, liveKitConfiguration } from "@/lib/intercom/livekit";
import { intercomAction, isIntercomConfigured, maintainIntercom } from "@/lib/intercom/server";
import { requirePushSameOrigin } from "@/lib/push/request";
import { deliverQueuedPush, logPushWorkerError } from "@/lib/push/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const id = z.string().uuid();
const operation = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), id, residentId: id, key: id }),
  z.object({ action: z.literal("answer"), id, key: id }),
  z.object({ action: z.literal("reject"), id }),
  z.object({ action: z.literal("end"), id, key: id.optional() }),
  z.object({ action: z.literal("token"), id, key: id }),
]);

function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

function callError(code: string) {
  if (code === "42501") return json({ error: "No tienes acceso a esta llamada o destinatario." }, 403);
  if (code === "23505") return json({ error: "Ya hay una llamada en curso." }, 409);
  return json({ error: "No se pudo consultar el intercomunicador." }, 503);
}

export async function GET(request: NextRequest) {
  const auth = await requireApiCommunityContext(request, ["guard", "resident"]);
  if ("response" in auth) return auth.response;
  const query = z.object({ id: id.optional(), key: id.optional() }).safeParse({
    id: request.nextUrl.searchParams.get("id") ?? undefined,
    key: request.headers.get("x-ventry-call-key") ?? undefined,
  });
  if (!query.success) return json({ error: "Consulta de llamada inválida." }, 400);
  const result = await intercomAction(auth.context.community.id, { action: "read", ...query.data });
  if (result.error) return callError(result.error);
  if (query.data.id && !result.data?.call) return json({ error: "Llamada no disponible." }, 404);
  return json({ call: result.data?.call ?? null });
}

export async function POST(request: NextRequest) {
  const originError = requirePushSameOrigin(request);
  if (originError) return originError;
  const auth = await requireApiCommunityContext(request, ["guard", "resident"]);
  if ("response" in auth) return auth.response;
  const input = operation.safeParse(await request.json().catch(() => null));
  if (!input.success) return json({ error: "Acción de llamada inválida." }, 400);
  const { action } = input.data;
  const role = auth.sessionUser.role;
  if ((action === "create" && role !== "guard") || ((action === "answer" || action === "reject") && role !== "resident")) {
    return callError("42501");
  }
  const config = liveKitConfiguration();
  if ((action === "create" && !isIntercomConfigured()) || ((action === "answer" || action === "token") && !config)) {
    return json({ error: "El intercomunicador no está configurado." }, 503);
  }
  const result = await intercomAction(auth.context.community.id, input.data);
  if (result.error) return callError(result.error);
  const data = result.data;
  if (data?.conflict) {
    const errors = {
      busy: "Ya hay una llamada en curso para esta garita o residente.",
      rate: "Espera un minuto antes de llamar de nuevo.",
      answered: "Esta llamada ya fue atendida o terminó.",
      token: "Esta sesión no puede entrar a la sala.",
    };
    return json({ error: errors[data.conflict], call: data.call }, data.conflict === "rate" ? 429 : 409);
  }
  if (action === "token") {
    if (!config || !data?.room || !data.identity) return callError("invalid_response");
    return json(await issueIntercomToken(config, data.room, data.identity));
  }
  if (!data?.call) return callError("invalid_response");
  if (action === "create" && data.call.status === "ringing" && data.pushEventId) {
    const eventId = data.pushEventId;
    after(() => deliverQueuedPush(eventId).catch(logPushWorkerError));
  }
  if (action === "end" && data.call.status === "ended") after(() => maintainIntercom().catch(logPushWorkerError));
  return json({ call: data.call }, action === "create" ? 201 : 200);
}
