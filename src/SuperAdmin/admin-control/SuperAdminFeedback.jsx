"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  getSuperAdminOrglessBatchIds,
  getSuperAdminFeedback,
  getSuperAdminBatchFeedback,
  updateSuperAdminFeedbackStatus,
  createOrUpdateSuperAdminAlertConfig,
  getSuperAdminAlertConfig,
  deleteSuperAdminAlertConfig,
} from "../../services/chatService";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  Bell,
  BookOpen,
  CheckCircle,
  Flag,
  Layers,
  Loader2,
  MessageSquare,
  RotateCw,
  Search,
  Shield,
  ShieldAlert,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";

/* =====================================================================
   NOTE
   - Visual style mirrors the Super Admin "Assessment System" page
     (lavender banner, neutral stat cards, underline tabs with count
     badges, summary line + search, white rounded table card).
   - Tailwind utility classes only (static strings, nothing is built
     dynamically, so nothing gets purged in production).
   - Business logic is unchanged: same service calls, same normalize(),
     same average / filter / search rules, same alert-config payload.
   - Hardening: validation on the alert form, error + retry states,
     stale-request guards, safe dates/keys, accessible modals.
===================================================================== */

const SEARCH_MAX = 100;
const MSG_MAX = 500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_TRAINER_MSG =
  "Dear Trainer, your recent session ratings have dropped. Please focus on clarity and student engagement to improve your performance.";
const DEFAULT_STUDENT_MSG =
  "Dear Student, we have received your feedback and are actively working to resolve your concerns. Improvements are on the way!";
const DEFAULT_ADMIN_MSG =
  "Alert: Feedback ratings for this unassigned batch require your attention as Super Admin.";

const DEFAULT_ALERT_CONFIG = {
  trainerEmail: "",
  sendToTrainer: true,
  sendToStudent: false,
  sendToAdmin: true,
  alertLowRatings: true,
  lowRatingThreshold: 3.0,
  trainerMessage: DEFAULT_TRAINER_MSG,
  studentMessage: DEFAULT_STUDENT_MSG,
  adminMessage: DEFAULT_ADMIN_MSG,
};

const moodEmoji = {
  AMAZING: "🤩",
  GOOD: "😊",
  FINE: "🙂",
  OKAY: "😐",
  POOR: "😞",
};

const TAG_CLASSES = [
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
];

const STATUS_CLASSES = {
  SUBMITTED:
    "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
  REVIEWED:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  ARCHIVED:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
};

const NEUTRAL_TILE = {
  tile: "bg-slate-100 dark:bg-slate-800",
  icon: "text-slate-900 dark:text-white",
  hint: "text-slate-500 dark:text-slate-400",
};

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "reviewed", label: "Reviewed" },
  { key: "flag", label: "⚠ Low" },
];

const RECIPIENTS = [
  {
    key: "sendToTrainer",
    label: "Notify Trainer",
    sub: "Send alert to the trainer of this batch",
    msgKey: "trainerMessage",
    icon: Users,
    tile: "bg-cyan-100 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-300",
  },
  {
    key: "sendToStudent",
    label: "Notify Students",
    sub: "Send alert to students in this batch",
    msgKey: "studentMessage",
    icon: BookOpen,
    tile: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  {
    key: "sendToAdmin",
    label: "Notify Super Admin",
    sub: "Send alert to all Super Admin users",
    msgKey: "adminMessage",
    icon: Shield,
    tile: "bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300",
  },
];

const CARD_WRAP =
  "sf-wrap overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900";
const TH = "px-4 py-3 font-normal";
const THEAD =
  "bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400";
const FIELD =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-transparent focus:ring-2 focus:ring-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200";
const LABEL =
  "mb-2 block text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400";

/* ------------------------------ helpers ------------------------------ */

const txt = (v) => (v === null || v === undefined ? "" : String(v));

function avg(f) {
  return ((f.clarity + f.doubt + f.energy + f.depth) / 4).toFixed(1);
}

function ratingClass(v) {
  return v >= 4
    ? "text-emerald-600 dark:text-emerald-400"
    : v >= 3
      ? "text-amber-600 dark:text-amber-400"
      : "text-rose-600 dark:text-rose-400";
}

function fmtDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
}

function plural(n, one, many) {
  return n === 1 ? one : many;
}

function normalize(f) {
  return {
    id: f?.id,
    batchId: f?.batchId,
    student: f?.studentEmail || "Anonymous",
    trainer: f?.trainerEmail || "N/A",
    batch: `Batch ${f?.batchId}`,
    clarity: Number(f?.trainerClarityRating) || 0,
    doubt: Number(f?.trainerDoubtClearingRating) || 0,
    energy: Number(f?.trainerEnergyRating) || 0,
    depth: Number(f?.trainerTechnicalDepthRating) || 0,
    mood: moodEmoji[f?.moodRating] || "😐",
    tags: Array.isArray(f?.contentTags) ? f.contentTags : [],
    comment: f?.comment || "",
    status: f?.status,
    date: fmtDate(f?.createdAt),
  };
}

function validateAlert(cfg) {
  const e = {};
  const email = txt(cfg.trainerEmail).trim();
  if (email && !EMAIL_RE.test(email)) e.trainerEmail = "Enter a valid email address.";
  RECIPIENTS.forEach(({ key, msgKey }) => {
    if (!cfg[key]) return;
    const m = txt(cfg[msgKey]).trim();
    if (!m) e[msgKey] = "Message can't be empty.";
    else if (m.length > MSG_MAX) e[msgKey] = `Keep it under ${MSG_MAX} characters.`;
  });
  if (cfg.alertLowRatings) {
    const raw = txt(cfg.lowRatingThreshold).trim();
    const n = Number(raw);
    if (raw === "" || !Number.isFinite(n))
      e.lowRatingThreshold = "Enter a number between 1 and 5.";
    else if (n < 1 || n > 5) e.lowRatingThreshold = "Must be between 1 and 5.";
  }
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
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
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

function StatusBadge({ status }) {
  const cls = STATUS_CLASSES[status] || STATUS_CLASSES.SUBMITTED;
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-normal ${cls}`}
    >
      {txt(status) || "SUBMITTED"}
    </span>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[22px] w-10 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
        checked ? "bg-amber-500" : "bg-slate-300 dark:bg-slate-600"
      }`}
    >
      <span
        className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all ${
          checked ? "left-[21px]" : "left-[3px]"
        }`}
      />
    </button>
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

function Modal({ title, subtitle, onClose, children, maxWidth = "max-w-lg" }) {
  const closeRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6`}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="break-words text-base font-normal text-slate-800 dark:text-white">
              {title}
            </h3>
            {subtitle ? (
              <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SearchBar({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full lg:max-w-xs">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
        aria-hidden="true"
      />
      <input
        type="text"
        inputMode="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) onChange("");
        }}
        placeholder={placeholder}
        aria-label={placeholder.replace(/\.\.\.$|…$/, "")}
        maxLength={SEARCH_MAX}
        autoComplete="off"
        spellCheck={false}
        className="sf-input w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-700 shadow-sm outline-none transition focus:border-transparent focus:ring-2 focus:ring-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
        <ShieldAlert
          className="h-7 w-7 text-slate-400 dark:text-slate-500"
          aria-hidden="true"
        />
      </div>
      <p className="max-w-md break-words px-4 text-sm font-normal text-slate-500 dark:text-slate-400">
        {message}
      </p>
    </div>
  );
}

/* ------------------------------- page -------------------------------- */

export default function SuperAdminFeedback() {
  const [batchIds, setBatchIds] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState("all"); // "all" = every orgless batch
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const [alertModal, setAlertModal] = useState(false);
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertSaving, setAlertSaving] = useState(false);
  const [alertSaveMsg, setAlertSaveMsg] = useState(null);
  const [alertErrors, setAlertErrors] = useState({});
  const [alertBatchId, setAlertBatchId] = useState(null);
  const [alertConfig, setAlertConfig] = useState(DEFAULT_ALERT_CONFIG);

  useEffect(() => {
    let alive = true;
    getSuperAdminOrglessBatchIds()
      .then((r) => {
        if (alive) setBatchIds(Array.isArray(r?.data) ? r.data : []);
      })
      .catch(() => {
        if (alive) setBatchIds([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true; // ignore stale responses when the batch changes quickly
    setLoading(true);
    setLoadError(false);
    Promise.resolve()
      .then(() =>
        selectedBatchId === "all"
          ? getSuperAdminFeedback()
          : getSuperAdminBatchFeedback(selectedBatchId),
      )
      .then((r) => {
        if (!alive) return;
        setFeedbackList((Array.isArray(r?.data) ? r.data : []).map(normalize));
      })
      .catch(() => {
        if (!alive) return;
        setFeedbackList([]);
        setLoadError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedBatchId, reloadKey]);

  const closeDetail = useCallback(() => {
    setSelected(null);
    setActionError(null);
  }, []);
  const closeAlert = useCallback(() => setAlertModal(false), []);

  function openAlertModal(batchId) {
    if (!batchId || batchId === "all") return; // alerts are configured per-batch
    setAlertBatchId(batchId);
    setAlertModal(true);
    setAlertSaveMsg(null);
    setAlertErrors({});
    setAlertConfig(DEFAULT_ALERT_CONFIG); // never show the previous batch's config
    setAlertLoading(true);
    getSuperAdminAlertConfig(batchId)
      .then((r) => {
        if (r?.data) {
          setAlertConfig({
            trainerEmail: r.data.trainerEmail || "",
            sendToTrainer: r.data.sendToTrainer ?? true,
            sendToStudent: r.data.sendToStudent ?? false,
            sendToAdmin: r.data.sendToAdmin ?? true,
            alertLowRatings: r.data.alertLowRatings ?? true,
            lowRatingThreshold: r.data.lowRatingThreshold ?? 3.0,
            trainerMessage: r.data.trainerMessage || DEFAULT_TRAINER_MSG,
            studentMessage: r.data.studentMessage || DEFAULT_STUDENT_MSG,
            adminMessage: r.data.adminMessage || DEFAULT_ADMIN_MSG,
          });
        }
      })
      .catch(() => {})
      .finally(() => setAlertLoading(false));
  }

  function patchAlert(patch) {
    setAlertConfig((p) => ({ ...p, ...patch }));
    setAlertSaveMsg(null);
    setAlertErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((k) => delete next[k]);
      return next;
    });
  }

  async function saveAlertConfig() {
    if (!alertBatchId || alertSaving) return;
    const errs = validateAlert(alertConfig);
    setAlertErrors(errs);
    if (Object.keys(errs).length > 0) {
      setAlertSaveMsg({
        type: "error",
        text: "Please fix the highlighted fields.",
      });
      return;
    }
    setAlertSaving(true);
    setAlertSaveMsg(null);
    const threshold = parseFloat(alertConfig.lowRatingThreshold);
    try {
      await createOrUpdateSuperAdminAlertConfig({
        batchId: alertBatchId,
        trainerEmail: txt(alertConfig.trainerEmail).trim(),
        sendToTrainer: alertConfig.sendToTrainer,
        sendToStudent: alertConfig.sendToStudent,
        sendToAdmin: alertConfig.sendToAdmin,
        alertLowRatings: alertConfig.alertLowRatings,
        lowRatingThreshold: Number.isFinite(threshold) ? threshold : 3.0,
        trainerMessage: alertConfig.trainerMessage,
        studentMessage: alertConfig.studentMessage,
        adminMessage: alertConfig.adminMessage,
      });
      setAlertSaveMsg({
        type: "success",
        text: "Alert config saved successfully.",
      });
    } catch {
      setAlertSaveMsg({
        type: "error",
        text: "Failed to save. Please try again.",
      });
    } finally {
      setAlertSaving(false);
    }
  }

  async function handleDeleteAlertConfig() {
    if (!alertBatchId) return;
    if (!window.confirm("Delete alert config for this batch?")) return;
    try {
      await deleteSuperAdminAlertConfig(alertBatchId);
      setAlertConfig(DEFAULT_ALERT_CONFIG);
      setAlertErrors({});
      setAlertSaveMsg({ type: "success", text: "Alert config deleted." });
    } catch {
      setAlertSaveMsg({ type: "error", text: "Failed to delete." });
    }
  }

  async function adminAction(type) {
    if (!selected || actionBusy) return;
    const status = type === "reviewed" ? "REVIEWED" : "ARCHIVED";
    setActionBusy(true);
    setActionError(null);
    try {
      await updateSuperAdminFeedbackStatus(selected.id, status);
      setFeedbackList((prev) =>
        prev.map((x) => (x.id === selected.id ? { ...x, status } : x)),
      );
      setSelected(null);
    } catch {
      // keep the modal open and tell the user, instead of pretending it worked
      setActionError("Couldn't update the status. Please try again.");
    } finally {
      setActionBusy(false);
    }
  }

  const q = search.trim().toLowerCase();

  const matchesFilter = (f, key) =>
    key === "all"
      ? true
      : key === "new"
        ? f.status === "SUBMITTED"
        : key === "reviewed"
          ? f.status === "REVIEWED"
          : key === "flag"
            ? parseFloat(avg(f)) < 3.5
            : true;

  const filtered = useMemo(
    () =>
      feedbackList.filter((f) => {
        const ms = ((f.student || "") + (f.batch || "") + (f.trainer || ""))
          .toLowerCase()
          .includes(q);
        return matchesFilter(f, filter) && ms;
      }),
    [feedbackList, filter, q],
  );

  const tabCounts = useMemo(
    () =>
      FILTER_TABS.reduce((acc, t) => {
        acc[t.key] = feedbackList.filter((f) => matchesFilter(f, t.key)).length;
        return acc;
      }, {}),
    [feedbackList],
  );

  const platAvg = feedbackList.length
    ? (
        feedbackList.reduce((s, f) => s + parseFloat(avg(f)), 0) /
        feedbackList.length
      ).toFixed(1)
    : "0.0";
  const needsAttn = feedbackList.filter((f) => parseFloat(avg(f)) < 3.0).length;

  const onTabKey = (e) => {
    const idx = FILTER_TABS.findIndex((t) => t.key === filter);
    let next = null;
    if (e.key === "ArrowRight")
      next = FILTER_TABS[(idx + 1) % FILTER_TABS.length].key;
    if (e.key === "ArrowLeft")
      next = FILTER_TABS[(idx - 1 + FILTER_TABS.length) % FILTER_TABS.length].key;
    if (next) {
      e.preventDefault();
      setFilter(next);
      document.getElementById(`sf-tab-${next}`)?.focus();
    }
  };

  const allBatches = selectedBatchId === "all";
  const emptyMessage =
    feedbackList.length === 0
      ? "No unassigned feedback found"
      : q
        ? `No results match “${search.trim()}”. Try a different student, batch or trainer.`
        : "No feedback matches this filter.";

  return (
    <div className="sf-root mx-auto w-full max-w-[1760px]">
      <PageHeader
        title="Feedback Escalation"
        subtitle="Batches with no organization are handled here. Org-owned batches stay with their Org Admin."
      />

      {/* stat cards */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 md:grid-cols-4">
        <StatCard
          icon={ShieldAlert}
          label="Unassigned Batches"
          value={batchIds.length}
          hint="No organization attached"
        />
        <StatCard
          icon={MessageSquare}
          label="Total Feedback"
          value={feedbackList.length}
          hint="Across unassigned batches"
        />
        <StatCard
          icon={Star}
          label="Average Rating"
          value={platAvg}
          hint="Unassigned batches only"
        />
        <StatCard
          icon={AlertCircle}
          label="Needs Attention"
          value={needsAttn}
          hint="Ratings below 3.0"
        />
      </div>

      {/* filter tabs */}
      <div
        role="tablist"
        aria-label="Feedback filters"
        className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2"
      >
        {FILTER_TABS.map((tab) => {
          const isActive = tab.key === filter;
          return (
            <button
              key={tab.key}
              id={`sf-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="sf-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setFilter(tab.key)}
              onKeyDown={onTabKey}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg border-b-2 px-3 py-2.5 text-xs font-normal transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:gap-2 sm:px-4 sm:text-sm ${
                isActive
                  ? "border-orange-500 text-orange-600 dark:text-orange-400"
                  : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {tab.label}
              <span
                className={`ml-1 shrink-0 rounded-full px-2 py-0.5 text-xs font-normal ${
                  isActive
                    ? "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300"
                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {tabCounts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      <div id="sf-panel" role="tabpanel" aria-labelledby={`sf-tab-${filter}`}>
        {/* toolbar: batch picker + configure alerts + search */}
        <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative flex w-full items-center sm:w-auto">
              <Layers
                className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <span className="sr-only">Select batch</span>
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="sf-input w-full max-w-full cursor-pointer rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 shadow-sm outline-none transition focus:border-transparent focus:ring-2 focus:ring-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto"
              >
                <option value="all">All unassigned batches</option>
                {batchIds.map((id) => (
                  <option key={id} value={id}>
                    Batch #{id}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => openAlertModal(selectedBatchId)}
              disabled={allBatches}
              title={
                allBatches ? "Pick a specific batch to configure its alerts" : ""
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-normal text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 sf-btn"
            >
              <Bell className="h-4 w-4" aria-hidden="true" /> Configure Alerts
            </button>
            {allBatches && (
              <span className="text-xs text-slate-400 dark:text-slate-500">
                Pick a batch to configure its alerts
              </span>
            )}
          </div>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by student, batch, trainer..."
          />
        </div>

        {/* summary line */}
        <p
          className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500 dark:text-slate-400"
          aria-live="polite"
        >
          <span>
            {batchIds.length} unassigned {plural(batchIds.length, "batch", "batches")}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {feedbackList.length} feedback {plural(feedbackList.length, "entry", "entries")}
          </span>
          <span aria-hidden="true">·</span>
          {needsAttn > 0 ? (
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              {needsAttn} need attention
            </span>
          ) : (
            <span className="text-emerald-600 dark:text-emerald-400">All clear ✓</span>
          )}
        </p>

        {/* body */}
        {loading ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-24 text-slate-500 dark:text-slate-400"
          >
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading
            feedback…
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 py-24 text-center"
          >
            <AlertTriangle className="h-8 w-8 text-rose-500" aria-hidden="true" />
            <p className="px-4 text-sm font-normal text-slate-600 dark:text-slate-300">
              Couldn't load the feedback. Please try again.
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" /> Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          <div className={CARD_WRAP}>
            <table className="sf-t w-full min-w-[860px] text-sm">
              <thead className={THEAD}>
                <tr>
                  <th className={TH}>Mood</th>
                  <th className={TH}>Batch</th>
                  <th className={TH}>Trainer</th>
                  <th className={TH}>Student</th>
                  <th className={TH}>Avg</th>
                  <th className={TH}>Status</th>
                  <th className={TH}>Date</th>
                  <th className={TH}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {filtered.map((f, i) => (
                  <tr
                    key={`${txt(f.id) || "row"}-${i}`}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-700/60"
                  >
                    <td data-label="Mood" className="sf-main px-4 py-3 text-lg">
                      {f.mood}
                    </td>
                    <td
                      data-label="Batch"
                      className="whitespace-nowrap px-4 py-3 font-normal text-slate-800 dark:text-slate-100"
                    >
                      {f.batch}
                    </td>
                    <td
                      data-label="Trainer"
                      className="max-w-[220px] break-all px-4 py-3 text-slate-600 dark:text-slate-300"
                    >
                      {f.trainer}
                    </td>
                    <td
                      data-label="Student"
                      className="max-w-[220px] break-all px-4 py-3 text-slate-600 dark:text-slate-300"
                    >
                      {f.student}
                    </td>
                    <td
                      data-label="Avg"
                      className={`px-4 py-3 font-normal ${ratingClass(parseFloat(avg(f)))}`}
                    >
                      {avg(f)}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <StatusBadge status={f.status} />
                    </td>
                    <td
                      data-label="Date"
                      className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400"
                    >
                      {f.date}
                    </td>
                    <td data-label="" className="sf-act px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setSelected(f);
                        }}
                        className="sf-btn rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-normal text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ═══ FEEDBACK DETAIL MODAL ═══ */}
      {selected && (
        <Modal
          title={`Feedback #${txt(selected.id)} — ${selected.batch}`}
          onClose={closeDetail}
          maxWidth="max-w-xl"
        >
          <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              ["Student", selected.student],
              ["Trainer", selected.trainer],
              ["Batch", selected.batch],
              ["Mood", selected.mood],
              ["Status", selected.status],
              ["Date", selected.date],
              ["Overall Avg", `${avg(selected)} / 5.0`],
            ].map(([l, v]) => (
              <div
                key={l}
                className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700 dark:bg-slate-800"
              >
                <p className="mb-1 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {l}
                </p>
                <p className="break-all text-sm font-normal text-slate-800 dark:text-slate-100">
                  {txt(v) || "—"}
                </p>
              </div>
            ))}
          </div>

          <p className="mb-2 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Tags
          </p>
          {(selected.tags || []).length > 0 ? (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {selected.tags.map((tag, i) => (
                <span
                  key={`${tag}-${i}`}
                  className={`break-all rounded-full px-3 py-1 text-xs font-normal ${TAG_CLASSES[i % TAG_CLASSES.length]}`}
                >
                  {txt(tag)}
                </span>
              ))}
            </div>
          ) : (
            <p className="mb-4 text-sm text-slate-400 dark:text-slate-500">
              No tags.
            </p>
          )}

          <p className="mb-2 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Comment
          </p>
          {selected.comment ? (
            <div className="whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm italic leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              “{selected.comment}”
            </div>
          ) : (
            <p className="text-sm text-slate-400 dark:text-slate-500">
              No comment provided.
            </p>
          )}

          {actionError && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-center text-xs text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
            >
              {actionError}
            </p>
          )}

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => adminAction("reviewed")}
              disabled={actionBusy || selected.status === "REVIEWED"}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-sm font-normal text-emerald-700 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300"
            >
              <CheckCircle className="h-4 w-4" aria-hidden="true" /> Mark Reviewed
            </button>
            <button
              type="button"
              onClick={() => adminAction("archive")}
              disabled={actionBusy || selected.status === "ARCHIVED"}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <Archive className="h-4 w-4" aria-hidden="true" /> Archive
            </button>
            <button
              type="button"
              onClick={() => {
                openAlertModal(selected.batchId);
                closeDetail();
              }}
              disabled={actionBusy}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-normal text-amber-700 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300"
            >
              <Flag className="h-4 w-4" aria-hidden="true" /> Alert Trainer
            </button>
          </div>
        </Modal>
      )}

      {/* ═══ CONFIGURE ALERTS MODAL ═══ */}
      {alertModal && (
        <Modal
          title="Configure Alerts"
          subtitle={`Batch #${txt(alertBatchId)} · No organization`}
          onClose={closeAlert}
          maxWidth="max-w-xl"
        >
          {alertSaveMsg && (
            <div
              role={alertSaveMsg.type === "error" ? "alert" : "status"}
              className={`mb-4 rounded-lg px-3 py-2 text-center text-xs ${
                alertSaveMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
              }`}
            >
              {alertSaveMsg.text}
            </div>
          )}

          {alertLoading ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500 dark:text-slate-400"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading…
            </div>
          ) : (
            <>
              <div className="mb-5">
                <label htmlFor="sf-trainer-email" className={LABEL}>
                  Trainer Email
                </label>
                <input
                  id="sf-trainer-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  maxLength={254}
                  value={alertConfig.trainerEmail}
                  onChange={(e) => patchAlert({ trainerEmail: e.target.value })}
                  placeholder="trainer@example.com"
                  aria-invalid={!!alertErrors.trainerEmail}
                  className={`sf-input ${FIELD}`}
                />
                <FieldError message={alertErrors.trainerEmail} />
              </div>

              <p className={LABEL}>Notify Recipients</p>
              {RECIPIENTS.map(({ key, label, sub, msgKey, icon: Icon, tile }) => (
                <div key={key} className="mb-2.5">
                  <div
                    className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700 dark:bg-slate-800 ${
                      alertConfig[key] ? "mb-1.5" : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tile}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-normal text-slate-800 dark:text-slate-100">
                          {label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sub}
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={!!alertConfig[key]}
                      onChange={(val) => patchAlert({ [key]: val })}
                      label={label}
                    />
                  </div>
                  {alertConfig[key] && (
                    <>
                      <textarea
                        rows={2}
                        maxLength={MSG_MAX}
                        aria-label={`${label} message`}
                        aria-invalid={!!alertErrors[msgKey]}
                        value={alertConfig[msgKey]}
                        onChange={(e) => patchAlert({ [msgKey]: e.target.value })}
                        className={`sf-input ${FIELD} resize-y leading-relaxed`}
                      />
                      <div className="flex items-start justify-between gap-2">
                        <FieldError message={alertErrors[msgKey]} />
                        <span className="ml-auto mt-1 shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                          {txt(alertConfig[msgKey]).length}/{MSG_MAX}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              ))}

              <p className={`${LABEL} mt-5`}>Low Rating Alerts</p>
              <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700 dark:bg-slate-800">
                <div className="min-w-0">
                  <p className="text-sm font-normal text-slate-800 dark:text-slate-100">
                    Alert on Low Ratings
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Trigger alert when avg drops below threshold
                  </p>
                </div>
                <Toggle
                  checked={!!alertConfig.alertLowRatings}
                  onChange={(val) => patchAlert({ alertLowRatings: val })}
                  label="Alert on low ratings"
                />
              </div>
              {alertConfig.alertLowRatings && (
                <div className="mb-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="sf-threshold"
                      className="min-w-0 flex-1"
                    >
                      <span className="block text-sm font-normal text-slate-800 dark:text-slate-100">
                        Low Rating Threshold
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        Alert triggers below this value
                      </span>
                    </label>
                    <input
                      id="sf-threshold"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      max="5"
                      step="0.1"
                      value={alertConfig.lowRatingThreshold}
                      onChange={(e) =>
                        patchAlert({ lowRatingThreshold: e.target.value })
                      }
                      aria-invalid={!!alertErrors.lowRatingThreshold}
                      className="sf-input w-20 rounded-lg border border-amber-300 bg-amber-50 px-2 py-2 text-center text-sm text-amber-700 outline-none focus:ring-2 focus:ring-orange-500 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300"
                    />
                  </div>
                  <FieldError message={alertErrors.lowRatingThreshold} />
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={saveAlertConfig}
                  disabled={alertSaving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-normal text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  {alertSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{" "}
                      Saving...
                    </>
                  ) : (
                    "Save Config"
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeAlert}
                  className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAlertConfig}
                  disabled={alertSaving}
                  className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-normal text-rose-600 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                </button>
              </div>
            </>
          )}
        </Modal>
      )}

      <style>{`
        .sf-root { container-type: inline-size; }
        /* iOS Safari zooms into inputs below 16px, and touch targets need ~44px */
        @media (pointer: coarse) {
          .sf-input { font-size: 16px; min-height: 44px; }
          .sf-btn { min-height: 44px; }
        }
        /* Narrow content area (phones, or tablets next to an open sidebar):
           table rows become stacked cards instead of scrolling sideways. */
        @container (max-width: 700px) {
          div.sf-wrap { overflow: visible; }
          table.sf-t { min-width: 0; display: block; }
          .sf-t thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
          .sf-t tbody, .sf-t tr, .sf-t td { display: block; width: 100%; max-width: none; }
          .sf-t tbody tr { padding: 12px 16px; }
          .sf-t td { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 0; text-align: right; }
          .sf-t td::before { content: attr(data-label); flex-shrink: 0; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; color: #64748b; }
          .sf-t td.sf-main { justify-content: flex-start; }
          .sf-t td.sf-main::before { display: none; }
          .sf-t td.sf-act { justify-content: flex-end; padding-top: 8px; }
          .sf-t td.sf-act::before { display: none; }
        }
      `}</style>
    </div>
  );
}