"use client";
// Small pieces shared by the onboarding, issue and enquiry screens that use the real API.
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import apiClient from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { useCrmFlags } from "../data/crmFlags";
import { STAFF_MOCK } from "../data/mockFlag";
import s from "../leads/leads.module.css";
import { plainWords } from "./plainWords";

export const PAGE_SIZE = 20;
export const errText = (err) => getServerMessage(err) || plainWords(getApiErrorMessage(err));
export const fmt = (iso) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

export const PRODUCT_LABELS = {
  LMS: "LMS", REQUEST_FOR_TEACHING: "Request for Teaching", CUSTOMIZE_TRAINING: "Customize Training",
  CORPORATE_TRAINING: "Corporate Training", WORKSPACE: "Workspace", CALENDRY: "Calendry", WORKSHOP: "Workshop", CUSTOM: "Custom",
};
export const productLabel = (code) => PRODUCT_LABELS[code] || code || "-";

// The real screen when the CRM switch is on; otherwise the children (today's screen).
export function Gate({ flag, real, children }) {
  const flags = useCrmFlags();
  if (STAFF_MOCK) return children;
  if (!flags.loaded) return <Skel />;
  return flags[flag] ? real : children;
}

// load() runs when deps change and on reload(). Stale answers are ignored.
export function useLoad(load, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: "", status: 0 });
  const seq = useRef(0);
  const run = useCallback(() => {
    const id = ++seq.current;
    setState((st) => ({ ...st, loading: true, error: "", status: 0 }));
    load().then(
      (data) => id === seq.current && setState({ data, loading: false, error: "", status: 0 }),
      (err) => id === seq.current && setState({ data: null, loading: false, error: errText(err), status: err?.response?.status || 0 }),
    );
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    run();
    return () => {
      seq.current += 1;
    };
  }, [run]);
  return { ...state, reload: run };
}

export function Head({ title, text }) {
  return (
    <header className={s.header}><div className={s.headerText}>
      <h1 className={s.title}>{title}</h1>
      {text ? <p className={s.subtitle}>{text}</p> : null}
    </div></header>
  );
}

export function Skel() {
  return <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>;
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className={s.errorBox} role="alert">
      <p className={s.errorText}>{message}</p>
      {onRetry ? <button type="button" className={s.btnGhost} onClick={onRetry}>Retry</button> : null}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className={s.tabs}>
      {tabs.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={value === key} className={`${s.tab} ${value === key ? s.tabActive : ""}`} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  );
}

// The list endpoints return a plain array, so "Next" is offered while a page is full.
export function Pager({ page, count, onPage }) {
  if (!page && count < PAGE_SIZE) return null;
  return (
    <div className={s.pager}>
      <button type="button" className={s.btnGhost} disabled={!page} onClick={() => onPage(page - 1)}>Previous</button>
      <span className={s.pagerText}>Page {page + 1}</span>
      <button type="button" className={s.btnGhost} disabled={count < PAGE_SIZE} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

// GET /auth/sales/team (Step 10b): the people a manager sees, with roles and products.
export const listTeam = () => apiClient.get("/auth/sales/team", { params: { page: 0, size: 100 } }).then((r) => r.data?.content || []);
export const teamByRole = (role) => listTeam().then((all) => all.filter((m) => (m.roles || []).includes(role)));

// Reassign control. product: only agents who have it (null: anyone). The server checks again.
export function Reassign({ role, product, current, busy, onReassign, note }) {
  const [agentId, setAgentId] = useState("");
  const { data, error } = useLoad(() => teamByRole(role), [role]);
  const agents = (data || []).filter((m) => m.userId !== current && (!product || (m.products || []).includes(product)));
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor="reassign-agent">{current ? "Move to another agent" : "Assign an agent"}</label>
      <div className={s.filters}>
        <select id="reassign-agent" className={s.select} value={agentId} onChange={(e) => setAgentId(e.target.value)} disabled={busy}>
          <option value="">Choose an agent</option>
          {agents.map((m) => <option key={m.userId} value={m.userId}>{m.name} ({m.openWork} open)</option>)}
        </select>
        <button type="button" className={s.btnGhost} disabled={busy || !agentId} onClick={() => onReassign(Number(agentId))}>
          {current ? "Reassign" : "Assign"}
        </button>
      </div>
      {error ? <span className={s.fieldError}>{error}</span> : null}
      {data && !agents.length ? <span className={s.subtitle}>No other agent with this product.</span> : null}
      {note ? <span className={s.subtitle}>{note}</span> : null}
    </div>
  );
}

export const statusOf = (err) => err?.response?.status || 0;

// One box for a failed load. 403: the menu may show a page the server refuses (roles can change), so say so plainly.
// 404 on a switch-controlled endpoint means the feature is off.
export function LoadError({ error, status, onRetry, offText }) {
  if (status === 403) {
    return (
      <div className={s.errorBox} role="alert">
        <p className={s.errorText}>You do not have access to this page. If you think this is a mistake, ask your manager or an administrator to check your role.</p>
      </div>
    );
  }
  if (status === 404 && offText) {
    return <div className={s.emptyBox} role="status"><p className={s.emptyTitle}>{offText}</p></div>;
  }
  return <ErrorBox message={error} onRetry={onRetry} />;
}

// Paise (integer) to rupees text. null or undefined: a dash.
export const rupeesFromPaise = (paise) =>
  paise === null || paise === undefined || Number.isNaN(Number(paise))
    ? "-"
    : `₹${(Number(paise) / 100).toLocaleString("en-IN", { minimumFractionDigits: Number(paise) % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;

// Server-paged list { content, page, size, totalElements, totalPages }: Previous / Next with a real total.
export function PagedPager({ data, onPage }) {
  if (!data || data.totalPages <= 1) return null;
  return (
    <div className={s.pager}>
      <button type="button" className={s.btnGhost} disabled={data.page <= 0} onClick={() => onPage(data.page - 1)}>Previous</button>
      <span className={s.pagerText}>Page {data.page + 1} of {data.totalPages} ({data.totalElements} in total)</span>
      <button type="button" className={s.btnGhost} disabled={data.page + 1 >= data.totalPages} onClick={() => onPage(data.page + 1)}>Next</button>
    </div>
  );
}
