"use client";

import Link from "next/link";
import { ArrowLeft, Building2, Phone, Search, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { formatGuardUnit, type ResidentOption } from "@/components/guards/guard-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { changeCall, clearCallKey, clearPendingCall, fetchCall, getOrCreateCallKey, pendingCallId } from "@/lib/intercom/browser";
import { intercomHref, isActiveCall, type IntercomCall } from "@/lib/intercom/types";

function normalized(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
}

export function GuardResidentDirectory({
  communityName,
  residents,
  initialCall = null,
  callingEnabled = false,
  notice,
}: {
  communityName: string;
  residents: ResidentOption[];
  initialCall?: IntercomCall | null;
  callingEnabled?: boolean;
  notice?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [active, setActive] = useState(initialCall);
  const [error, setError] = useState("");
  const results = useMemo(() => {
    const needle = normalized(query.trim());
    if (!needle) return residents;
    return residents.filter((resident) =>
      normalized(
        `${resident.full_name} ${resident.units?.identifier ?? ""} ${resident.units?.building ?? ""}`,
      ).includes(needle),
    );
  }, [query, residents]);

  async function dial(residentId: string) {
    if (pending) return;
    setPending(residentId);
    setError("");
    try {
      const id = pendingCallId(residentId);
      const key = getOrCreateCallKey(id);
      const result = await changeCall({ action: "create", id, residentId, key });
      if (result.ok && result.call) {
        clearPendingCall();
        router.push(intercomHref(result.call.id));
        return;
      }
      if (result.status < 500) {
        clearPendingCall();
        clearCallKey(id);
      }
      if (result.status === 409) {
        const { call } = await fetchCall();
        setActive(call && isActiveCall(call) ? call : null);
      }
      setError(result.error ?? "No se pudo iniciar la llamada.");
    } catch {
      setError("No se pudo confirmar la llamada. Revisa la conexión y vuelve a intentarlo.");
    } finally {
      setPending(null);
    }
  }

  const activeCall = active && isActiveCall(active) ? active : null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Directorio de garita</p>
          <h2 className="mt-1 text-2xl font-extrabold">Llamar a residente</h2>
          <p className="mt-1 text-sm text-muted-foreground">{communityName}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/app/guards"><ArrowLeft aria-hidden="true" className="h-4 w-4" /> Volver a garita</Link>
        </Button>
      </div>

      {notice ? <p role="status" className="rounded-xl border border-primary/20 bg-secondary/60 p-4 text-sm text-primary">{notice}</p> : null}
      {activeCall ? <Button asChild variant="outline">
        <Link href={intercomHref(activeCall.id)}><Phone aria-hidden="true" className="h-4 w-4" /> Volver a la llamada con {activeCall.residentName}</Link>
      </Button> : null}
      {error ? <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm">{error}</p> : null}

      <Card>
        <CardHeader>
          <CardTitle>Residentes y unidades</CardTitle>
          <CardDescription>Busca por nombre, edificio, torre o identificador de unidad.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search aria-hidden="true" className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar residente o unidad"
              autoFocus
              className="h-14 pl-12 text-base"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nombre, torre o unidad"
              value={query}
            />
          </div>

          <p className="text-sm text-muted-foreground" role="status">{results.length} resultado{results.length === 1 ? "" : "s"}</p>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {results.map((resident) => (
              <article key={resident.id} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <UserRound aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{resident.full_name}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Building2 aria-hidden="true" className="h-4 w-4" /> {formatGuardUnit(resident.units)}
                    </p>
                  </div>
                  <Badge variant="success">Activo</Badge>
                </div>
                {callingEnabled ? <Button type="button" className="mt-4 min-h-11 w-full" disabled={pending !== null}
                  aria-label={`Llamar a ${resident.full_name}`} onClick={() => void dial(resident.id)}>
                  <Phone aria-hidden="true" className="h-4 w-4" /> {pending === resident.id ? "Iniciando llamada…" : "Llamar"}
                </Button> : null}
              </article>
            ))}
          </div>
          {results.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No hay residentes o unidades que coincidan.</p>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
