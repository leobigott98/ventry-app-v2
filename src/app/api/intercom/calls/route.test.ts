// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/intercom/calls/route";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), rpc: vi.fn(), issue: vi.fn(), push: vi.fn(), after: vi.fn() }));
vi.mock("next/server", async (original) => ({ ...await original<typeof import("next/server")>(), after: mocks.after }));
vi.mock("@/lib/auth/api", () => ({ requireApiCommunityContext: mocks.auth }));
vi.mock("@/lib/intercom/server", () => ({
  intercomAction: mocks.rpc, isIntercomConfigured: () => true, maintainIntercom: vi.fn(),
}));
vi.mock("@/lib/intercom/livekit", () => ({ liveKitConfiguration: () => ({}), issueIntercomToken: mocks.issue }));
vi.mock("@/lib/push/server", () => ({ deliverQueuedPush: mocks.push, logPushWorkerError: vi.fn() }));

const id = "bb1e745b-5730-4e03-a549-63217b445e40";
const key = "78efc730-b41d-49a6-9788-113cab9988f8";
const room = "ventry-382cccc6-cc84-4fcb-a9f6-fdb1f9ad72a8";
const origin = "https://ventry.example";

function post(action: string, fields: object = {}, requestOrigin = origin) {
  return POST(new NextRequest(origin + "/api/intercom/calls", {
    method: "POST",
    headers: { origin: requestOrigin, "content-type": "application/json" },
    body: JSON.stringify({ action, id, key, ...fields }),
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ context: { community: { id: "community-a" } }, sessionUser: { role: "guard" } });
});

describe("API de llamadas", () => {
  it("rechaza acciones de otro origen antes de buscar la sesión", async () => {
    expect((await post("token", {}, "https://example.org")).status).toBe(403);
    expect(mocks.auth).not.toHaveBeenCalled();
  });

  it("impide que un guardia conteste y que un residente llame", async () => {
    expect((await post("answer")).status).toBe(403);
    mocks.auth.mockResolvedValue({ context: { community: { id: "community-a" } }, sessionUser: { role: "resident" } });
    expect((await post("create", { residentId: id })).status).toBe(403);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("limita la emisión a la sala derivada por la base y al rol autorizado", async () => {
    mocks.rpc.mockResolvedValueOnce({ error: "42501" }).mockResolvedValueOnce({ data: { room, identity: "guard" } });
    mocks.issue.mockResolvedValue({ token: "signed", serverUrl: "wss://pilot.livekit.cloud" });
    const fields = { room: "other", identity: "resident", community: "community-b", unit: "unit-b" };
    expect((await post("token", fields)).status).toBe(403);
    expect(mocks.issue).not.toHaveBeenCalled();
    const response = await post("token", fields);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ token: "signed", serverUrl: "wss://pilot.livekit.cloud" });
    expect(mocks.rpc).toHaveBeenLastCalledWith("community-a", { action: "token", id, key });
    expect(mocks.issue).toHaveBeenCalledWith(expect.anything(), room, "guard");
  });

  it("programa el envío después de persistir ringing y oculta el identificador de la cola", async () => {
    const call = { id, status: "ringing" };
    mocks.rpc.mockResolvedValue({ data: { call, pushEventId: key } });
    mocks.push.mockResolvedValue(null);
    const response = await post("create", { residentId: id });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ call });
    await mocks.after.mock.calls[0][0]();
    expect(mocks.push).toHaveBeenCalledWith(key);
  });
});
