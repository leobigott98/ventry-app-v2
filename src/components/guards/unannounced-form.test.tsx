import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { UnannouncedForm } from "./unannounced-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(() => vi.unstubAllGlobals());

it.each([
  { status: "approved", label: "Registrar entrada", action: "entry", success: "Entrada registrada" },
  { status: "declined", label: "Dejar constancia del rechazo", action: "rejection", success: "Rechazo registrado en la bitácora" },
] as const)("updates the active form and records a $status visit by confirmation ID", async ({ status, label, action, success }) => {
  const now = new Date();
  const confirmation = { id: "confirmation-1", status: "pending", expires_at: new Date(now.getTime() + 60_000).toISOString(),
    responded_at: null, handled_at: null };
  const fetchRequest = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => confirmation })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...confirmation, status, responded_at: now.toISOString() }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ handledAt: now.toISOString() }) });
  vi.stubGlobal("fetch", fetchRequest);
  const manualSubmit = vi.fn();
  const user = userEvent.setup();
  render(<UnannouncedForm isSubmitting={false} onSubmit={manualSubmit}
    residents={[{ id: "resident-1", full_name: "Residente de prueba", units: null }]} />);

  await user.type(screen.getByLabelText("Nombre del visitante"), "Visita de prueba");
  await user.selectOptions(screen.getByLabelText("Residente / unidad"), "resident-1");
  await user.click(screen.getByRole("button", { name: "Pedir confirmación en Ventry" }));
  expect(await screen.findByText("Esperando la respuesta del residente.")).toBeVisible();
  expect(screen.getByLabelText("Nombre del visitante")).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Registrar visitante" })).not.toBeInTheDocument();

  fireEvent(document, new Event("visibilitychange"));
  const button = await screen.findByRole("button", { name: label });
  await user.type(screen.getByLabelText("Notas"), "Prueba de bitácora");
  await user.click(button);
  expect(await screen.findByText(new RegExp(success))).toBeVisible();
  expect(fetchRequest.mock.calls[2][0]).toBe("/api/visit-confirmations");
  expect(fetchRequest.mock.calls[2][1].method).toBe("PUT");
  expect(JSON.parse(fetchRequest.mock.calls[2][1].body)).toEqual({
    id: confirmation.id, action, accessType: "visitor", notes: "Prueba de bitácora",
  });
  expect(manualSubmit).not.toHaveBeenCalled();
});
