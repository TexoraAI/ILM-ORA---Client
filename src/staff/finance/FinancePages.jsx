"use client";
// Finance pages. Read only on purpose: rows do not open the lead drawer, which can add notes and send emails.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { COL, P, PI, SETTINGS, dueAmount, fmtDate, listAudit, listLeads } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import JobBox from "../shared/JobBox";
import WhoAmI from "../shared/WhoAmI";
import s from "../leads/leads.module.css";

const SIZE = 25;
const won = (l) => l.stage === "Won";
const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;
const paidAmount = (l) => (l.paidAmount == null ? "-" : rupees(l.paidAmount));

const column = (key, label, render, extra) => ({ key, label, render, ...extra });
const company = column("company", "Company", (l) => COL.Company(l), { primary: true });

// load(actor) returns the data; pick(data) returns the leads this page lists.
function FinanceTable({ title, note, load, pick, columns, empty = "Nothing here yet." }) {
  const actor = useActor();
  const [q, setQ] = useState("");
  const [prod, setProd] = useState("");
  const [page, setPage] = useState(0);
  const { data, loading, error } = useData(() => load(actor), [actor.team, actor.name]);

  const rows = (data ? pick(data) : []).filter((l) => l.co.toLowerCase().includes(q.toLowerCase()) && (!prod || l.prod === prod));
  const pages = Math.max(1, Math.ceil(rows.length / SIZE));
  const at = Math.min(page, pages - 1);

  return (
    <div className={s.page}>
      <header className={s.header}><div className={s.headerText}>
        <h1 className={s.title}>{title}</h1>
        <p className={s.subtitle}>{PI[title]}</p>
      </div></header>
      {note ? <p className={s.muted}>{note}</p> : null}
      <div className={s.filters}>
        <input className={s.input} placeholder="Search company" aria-label="Search company" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        <select className={s.select} aria-label="Product" value={prod} onChange={(e) => { setProd(e.target.value); setPage(0); }}>
          <option value="">All teams</option>
          {P.map((x) => <option key={x}>{x}</option>)}
        </select>
      </div>
      {error ? <p className={s.errorBox} role="alert">{error}</p>
        : loading ? <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>
          : <ResponsiveTable columns={columns(data)} rows={rows.slice(at * SIZE, (at + 1) * SIZE)} empty={empty} />}
      <div className={s.pager}>
        <button type="button" className={s.btnGhost} disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>
        <span className={s.pagerText}>Page {at + 1} of {pages}, {rows.length} records</span>
        <button type="button" className={s.btnGhost} disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
      </div>
    </div>
  );
}

export function WonDeals() {
  return (
    <div className={s.page}>
      <WhoAmI />
      <JobBox />
      <FinanceTable
        title="Won deals"
        load={(actor) => listLeads(actor)}
        pick={(leads) => leads.filter(won)}
        columns={() => [
          company,
          column("interest", "Interest", (l) => COL.Interest(l)),
          column("stage", "Stage", (l) => COL.Stage(l)),
          column("paid", "Paid", paidAmount, { numeric: true }),
          column("paidAt", "Paid on", (l) => fmtDate(l.paidAt)),
        ]}
      />
    </div>
  );
}

// A lead paid in the app stores paidAmount: it is listed when that differs from the quote after discount.
// Sample won leads have no paid amount, so every seventh one is shown ₹5,000 short (sample figures).
const SHORT = 5000;
const hasPayment = (l) => l.paidAmount != null;
const paidFor = (l) => (hasPayment(l) ? l.paidAmount : dueAmount(l) - SHORT);
function mismatches(leads) {
  const real = leads.filter((l) => won(l) && hasPayment(l) && l.paidAmount !== dueAmount(l));
  const sample = leads.filter((l) => won(l) && !hasPayment(l)).sort((a, b) => a.id - b.id).filter((l, i) => i % 7 === 6);
  return [...real, ...sample];
}
const signed = (n) => (n < 0 ? `-${rupees(-n)}` : `+${rupees(n)}`);

export function Mismatches() {
  return (
    <FinanceTable
      title="Mismatches"
      note="Payments recorded in the app are real. Won leads with no recorded payment show sample figures."
      load={(actor) => listLeads(actor)}
      pick={mismatches}
      columns={() => [
        company,
        column("quote", "Quote", (l) => rupees(dueAmount(l)), { numeric: true }),
        column("paid", "Paid", (l) => rupees(paidFor(l)), { numeric: true }),
        column("difference", "Difference", (l) => signed(paidFor(l) - dueAmount(l)), { numeric: true }),
        column("paidAt", "Paid on", (l) => fmtDate(l.paidAt)),
      ]}
    />
  );
}

// The lead stores who approved it. Sample leads and older saved data have none: for those the activity log
// (approver's role, matched by company and percent) is the fallback.
function approverOf(lead, audit) {
  if (lead.approvedBy) return lead.approvedBy;
  const limit = SETTINGS.discount.executive;
  if (lead.off <= limit) return `Not needed (up to ${limit}%)`;
  const entry = audit.find((a) => a.what === `Approved ${lead.off}% discount for ${lead.co}`);
  return entry ? entry.who : "Not recorded";
}

export function Discounts() {
  return (
    <FinanceTable
      title="Discounts"
      load={(actor) => Promise.all([listLeads(actor), listAudit()])}
      pick={([leads]) => leads.filter((l) => won(l) && l.off)}
      empty="No discounts on won deals yet."
      columns={([, audit]) => [
        company,
        column("discount", "Discount", (l) => COL.Discount(l), { numeric: true }),
        column("owner", "Owner", (l) => COL.Owner(l)),
        column("approver", "Approved by", (l) => approverOf(l, audit)),
      ]}
    />
  );
}
