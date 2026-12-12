import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireApiCommunityContext } from "@/lib/auth/api";
import { getNotificationFeed } from "@/lib/push/inbox";
import { visitResponseKinds } from "@/lib/push/notifications";
import { requirePushSameOrigin } from "@/lib/push/request";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const uuid = z.string().uuid();
const create = z.object({ residentId: uuid, visitorName: z.string().trim().min(2).max(150), requestKey: uuid });
const respond = z.object({ id: uuid, decision: z.enum(["approved", "declined"]) });
const handle = z.object({
  id: uuid,
  action: z.enum(["entry", "rejection"]),
  accessType: z.enum(["visitor", "delivery", "service_provider", "frequent_visitor"]),
  notes: z.string().trim().max(500),
});
const privateHeaders = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const auth = await requireApiCommunityContext(request, ["admin", "guard"]);
  if ("response" in auth) return auth.response;
  const community = auth.context.community.id;
  if (request.nextUrl.searchParams.get("view") === "responses") {
    const user = auth.sessionUser.authUserId;
    if (!user) return NextResponse.json({ error: "Sesión inválida." }, { status: 401, headers: privateHeaders });
    const events = await getNotificationFeed(community, user, 3, visitResponseKinds);
    return events
      ? NextResponse.json(events.map(({ id, kind, created_at }) => ({ id, kind, created_at })), { headers: privateHeaders })
      : NextResponse.json({ error: "No pudimos consultar las respuestas de visitas." }, { status: 503, headers: privateHeaders });
  }
  const id = uuid.safeParse(request.nextUrl.searchParams.get("id"));
  if (!id.success) return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  const client = await createServerSupabaseClient();
  const { data, error } = await client.from("visit_confirmations").select("id, status, expires_at, responded_at, handled_at")
    .eq("community_id", community).eq("id", id.data).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Solicitud no disponible." }, { status: error ? 503 : 404 });
  return NextResponse.json(data, { headers: privateHeaders });
}

export async function POST(request: NextRequest) {
  const crossOrigin = requirePushSameOrigin(request);
  if (crossOrigin) return crossOrigin;
  const auth = await requireApiCommunityContext(request, ["admin", "guard"]);
  if ("response" in auth) return auth.response;
  const parsed = create.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Selecciona al residente e indica el nombre del visitante." }, { status: 400 });

  const client = await createServerSupabaseClient();
  const { data, error } = await client.rpc("create_visit_confirmation", {
    p_community: auth.context.community.id,
    p_resident: parsed.data.residentId,
    p_name: parsed.data.visitorName,
    p_key: parsed.data.requestKey,
  }).single<{ id: string; status: string; expires_at: string; responded_at: string | null; handled_at?: string | null }>();
  if (error?.code === "54000") {
    return NextResponse.json({ error: "Ya se solicitó una confirmación para este residente. Espera unos segundos." }, { status: 429 });
  }
  if (error || !data) {
    return NextResponse.json({ error: "No pudimos solicitar la confirmación. Verifica que el residente tenga acceso activo a Ventry." }, { status: 409 });
  }
  return NextResponse.json({
    id: data.id, status: data.status, expires_at: data.expires_at,
    responded_at: data.responded_at, handled_at: data.handled_at ?? null,
  });
}

export async function PATCH(request: NextRequest) {
  const crossOrigin = requirePushSameOrigin(request);
  if (crossOrigin) return crossOrigin;
  const auth = await requireApiCommunityContext(request, ["resident"]);
  if ("response" in auth) return auth.response;
  const parsed = respond.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Respuesta inválida." }, { status: 400 });
  const client = await createServerSupabaseClient();
  const { error } = await client.rpc("respond_visit_confirmation", {
    p_community: auth.context.community.id, p_id: parsed.data.id, p_decision: parsed.data.decision,
  });
  return error
    ? NextResponse.json({ error: "La solicitud venció o ya fue respondida." }, { status: 409 })
    : NextResponse.json({ ok: true });
}

export async function PUT(request: NextRequest) {
  const crossOrigin = requirePushSameOrigin(request);
  if (crossOrigin) return crossOrigin;
  const auth = await requireApiCommunityContext(request, ["admin", "guard"]);
  if ("response" in auth) return auth.response;
  const parsed = handle.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisa la acción y limita las notas a 500 caracteres." }, { status: 400 });

  const { id, action, accessType, notes } = parsed.data;
  const client = await createServerSupabaseClient();
  const { data, error } = await client.rpc("handle_visit_confirmation", {
    p_community: auth.context.community.id, p_id: id, p_action: action, p_access_type: accessType, p_notes: notes,
  });
  if (error?.code === "42501") return NextResponse.json({ error: "Solicitud no disponible para esta cuenta." }, { status: 403 });
  if (error?.code === "55000") return NextResponse.json({ error: "La respuesta cambió o la aprobación ya no está vigente." }, { status: 409 });
  return error || typeof data !== "string"
    ? NextResponse.json({ error: "No pudimos registrar la acción. Puedes reintentar." }, { status: 503 })
    : NextResponse.json({ handledAt: data }, { headers: privateHeaders });
}
