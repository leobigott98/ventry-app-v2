"use client";

import { useEffect, useRef, useState } from "react";

import { VisitConfirmationOutcome, type VisitConfirmation } from "@/components/guards/visit-confirmation-outcome";
import { Button } from "@/components/ui/button";
import type { InvitationAccessType } from "@/lib/domain/types";

export function RequestVisitConfirmation({
  residentId, visitorName, confirmation, onConfirmation, busy, onBusy, accessType, notes, onReset, disabled,
}: {
  residentId: string;
  visitorName: string;
  confirmation: VisitConfirmation | null;
  onConfirmation: (confirmation: VisitConfirmation) => void;
  busy: boolean;
  onBusy: (busy: boolean) => void;
  accessType: InvitationAccessType;
  notes: string;
  onReset: () => void;
  disabled: boolean;
}) {
  const requestKey = useRef<string | null>(null);
  const [message, setMessage] = useState("");
  const [expired, setExpired] = useState(false);

  const pendingId = confirmation?.status === "pending" && !expired ? confirmation.id : null;
  const expiry = confirmation?.expires_at;
  useEffect(() => {
    if (!pendingId || !expiry) return;
    const controller = new AbortController();
    let polling = false;
    async function check(id: string, expiresAt: string) {
      if (document.hidden || polling || controller.signal.aborted) return;
      polling = true;
      try {
        const result = await fetch("/api/visit-confirmations?" + new URLSearchParams({ id }), {
          cache: "no-store", signal: controller.signal,
        });
        if (!result.ok) throw new Error();
        const next: VisitConfirmation = await result.json();
        if (controller.signal.aborted) return;
        onConfirmation(next);
        setExpired(Date.parse(expiresAt) <= Date.now());
        setMessage("");
      } catch {
        if (!controller.signal.aborted) setMessage("No se pudo actualizar la respuesta. Ventry volverá a consultarla.");
      } finally {
        polling = false;
      }
    }
    const refresh = () => void check(pendingId, expiry);
    const timer = window.setInterval(refresh, 8000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [pendingId, expiry, onConfirmation]);

  async function requestConfirmation() {
    onBusy(true);
    setMessage("");
    try {
      requestKey.current ??= crypto.randomUUID();
      const response = await fetch("/api/visit-confirmations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ residentId, visitorName, requestKey: requestKey.current }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo solicitar la confirmación.");
      onConfirmation(result);
      setExpired(Date.parse(result.expires_at) <= Date.now());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo solicitar la confirmación.");
    } finally {
      onBusy(false);
    }
  }

  if (!confirmation) return <div className="space-y-2">
    <Button type="button" variant="outline" className="min-h-11 w-full"
      disabled={disabled || busy || !residentId || visitorName.trim().length < 2}
      onClick={() => void requestConfirmation()}>
      {busy ? "Solicitando…" : "Pedir confirmación en Ventry"}
    </Button>
    {message ? <p role="status" className="text-sm">{message}</p> : null}
  </div>;

  return <div className="sticky bottom-2 z-10 space-y-2 rounded-xl border border-border bg-surface p-3 shadow-sm">
    <p className="text-sm font-semibold">Confirmación de {visitorName}</p>
    {confirmation.status === "pending" ? <p role="status" className="text-sm">
      {expired ? "La solicitud de confirmación venció." : "Esperando la respuesta del residente."}
    </p> : <VisitConfirmationOutcome confirmation={confirmation} accessType={accessType} notes={notes} />}
    {message ? <p role="status" className="text-sm">{message}</p> : null}
    <Button type="button" size="sm" variant="ghost" onClick={onReset}>Nueva visita</Button>
  </div>;
}
