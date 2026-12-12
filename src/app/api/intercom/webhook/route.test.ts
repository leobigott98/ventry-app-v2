// @vitest-environment node
import { createHash } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/intercom/webhook/route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/push/server", () => ({ getPushDatabase: () => ({ query }) }));

const apiKey = "webhook-test-key";
const apiSecret = "webhook-test-secret-for-signing";
const room = "ventry-382cccc6-cc84-4fcb-a9f6-fdb1f9ad72a8";
const data = { event: "participant_left", id: "signed-event", createdAt: "1760000000",
  room: { name: room, sid: "RM_1" }, participant: { sid: "PA_1", identity: "resident" } };

async function sign(body: string) {
  const token = new AccessToken(apiKey, apiSecret, { ttl: 60 });
  token.sha256 = createHash("sha256").update(body).digest("base64");
  return token.toJwt();
}

function request(body: string, authorization: string) {
  return new NextRequest("https://ventry.example/api/intercom/webhook", {
    method: "POST", body, headers: { authorization, "content-type": "application/webhook+json" },
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("LIVEKIT_URL", "wss://pilot.livekit.cloud");
  vi.stubEnv("LIVEKIT_API_KEY", apiKey);
  vi.stubEnv("LIVEKIT_API_SECRET", apiSecret);
});
afterEach(() => vi.unstubAllEnvs());

describe("webhook del intercomunicador", () => {
  it("rechaza una firma falsa y un cuerpo alterado", async () => {
    const body = JSON.stringify(data);
    expect((await POST(request(body, "invalid"))).status).toBe(401);
    expect((await POST(request(body + " ", await sign(body)))).status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it("entrega solo eventos admitidos al reconciliador y permite reintentar si falla la base", async () => {
    const body = JSON.stringify(data);
    const token = await sign(body);
    query.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce({ rows: [{ close: false }] });
    expect((await POST(request(body, token))).status).toBe(503);
    expect((await POST(request(body, token))).status).toBe(204);
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining("ventry_intercom.webhook"),
      ["signed-event", "participant_left", room, "RM_1", "resident", "PA_1", "1760000000"]);
    const ignored = JSON.stringify({ ...data, event: "track_published" });
    expect((await POST(request(ignored, await sign(ignored)))).status).toBe(204);
    expect(query).toHaveBeenCalledTimes(2);
  });
});
