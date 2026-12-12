import { IntercomLobby } from "@/components/intercom/intercom-lobby";
import { IntercomUnavailable } from "@/components/resident/resident-auxiliary-pages";
import { getCommunityContextOrRedirect } from "@/lib/domain/session-context";
import { intercomAction, isIntercomConfigured } from "@/lib/intercom/server";

export default async function IntercomPage() {
  const { context } = await getCommunityContextOrRedirect({ allowedRoles: ["resident"] });
  if (!isIntercomConfigured()) return <IntercomUnavailable communityName={context.community.name} />;
  const { data } = await intercomAction(context.community.id, { action: "read" });
  return <IntercomLobby initial={data?.call ?? null} communityName={context.community.name} />;
}
