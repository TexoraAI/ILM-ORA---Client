"use client";
// The sales executive and sales manager list pages (demo PAGES: same columns).
import { useState } from "react";
import Link from "next/link";
import { SALES_VIEWS, SETTINGS, approve } from "../data/staffApi";
import { useActor } from "../shared/actor";
import ListPage from "../shared/ListPage";
import s from "../leads/leads.module.css";

export function Today() {
  return <ListPage title="Today" columns={["Company", "Contact", "Stage", "Late"]} filter={SALES_VIEWS.today} />;
}

// /staff/leads in sample mode.
export function Leads() {
  const mine = useActor().team === "sales";
  return (
    <>
      <Link href="/staff/sales/new-lead" className={s.companyLink}>New lead</Link>
      {mine
        ? <ListPage title="My leads" columns={["Company", "Contact", "Email", "Industry", "Interest", "Stage"]} stages />
        : <ListPage title="Leads" description="Every lead. Click one to see who handled it and all its emails." columns={["Company", "Interest", "Stage", "Owner", "Late"]} stages />}
    </>
  );
}

export function Quotes() {
  return <ListPage title="Quotes" columns={["Company", "Discount", "Stage"]} filter={SALES_VIEWS.quotes} />;
}

export function DemosBooked() {
  return <ListPage title="Demos booked" columns={["Company", "Interest", "Demo", "Stage"]} filter={SALES_VIEWS.demosBooked} />;
}

export function Alerts() {
  return <ListPage title="Alerts" columns={["Company", "Alert"]} filter={SALES_VIEWS.alerts} />;
}

export function Pipeline() {
  return <ListPage title="Pipeline" columns={["Company", "Interest", "Stage", "Owner", "Late"]} stages />;
}

export function Unassigned() {
  return <ListPage title="Unassigned" columns={["Company", "Contact", "Industry", "Interest", "Need"]} filter={SALES_VIEWS.unassigned} />;
}

export function Late() {
  return <ListPage title="Late" columns={["Company", "Stage", "Owner"]} filter={SALES_VIEWS.late} />;
}

export function Approvals() {
  const actor = useActor();
  const [notice, setNotice] = useState("");
  const run = async (e, l) => {
    e.stopPropagation(); // the row itself opens the drawer
    const r = await approve(actor, l.id);
    setNotice(r.ok ? `Approved ${l.off}% discount for ${l.co}. Quote sent.` : r.message);
  };
  const action = {
    key: "approve", label: "Decision",
    render: (l) => (actor.team === "super" || l.off <= SETTINGS.discount.manager
      ? <button type="button" className={s.btnPrimary} onClick={(e) => run(e, l)}>Approve</button>
      : <span className={s.muted}>Super admin approves</span>),
  };
  return <ListPage title="Approvals" columns={["Company", "Discount", "Owner"]} filter={SALES_VIEWS.approvals} extra={[action]} notice={notice} />;
}
