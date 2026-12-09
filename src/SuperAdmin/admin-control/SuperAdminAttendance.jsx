"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import attendanceService from "../../services/attendanceService";
import {
  AlertTriangle,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Filter,
  Layers,
  Loader2,
  Percent,
  RotateCw,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";

/* =====================================================================
   NOTE
   - Visual style mirrors the Super Admin "Assessment System" page
     (lavender banner, neutral stat cards, white rounded cards, slate
     table headers, pill badges).
   - Tailwind utility classes only (static strings, nothing built
     dynamically, so nothing gets purged in production).
   - Business logic is unchanged: same service calls and parameters,
     same filter options, same expand-a-batch behaviour, same Excel
     download flow.
   - Hardening: filter validation, error + retry states, stale-request
     guards, safe number / key handling, accessible expandable rows.
===================================================================== */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_DETAIL = { trainerAttendance: [], studentAttendance: {} };

const FILTER_OPTIONS = [
  ["TODAY", "Today"],
  ["YESTERDAY", "Yesterday"],
  ["LAST_7_DAYS", "Last 7 Days"],
  ["LAST_14_DAYS", "Last 14 Days"],
  ["LAST_30_DAYS", "Last 30 Days"],
  ["THIS_WEEK", "This Week"],
  ["THIS_MONTH", "This Month"],
  ["CUSTOM", "Custom Range"],
];

const NEUTRAL_TILE = {
  tile: "bg-slate-100 dark:bg-slate-800",
  icon: "text-slate-900 dark:text-white",
  hint: "text-slate-500 dark:text-slate-400",
};

const CARD =
  "rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900";
const FIELD =
  "sa-input w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-transparent focus:ring-2 focus:ring-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200";
const LABEL =
  "mb-1.5 block text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400";
const TH = "px-4 py-3 font-normal";
const THEAD =
  "bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400";

/* ------------------------------ helpers ------------------------------ */

const txt = (v) => (v === null || v === undefined ? "" : String(v));
const orDash = (v) => (txt(v).trim() === "" ? "—" : txt(v));
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

function plural(n, one, many) {
  return n === 1 ? one : many;
}

function validateFilters(f) {
  const e = {};
  if (f.filterType === "CUSTOM") {
    if (!f.startDate) e.startDate = "Start date is required.";
    if (!f.endDate) e.endDate = "End date is required.";
    if (f.startDate && f.endDate && f.startDate > f.endDate)
      e.endDate = "End date can't be before start date.";
  }
  const b = f.batchId.trim();
  if (b && !/^[1-9]\d*$/.test(b))
    e.batchId = "Enter a valid batch ID (whole number).";
  const te = f.trainerEmail.trim();
  if (te && !EMAIL_RE.test(te)) e.trainerEmail = "Enter a valid email address.";
  const se = f.studentEmail.trim();
  if (se && !EMAIL_RE.test(se)) e.studentEmail = "Enter a valid email address.";
  return e;
}

/* --------------------------- small pieces --------------------------- */

function PageHeader({ title, subtitle }) {
  return (
    <div className="mb-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-4 dark:border-slate-700 dark:from-slate-800 dark:to-slate-800 sm:mb-5 sm:px-6 sm:py-5">
      <h1 className="break-words text-xl font-normal text-slate-800 dark:text-white sm:text-2xl">
        {title}
      </h1>
      <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        {subtitle}
      </p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint }) {
  const t = NEUTRAL_TILE;
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${t.tile}`}
      >
        <Icon
          className={`h-[18px] w-[18px] ${t.icon}`}
          strokeWidth={2}
          aria-hidden="true"
        />
      </div>
      <div className="min-w-0">
        <p className="text-xl font-normal leading-tight text-slate-800 dark:text-white">
          {value}
        </p>
        <p className="truncate text-[13px] leading-tight text-slate-500 dark:text-slate-400">
          {label}
        </p>
        {hint ? (
          <p className={`mt-0.5 truncate text-xs ${t.hint}`}>{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

function SectionHead({ icon: Icon, title, right }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-700 sm:px-5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
        <Icon
          className="h-4 w-4 text-slate-900 dark:text-white"
          aria-hidden="true"
        />
      </div>
      <h2 className="text-sm font-normal text-slate-800 dark:text-white">
        {title}
      </h2>
      {right ? <div className="ml-auto">{right}</div> : null}
    </div>
  );
}

function StatusBadge({ status }) {
  const s = txt(status).toUpperCase();
  const cls =
    s === "PRESENT"
      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
      : s === "ABSENT"
        ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
        : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300";
  const dot =
    s === "PRESENT"
      ? "bg-emerald-500"
      : s === "ABSENT"
        ? "bg-rose-500"
        : "bg-amber-500";
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-normal ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {orDash(status)}
    </span>
  );
}

function Pill({ children, tone = "slate" }) {
  const cls =
    tone === "sky"
      ? "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300"
      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-normal ${cls}`}
    >
      {children}
    </span>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
      {message}
    </p>
  );
}

function InlineLoading({ label }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500 dark:text-slate-400"
    >
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {label}
    </div>
  );
}

function EmptyLine({ children }) {
  return (
    <p className="text-sm text-slate-400 dark:text-slate-500">{children}</p>
  );
}

/* ------------------------------- page -------------------------------- */

export default function SuperAdminAttendance() {
  const [overview, setOverview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [expandedBatchId, setExpandedBatchId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const detailReq = useRef(0); // guards against stale responses

  // ─── Reports & Analytics state (superadmin/history + superadmin/download) ───
  const [filterType, setFilterType] = useState("LAST_7_DAYS");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [filterBatchId, setFilterBatchId] = useState("");
  const [filterTrainerEmail, setFilterTrainerEmail] = useState("");
  const [filterStudentEmail, setFilterStudentEmail] = useState("");
  const [reportType, setReportType] = useState("STUDENT"); // STUDENT | SESSION — download only
  const [filterErrors, setFilterErrors] = useState({});
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const customInvalid =
    filterType === "CUSTOM" && (!startDate || !endDate || startDate > endDate);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    Promise.resolve()
      .then(() => attendanceService.getSuperAdminAttendanceOverview())
      .then((r) => {
        if (alive) setOverview(Array.isArray(r?.data) ? r.data : []);
      })
      .catch(() => {
        if (alive) setError("Failed to load attendance overview.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const loadDetail = useCallback(
    (batchId) => {
      const reqId = ++detailReq.current;
      if (customInvalid) {
        setDetail(null);
        setDetailError(false);
        setDetailLoading(false);
        return;
      }
      setDetailLoading(true);
      setDetailError(false);
      Promise.resolve()
        .then(() =>
          attendanceService.getSuperAdminBatchAttendance(batchId, {
            filterType,
            startDate: filterType === "CUSTOM" ? startDate : undefined,
            endDate: filterType === "CUSTOM" ? endDate : undefined,
          }),
        )
        .then((r) => {
          if (reqId === detailReq.current) setDetail(r?.data ?? EMPTY_DETAIL);
        })
        .catch(() => {
          if (reqId !== detailReq.current) return;
          setDetail(EMPTY_DETAIL);
          setDetailError(true);
        })
        .finally(() => {
          if (reqId === detailReq.current) setDetailLoading(false);
        });
    },
    [filterType, startDate, endDate, customInvalid],
  );

  const toggleBatch = (batchId) => {
    if (expandedBatchId === batchId) {
      detailReq.current++; // drop any in-flight response
      setExpandedBatchId(null);
      setDetail(null);
      return;
    }
    setExpandedBatchId(batchId);
    setDetail(null);
    loadDetail(batchId);
  };

  // if a batch is already expanded, refetch its detail whenever the filter changes
  useEffect(() => {
    if (expandedBatchId == null) return;
    loadDetail(expandedBatchId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterType, startDate, endDate]);

  const currentFilters = () => ({
    filterType,
    startDate,
    endDate,
    batchId: filterBatchId,
    trainerEmail: filterTrainerEmail,
    studentEmail: filterStudentEmail,
  });

  const clearErr = (key) =>
    setFilterErrors((p) => {
      if (!p[key]) return p;
      const n = { ...p };
      delete n[key];
      return n;
    });

  // ─── fetch filtered history + analytics from /superadmin/history ───
  const fetchHistory = async () => {
    if (historyLoading) return;
    const errs = validateFilters(currentFilters());
    setFilterErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const r = await attendanceService.getSuperAdminHistory({
        filterType,
        startDate: filterType === "CUSTOM" ? startDate : undefined,
        endDate: filterType === "CUSTOM" ? endDate : undefined,
        batchId: filterBatchId.trim() || undefined,
        trainerEmail: filterTrainerEmail.trim() || undefined,
        studentEmail: filterStudentEmail.trim() || undefined,
      });
      setHistoryData(r?.data ?? null);
    } catch {
      setHistoryError("Failed to load attendance history.");
      setHistoryData(null);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ─── trigger Excel download from /superadmin/download ───
  const handleDownload = async () => {
    if (downloading) return;
    const errs = validateFilters(currentFilters());
    setFilterErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setDownloading(true);
    setHistoryError(null);
    try {
      const r = await attendanceService.downloadSuperAdminReport({
        filterType,
        startDate: filterType === "CUSTOM" ? startDate : undefined,
        endDate: filterType === "CUSTOM" ? endDate : undefined,
        batchId: filterBatchId.trim() || undefined,
        trainerEmail: filterTrainerEmail.trim() || undefined,
        studentEmail: filterStudentEmail.trim() || undefined,
        type: reportType,
      });
      const url = window.URL.createObjectURL(new Blob([r.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "superadmin-attendance-report.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setHistoryError("Failed to download report.");
    } finally {
      setDownloading(false);
    }
  };

  const totalSessions = overview.reduce(
    (s, b) => s + (Number(b?.sessionsMarked) || 0),
    0,
  );
  const totalStudents = overview.reduce(
    (s, b) => s + (Number(b?.studentCount) || 0),
    0,
  );

  const analytics = historyData?.analytics;
  const records = Array.isArray(historyData?.records) ? historyData.records : [];

  return (
    <div className="sa-root mx-auto w-full max-w-[1760px]">
      <PageHeader
        title="Attendance Review"
        subtitle="Batches with no organization are handled here. Org-owned batches stay with their Org Admin."
      />

      {/* stat cards */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:mb-5 sm:grid-cols-3">
        <StatCard
          icon={ShieldAlert}
          label="Unassigned Batches"
          value={overview.length}
          hint="No organization attached"
        />
        <StatCard
          icon={CalendarCheck}
          label="Sessions Marked"
          value={totalSessions}
          hint="Trainer self-marked sessions"
        />
        <StatCard
          icon={Users}
          label="Students Tracked"
          value={totalStudents}
          hint="Across unassigned batches"
        />
      </div>

      {/* ═════════ REPORTS & ANALYTICS ═════════ */}
      <section className={`${CARD} mb-5 overflow-hidden`}>
        <SectionHead
          icon={BarChart3}
          title="Reports & Analytics"
          right={
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Orgless batches only
            </span>
          }
        />

        <div className="p-4 sm:p-5">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="sa-filter" className={LABEL}>
                Filter
              </label>
              <select
                id="sa-filter"
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setFilterErrors({});
                }}
                className={FIELD}
              >
                {FILTER_OPTIONS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            {filterType === "CUSTOM" && (
              <>
                <div>
                  <label htmlFor="sa-start" className={LABEL}>
                    Start Date
                  </label>
                  <input
                    id="sa-start"
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      clearErr("startDate");
                      clearErr("endDate");
                    }}
                    aria-invalid={!!filterErrors.startDate}
                    className={FIELD}
                  />
                  <FieldError message={filterErrors.startDate} />
                </div>
                <div>
                  <label htmlFor="sa-end" className={LABEL}>
                    End Date
                  </label>
                  <input
                    id="sa-end"
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      clearErr("endDate");
                    }}
                    aria-invalid={!!filterErrors.endDate}
                    className={FIELD}
                  />
                  <FieldError message={filterErrors.endDate} />
                </div>
              </>
            )}

            <div>
              <label htmlFor="sa-batch" className={LABEL}>
                Batch ID
              </label>
              <input
                id="sa-batch"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={12}
                placeholder="Any"
                value={filterBatchId}
                onChange={(e) => {
                  setFilterBatchId(e.target.value);
                  clearErr("batchId");
                }}
                aria-invalid={!!filterErrors.batchId}
                className={FIELD}
              />
              <FieldError message={filterErrors.batchId} />
            </div>

            <div>
              <label htmlFor="sa-trainer" className={LABEL}>
                Trainer Email
              </label>
              <input
                id="sa-trainer"
                type="text"
                inputMode="email"
                autoComplete="off"
                maxLength={254}
                placeholder="Any"
                value={filterTrainerEmail}
                onChange={(e) => {
                  setFilterTrainerEmail(e.target.value);
                  clearErr("trainerEmail");
                }}
                aria-invalid={!!filterErrors.trainerEmail}
                className={FIELD}
              />
              <FieldError message={filterErrors.trainerEmail} />
            </div>

            <div>
              <label htmlFor="sa-student" className={LABEL}>
                Student Email
              </label>
              <input
                id="sa-student"
                type="text"
                inputMode="email"
                autoComplete="off"
                maxLength={254}
                placeholder="Any"
                value={filterStudentEmail}
                onChange={(e) => {
                  setFilterStudentEmail(e.target.value);
                  clearErr("studentEmail");
                }}
                aria-invalid={!!filterErrors.studentEmail}
                className={FIELD}
              />
              <FieldError message={filterErrors.studentEmail} />
            </div>

            <div>
              <label htmlFor="sa-report" className={LABEL}>
                Report Type (download)
              </label>
              <select
                id="sa-report"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className={FIELD}
              >
                <option value="STUDENT">Student Attendance</option>
                <option value="SESSION">Trainer Session Attendance</option>
              </select>
            </div>
          </div>

          <div className="mb-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={fetchHistory}
              disabled={historyLoading}
              className="sa-btn inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-normal text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {historyLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Filter className="h-4 w-4" aria-hidden="true" />
              )}
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="sa-btn inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-normal text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              {downloading ? "Preparing…" : "Download Excel"}
            </button>
          </div>

          {historyError && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
            >
              {historyError}
            </p>
          )}

          {analytics && (
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatCard
                icon={CalendarCheck}
                label="Total Sessions"
                value={num(analytics.total)}
              />
              <StatCard
                icon={CheckCircle2}
                label="Present"
                value={num(analytics.present)}
              />
              <StatCard
                icon={XCircle}
                label="Absent"
                value={num(analytics.absent)}
              />
              <StatCard icon={Clock} label="Late" value={num(analytics.late)} />
              <StatCard
                icon={Percent}
                label="Attendance %"
                value={`${num(analytics.pct).toFixed(1)}%`}
              />
            </div>
          )}

          {historyLoading ? (
            <InlineLoading label="Loading history…" />
          ) : records.length > 0 ? (
            <div className="sa-wrap overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="sa-t w-full min-w-[720px] text-sm">
                <thead className={THEAD}>
                  <tr>
                    <th className={TH}>Date</th>
                    <th className={TH}>Batch</th>
                    <th className={TH}>Student</th>
                    <th className={TH}>Trainer</th>
                    <th className={TH}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {records.map((r, i) => (
                    <tr
                      key={`${txt(r?.id) || "rec"}-${i}`}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-700/60"
                    >
                      <td
                        data-label="Date"
                        className="sa-main whitespace-nowrap px-4 py-3 font-normal text-slate-800 dark:text-slate-100"
                      >
                        {orDash(r?.attendanceDate)}
                      </td>
                      <td
                        data-label="Batch"
                        className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300"
                      >
                        Batch #{orDash(r?.batchId)}
                      </td>
                      <td
                        data-label="Student"
                        className="max-w-[240px] break-all px-4 py-3 text-slate-600 dark:text-slate-300"
                      >
                        {orDash(r?.studentEmail)}
                      </td>
                      <td
                        data-label="Trainer"
                        className="max-w-[240px] break-all px-4 py-3 text-slate-500 dark:text-slate-400"
                      >
                        {orDash(r?.trainerEmail)}
                      </td>
                      <td data-label="Status" className="px-4 py-3">
                        <StatusBadge status={r?.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyLine>
              No records yet. Apply filters to load attendance history.
            </EmptyLine>
          )}
        </div>
      </section>

      {/* ═════════ BATCH LIST ═════════ */}
      <section className={`${CARD} overflow-hidden`}>
        <SectionHead
          icon={Layers}
          title="Unassigned Batches"
          right={<Pill>{overview.length} total</Pill>}
        />

        {loading ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-16 text-slate-500 dark:text-slate-400"
          >
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading…
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 py-16 text-center"
          >
            <AlertTriangle className="h-8 w-8 text-rose-500" aria-hidden="true" />
            <p className="px-4 text-sm font-normal text-slate-600 dark:text-slate-300">
              {error}
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="sa-btn inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" /> Try again
            </button>
          </div>
        ) : overview.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
              <ShieldAlert
                className="h-7 w-7 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
            </div>
            <p className="px-4 text-sm font-normal text-slate-500 dark:text-slate-400">
              No unassigned batches found
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {overview.map((b, bi) => {
              const isOpen = expandedBatchId === b.batchId;
              const panelId = `sa-panel-${txt(b.batchId) || bi}`;
              const trainerRows = Array.isArray(detail?.trainerAttendance)
                ? detail.trainerAttendance
                : [];
              const studentEntries = Object.entries(
                detail?.studentAttendance || {},
              );
              return (
                <li key={`${txt(b.batchId) || "batch"}-${bi}`}>
                  <button
                    type="button"
                    onClick={() => toggleBatch(b.batchId)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="flex w-full flex-wrap items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400 dark:hover:bg-slate-700/60 dark:focus-visible:bg-slate-700/60 sm:px-5"
                  >
                    <span className="text-slate-400 dark:text-slate-500">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                      <Layers
                        className="h-4 w-4 text-slate-900 dark:text-white"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 flex-1 basis-40">
                      <span className="block truncate text-sm font-normal text-slate-800 dark:text-slate-100">
                        Batch #{txt(b.batchId)}
                      </span>
                      <span
                        className="block truncate text-xs text-slate-500 dark:text-slate-400"
                        title={b.trainerEmail || "Unassigned"}
                      >
                        {b.trainerEmail || "Unassigned"}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-wrap gap-2">
                      <Pill>
                        {num(b.studentCount)}{" "}
                        {plural(num(b.studentCount), "student", "students")}
                      </Pill>
                      <Pill tone="sky">
                        {num(b.sessionsMarked)}{" "}
                        {plural(num(b.sessionsMarked), "session", "sessions")}
                      </Pill>
                    </span>
                  </button>

                  {isOpen && (
                    <div
                      id={panelId}
                      className="flex flex-col gap-3 px-4 pb-5 sm:px-5"
                    >
                      {customInvalid ? (
                        <EmptyLine>
                          Pick a valid start and end date to load this batch.
                        </EmptyLine>
                      ) : detailLoading ? (
                        <InlineLoading label="Loading detail…" />
                      ) : (
                        <>
                          {detailError && (
                            <div
                              role="alert"
                              className="flex flex-wrap items-center gap-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
                            >
                              <span className="flex items-center gap-2">
                                <AlertTriangle
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                />
                                Couldn't load attendance for this batch.
                              </span>
                              <button
                                type="button"
                                onClick={() => loadDetail(b.batchId)}
                                className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-transparent"
                              >
                                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />{" "}
                                Retry
                              </button>
                            </div>
                          )}

                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800">
                            <p className="mb-2.5 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Trainer Session Attendance
                            </p>
                            {trainerRows.length === 0 ? (
                              <EmptyLine>No sessions marked yet.</EmptyLine>
                            ) : (
                              <ul className="flex flex-col gap-2">
                                {trainerRows.map((row, i) => (
                                  <li
                                    key={`${txt(row?.id) || "s"}-${i}`}
                                    className="flex flex-wrap items-center gap-2 text-sm"
                                  >
                                    <span className="font-normal text-slate-800 dark:text-slate-100">
                                      {orDash(row?.sessionDate)}
                                    </span>
                                    <StatusBadge status={row?.status} />
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800">
                            <p className="mb-2.5 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Student Attendance
                            </p>
                            {studentEntries.length === 0 ? (
                              <EmptyLine>
                                No student attendance recorded yet.
                              </EmptyLine>
                            ) : (
                              <div className="flex flex-col gap-3">
                                {studentEntries.map(([email, rows]) => (
                                  <div key={email}>
                                    <p className="mb-1.5 break-all text-sm font-normal text-slate-800 dark:text-slate-100">
                                      {email}
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                      {(Array.isArray(rows) ? rows : []).map(
                                        (r, i) => (
                                          <span
                                            key={i}
                                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                                          >
                                            <span
                                              className={`h-1.5 w-1.5 rounded-full ${
                                                r?.status === "PRESENT"
                                                  ? "bg-emerald-500"
                                                  : r?.status === "ABSENT"
                                                    ? "bg-rose-500"
                                                    : "bg-amber-500"
                                              }`}
                                            />
                                            {orDash(r?.attendanceDate)}
                                          </span>
                                        ),
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <style>{`
        .sa-root { container-type: inline-size; }
        /* iOS Safari zooms into inputs below 16px, and touch targets need ~44px */
        @media (pointer: coarse) {
          .sa-input { font-size: 16px; min-height: 44px; }
          .sa-btn { min-height: 44px; }
        }
        /* Narrow content area (phones, or tablets next to an open sidebar):
           history rows become stacked cards instead of scrolling sideways. */
        @container (max-width: 700px) {
          div.sa-wrap { overflow: visible; }
          table.sa-t { min-width: 0; display: block; }
          .sa-t thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
          .sa-t tbody, .sa-t tr, .sa-t td { display: block; width: 100%; max-width: none; }
          .sa-t tbody tr { padding: 12px 16px; }
          .sa-t td { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 0; text-align: right; }
          .sa-t td::before { content: attr(data-label); flex-shrink: 0; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; color: #64748b; }
          .sa-t td.sa-main { padding-bottom: 6px; }
        }
      `}</style>
    </div>
  );
}