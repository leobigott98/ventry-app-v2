import { GuardResidentDirectory } from "@/components/guards/guard-resident-directory";
import { getResidentsForCommunity } from "@/lib/domain/community";
import { getCommunityContextOrRedirect } from "@/lib/domain/session-context";
import { intercomAction, intercomRecipients, isIntercomConfigured } from "@/lib/intercom/server";
import type { IntercomRecipient } from "@/lib/intercom/types";

export default async function GuardCallResidentPage() {
  const { context, sessionUser } = await getCommunityContextOrRedirect({ allowedRoles: ["admin", "guard"] });
  const canCall = sessionUser.role === "guard" && isIntercomConfigured();
  if (canCall) {
    const [directory, current] = await Promise.all([
      intercomRecipients(context.community.id),
      intercomAction(context.community.id, { action: "read" }),
    ]);
    return <GuardResidentDirectory
      communityName={context.community.name}
      residents={((directory.data ?? []) as IntercomRecipient[]).map(({ id, full_name, identifier, building }) => ({
        id, full_name, units: { identifier, building },
      }))}
      initialCall={current.data?.call ?? null}
      callingEnabled={!directory.error}
      notice={directory.error ? "No se pudo cargar el directorio. Recarga la página para volver a intentarlo." : undefined}
    />;
  }
  const residents = await getResidentsForCommunity(context.community.id);

  return (
    <GuardResidentDirectory
      communityName={context.community.name}
      notice={sessionUser.role === "admin" ? "Las llamadas se inician desde una cuenta de guardia." : "Intercomunicador no configurado."}
      residents={residents.filter((resident) => resident.is_active).map(({ id, full_name, units }) => ({
        id, full_name, units,
      }))}
    />
  );
}
