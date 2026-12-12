export const visitResponseKinds = ["visit_approved", "visit_declined"] as const;

export const preferenceKinds = [
  "visit_waiting",
  "entry_registered",
  "credential_rejected",
  "call_incoming",
  "call_missed",
  ...visitResponseKinds,
] as const;

export type PreferenceKind = (typeof preferenceKinds)[number];
export type NotificationKind = PreferenceKind | "test";
export type VisitResponseKind = (typeof visitResponseKinds)[number];

export const notificationCopy = {
  visit_waiting: { title: "Visita esperando confirmación", body: "Abre Ventry para responder a la garita.", action: "review" },
  visit_approved: { title: "Visita aprobada", body: "El residente confirmó la visita. Consulta el detalle en Ventry.", action: "review" },
  visit_declined: { title: "Visita rechazada", body: "El residente rechazó la visita. Consulta el detalle en Ventry.", action: "review" },
  entry_registered: { title: "Entrada registrada", body: "Consulta el registro en Ventry.", action: "open" },
  credential_rejected: { title: "Acceso rechazado", body: "Un QR o PIN no permitió el acceso. Revisa el aviso en Ventry.", action: "review" },
  call_incoming: { title: "Llamada entrante", body: "Abre Ventry para ver la llamada.", action: "call" },
  call_missed: { title: "Llamada perdida", body: "Consulta el aviso en Ventry.", action: "open" },
  test: { title: "Prueba de Ventry", body: "Aviso de prueba de las notificaciones de Ventry.", action: "open" },
} as const satisfies Record<NotificationKind, { title: string; body: string; action: string }>;

export type NotificationEvent = {
  id: string;
  kind: NotificationKind;
  created_at: string;
  target_id: string | null;
  target_type: "confirmation" | "invitation" | "event" | "entry" | "call" | null;
};

export function notificationHref(id: string) {
  return "/app/notifications/" + id;
}

export function isVisitResponseKind(kind: NotificationKind): kind is VisitResponseKind {
  return kind === "visit_approved" || kind === "visit_declined";
}

export function getPreferenceKinds(role: string) {
  return preferenceKinds.filter((kind) => kind.startsWith("call_") ||
    (role === "resident" && !isVisitResponseKind(kind)) ||
    ((role === "guard" || role === "admin") && isVisitResponseKind(kind)));
}
