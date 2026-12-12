// @vitest-environment node
import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET, POST } from "@/app/api/push/route";
import { POST as worker } from "@/app/api/push/worker/route";

const mocks = vi.hoisted(() => ({ context: vi.fn(), rpc: vi.fn(), from: vi.fn(), deliver: vi.fn() }));
vi.mock("@/lib/auth/api", () => ({ requireApiCommunityContext: mocks.context }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: () => ({ rpc: mocks.rpc, from: mocks.from }) }));
vi.mock("@/lib/push/server", () => ({
  allowedPushEndpoint: () => true,
  getPushConfiguration: () => ({ publicKey: "test-key" }),
  deliverQueuedPush: mocks.deliver,
  logPushWorkerError: vi.fn(),
}));

const installationId = "b5144a87-171f-4171-a477-d9165d65036d";
const origin = "https://ventry.example";

function request(body: object, from = origin) {
  return new NextRequest(origin + "/api/push", {
    method: "POST", headers: { origin: from, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

beforeEach(() => vi.resetAllMocks());

describe("Push endpoints", () => {
  it("identifies an environment without the push schema before prompting for a device", async () => {
    mocks.context.mockResolvedValue({ context: { community: { id: "own-community" } } });
    mocks.from.mockReturnValue({ select: () => ({ eq: async () => ({ error: { code: "PGRST205" } }) }) });
    const response = await GET(new NextRequest(origin + "/api/push"));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "El servidor aún no tiene habilitado el registro de avisos." });
    expect(mocks.from).toHaveBeenCalledWith("push_preferences");
  });

  it("requires same origin and a validated membership before writing", async () => {
    expect((await POST(request({ action: "test", installationId }, "https://elsewhere.example"))).status).toBe(403);
    expect(mocks.context).not.toHaveBeenCalled();
    mocks.context.mockResolvedValueOnce({ response: NextResponse.json({}, { status: 401 }) });
    expect((await POST(request({ action: "test", installationId }))).status).toBe(401);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("queues a test for the session community and verifies the installation with the scoped RPC", async () => {
    mocks.context.mockResolvedValue({ context: { community: { id: "own-community" } }, sessionUser: { role: "resident" } });
    mocks.rpc.mockResolvedValueOnce({ data: "own-test", error: null });
    mocks.deliver.mockResolvedValueOnce({ sent: 1, claimed: 1, retrying: false });
    const response = await POST(request({ action: "test", installationId, communityId: "untrusted", authUserId: "someone-else" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "accepted" });
    expect(mocks.rpc).toHaveBeenCalledWith("queue_push_test", {
      p_community: "own-community", p_installation: installationId, p_vapid_key: "test-key",
    });
    expect(mocks.deliver).toHaveBeenCalledWith("own-test");
  });

  it("rejects a test targeted at a device outside the caller's registration", async () => {
    mocks.context.mockResolvedValue({ context: { community: { id: "own-community" } }, sessionUser: { role: "resident" } });
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "22023" } });
    expect((await POST(request({ action: "test", installationId }))).status).toBe(409);
    expect(mocks.deliver).not.toHaveBeenCalled();
  });

  it("explains when a saved test cannot reach the delivery service", async () => {
    mocks.context.mockResolvedValue({ context: { community: { id: "own-community" } }, sessionUser: { role: "resident" } });
    mocks.rpc.mockResolvedValueOnce({ data: "own-test", error: null });
    mocks.deliver.mockRejectedValueOnce(new Error("private connection error"));

    const response = await POST(request({ action: "test", installationId }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "La prueba se guardó, pero el servicio de envío no está disponible en este momento." });
  });

  it("only lets Garita roles save visit response preferences", async () => {
    const preference = { action: "preference", kind: "visit_declined", enabled: false };
    const context = { community: { id: "own-community" } };
    mocks.context.mockResolvedValueOnce({ context, sessionUser: { role: "resident" } })
      .mockResolvedValueOnce({ context, sessionUser: { role: "guard" } });
    mocks.rpc.mockResolvedValue({ error: null });

    expect((await POST(request(preference))).status).toBe(403);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect((await POST(request(preference))).status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("set_push_preference", {
      p_community: "own-community", p_kind: "visit_declined", p_enabled: false,
    });
  });

  it("requires the worker secret before draining the common queue", async () => {
    const secret = "a".repeat(40);
    vi.stubEnv("PUSH_WORKER_SECRET", secret);
    try {
      expect((await worker(request({}))).status).toBe(401);
      expect(mocks.deliver).not.toHaveBeenCalled();
      mocks.deliver.mockResolvedValueOnce({ sent: 0, claimed: 0 });
      const authorized = new NextRequest(origin + "/api/push/worker", {
        method: "POST", headers: { authorization: "Bearer " + secret },
      });
      expect((await worker(authorized)).status).toBe(200);
      expect(mocks.deliver).toHaveBeenCalledWith();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
