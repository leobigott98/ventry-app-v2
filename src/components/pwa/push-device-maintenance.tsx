"use client";

import { useEffect } from "react";

import {
  clearBrowserPush, prepareDevicePush, readPushDevice, readPushSettings, rememberPushDevice,
  saveDevicePush, supportsPush, updatePushSettings,
} from "@/lib/push/browser";

export function PushDeviceMaintenance({ owner }: { owner: string }) {
  useEffect(() => {
    if (!supportsPush()) return;
    let lastCheck = 0;
    let cancelled = false;
    async function reconcile() {
      const device = readPushDevice();
      if (!device || document.hidden || Date.now() - lastCheck < 60_000) return;
      lastCheck = Date.now();
      if (device.owner !== owner) {
        rememberPushDevice(null);
        await clearBrowserPush();
        return;
      }

      if (Notification.permission !== "granted") {
        await updatePushSettings({ action: "disable", installationId: device.id });
        rememberPushDevice(null);
        await clearBrowserPush();
        return;
      }

      const settings = await readPushSettings(device.id);
      if (cancelled || !settings.publicKey || settings.deviceStatus !== "active") return;
      const prepared = await prepareDevicePush(settings.publicKey);
      // Reconcile existing subscriptions without attempting to create one outside a tap.
      const current = readPushDevice();
      if (!cancelled && current?.id === device.id && current.owner === owner &&
          prepared.subscription && prepared.matchesKey) {
        await saveDevicePush(device, settings.publicKey, prepared.subscription);
      }
    }
    const check = () => { void reconcile().catch(() => undefined); };
    check();
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", check);
    };
  }, [owner]);
  return null;
}
