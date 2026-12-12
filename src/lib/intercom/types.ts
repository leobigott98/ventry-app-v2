export const callStatuses = ["ringing", "answered", "rejected", "missed", "ended", "failed"] as const;

export type IntercomCall = {
  id: string;
  status: (typeof callStatuses)[number];
  communityName: string;
  residentName: string;
  unit: string;
  remainingMs: number;
  connectedAt: string | null;
  durationSeconds: number | null;
  reason: string | null;
  canJoin: boolean;
};

export type IntercomCredentials = { serverUrl: string; token: string };
export type IntercomRecipient = { id: string; full_name: string; identifier: string; building: string | null };

export function intercomHref(id: string) {
  return "/app/intercom/" + id;
}

export function isActiveCall(call: IntercomCall) {
  return call.status === "ringing" || call.status === "answered";
}
