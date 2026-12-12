"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { formatAppDateTime } from "@/lib/formatting";
import { notificationCopy, notificationHref, type VisitResponseKind } from "@/lib/push/notifications";

type VisitResponse = { id: string; kind: VisitResponseKind; created_at: string };

export function GuardVisitResponses() {
  const [responses, setResponses] = useState<VisitResponse[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    let checking = false;

    async function refresh() {
      if (document.hidden || checking) return;
      checking = true;
      try {
        const result = await fetch("/api/visit-confirmations?view=responses", { cache: "no-store", signal: controller.signal });
        if (result.ok) {
          const events: VisitResponse[] = await result.json();
          if (!controller.signal.aborted) setResponses(events);
        }
      } catch {
        // Keep the last known responses visible during a network interruption.
      } finally {
        checking = false;
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 8000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return (
    <section aria-label="Avisos de Garita" className="space-y-2 rounded-xl border border-border bg-surface px-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-sm font-semibold">Respuestas de visitas</h2>
        <div className="flex flex-wrap gap-x-4 text-sm font-semibold text-primary">
          <Link className="inline-flex min-h-11 items-center" href="/app/notifications">Ver notificaciones</Link>
          <Link className="inline-flex min-h-11 items-center" href="/app/notifications/preferences">Preferencias de avisos</Link>
        </div>
      </div>
      <div aria-live="polite" aria-relevant="additions text">
        {responses.length > 0 ? (
          <ul className="divide-y divide-border border-t border-border">
            {responses.map((response) => (
              <li key={response.id}>
                <Link className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-1 text-sm hover:underline"
                  href={notificationHref(response.id)}>
                  <span className={response.kind === "visit_approved" ? "font-semibold text-success" : "font-semibold text-destructive"}>
                    {notificationCopy[response.kind].title}
                  </span>
                  <time className="text-muted-foreground" dateTime={response.created_at}>{formatAppDateTime(response.created_at)}</time>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
