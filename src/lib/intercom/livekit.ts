import "server-only";

import { AccessToken, RoomConfiguration, RoomServiceClient, TrackSource, WebhookReceiver } from "livekit-server-sdk";

export const intercomTokenSeconds = 60;
export const intercomRoomPattern = /^ventry-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function liveKitConfiguration() {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return null;
  try {
    const url = new URL(LIVEKIT_URL);
    if (url.protocol !== "wss:" || url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
      return null;
    }
    return { serverUrl: url.origin, apiKey: LIVEKIT_API_KEY, apiSecret: LIVEKIT_API_SECRET };
  } catch {
    return null;
  }
}

type LiveKitConfiguration = NonNullable<ReturnType<typeof liveKitConfiguration>>;

export async function issueIntercomToken(config: LiveKitConfiguration, room: string, identity: "guard" | "resident") {
  const access = new AccessToken(config.apiKey, config.apiSecret, { identity, ttl: intercomTokenSeconds });
  access.addGrant({
    room,
    roomJoin: true,
    canSubscribe: true,
    canPublish: true,
    canPublishSources: [TrackSource.MICROPHONE],
    canPublishData: false,
    canUpdateOwnMetadata: false,
  });
  access.roomConfig = new RoomConfiguration({ name: room, maxParticipants: 2, emptyTimeout: 30, departureTimeout: 30 });
  return { serverUrl: config.serverUrl, token: await access.toJwt() };
}

export function receiveIntercomWebhook(config: LiveKitConfiguration, body: string, authorization: string) {
  return new WebhookReceiver(config.apiKey, config.apiSecret).receive(body, authorization);
}

export async function closeIntercomRoom(config: LiveKitConfiguration, room: string) {
  const client = new RoomServiceClient(config.serverUrl.replace(/^wss:/, "https:"), config.apiKey, config.apiSecret, {
    requestTimeout: 5,
  });
  if (new URL(config.serverUrl).hostname.endsWith(".livekit.cloud")) {
    const revokeTokenTs = BigInt(Math.floor(Date.now() / 1000) + 5);
    const removed = await Promise.allSettled(["guard", "resident"].map((identity) =>
      ignoreMissing(() => client.removeParticipant(room, identity, { revokeTokenTs }))));
    await ignoreMissing(() => client.deleteRoom(room));
    if (removed.some((result) => result.status === "rejected")) throw new Error("LiveKit revocation failed");
    return;
  }
  await ignoreMissing(() => client.deleteRoom(room));
}

async function ignoreMissing(operation: () => Promise<void>) {
  try {
    await operation();
  } catch (error) {
    if (typeof error !== "object" || error === null || !("status" in error) || error.status !== 404) throw error;
  }
}
