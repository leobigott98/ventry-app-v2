import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GuardResidentDirectory } from "@/components/guards/guard-resident-directory";

const { push, changeCall } = vi.hoisted(() => ({ push: vi.fn(), changeCall: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/intercom/browser", async (original) => ({
  ...await original<typeof import("@/lib/intercom/browser")>(), changeCall,
}));

const residentBase = {
  community_id: "community-a",
  unit_id: "unit-a",
  phone: "",
  whatsapp_phone: null,
  email: null,
  is_active: true,
  notes: null,
  created_at: "2026-08-31T00:00:00.000Z",
  updated_at: "2026-08-31T00:00:00.000Z",
};

describe("GuardResidentDirectory", () => {
  it("filtra residentes y unidades reales sin ofrecer una llamada simulada", async () => {
    const user = userEvent.setup();
    render(
      <GuardResidentDirectory
        communityName="Residencias del Parque"
        residents={[
          {
            ...residentBase,
            id: "resident-a",
            full_name: "Ana Pérez",
            units: { identifier: "4-B", building: "Torre Norte" },
          },
          {
            ...residentBase,
            id: "resident-b",
            full_name: "Luis Rojas",
            units: { identifier: "2-A", building: "Torre Sur" },
          },
        ]}
      />,
    );

    await user.type(screen.getByLabelText("Buscar residente o unidad"), "4-b");

    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
    expect(screen.queryByText("Luis Rojas")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /llamar/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Volver a garita/ })).toHaveAttribute("href", "/app/guards");
  });

  it("inicia una llamada desde el resultado y abre la ruta devuelta por el servidor", async () => {
    const user = userEvent.setup();
    const id = "c5a1f340-735b-48f3-9e59-c8afdf3039f2";
    changeCall.mockResolvedValue({ ok: true, call: { id, status: "ringing" } });
    render(<GuardResidentDirectory callingEnabled communityName="Comunidad"
      residents={[{ id: "resident-a", full_name: "Ana Pérez", units: { identifier: "4-B", building: null } }]} />);
    await user.click(screen.getByRole("button", { name: "Llamar a Ana Pérez" }));
    expect(changeCall).toHaveBeenCalledWith({
      action: "create", residentId: "resident-a", id: expect.any(String), key: expect.any(String),
    });
    expect(push).toHaveBeenCalledWith("/app/intercom/" + id);
  });
});
