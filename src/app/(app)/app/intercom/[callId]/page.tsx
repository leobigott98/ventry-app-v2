import { notFound } from "next/navigation";
import { z } from "zod";

import { IntercomCallScreen } from "@/components/intercom/call-screen";
import { getCommunityContextOrRedirect } from "@/lib/domain/session-context";
import { intercomAction } from "@/lib/intercom/server";

export default async function IntercomCallPage({ params }: { params: Promise<{ callId: string }> }) {
  const { context, sessionUser } = await getCommunityContextOrRedirect({ allowedRoles: ["guard", "resident"] });
  const id = z.string().uuid().safeParse((await params).callId);
  if (!id.success || sessionUser.role === "admin") notFound();
  const { data, error } = await intercomAction(context.community.id, { action: "read", id: id.data });
  if (error) return <p className="p-5" role="alert">No se pudo cargar la llamada. Recarga la página para volver a intentarlo.</p>;
  if (!data?.call) notFound();

  return <IntercomCallScreen key={id.data} initial={data.call} role={sessionUser.role} />;
}
