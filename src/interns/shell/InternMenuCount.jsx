"use client";
// The number beside "Requests" in the Admin sidebar. Renders nothing for every other item and role.
import { useEffect, useState } from "react";
import { getMenuCounts } from "../api/internApi";
import { ADMIN_ROLE, getStoredRole } from "../roles";
import { adminHref } from "../routes";

function Count() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (getStoredRole() !== ADMIN_ROLE) return undefined;
    let live = true;
    // A failed count is simply not shown.
    const load = () => getMenuCounts("admin").then((c) => live && setN(c.requests || 0), () => {});
    load();
    const timer = setInterval(load, 60000);
    window.addEventListener("im:changed", load);
    return () => { live = false; clearInterval(timer); window.removeEventListener("im:changed", load); };
  }, []);
  return n > 0 ? <span aria-label={`${n} open`} style={{ marginLeft: 6, borderRadius: 999, background: "#D97757", color: "#fff", padding: "0 7px", fontSize: 11 }}>{n}</span> : null;
}

export default function InternMenuCount({ path }) {
  return path === adminHref("requests") ? <Count /> : null;
}
