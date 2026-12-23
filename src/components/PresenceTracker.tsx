"use client";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function PresenceTracker() {
  useEffect(() => {
    const supabase = createClient();
    let stopped = false;

    const heartbeat = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      const { data } = await supabase.auth.getUser();
      if (!data.user || stopped) return;
      await supabase.rpc("update_my_last_seen");
    };

    void heartbeat();
    const timer = window.setInterval(() => void heartbeat(), 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void heartbeat();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
