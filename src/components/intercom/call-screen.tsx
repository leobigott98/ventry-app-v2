"use client";

import { Phone, PhoneOff, Shield, UserRound } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { useCallFeed } from "@/components/intercom/use-call-feed";
import { callKey, changeCall, clearCallKey, getOrCreateCallKey } from "@/lib/intercom/browser";
import { isActiveCall, type IntercomCall, type IntercomCredentials } from "@/lib/intercom/types";

const AudioRoom = dynamic(() => import("./audio-room"), {
  ssr: false,
  loading: () => <p role="status">Preparando audio…</p>,
});

const finalLabels = {
  rejected: "Llamada rechazada",
  missed: "Llamada perdida",
  ended: "Llamada terminada",
  failed: "No se pudo conectar la llamada",
};

function Duration({ seconds }: { seconds: number }) {
  const minutes = Math.floor(seconds / 60);
  return <span className="font-mono">{minutes}:{(seconds % 60).toString().padStart(2, "0")}</span>;
}

export function IntercomCallScreen({ initial, role }: { initial: IntercomCall; role: "resident" | "guard" }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [credentials, setCredentials] = useState<IntercomCredentials | null>(null);
  const [retryAudio, setRetryAudio] = useState(false);
  const starting = useRef(false);
  const { call, setCall, sync } = useCallFeed(initial, initial.id, pending);
  const canJoin = call?.canJoin === true;
  const resident = role === "resident";
  const returnHref = resident ? "/app/intercom" : "/app/guards/call-resident";
  const handleAudioLost = useCallback(() => {
    setCredentials(null);
    setRetryAudio(true);
  }, []);

  const connectAudio = useCallback(async () => {
    if (starting.current) return;
    starting.current = true;
    setRetryAudio(false);
    try {
      const result = await changeCall({ action: "token", id: initial.id, key: callKey(initial.id) });
      if (!result.ok || !result.token || !result.serverUrl) throw new Error();
      setCredentials({ token: result.token, serverUrl: result.serverUrl });
    } catch {
      setRetryAudio(true);
    } finally {
      starting.current = false;
    }
  }, [initial.id]);

  useEffect(() => {
    if (canJoin) void connectAudio();
  }, [canJoin, connectAudio]);

  useEffect(() => {
    if (call && !isActiveCall(call)) {
      try { clearCallKey(call.id); } catch { /* Storage can be unavailable. */ }
    }
  }, [call]);

  async function act(action: "answer" | "reject" | "end") {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const key = action === "answer" ? getOrCreateCallKey(initial.id) : callKey(initial.id);
      const result = await changeCall({ action, id: initial.id, key });
      if (result.call) setCall(result.call);
      if (!result.ok) setError(result.error ?? "No se pudo actualizar la llamada.");
    } catch {
      setError("No se pudo confirmar la acción. Revisa la conexión y vuelve a intentarlo.");
    } finally {
      setPending(false);
    }
  }

  const title = !call ? "Llamada no disponible"
    : call.status === "ringing" ? resident ? "Llamada entrante" : "Llamando a…"
    : call.status === "answered" ? "Llamada contestada"
    : call.reason === "cancelled" ? "Llamada cancelada" : finalLabels[call.status];
  const actionStyle = "flex min-h-14 items-center justify-center gap-2 rounded-full px-5 font-bold disabled:opacity-50";
  const current = call ?? initial;

  return <section className="flex min-h-[100dvh] flex-col items-center justify-center bg-slate-950 px-5 py-10 text-center text-white sm:px-8">
    <div className="w-full max-w-md space-y-6">
      <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-emerald-400 bg-slate-900">
        {call?.status === "ringing" ? <span className="absolute inset-0 rounded-full border border-emerald-400/50 motion-safe:animate-ping" /> : null}
        {resident ? <Shield aria-hidden="true" className="h-10 w-10 text-emerald-400" /> : <UserRound aria-hidden="true" className="h-10 w-10 text-emerald-400" />}
      </div>
      <div className="space-y-2" aria-live="polite">
        <p className="text-sm font-semibold text-emerald-300">{title}</p>
        <h1 className="text-3xl font-extrabold">{resident ? "Garita" : current.residentName}</h1>
        <p className="text-slate-300">{current.communityName} · {current.unit}</p>
      </div>
      {sync === "offline" ? <p role="status" className="text-amber-200">Sin conexión con Ventry. Reintentando…</p> : null}
      {error ? <p role="alert" className="text-amber-200">{error}</p> : null}
      {call?.status === "ringing" ? <>
        {sync === "ready" ? <p className="text-sm text-slate-300">Tiempo para contestar · {Math.ceil(call.remainingMs / 1000)} s</p> : null}
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className={actionStyle + " bg-red-700"} disabled={pending}
            onClick={() => void act(resident ? "reject" : "end")}>
            <PhoneOff aria-hidden="true" size={22} /> {resident ? "Rechazar" : "Cancelar llamada"}
          </button>
          {resident ? <button type="button" className={actionStyle + " bg-emerald-400 text-slate-950"} disabled={pending}
            onClick={() => void act("answer")}>
            <Phone aria-hidden="true" size={22} /> Contestar
          </button> : null}
        </div>
      </> : null}
      {call?.status === "answered" ? canJoin ? <>
        {credentials && !retryAudio ? <AudioRoom credentials={credentials} onLost={handleAudioLost}
        /> : retryAudio ? <button type="button" className="min-h-12 rounded-xl border border-white/20 px-4"
          onClick={() => void connectAudio()}>Reconectar audio</button> : <p role="status">Preparando audio…</p>}
        {resident ? <Link href="/app/invitations/new" target="_blank" rel="noopener noreferrer"
          className="block rounded-xl border border-white/20 p-4 font-semibold">
          Crear invitación <span className="block text-sm font-normal text-slate-300">Abre el formulario en otra pestaña</span>
        </Link> : null}
        <button type="button" className={actionStyle + " mx-auto bg-red-700"} disabled={pending}
          onClick={() => void act("end")}><PhoneOff aria-hidden="true" size={22} /> Colgar</button>
      </> : <p className="text-sm text-slate-300">Continúa en la pestaña o dispositivo que inició o atendió la llamada.</p> : null}
      {call && !isActiveCall(call) && call.connectedAt && call.durationSeconds !== null
        ? <p className="text-slate-300">Duración · <Duration seconds={call.durationSeconds} /></p> : null}
      {(!call || !isActiveCall(call) || (call.status === "answered" && !canJoin)) ? (
        <Link className="inline-flex min-h-12 items-center rounded-xl border border-white/20 px-5 font-semibold"
          href={returnHref}>{resident ? "Volver al intercomunicador" : "Volver al directorio"}</Link>
      ) : null}
    </div>
  </section>;
}
