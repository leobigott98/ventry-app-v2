"use client";

import type { IntercomCall, IntercomCredentials } from "@/lib/intercom/types";

const keyPrefix = "ventry-intercom-tab-";
const pendingKey = "ventry-intercom-pending";

export function callKey(id: string) {
  return sessionStorage.getItem(keyPrefix + id) ?? undefined;
}

export function getOrCreateCallKey(id: string) {
  const existing = callKey(id);
  if (existing) return existing;
  const key = crypto.randomUUID();
  sessionStorage.setItem(keyPrefix + id, key);
  return key;
}

export function pendingCallId(residentId: string) {
  const pending = sessionStorage.getItem(pendingKey)?.split(":");
  if (pending?.[0] === residentId && pending[1]) return pending[1];
  const id = crypto.randomUUID();
  sessionStorage.setItem(pendingKey, residentId + ":" + id);
  return id;
}

export function clearPendingCall() {
  sessionStorage.removeItem(pendingKey);
}

export function clearCallKey(id: string) {
  sessionStorage.removeItem(keyPrefix + id);
}

const api = "/api/intercom/calls";

export async function fetchCall(id?: string, signal?: AbortSignal) {
  const key = id ? callKey(id) : undefined;
  const response = await fetch(id ? api + "?id=" + encodeURIComponent(id) : api, {
    cache: "no-store", signal, headers: key ? { "x-ventry-call-key": key } : undefined,
  });
  if (response.status === 404 || response.status === 401 || response.status === 403) {
    return { unavailable: true as const, call: null };
  }
  if (!response.ok) throw new Error("No se pudo sincronizar la llamada.");
  return await response.json() as { call: IntercomCall | null };
}

export async function changeCall(input: {
  action: "create" | "answer" | "reject" | "end" | "token";
  id: string;
  key?: string;
  residentId?: string;
}) {
  const response = await fetch(api, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await response.json() as {
    error?: string;
    call?: IntercomCall;
  } & Partial<IntercomCredentials>;
  return { ...body, ok: response.ok, status: response.status };
}
