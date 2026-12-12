"use client";

import { Shield } from "lucide-react";
import Link from "next/link";

import { useCallFeed } from "@/components/intercom/use-call-feed";
import { intercomHref, isActiveCall, type IntercomCall } from "@/lib/intercom/types";

export function IntercomLobby({ initial, communityName }: { initial: IntercomCall | null; communityName: string }) {
  const { call, sync } = useCallFeed(initial);
  return <section className="flex min-h-[100dvh] flex-col items-center justify-center bg-slate-950 px-6 py-10 text-center text-white">
    <Shield aria-hidden="true" className="mb-5 h-16 w-16 rounded-full border border-emerald-400 p-3 text-emerald-400" />
    <h1 className="text-3xl font-extrabold">Intercomunicador</h1>
    <p className="mt-2 text-slate-300">{communityName}</p>
    {sync === "offline" ? <p role="status" className="mt-6 text-amber-200">Sin conexión con Ventry. Reintentando…</p>
      : sync === "unavailable" ? <p role="status" className="mt-6">Vuelve a iniciar sesión para recibir llamadas.</p>
      : call && isActiveCall(call) ? <Link className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-emerald-400 px-5 font-bold text-slate-950"
        href={intercomHref(call.id)}>{call.status === "ringing" ? "Abrir llamada entrante" : "Volver a la llamada"}</Link>
      : <p className="mt-6 text-slate-300">No hay llamadas en curso.</p>}
    <Link className="mt-4 inline-flex min-h-12 items-center px-4 font-semibold text-emerald-300" href="/app/notifications/preferences">
      Preferencias de avisos
    </Link>
    <Link className="inline-flex min-h-12 items-center px-4 text-slate-300" href="/app">Volver al inicio</Link>
  </section>;
}
