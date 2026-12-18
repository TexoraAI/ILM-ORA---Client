"use client";

// Alerts screen: the caller's own alerts, newest first, with an "Unread only" toggle (URL: ?unread=1&page=N),
// paging and "Mark all as read". Clicking an alert marks it read and then opens its lead (alert.leadId). An alert
// without a lead is only marked read. Unread alerts are bold. A request counter ignores stale answers.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ChevronRight as Go, X } from "lucide-react";
import { useNavigate, useSearchParams } from "@/lib/routerCompat";
import { getApiErrorMessage } from "@/services/apiClient";
import { useStaff } from "@/staff/StaffContext";
import { useCrmFlags } from "@/staff/data/crmFlags";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { listAlerts, markAlertRead, markAllAlertsRead } from "./alertsApi";
import { alertKindLabel, alertKindTone, formatWhen, normalizePage } from "./workConstants";
import shared from "@/staff/leads/leads.module.css";
import styles from "./work.module.css";

const PAGE_SIZE = 20;
const SKELETON_ROWS = 6;
const NOTICE_MS = 6000;

function readFilters(params) {
  const pageNumber = Number.parseInt(params.get("page") || "0", 10);
  return {
    unread: params.get("unread") === "1",
    page: Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 0,
  };
}

function AlertsSkeleton() {
  return (
    <div className={shared.skelWrap} aria-hidden="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <div key={i} className={shared.skelRow}>
          <div className={shared.skelLine} style={{ width: "14%" }} />
          <div className={shared.skelLine} style={{ width: "56%" }} />
          <div className={shared.skelLine} style={{ width: "14%" }} />
        </div>
      ))}
    </div>
  );
}

function AlertBody({ alert }) {
  const unread = !alert.readAt;
  return (
    <>
      <span className={`${styles.alertDot} ${unread ? styles.alertDotOn : ""}`} aria-hidden="true" />
      <span className={styles.alertMain}>
        <span className={styles.alertTop}>
          <span className={`${shared.badge} ${shared[`tone_${alertKindTone(alert.kind)}`] || ""}`}>
            {alertKindLabel(alert.kind)}
          </span>
          {unread ? <span className={styles.alertNew}>Unread</span> : null}
          <span className={styles.alertTime}>{formatWhen(alert.createdAt)}</span>
        </span>
        <span className={unread ? styles.alertMessageUnread : styles.alertMessage}>{alert.message || "-"}</span>
      </span>
    </>
  );
}

export default function AlertsList() {
  const navigate = useNavigate();
  const { can, roleCodes } = useStaff();
  // A trainer reviewer has no leads:view, so an alert's lead opens the teaching request instead.
  const leadHref = (id) =>
    can("leads:view") || !can("trainer_applications:view")
      ? `/staff/leads/${encodeURIComponent(String(id))}`
      : `/staff/teaching-requests/${encodeURIComponent(String(id))}`;
  const [searchParams, setSearchParams] = useSearchParams();

  const spKey = searchParams ? searchParams.toString() : "";
  const filters = useMemo(() => readFilters(new URLSearchParams(spKey)), [spKey]);
  // Alerts with no lead that have their own screen. Only while that screen is switched on.
  const flags = useCrmFlags();
  // Manager task alerts always open "My tasks", even if one carries a lead.
  const taskHref = (kind) => {
    if (!flags.managerTasks || !String(kind).startsWith("MANAGER_TASK_")) return "";
    return roleCodes.includes("SALES_EXECUTIVE") ? "/staff/tasks" : "/staff/tasks/mine";
  };
  const pageHref = (kind) => {
    const manager = can("issues:manage");
    const issues = manager ? "/staff/service/issues" : "/staff/service/my-issues";
    if (kind === "ISSUE_NO_AGENT" && flags.issues && manager) return `${issues}?unassigned=1`;
    if (kind === "ISSUE_OVERDUE" && flags.issues) return `${issues}?tab=late`;
    if (kind === "CUSTOMER_ENQUIRY" && flags.enquiries) return "/staff/service/enquiries";
    if (kind === "RENEWAL_DUE" && flags.issues) return manager ? "/staff/service/customers" : "/staff/service/my-customers";
    if (kind === "ONBOARDING_NO_AGENT" && flags.onboarding && can("onboarding:manage")) return "/staff/onboarding/customers";
    return "";
  };

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const spKeyRef = useRef(spKey);
  spKeyRef.current = spKey;
  const setParamsRef = useRef(setSearchParams);
  setParamsRef.current = setSearchParams;

  const apply = useCallback((changes) => {
    const next = new URLSearchParams(spKeyRef.current);
    Object.keys(changes).forEach((key) => {
      const value = changes[key];
      const empty = value === undefined || value === null || value === "" || value === false;
      if (empty || (key === "page" && !(Number(value) > 0))) next.delete(key);
      else next.set(key, String(value));
    });
    if (!Object.prototype.hasOwnProperty.call(changes, "page")) next.delete("page");
    if (next.toString() === spKeyRef.current) return;
    setParamsRef.current(next);
  }, []);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async (f, { silent = false } = {}) => {
    const id = ++requestRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const raw = await listAlerts({ unread: f.unread ? true : undefined, page: f.page, size: PAGE_SIZE });
      if (id !== requestRef.current) return;
      setData(normalizePage(raw, "alerts"));
    } catch (err) {
      if (id !== requestRef.current) return;
      setData(null);
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filters);
    return () => {
      requestRef.current += 1;
    };
  }, [load, filters]);

  // An empty page after the last row left it (for example after "Mark all as read" with "Unread only"): step back.
  useEffect(() => {
    if (!data || loading) return;
    if (data.content.length === 0 && data.page > 0) apply({ page: Math.max(data.totalPages - 1, 0) });
  }, [data, loading, apply]);

  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const openAlert = async (alert) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setActionError("");
    try {
      if (!alert.readAt) await markAlertRead(alert.id);
      if (!mountedRef.current) return;
      if (taskHref(alert.kind)) {
        navigate(taskHref(alert.kind));
      } else if (alert.leadId) {
        navigate(leadHref(alert.leadId));
      } else if (pageHref(alert.kind)) {
        navigate(pageHref(alert.kind));
      } else {
        load(filtersRef.current, { silent: true });
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  const readAll = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setActionError("");
    try {
      const res = await markAllAlertsRead();
      if (!mountedRef.current) return;
      const n = res && Number.isFinite(Number(res.updated)) ? Number(res.updated) : null;
      setNotice(n === 0 ? "There were no unread alerts." : "All alerts are marked as read.");
      load(filtersRef.current, { silent: true });
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  };

  const rows = data ? data.content : [];
  const currentPage = data ? data.page : filters.page;
  const totalPages = data ? Math.max(data.totalPages, 1) : 1;
  const hasPrev = currentPage > 0;
  const hasNext = data ? currentPage + 1 < data.totalPages : false;
  const countText =
    data && !loading && !error
      ? `${data.totalElements} ${filters.unread ? "unread " : ""}${data.totalElements === 1 ? "alert" : "alerts"}`
      : "";

  return (
    <div className={shared.page}>
      <div className={shared.header}>
        <div className={shared.headerText}>
          <h1 className={shared.title}>Alerts</h1>
          {countText ? <p className={shared.subtitle}>{countText}</p> : null}
        </div>
        <button type="button" className={shared.btnGhost} onClick={readAll} disabled={busy || loading || rows.length === 0}>
          <Check size={16} aria-hidden="true" />
          Mark all as read
        </button>
      </div>

      {notice ? (
        <div className={shared.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={shared.noticeText}>{notice}</span>
          <button type="button" className={shared.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {actionError ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{actionError}</p>
          <button type="button" className={shared.btnGhost} onClick={() => setActionError("")}>
            Dismiss
          </button>
        </div>
      ) : null}

      <div className={shared.filters}>
        <label className={shared.toggle}>
          <input type="checkbox" checked={filters.unread} onChange={(e) => apply({ unread: e.target.checked ? "1" : "" })} />
          <span>Unread only</span>
        </label>
      </div>

      {error ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{error}</p>
          <button type="button" className={shared.btnGhost} onClick={() => load(filters)}>
            Retry
          </button>
        </div>
      ) : loading && !data ? (
        <AlertsSkeleton />
      ) : rows.length === 0 ? (
        <div className={shared.emptyBox}>
          <p className={shared.emptyTitle}>{filters.unread ? "No unread alerts" : "No alerts"}</p>
        </div>
      ) : (
        <ul className={`${styles.alertList} ${loading ? styles.refreshing : ""}`} aria-busy={loading}>
          {rows.map((alert) => {
            const clickable = Boolean(alert.leadId || pageHref(alert.kind) || taskHref(alert.kind)) || !alert.readAt;
            return (
              <li key={alert.id} className={styles.alertItem}>
                {clickable ? (
                  <button
                    type="button"
                    className={`${styles.alertRow} ${alert.readAt ? "" : styles.alertRowUnread}`}
                    onClick={() => openAlert(alert)}
                    disabled={busy}
                    aria-label={taskHref(alert.kind) ? `Open My tasks. ${alert.message || ""}` : alert.leadId ? `${can("leads:view") || !can("trainer_applications:view") ? "Open lead" : "Open teaching request"}. ${alert.message || ""}` : (pageHref(alert.kind) ? `Open. ${alert.message || ""}` : `Mark as read. ${alert.message || ""}`)}
                  >
                    <AlertBody alert={alert} />
                    {alert.leadId || pageHref(alert.kind) || taskHref(alert.kind) ? <Go size={16} className={styles.alertGo} aria-hidden="true" /> : null}
                  </button>
                ) : (
                  <div className={styles.alertRow}>
                    <AlertBody alert={alert} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && data && (rows.length > 0 || currentPage > 0) ? (
        <div className={shared.pager}>
          <button type="button" className={shared.btnGhost} onClick={() => apply({ page: currentPage - 1 })} disabled={!hasPrev}>
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span className={shared.pagerText}>
            Page {currentPage + 1} of {totalPages}
          </span>
          <button type="button" className={shared.btnGhost} onClick={() => apply({ page: currentPage + 1 })} disabled={!hasNext}>
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
