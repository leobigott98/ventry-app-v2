"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { invitationAccessTypeOptions, type InvitationAccessType } from "@/lib/domain/types";
import { formatAppDateTime } from "@/lib/formatting";

export type VisitConfirmation = {
  id: string;
  status: "pending" | "approved" | "declined";
  expires_at: string;
  responded_at: string | null;
  handled_at: string | null;
};

export function VisitConfirmationOutcome({ confirmation, accessType, notes }: {
  confirmation: VisitConfirmation;
  accessType?: InvitationAccessType;
  notes?: string;
}) {
  const router = useRouter();
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [localNotes, setLocalNotes] = useState("");
  const [localAccessType, setLocalAccessType] = useState<InvitationAccessType>("visitor");
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (confirmation.status === "pending") return null;

  const approved = confirmation.status === "approved";
  const handledAt = confirmation.handled_at ?? confirmedAt;
  const expired = approved && Date.parse(confirmation.expires_at) <= Date.now();

  async function record() {
    if (busy || saving.current || handledAt || expired) return;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/visit-confirmations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: confirmation.id, action: approved ? "entry" : "rejection",
          accessType: accessType ?? localAccessType, notes: notes ?? localNotes,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.handledAt) {
        setError(result.error || "No pudimos registrar la acción. Puedes reintentar.");
        return;
      }
      setConfirmedAt(result.handledAt);
      router.refresh();
    } catch {
      setError("No pudimos registrar la acción. Puedes reintentar.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <div className="space-y-2">
    <p role="status" className={`text-sm font-semibold ${approved ? "text-success" : "text-destructive"}`}>
      {approved ? "El residente confirmó la visita." : "El residente rechazó la visita."}
      {handledAt ? <span className="block text-foreground">
        {approved ? "Entrada registrada" : "Rechazo registrado en la bitácora"} · {formatAppDateTime(handledAt)}
      </span> : expired ? <span className="block text-foreground">La aprobación venció. Pide una nueva confirmación.</span> : null}
    </p>
    {!handledAt && !expired ? <>
      {approved && accessType === undefined ? <div className="space-y-2">
        <Label htmlFor={`visit-access-type-${confirmation.id}`}>Tipo de entrada</Label>
        <Select id={`visit-access-type-${confirmation.id}`} value={localAccessType}
          onChange={(event) => setLocalAccessType(event.target.value as InvitationAccessType)}>
          {invitationAccessTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      </div> : null}
      {notes === undefined ? <div className="space-y-2">
        <Label htmlFor={`visit-notes-${confirmation.id}`}>Nota para la bitácora (opcional)</Label>
        <Textarea id={`visit-notes-${confirmation.id}`} maxLength={500} value={localNotes} onChange={(event) => setLocalNotes(event.target.value)} />
      </div> : null}
      <Button type="button" disabled={busy} onClick={() => void record()}>
        {busy ? "Registrando…" : approved ? "Registrar entrada" : "Dejar constancia del rechazo"}
      </Button>
    </> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
  </div>;
}
