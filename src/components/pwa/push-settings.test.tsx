import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PushSettings } from "@/components/pwa/push-settings";

const push = vi.hoisted(() => ({ settings: vi.fn(), prepare: vi.fn(), subscribe: vi.fn(), save: vi.fn(), remember: vi.fn() }));
vi.mock("@/lib/push/browser", () => ({
  supportsPush: () => true, isAppleMobile: () => false,
  readPushDevice: () => null, readPushSettings: push.settings, prepareDevicePush: push.prepare,
  saveDevicePush: push.save, rememberPushDevice: push.remember,
}));

beforeEach(() => {
  vi.resetAllMocks();
  push.settings.mockResolvedValue({ publicKey: "key", preferences: {}, deviceStatus: null });
  push.prepare.mockResolvedValue({ subscription: null, matchesKey: false, subscribe: push.subscribe });
});
afterEach(() => vi.unstubAllGlobals());

describe("Preferencias de notificaciones", () => {
  it("explica los avisos antes del permiso y mantiene el fallback al rechazarlo", async () => {
    const notification = { permission: "default" };
    vi.stubGlobal("Notification", notification);
    push.subscribe.mockImplementationOnce(() => {
      notification.permission = "denied";
      return Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
    });

    render(<PushSettings owner="resident" kinds={["visit_waiting"]} />);
    const activate = await screen.findByRole("button", { name: "Activar notificaciones" });
    expect(push.subscribe).not.toHaveBeenCalled();
    expect(screen.getByText(/Siempre puedes consultar los avisos en Ventry/)).toBeInTheDocument();
    await userEvent.click(activate);
    expect(push.subscribe).toHaveBeenCalledOnce();
    expect(push.save).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Puedes seguir consultando tus avisos en Ventry.");
    expect(screen.getByRole("checkbox", { name: "Visita esperando confirmación" })).toBeEnabled();
  });

  it("prepara el service worker antes del toque y activa el dispositivo con una sola solicitud", async () => {
    const notification = { permission: "default", requestPermission: vi.fn() };
    vi.stubGlobal("Notification", notification);
    const subscription = { endpoint: "https://web.push.apple.com/token" };
    push.subscribe.mockImplementationOnce(() => {
      notification.permission = "granted";
      return Promise.resolve(subscription);
    });

    render(<PushSettings owner="resident" kinds={["visit_waiting"]} />);
    const activate = await screen.findByRole("button", { name: "Activar notificaciones" });
    expect(push.prepare).toHaveBeenCalledWith("key");
    await userEvent.click(activate);
    expect(await screen.findByRole("button", { name: "Enviar prueba" })).toBeEnabled();
    expect(notification.requestPermission).not.toHaveBeenCalled();
    expect(push.save).toHaveBeenCalledWith(expect.objectContaining({ owner: "resident" }), "key", subscription);
  });

  it("distingue el fallo del proveedor de Android de un permiso rechazado", async () => {
    vi.stubGlobal("Notification", { permission: "granted" });
    push.subscribe.mockRejectedValueOnce(new DOMException("Registration failed - push service error", "AbortError"));

    render(<PushSettings owner="resident" kinds={["visit_waiting"]} />);
    await userEvent.click(await screen.findByRole("button", { name: "Activar notificaciones" }));
    expect(screen.getByRole("status")).toHaveTextContent(/El navegador no pudo registrar este dispositivo/);
    expect(screen.getByRole("button", { name: "Activar notificaciones" })).toBeEnabled();
    expect(push.save).not.toHaveBeenCalled();
  });
});
