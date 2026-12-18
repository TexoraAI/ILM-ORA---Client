"use client";
// Closed leads with the reason, and Reopen (demo "Trash"). Sits above the existing course trash.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Panel } from "@/design-system";
import { PI, areaRead, reopen } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import s from "../leads/leads.module.css";

const SIZE = 25;

export default function LostLeads() {
  const actor = useActor();
  const [page, setPage] = useState(0);
  const [note, setNote] = useState("");
  const { data, loading, error } = useData(() => areaRead("sales", "lostLeads"), []);
  const rows = data || [];
  const pages = Math.max(1, Math.ceil(rows.length / SIZE));
  const at = Math.min(page, pages - 1);

  const run = async (l) => {
    const r = await reopen(actor, l.id);
    setNote(r.ok ? `${l.co} reopened. Owner: ${l.owner}.` : r.message);
  };

  return (
    <Panel title="Lost leads">
      <p className={s.muted}>{PI.Trash}</p>
      {error || note ? <p className={s.notice} role="status">{error || note}</p> : null}
      <ResponsiveTable rows={rows.slice(at * SIZE, (at + 1) * SIZE)} empty={loading ? "Loading…" : "No lost leads."} columns={[
        { key: "co", label: "Company", primary: true },
        { key: "interest", label: "Interest" },
        { key: "why", label: "Reason" },
        { key: "owner", label: "Last owner" },
        { key: "act", label: "Action", render: (l) => <button type="button" className={s.btnGhost} onClick={() => run(l)}>Reopen</button> },
      ]} />
      {pages > 1 ? (
        <div className={s.pager}>
          <button type="button" className={s.btnGhost} disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>
          <span className={s.pagerText}>Page {at + 1} of {pages}, {rows.length} records</span>
          <button type="button" className={s.btnGhost} disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
        </div>
      ) : null}
    </Panel>
  );
}
