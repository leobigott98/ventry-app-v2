import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { GuardVisitResponses } from "./guard-visit-responses";

afterEach(() => vi.unstubAllGlobals());

it("updates the visible Garita notice on return to the tab, independently of push permission", async () => {
  const fetchResponses = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => [] })
    .mockResolvedValueOnce({ ok: true, json: async () => [
      { id: "approval", kind: "visit_approved", created_at: "2026-12-12T19:00:00Z" },
      { id: "rejection", kind: "visit_declined", created_at: "2026-12-12T18:59:00Z" },
    ] });
  vi.stubGlobal("fetch", fetchResponses);
  vi.stubGlobal("Notification", { permission: "denied" });

  render(<GuardVisitResponses />);

  await waitFor(() => expect(fetchResponses).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole("link", { name: /Visita aprobada/ })).not.toBeInTheDocument();
  fireEvent(document, new Event("visibilitychange"));
  expect(await screen.findByRole("link", { name: /Visita aprobada/ })).toHaveAttribute("href", "/app/notifications/approval");
  expect(screen.getByRole("link", { name: /Visita rechazada/ })).toHaveAttribute("href", "/app/notifications/rejection");
  expect(screen.getByRole("link", { name: "Preferencias de avisos" })).toHaveAttribute("href", "/app/notifications/preferences");
});
