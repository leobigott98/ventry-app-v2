"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  clearBrowserPush, isAppleMobile, prepareDevicePush, readPushDevice, readPushSettings,
  rememberPushDevice, saveDevicePush, supportsPush, updatePushSettings,
  type PreparedDevicePush, type PushSettingsState,
} from "@/lib/push/browser";
import { notificationCopy, type PreferenceKind } from "@/lib/push/notifications";

export function PushSettings({ owner, kinds }: { owner: string; kinds: readonly PreferenceKind[] }) {
  const [settings, setSettings] = useState<PushSettingsState | null>(null);
  const [prepared, setPrepared] = useState<PreparedDevicePush | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [appleMobile, setAppleMobile] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const changing = useRef(false);

  useEffect(() => {
    let request = 0;
    async function load() {
      if (changing.current) return;
      const current = ++request;
      setLoadError("");
      setPrepared(null);
      const canPush = supportsPush();
      setSupported(canPush);
      setAppleMobile(isAppleMobile());
      if (canPush) setPermission(Notification.permission);
      const local = readPushDevice();
      try {
        const next = await readPushSettings(local?.owner === owner ? local.id : undefined);
        if (current !== request || changing.current) return;
        setSettings(next);
        if (canPush && next.publicKey && Notification.permission !== "denied") {
          const device = await prepareDevicePush(next.publicKey);
          if (current === request && !changing.current) setPrepared(device);
        }
      } catch (error) {
        if (current === request && !changing.current) {
          setLoadError(error instanceof Error ? error.message : "No pudimos preparar los avisos.");
        }
      }
    }
    void load();
    const refresh = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", refresh);
    return () => {
      request++;
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadAttempt, owner]);

  async function run(change: () => Promise<void>) {
    if (changing.current) return;
    changing.current = true;
    setBusy(true);
    setMessage("");
    try {
      await change();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No pudimos guardar el cambio.");
    } finally {
      changing.current = false;
      setBusy(false);
    }
  }

  async function activate() {
    if (!settings?.publicKey || !prepared) return;
    const local = readPushDevice();
    const own = local?.owner === owner;
    const device = own ? local : { id: crypto.randomUUID(), owner };
    let subscription = prepared.subscription;
    if (subscription && (!own || !prepared.matchesKey || settings.deviceStatus === "expired")) {
      await subscription.unsubscribe();
      subscription = null;
      setPrepared({ ...prepared, subscription: null, matchesKey: false });
      setSettings({ ...settings, deviceStatus: null });
      if (navigator.userActivation?.isActive !== true) {
        setMessage("Pulsa Activar notificaciones para completar la renovación de este dispositivo.");
        return;
      }
    }
    try {
      // The browser can request permission and subscribe in a single operation tied to this tap.
      subscription ??= await prepared.subscribe();
    } catch (error) {
      setPermission(Notification.permission);
      if (Notification.permission === "denied") {
        setMessage("Puedes seguir consultando tus avisos en Ventry.");
        return;
      }
      if (error instanceof Error && error.name === "NotAllowedError") {
        throw new Error("Permite las notificaciones cuando el navegador te lo pregunte y vuelve a intentarlo.");
      }
      throw new Error("El navegador no pudo registrar este dispositivo con su servicio de notificaciones. Comprueba la conexión y vuelve a intentarlo.");
    }
    setPermission(Notification.permission);
    setPrepared({ ...prepared, subscription, matchesKey: true });
    rememberPushDevice(device);
    await saveDevicePush(device, settings.publicKey, subscription);
    setSettings({ ...settings, deviceStatus: "active" });
    setMessage("Avisos activados en este dispositivo.");
  }

  async function disable() {
    const local = readPushDevice();
    if (local?.owner !== owner || !settings) return;
    await updatePushSettings({ action: "disable", installationId: local.id });
    rememberPushDevice(null);
    await clearBrowserPush().catch(() => undefined);
    if (prepared) setPrepared({ ...prepared, subscription: null, matchesKey: false });
    setSettings({ ...settings, deviceStatus: "disabled" });
    setMessage("Avisos desactivados en este dispositivo.");
  }

  async function test() {
    const local = readPushDevice();
    if (!local || local.owner !== owner) return;
    const result = await updatePushSettings({ action: "test", installationId: local.id });
    setMessage(result.status === "accepted"
      ? "El servicio push aceptó la prueba. Busca el aviso del sistema."
      : "La prueba quedó en cola. Busca el aviso del sistema en breve.");
  }

  const active = permission === "granted" && settings?.deviceStatus === "active" && prepared?.matchesKey;
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6">
      <h2 className="text-lg font-bold">Avisos en este dispositivo</h2>
      <p className="text-sm text-muted-foreground">
        Activa las notificaciones para enterarte de accesos y avisos de la garita aunque Ventry esté cerrado.
        El dispositivo controla el sonido y la vibración. Siempre puedes consultar los avisos en Ventry.
      </p>
      {supported === false ? <p className="text-sm text-muted-foreground">
        {appleMobile ? "En iPhone o iPad, añade Ventry a la pantalla de inicio desde Safari y ábrelo desde su icono."
          : "Abre Ventry mediante HTTPS en un navegador compatible con Web Push."}
      </p> : null}
      {supported && permission === "denied" ? <p className="text-sm">Habilita las notificaciones en los ajustes del navegador o del sistema para activarlas aquí.</p> : null}
      {settings && !settings.publicKey ? <p className="text-sm">El envío push aún no está configurado en el servidor.</p> : null}
      {loadError ? <div className="space-y-2">
        <p role="status" className="text-sm">{loadError}</p>
        <Button type="button" variant="outline" disabled={busy} onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Reintentar</Button>
      </div> : null}
      {supported && permission !== "denied" && settings?.publicKey && !prepared && !loadError ? (
        <p className="text-sm text-muted-foreground">Preparando este dispositivo…</p>
      ) : null}
      {supported && permission !== "denied" && settings?.publicKey && prepared ? (
        <div className="flex flex-wrap gap-2">
          {active ? <>
            <Button type="button" disabled={busy} onClick={() => void run(test)}>Enviar prueba</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void run(disable)}>Desactivar este dispositivo</Button>
          </> : (
            <Button type="button" disabled={busy} onClick={() => void run(activate)}>
              {settings.deviceStatus === "expired" ? "Reactivar notificaciones" : "Activar notificaciones"}
            </Button>
          )}
        </div>
      ) : null}
      {settings ? <fieldset disabled={busy} className="space-y-2 border-t border-border pt-4">
        <legend className="px-1 text-sm font-semibold">Tipos de avisos push</legend>
        {kinds.map((kind) => (
          <label key={kind} className="flex min-h-10 items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-primary"
              checked={settings.preferences[kind] ?? true}
              onChange={(event) => {
                const enabled = event.target.checked;
                void run(async () => {
                  await updatePushSettings({ action: "preference", kind, enabled });
                  setSettings({ ...settings, preferences: { ...settings.preferences, [kind]: enabled } });
                });
              }}
            />
            {notificationCopy[kind].title}
          </label>
        ))}
      </fieldset> : null}
      <p role="status" className="text-sm">{message}</p>
    </section>
  );
}
