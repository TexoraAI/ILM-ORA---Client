"use client";
// Super admin: the whole CRM team with their open work. View only.
import { useEffect, useState } from "react";
import Link from "next/link";
import s from "@/staff/leads/leads.module.css";
import { useLoad, LoadError, Skel, Head } from "@/staff/shared/apiUi";
import { formatRoleCode } from "@/staff/StaffContext";
import { productLabel } from "./staffAdminApi";
import { getSalesTeam } from "./staffDetailApi";

const NO_FILTERS = { q: "", role: "", product: "", status: "", page: 0 };
const STATUSES = { active: ["Active", "tone_green"], away: ["Away", "tone_amber"], blocked: ["Blocked", "tone_red"], removed: ["Removed", "tone_gray"] };
// One status per person, in the same order the server's status filter uses.
const statusKey = (u) => (u.removed ? "removed" : u.blocked ? "blocked" : u.away ? "away" : "active");
const HEADINGS = ["Name", "Email", "Roles", "Products", "Open leads", "Open work", "Status"];

export default function SalesTeamPage() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [choices, setChoices] = useState({ roles: [], products: [] });
  const { q, role, product, status, page } = filters;

  // Search waits until typing stops. A new search starts at page 1.
  useEffect(() => {
    const id = setTimeout(() => {
      const next = query.trim();
      setFilters((f) => (f.q === next ? f : { ...f, q: next, page: 0 }));
    }, 300);
    return () => clearTimeout(id);
  }, [query]);

  const { data, loading, error, status: errorStatus, reload } = useLoad(() => getSalesTeam(filters), [q, role, product, status, page]);

  // Kept from the last good answer, so the filter lists stay filled while loading or after an error.
  useEffect(() => {
    if (data) setChoices({ roles: data.roles || [], products: data.products || [] });
  }, [data]);

  const rows = data?.content || [];
  const pages = data?.totalPages || 0;
  const filtered = Boolean(q || role || product || status);
  const roleName = (code) => choices.roles.find((r) => r.code === code)?.name || formatRoleCode(code);
  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value, page: 0 }));
  const setPage = (next) => setFilters((f) => ({ ...f, page: next }));
  const clear = () => {
    setQuery("");
    setFilters(NO_FILTERS);
  };

  return (
    <div className={s.page}>
      <Head title="Sales team" text="Everyone who works in the CRM, with their open leads and open work. View only." />

      <div className={s.filters}>
        <div className={s.searchBox}>
          <input className={s.input} type="search" aria-label="Search by name or email" placeholder="Search by name or email" maxLength={100}
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className={s.select} aria-label="Role" value={role} onChange={(e) => setFilter("role", e.target.value)}>
          <option value="">All roles</option>
          {choices.roles.map((r) => <option key={r.code} value={r.code}>{r.name || formatRoleCode(r.code)}</option>)}
        </select>
        <select className={s.select} aria-label="Product" value={product} onChange={(e) => setFilter("product", e.target.value)}>
          <option value="">All products</option>
          {choices.products.map((code) => <option key={code} value={code}>{productLabel(code)}</option>)}
        </select>
        <select className={s.select} aria-label="Status" value={status} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUSES).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button type="button" className={s.btnGhost} disabled={!query && !filtered} onClick={clear}>Clear</button>
      </div>

      {loading ? (
        <div role="status"><span className={s.srOnly}>Loading the sales team</span><Skel /></div>
      ) : error ? (
        <LoadError status={errorStatus} error={`The sales team did not load. ${error}`} onRetry={reload} />
      ) : !rows.length ? (
        <p className={s.emptyBox} role="status">
          {page > 0 ? "There is no one on this page. Go back to the previous page."
            : filtered ? "No one matches. Try a different search or filter, or press Clear."
            : "There are no CRM staff yet."}
        </p>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr>{HEADINGS.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((u) => {
                const key = statusKey(u);
                const [label, tone] = STATUSES[key];
                return (
                  <tr key={u.id}>
                    <td className={s.cellCompany} data-label="Name"><Link className={s.companyLink} href={`/superadmin/staff/${u.id}?from=sales-team`}>{u.name || u.email}</Link></td>
                    <td data-label="Email">{u.email}</td>
                    <td data-label="Roles">{(u.roleCodes || []).map(roleName).join(", ") || "None"}</td>
                    <td data-label="Products">{(u.products || []).map(productLabel).join(", ") || "None"}</td>
                    <td data-label="Open leads">{u.openLeads ?? "-"}</td>
                    <td data-label="Open work">{u.openWork ?? "-"}</td>
                    <td data-label="Status">
                      <span>
                        <span className={`${s.badge} ${s[tone]}`}>{label}</span>
                        {key === "away" && u.awayReason ? <span className={s.subtitle}> {u.awayReason}</span> : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && (pages > 1 || page > 0) ? (
        <div className={s.pager}>
          <button type="button" className={s.btnGhost} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span className={s.pagerText}>Page {page + 1} of {Math.max(pages, 1)}</span>
          <button type="button" className={s.btnGhost} disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      ) : null}
    </div>
  );
}
