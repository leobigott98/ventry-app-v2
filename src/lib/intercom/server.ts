import "server-only";

import { z } from "zod";

import { closeIntercomRoom, intercomRoomPattern, liveKitConfiguration } from "@/lib/intercom/livekit";
import { callStatuses } from "@/lib/intercom/types";
import { getPushConfiguration, getPushDatabase } from "@/lib/push/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const id = z.string().uuid();
const callView = z.object({
  id,
  status: z.enum(callStatuses),
  communityName: z.string(),
  residentName: z.string(),
  unit: z.string(),
  remainingMs: z.number(),
  connectedAt: z.string().nullable(),
  durationSeconds: z.number().nullable(),
  reason: z.string().nullable(),
  canJoin: z.boolean().default(false),
});
const callResult = z.object({
  call: callView.optional(),
  conflict: z.enum(["busy", "rate", "answered", "token"]).optional(),
  pushEventId: id.nullish(),
  room: z.string().regex(intercomRoomPattern).optional(),
  identity: z.enum(["guard", "resident"]).optional(),
}).nullable();

export function isIntercomConfigured() {
  return Boolean(liveKitConfiguration() && getPushConfiguration());
}

export async function intercomRecipients(community: string) {
  const client = await createServerSupabaseClient();
  return client.rpc("intercom_recipients", { p_community: community });
}

export async function intercomAction(community: string, input: {
  id?: string;
  action: "read" | "create" | "answer" | "reject" | "end" | "token";
  residentId?: string;
  key?: string;
}) {
  const client = await createServerSupabaseClient();
  const { data, error } = await client.rpc("intercom_call", {
    p_community: community,
    p_id: input.id ?? null,
    p_action: input.action,
    p_resident: input.residentId ?? null,
    p_key: input.key ?? null,
  });
  if (error) return { error: error.code };
  const result = callResult.safeParse(data);
  return result.success ? { data: result.data } : { error: "invalid_response" };
}

export async function maintainIntercom() {
  const config = liveKitConfiguration();
  const db = getPushDatabase();
  if (!config || !db) return;
  const { rows } = await db.query<{ room: string; lease_at: string }>(
    "select room, lease_at::text from ventry_intercom.maintenance()",
  );
  const outcomes = await Promise.allSettled(rows.map(async ({ room, lease_at }) => {
    await closeIntercomRoom(config, room);
    await db.query("select ventry_intercom.cleaned($1, $2)", [room, lease_at]);
  }));
  if (outcomes.some((result) => result.status === "rejected")) {
    console.warn("El intercomunicador reintentará cerrar salas pendientes.");
  }
}
