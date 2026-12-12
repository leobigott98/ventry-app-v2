import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { IntercomCallScreen } from "@/components/intercom/call-screen";
import type { IntercomCall } from "@/lib/intercom/types";

const mocks = vi.hoisted(() => ({ changeCall: vi.fn(), useCallFeed: vi.fn() }));
vi.mock("@/lib/intercom/browser", () => ({
  changeCall: mocks.changeCall,
  callKey: () => "key",
  getOrCreateCallKey: () => "key",
  clearCallKey: vi.fn(),
}));
vi.mock("@/components/intercom/use-call-feed", () => ({ useCallFeed: mocks.useCallFeed }));
vi.mock("next/dynamic", () => ({ default: () => ({ onLost }: { onLost: () => void }) => (
  <button type="button" onClick={onLost}>Simular desconexión del SDK</button>
) }));

const initial: IntercomCall = {
  id: "e9f8766a-37b7-4ec9-83b1-07aaacbdc006",
  status: "ringing",
  communityName: "Residencias del Parque",
  unit: "Norte · 4-B",
  residentName: "Ana Pérez",
  remainingMs: 27500,
  connectedAt: null,
  reason: null,
  durationSeconds: null,
  canJoin: false,
};

beforeEach(() => vi.resetAllMocks());

describe("pantalla de llamada", () => {
  it("muestra el plazo del servidor y solicita el rechazo desde el lado residente", async () => {
    const user = userEvent.setup();
    const setCall = vi.fn();
    const rejected = { ...initial, status: "rejected" };
    mocks.useCallFeed.mockReturnValue({ call: initial, sync: "ready", setCall });
    mocks.changeCall.mockResolvedValue({ ok: true, call: rejected });
    render(<IntercomCallScreen initial={initial} role="resident" />);
    expect(screen.getByText(/28 s$/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Rechazar" }));
    expect(mocks.changeCall).toHaveBeenCalledWith({ action: "reject", id: initial.id, key: "key" });
    expect(setCall).toHaveBeenCalledWith(rejected);
    expect(screen.queryByRole("link", { name: /Crear invitación/ })).not.toBeInTheDocument();
  });

  it("solicita un token nuevo después de que el SDK pierde la sala", async () => {
    const user = userEvent.setup();
    const answered = { ...initial, status: "answered" as const, canJoin: true };
    mocks.useCallFeed.mockReturnValue({ call: answered, sync: "ready", setCall: vi.fn() });
    mocks.changeCall.mockResolvedValue({ ok: true, token: "fresh", serverUrl: "wss://pilot.livekit.cloud" });
    render(<IntercomCallScreen initial={answered} role="resident" />);
    await user.click(await screen.findByRole("button", { name: "Simular desconexión del SDK" }));
    await user.click(screen.getByRole("button", { name: "Reconectar audio" }));
    expect(mocks.changeCall).toHaveBeenCalledTimes(2);
    expect(mocks.changeCall).toHaveBeenLastCalledWith({ action: "token", id: initial.id, key: "key" });
    expect(screen.getByRole("link", { name: /Crear invitación/ })).toHaveAttribute("href", "/app/invitations/new");
  });
});
