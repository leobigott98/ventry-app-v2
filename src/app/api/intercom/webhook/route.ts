import { NextRequest, NextResponse } from "next/server";

import { closeIntercomRoom, intercomRoomPattern, liveKitConfiguration, receiveIntercomWebhook } from "@/lib/intercom/livekit";
import { getPushDatabase } from "@/lib/push/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const config = liveKitConfiguration();
  if (!config) return new NextResponse(null, { status: 503 });
  const authorization = request.headers.get("authorization");
  if (!authorization) return new NextResponse(null, { status: 401 });
  let event;
  try {
    event = await receiveIntercomWebhook(config, await request.text(), authorization);
  } catch {
    return new NextResponse(null, { status: 401 });
  }

  const room = event.room?.name;
  const roomSid = event.room?.sid;
  const actor = event.participant?.identity;
  const sid = event.participant?.sid;
  if (!room || !intercomRoomPattern.test(room) || !roomSid || !event.id || event.createdAt <= BigInt(0) ||
      (event.event !== "room_finished" &&
       (!(event.event === "participant_joined" || event.event === "participant_left") ||
        (actor !== "guard" && actor !== "resident") || !sid))) {
    return new NextResponse(null, { status: 204 });
  }
  try {
    const db = getPushDatabase();
    if (!db) return new NextResponse(null, { status: 503 });
    const { rows } = await db.query<{ close: boolean }>(
      "select ventry_intercom.webhook($1, $2, $3, $4, $5, $6, to_timestamp($7::double precision)) as close",
      [event.id, event.event, room, roomSid, actor ?? null, sid ?? null, String(event.createdAt)],
    );
    if (rows[0]?.close && event.event !== "room_finished") await closeIntercomRoom(config, room);
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
