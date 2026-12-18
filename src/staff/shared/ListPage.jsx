"use client";
// <ListPage title="Late" columns={["Company","Stage","Owner"]} filter={(l) => l.late} />
// Optional: sort (compare function for the rows), extra (more table columns, e.g. a button), stages (stage tabs), notice (message above the list).
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { StatCard } from "@/design-system";
import { COL, P, PI, ST, listLeads } from "../data/staffApi";
import { useActor, useData } from "./actor";
import LeadDrawer from "./LeadDrawer";
import s from "../leads/leads.module.css";

const SIZE = 25;

export function leadColumns(names, onOpen) {
  return names.map((key, i) => ({
    key, label: key, primary: i === 0,
    render: (l) => (i === 0 ? <button type="button" className={s.companyLink} onClick={(e) => { e.stopPropagation(); onOpen(l); }}>{COL[key](l)}</button> : COL[key](l)),
  }));
}

export default function ListPage({ title, description = PI[title], columns, filter, stats = [], extra = [], stages = false, notice = "", sort, empty = "Nothing here yet." }) {
  const actor = useActor();
  const [q, setQ] = useState("");
  const [prod, setProd] = useState("");
  const [page, setPage] = useState(0);
  const [stage, setStage] = useState("");
  const [openId, setOpenId] = useState(null);
  const { data, loading, error } = useData(() => listLeads(actor), [actor.team, actor.name]);

  const matched = (data || []).filter((l) => (!filter || filter(l)) && l.co.toLowerCase().includes(q.toLowerCase()) && (!prod || l.prod === prod));
  const staged = stage ? matched.filter((l) => l.stage === stage) : matched;
  const rows = sort ? [...staged].sort(sort) : staged;
  const pages = Math.max(1, Math.ceil(rows.length / SIZE));
  const at = Math.min(page, pages - 1);
  const open = (l) => setOpenId(l.id);

  return (
    <LeadDrawer leadId={openId} onClose={() => setOpenId(null)}>
      <div className={s.page}>
        <header className={s.header}><div className={s.headerText}>
          <h1 className={s.title}>{title}</h1>
          <p className={s.subtitle}>{description}</p>
        </div></header>
        {stats.length ? <div className="stat-grid">{stats.map((stat, i) => <StatCard key={stat.label} stat={stat} index={i} loading={loading} />)}</div> : null}
        <div className={s.filters}>
          <input className={s.input} placeholder="Search company" aria-label="Search company" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
          <select className={s.select} aria-label="Product" value={prod} onChange={(e) => { setProd(e.target.value); setPage(0); }}>
            <option value="">All teams</option>
            {P.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        {stages ? <div className={s.tabs}>
          {ST.map((x) => <button type="button" key={x} aria-pressed={stage === x} className={`${s.tab} ${stage === x ? s.tabActive : ""}`} onClick={() => { setStage(stage === x ? "" : x); setPage(0); }}>{x} ({matched.filter((l) => l.stage === x).length})</button>)}
        </div> : null}
        {notice ? <p className={s.notice} role="status">{notice}</p> : null}
        {error ? <p className={s.errorBox} role="alert">{error}</p>
          : loading ? <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>
            : <ResponsiveTable columns={[...leadColumns(columns, open), ...extra]} rows={rows.slice(at * SIZE, (at + 1) * SIZE)} onRowClick={open} empty={empty} />}
        <div className={s.pager}>
          <button type="button" className={s.btnGhost} disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>
          <span className={s.pagerText}>Page {at + 1} of {pages}, {rows.length} records</span>
          <button type="button" className={s.btnGhost} disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
        </div>
      </div>
    </LeadDrawer>
  );
}
