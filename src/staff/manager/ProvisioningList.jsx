"use client";

// Provisioning jobs (managers). Filters live in the URL: status, page, size. The list answer has NO total count
// ({ items, page, size }), so "Next" is offered while a page comes back full. Details and the retry action are in
// ProvisioningDetail (a dialog), so there is no separate [id] route.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSearchParams } from "@/lib/routerCompat";
import { useStaff } from "@/staff/StaffContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { formatWhen } from "@/staff/work/workConstants";
import { listProvisioning } from "./managerApi";
import ProvisioningDetail, { JOB_STATUS, jobBadge, kindLabel } from "./ProvisioningDetail";
import styles from "./manager.module.css";

const STATUSES = ["PENDING", "RUNNING", "DONE", "FAILED", "NEEDS_REVIEW"];
const SIZES = [20, 50, 100]; // the server caps size at 100
const DEFAULT_SIZE = 20;
const SKELETON_ROWS = 6;
const ERROR_PREVIEW = 80;

function readFilters(params) {
  const statusRaw = (params.get("status") || "").toUpperCase();
  const sizeRaw = Number.parseInt(params.get("size") || "", 10);
  const pageRaw = Number.parseInt(params.get("page") || "0", 10);
  return {
    status: STATUSES.includes(statusRaw) ? statusRaw : "",
    size: SIZES.includes(sizeRaw) ? sizeRaw : DEFAULT_SIZE,
    page: Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 0,
  };
}

function shorten(text) {
  const t = String(text || "");
  return t.length > ERROR_PREVIEW ? `${t.slice(0, ERROR_PREVIEW)}…` : t;
}

export default function ProvisioningList() {
  const { can } = useStaff();
  const canOpenLead = can("leads:view");
  const [searchParams, setSearchParams] = useSearchParams();

  const spKey = searchParams ? searchParams.toString() : "";
  const filters = useMemo(() => readFilters(new URLSearchParams(spKey)), [spKey]);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  // the shim creates a new setter every render, so it is kept in a ref
  const spKeyRef = useRef(spKey);
  spKeyRef.current = spKey;
  const setParamsRef = useRef(setSearchParams);
  setParamsRef.current = setSearchParams;

  const apply = useCallback((changes) => {
    const next = new URLSearchParams(spKeyRef.current);
    Object.keys(changes).forEach((key) => {
      const value = changes[key];
      const empty = value === undefined || value === null || value === "" || value === false;
      if (empty || (key === "page" && !(Number(value) > 0)) || (key === "size" && Number(value) === DEFAULT_SIZE)) next.delete(key);
      else next.set(key, String(value));
    });
    if (!Object.prototype.hasOwnProperty.call(changes, "page")) next.delete("page");
    if (next.toString() === spKeyRef.current) return;
    setParamsRef.current(next);
  }, []);

  const [data, setData] = useState(null); // { items, page, size }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async (f, { silent = false } = {}) => {
    const id = ++requestRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const raw = await listProvisioning({ status: f.status, page: f.page, size: f.size });
      if (id !== requestRef.current) return;
      if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) throw new Error("Unexpected provisioning response");
      setData(raw);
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
      requestRef.current += 1; // filters changed or the screen closed: an answer still on the way is ignored
    };
  }, [load, filters]);

  const reload = useCallback(() => load(filtersRef.current, { silent: true }), [load]);

  const [detailId, setDetailId] = useState(null);

  const rows = data ? data.items : [];
  const hasPrev = filters.page > 0;
  const hasNext = data ? data.items.length >= filters.size : false;
  const filtersActive = Boolean(filters.status);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Provisioning</h1>
          <p className={styles.subtitle}>Organization setup jobs started from won deals and trials. Newest first.</p>
        </div>
      </div>

      <div className={styles.tabs} role="group" aria-label="Job status">
        <button
          type="button"
          className={`${styles.tab} ${filters.status === "" ? styles.tabActive : ""}`}
          aria-pressed={filters.status === ""}
          onClick={() => apply({ status: "" })}
        >
          All
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className={`${styles.tab} ${filters.status === s ? styles.tabActive : ""}`}
            aria-pressed={filters.status === s}
            onClick={() => apply({ status: s.toLowerCase() })}
          >
            {JOB_STATUS[s].label}
          </button>
        ))}
      </div>

      <div className={styles.filters}>
        <div className={styles.fieldInline}>
          <label htmlFor="prov-size" className={styles.label}>
            Rows per page
          </label>
          <select id="prov-size" className={styles.select} value={filters.size} onChange={(e) => apply({ size: e.target.value })}>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load(filters)}>
            Retry
          </button>
        </div>
      ) : loading && !data ? (
        <div className={styles.skelWrap} aria-hidden="true">
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <div key={i} className={styles.skelRow}>
              <div className={styles.skelLine} style={{ width: "26%" }} />
              <div className={styles.skelLine} style={{ width: "14%" }} />
              <div className={styles.skelLine} style={{ width: "14%" }} />
              <div className={styles.skelLine} style={{ width: "18%" }} />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyTitle}>{hasPrev ? "No more jobs" : "No provisioning jobs"}</p>
          {hasPrev ? (
            <button type="button" className={styles.btnGhost} onClick={() => apply({ page: filters.page - 1 })}>
              Previous page
            </button>
          ) : filtersActive ? (
            <button type="button" className={styles.btnGhost} onClick={() => apply({ status: "" })}>
              Clear filter
            </button>
          ) : (
            <p className={styles.muted}>Jobs appear here after a trial is started or a deal is paid.</p>
          )}
        </div>
      ) : (
        <>
          <section className={`${styles.tableWrap} ${styles.stack} ${loading ? styles.refreshing : ""}`} aria-busy={loading}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Type</th>
                  <th scope="col">Plan</th>
                  <th scope="col" className={styles.numHead}>
                    Seats
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col" className={styles.numHead}>
                    Attempts
                  </th>
                  <th scope="col">Problem</th>
                  <th scope="col">Created</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((job) => (
                  <tr key={job.jobId}>
                    <td data-label="Company" className={styles.cellMain}>
                      {job.leadId && canOpenLead ? (
                        <Link href={`/staff/leads/${encodeURIComponent(String(job.leadId))}`} className={styles.rowLink}>
                          {job.companyName || "Open lead"}
                        </Link>
                      ) : (
                        <span className={styles.cellName}>{job.companyName || "-"}</span>
                      )}
                    </td>
                    <td data-label="Type">{kindLabel(job.kind)}</td>
                    <td data-label="Plan">{job.planCode || "-"}</td>
                    <td data-label="Seats" className={styles.numCell}>
                      {job.seats ?? "-"}
                    </td>
                    <td data-label="Status">{jobBadge(JOB_STATUS, job.status)}</td>
                    <td data-label="Attempts" className={styles.numCell}>
                      {job.attempts ?? 0}
                    </td>
                    <td data-label="Problem" className={styles.errCell}>
                      {job.lastError ? shorten(job.lastError) : <span className={styles.unassigned}>None</span>}
                    </td>
                    <td data-label="Created" className={styles.cellDate}>
                      {formatWhen(job.createdAt)}
                    </td>
                    <td data-label="Actions">
                      <button type="button" className={styles.linkBtn} onClick={() => setDetailId(job.jobId)}>
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {hasPrev || hasNext ? (
            <div className={styles.pager}>
              <button type="button" className={styles.btnGhost} disabled={!hasPrev || loading} onClick={() => apply({ page: filters.page - 1 })}>
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </button>
              <span className={styles.pagerText}>Page {filters.page + 1}</span>
              <button type="button" className={styles.btnGhost} disabled={!hasNext || loading} onClick={() => apply({ page: filters.page + 1 })}>
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </>
      )}

      {detailId ? <ProvisioningDetail jobId={detailId} canOpenLead={canOpenLead} onClose={() => setDetailId(null)} onChanged={reload} /> : null}
    </div>
  );
}
