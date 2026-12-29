"use client";
// Super admin: every lead, newest first. View only. Filters and page live in the URL.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "@/lib/routerCompat";
import shared from "../leads/leads.module.css";
import { STAGE_ORDER, SOURCE_ORDER, INTEREST_ORDER, stageLabel, sourceLabel, interestLabel } from "../leads/leadConstants";
import { listAllLeads, getSummary, errorText, when, StageBadge } from "./common";

const KEYS = ["stage", "ownerId", "source", "interest", "unassigned", "newToday"];

export default function AllLeadsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams ? searchParams.toString() : "";
  const params = new URLSearchParams(query);
  const page = Math.max(0, parseInt(params.get("page"), 10) || 0);
  const filtered = KEYS.some((key) => params.get(key));

  const [list, setList] = useState({ loading: true });
  const [summary, setSummary] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setSummary({ loading: true });
    getSummary().then(
      (data) => live && setSummary({ data }),
      (error) => live && setSummary({ error }),
    );
    return () => { live = false; };
  }, [attempt]);

  useEffect(() => {
    let live = true; // ignores a slow answer for filters that are no longer selected
    setList({ loading: true });
    const current = new URLSearchParams(query);
    const request = { page, size: 20 };
    KEYS.forEach((key) => current.get(key) && (request[key] = current.get(key)));
    listAllLeads(request).then(
      (data) => live && setList({ data }),
      (error) => live && setList({ error }),
    );
    return () => { live = false; };
  }, [query, page, attempt]);

  const apply = useCallback((changes) => {
    const next = new URLSearchParams(query);
    next.delete("page");
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, String(value)) : next.delete(key)));
    setSearchParams(next);
  }, [query, setSearchParams]);

  const info = summary.data;
  const select = (key, label, options, disabled) => (
    <select className={shared.select} aria-label={label} value={params.get(key) || ""} disabled={disabled}
      onChange={(e) => apply({ [key]: e.target.value })}>
      <option value="">{label}: all</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );
  const toggle = (key, label, count, extra) => (
    <label className={shared.toggle}>
      <input type="checkbox" checked={params.get(key) === "true"}
        onChange={(e) => apply({ [key]: e.target.checked && "true", ...(e.target.checked ? extra : {}) })} />
      {label} ({summary.loading ? "…" : count ?? "not available"})
    </label>
  );

  const rows = list.data?.content || [];
  const totalPages = list.data?.totalPages || 0;

  return (
    <div className={shared.page}>
      <div className={shared.header}>
        <div className={shared.headerText}>
          <h1 className={shared.title}>Leads</h1>
          <p className={shared.subtitle}>All leads, newest first. View only.</p>
        </div>
      </div>

      <div className={shared.filters}>
        {select("stage", "Stage", (info?.stages || STAGE_ORDER).map((v) => [v, stageLabel(v)]))}
        {select("ownerId", "Owner", (info?.owners || []).map((o) => [o.id, o.name || `User ${o.id}`]), !info || params.get("unassigned") === "true")}
        {select("source", "Source", (info?.sources || SOURCE_ORDER).map((v) => [v, sourceLabel(v)]))}
        {select("interest", "Interest", (info?.interests || INTEREST_ORDER).map((v) => [v, interestLabel(v)]))}
        {toggle("unassigned", "Unassigned", info?.unassignedCount, { ownerId: "" })}
        {toggle("newToday", "New today", info?.newTodayCount)}
        {filtered ? <button type="button" className={shared.btnGhost} onClick={() => setSearchParams(new URLSearchParams())}>Clear filters</button> : null}
      </div>
      <p className={shared.muted}>The two counts cover all leads, not only the filtered ones.</p>
      {summary.error ? <p className={shared.errorText} role="alert">The counts and owner list did not load. {errorText(summary.error)}</p> : null}

      {list.loading ? <p className={shared.emptyBox} role="status">Loading leads…</p> : null}
      {list.error ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>The leads did not load. {errorText(list.error)}</p>
          <button type="button" className={shared.btnGhost} onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      ) : null}
      {list.data && !rows.length ? (
        <p className={shared.emptyBox}>
          {page > 0 ? "There are no leads on this page." : filtered ? "No leads match these filters." : "There are no leads yet."}
        </p>
      ) : null}
      {rows.length ? (
        <div className={shared.tableWrap}>
          <table className={shared.table}>
            <thead><tr>{["Name", "Company", "Source", "Interest", "Stage", "Owner", "Created"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((lead) => (
                <tr key={lead.id}>
                  <td><Link className={shared.companyLink} href={`/staff/sales/all-leads/${lead.id}`}>{lead.name || "No contact name"}</Link></td>
                  <td>{lead.company || "-"}</td>
                  <td>{sourceLabel(lead.source)}</td>
                  <td>{interestLabel(lead.interest) || "-"}</td>
                  <td><StageBadge stage={lead.stage} /></td>
                  <td>{lead.ownerName || (lead.ownerId ? `User ${lead.ownerId}` : <span className={shared.unassigned}>Unassigned</span>)}</td>
                  <td className={shared.cellDate}>{when(lead.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {list.data && (totalPages > 1 || page > 0) ? (
        <div className={shared.pager}>
          <button type="button" className={shared.btnGhost} disabled={page === 0} onClick={() => apply({ page: page - 1 })}>Previous</button>
          <span className={shared.pagerText}>Page {page + 1} of {Math.max(totalPages, 1)} ({list.data.totalElements} leads)</span>
          <button type="button" className={shared.btnGhost} disabled={page + 1 >= totalPages} onClick={() => apply({ page: page + 1 })}>Next</button>
        </div>
      ) : null}
    </div>
  );
}
