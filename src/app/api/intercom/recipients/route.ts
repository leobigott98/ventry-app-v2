import { NextRequest, NextResponse } from "next/server";

import { requireApiCommunityContext } from "@/lib/auth/api";
import { intercomRecipients } from "@/lib/intercom/server";

export async function GET(request: NextRequest) {
  const auth = await requireApiCommunityContext(request, ["guard"]);
  if ("response" in auth) return auth.response;
  const { data, error } = await intercomRecipients(auth.context.community.id);
  const headers = { "Cache-Control": "private, no-store" };
  if (error) return NextResponse.json({ error: "No se pudo consultar el directorio." }, { status: 503, headers });
  return NextResponse.json({ recipients: data }, { headers });
}
