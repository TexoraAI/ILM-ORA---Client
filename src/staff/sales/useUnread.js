"use client";
// Unread team messages for the sidebar number.
// Sample mode: from the sample data. Real mode: GET /auth/sales/messages/unread-count while the switch is on,
// every 60 seconds while the tab is visible, and right after the messages screen changes something.
import { useEffect, useState } from "react";
import { listMessages } from "../data/staffApi";
import { STAFF_MOCK } from "../data/mockFlag";
import { useCrmFlags } from "../data/crmFlags";
import { useStaff } from "../StaffContext";
import { getUnreadCount, MESSAGES_CHANGED } from "../shared/messagesApi";
import { useActor, useData } from "../shared/actor";

function useSampleUnread() {
  const actor = useActor();
  const { data } = useData(() => (actor.team ? listMessages(actor) : Promise.resolve(null)), [actor.team, actor.name]);
  return data?.unread || 0;
}

function useRealUnread() {
  const flags = useCrmFlags();
  const { can } = useStaff();
  const on = flags.messages && can("messages:view");
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!on) {
      setCount(0);
      return undefined;
    }
    let live = true;
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      getUnreadCount().then(
        (r) => live && setCount(Number(r && r.count) > 0 ? Number(r.count) : 0),
        () => live && setCount(0), // 403 or 404: no number, nothing else to do
      );
    };
    load();
    const timer = setInterval(load, 60000);
    window.addEventListener(MESSAGES_CHANGED, load);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener(MESSAGES_CHANGED, load);
    };
  }, [on]);
  return count;
}

export const useUnread = STAFF_MOCK ? useSampleUnread : useRealUnread;
