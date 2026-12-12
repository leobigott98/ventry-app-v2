import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import NotificationDetailPage from "./[notificationId]/page";
import NotificationsPage from "./page";
import { getNotificationDetail, getNotificationFeed } from "@/lib/push/inbox";
import type { NotificationEvent } from "@/lib/push/notifications";

vi.mock("@/lib/domain/session-context", () => ({
  getCommunityContextOrRedirect: async () => ({
    context: { community: { id: "community-1" } },
    sessionUser: { authUserId: "user-1" },
  }),
}));
vi.mock("@/lib/push/inbox", () => ({ getNotificationDetail: vi.fn(), getNotificationFeed: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), notFound: vi.fn() }));
vi.mock("@/components/pwa/notification-refresh", () => ({ NotificationRefresh: () => null }));
vi.mock("@/components/ui/button", async (original) => ({
  Button: (await original<typeof import("@/components/ui/button")>()).Button,
  buttonVariants: () => { throw new Error("Client functions cannot be called from the server"); },
}));

const event: NotificationEvent = {
  id: "b5144a87-171f-4171-a477-d9165d65036d",
  kind: "credential_rejected",
  created_at: "2026-12-12T19:00:00Z",
  target_type: "invitation",
  target_id: "fa31d455-36a0-4dca-8363-fab26607a9c5",
};

it("keeps the in-app inbox and preferences available without browser push", async () => {
  vi.mocked(getNotificationFeed).mockResolvedValue([event]);

  render(await NotificationsPage());

  expect(getNotificationFeed).toHaveBeenCalledWith("community-1", "user-1");
  expect(screen.getByRole("link", { name: "Preferencias" })).toHaveAttribute("href", "/app/notifications/preferences");
  expect(screen.getByRole("link", { name: /Acceso rechazado/ })).toHaveAttribute("href", `/app/notifications/${event.id}`);
});

it("renders the destination link on the authenticated notification detail", async () => {
  vi.mocked(getNotificationDetail).mockImplementation(async () => ({
    client: {} as Awaited<ReturnType<typeof getNotificationDetail>>["client"], data: event, error: null,
  }));

  render(await NotificationDetailPage({ params: Promise.resolve({ notificationId: event.id }) }));

  expect(getNotificationDetail).toHaveBeenCalledWith("community-1", "user-1", event.id);
  expect(screen.getByRole("link", { name: "Ver invitación" })).toHaveAttribute("href", `/app/invitations/${event.target_id}`);
});

it.each([
  { status: "approved", kind: "visit_approved", title: "Visita aprobada", action: "Registrar entrada" },
  { status: "declined", kind: "visit_declined", title: "Visita rechazada", action: "Dejar constancia del rechazo" },
] as const)("shows the $status request and its guard action from the notification", async ({ status, kind, title, action }) => {
  const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({
    data: {
      id: event.target_id, visitor_name: "Visitante de prueba", status, created_at: event.created_at,
      expires_at: new Date(Date.now() + 60_000).toISOString(), responded_at: new Date().toISOString(), handled_at: null,
    },
  }) };
  vi.mocked(getNotificationDetail).mockResolvedValue({
    client: { from: vi.fn().mockReturnValue(query) } as unknown as Awaited<ReturnType<typeof getNotificationDetail>>["client"],
    data: { ...event, kind, target_type: "confirmation" },
    error: null,
  });

  render(await NotificationDetailPage({ params: Promise.resolve({ notificationId: event.id }) }));

  expect(screen.getByRole("heading", { name: title })).toBeVisible();
  expect(screen.getByText("Solicitud de visita sin invitación")).toBeVisible();
  expect(screen.getByRole("button", { name: action })).toBeVisible();
  expect(screen.getByRole("link", { name: "Abrir Garita" })).toHaveAttribute("href", "/app/guards?action=unannounced");
  expect(screen.queryByRole("button", { name: "Confirmar visita" })).not.toBeInTheDocument();
});
