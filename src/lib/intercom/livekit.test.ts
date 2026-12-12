// @vitest-environment node
import { TokenVerifier } from "livekit-server-sdk";
import { describe, expect, it } from "vitest";

import { intercomTokenSeconds, issueIntercomToken } from "@/lib/intercom/livekit";

const config = { serverUrl: "wss://pilot.livekit.cloud", apiKey: "test-key", apiSecret: "test-secret-long-enough-for-tests" };
const room = "ventry-14121620-f336-4b34-8664-442af883ab67";

describe("credenciales LiveKit", () => {
  it.each(["guard", "resident"] as const)("firma un token breve de micrófono para %s", async (identity) => {
    const { token, serverUrl } = await issueIntercomToken(config, room, identity);
    const claims = await new TokenVerifier(config.apiKey, config.apiSecret).verify(token);
    expect(serverUrl).toBe(config.serverUrl);
    expect(claims.sub).toBe(identity);
    expect(claims.video).toEqual({
      room, roomJoin: true, canSubscribe: true, canPublish: true,
      canPublishSources: ["microphone"], canPublishData: false, canUpdateOwnMetadata: false,
    });
    expect(claims.roomConfig).toMatchObject({ name: room, maxParticipants: 2 });
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    expect(payload.exp - payload.nbf).toBe(intercomTokenSeconds);
    expect(JSON.stringify(claims)).not.toContain(config.apiSecret);
  });
});
