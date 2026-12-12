"use client";

import { useEffect, useState } from "react";

import { fetchCall } from "@/lib/intercom/browser";
import { isActiveCall, type IntercomCall } from "@/lib/intercom/types";

export function useCallFeed(initial: IntercomCall | null, id?: string, paused = false) {
  const [call, setCall] = useState(initial);
  const [sync, setSync] = useState<"ready" | "offline" | "unavailable">("ready");
  const terminal = Boolean(id && call && !isActiveCall(call));

  useEffect(() => {
    if (paused || terminal) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    let request: AbortController | undefined;
    const poll = async () => {
      request = new AbortController();
      const deadline = setTimeout(() => request?.abort(), 8000);
      try {
        const result = await fetchCall(id, request.signal);
        if (disposed) return;
        setSync("unavailable" in result ? "unavailable" : "ready");
        setCall(result.call);
        if ("unavailable" in result) return;
      } catch {
        if (!disposed) setSync("offline");
      } finally {
        clearTimeout(deadline);
      }
      if (!disposed) timer = setTimeout(poll, id ? 1000 : 2500);
    };
    void poll();
    return () => {
      disposed = true;
      clearTimeout(timer);
      request?.abort();
    };
  }, [id, paused, terminal]);

  return { call, setCall, sync };
}
