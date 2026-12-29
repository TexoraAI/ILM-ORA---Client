"use client";

// PracticeActivityPanel — admin views for Practice Quiz (Part A, F4).
//
//   <PracticeActivityPanel scope="admin" />   tenant admin  → "Practice activity"
//   <PracticeActivityPanel scope="super" />   super admin   → "Standalone students"
//
// Tabs: Activity (attempts), Audit, Trainer templates, and — super admin only — Papers.
// Scope (which students a person may see) is enforced by the backend. This
// file never filters by organization in the browser.
//
// Filter query names (email, topic, from, to, page, size) and the draft-paper
// JSON shape are [confirm] — the backend admin endpoints were not built when
// this was written. See FRONTEND_REPORT_A.md.
//
// UI / validation hardening only — no business logic, endpoints or payloads changed.
import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileUp,
  ScrollText,
  Upload,
} from "lucide-react";
import { FONT_FAMILY, FONT_SIZE, Button } from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import ScrollTabs from "@/design-system/responsive/ScrollTabs";
import { getAdminTemplates, getSuperTemplates } from "@/services/templateService";
import { SOURCE_LABEL } from "@/Trainer/templates/templateShared";
import {
  disablePracticeQuestion,
  getAdminPracticeAttempts,
  getAdminPracticeAudit,
  getPracticePaperDrafts,
  getSuperPracticeAttempts,
  getSuperPracticeAudit,
  publishPracticePaper,
  uploadPracticePaper,
} from "@/services/practiceService";
import {
  Chip,
  EXAM_TYPES,
  EmptyState,
  ErrorState,
  LoadingState,
  MODE_LABEL,
  PracticeStyles,
  TOPIC_MAX,
  apiErrorMessage,
  cardStyle as baseCardStyle,
  formatDate,
  inputStyle as baseInputStyle,
  labelStyle,
  modalVars,
  tableVars,
  usePracticeTheme,
} from "@/Student/practice/practiceShared";

const PAGE_SIZE = 10;
const EMAIL_MAX = 254;

// Client-side upload guards. The backend remains the authority.
// MAX_FILE_MB is a UI safety net only — set it to the backend's real limit.
const ALLOWED_EXT = ["pdf", "doc", "docx", "txt"];
const MAX_FILE_MB = 20;
const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;

const SCOPE = {
  admin: {
    title: "Practice activity",
    subtitle: "Practice quiz attempts and audit trail.",
    attempts: getAdminPracticeAttempts,
    audit: getAdminPracticeAudit,
    templates: getAdminTemplates,
  },
  super: {
    title: "Standalone students",
    subtitle: "Practice quiz attempts from standalone students, audit trail and question papers.",
    attempts: getSuperPracticeAttempts,
    audit: getSuperPracticeAudit,
    templates: getSuperTemplates,
  },
};

const EMPTY_FILTERS = { email: "", topic: "", from: "", to: "" };

// Dashboard-style card: soft border, 14px radius, very light shadow.
// Shadows every `cardStyle(t)` call in this file.
const cardStyle = (t) => ({
  ...baseCardStyle(t),
  borderRadius: 14,
  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
});

// Inputs use the card's own background (white in light mode) instead of the
// gray shade from the shared style. Everything else (border, size, error state) is unchanged.
const inputStyle = (t, invalid) => {
  const { background, ...rest } = baseInputStyle(t, invalid);
  const c = baseCardStyle(t);
  return { ...rest, backgroundColor: c.backgroundColor ?? c.background ?? "#ffffff" };
};

// Neutral dark primary button (replaces the orange design-system primary).
function PrimaryButton({ size = "md", icon: Icon, children, type = "button", ...rest }) {
  const pad = size === "sm" ? "px-3 py-1.5 text-[13px]" : "px-4 py-2 text-sm";
  return (
    <button
      type={type}
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 font-normal text-white shadow-sm transition hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 ${pad}`}
    >
      {Icon ? <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

// ScrollTabs (design-system) bolds the active tab. Force normal weight inside our wrappers.
const TABS_NORMAL_CSS = `.pa-tabs-normal, .pa-tabs-normal * { font-weight: 400 !important; }`;

export function getPracticeHeader(scope) {
  const { title, subtitle } = SCOPE[scope] || SCOPE.admin;
  return { title, subtitle };
}

/* ================= HELPERS ================= */

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const sourceLabel = (year) => (year ? `Previous year ${year}` : "Previous year");

function scoreText(r) {
  if (r.status !== "SUBMITTED" || r.score === null || r.score === undefined) return "—";
  const pct = r.percentage === null || r.percentage === undefined ? "" : ` · ${Math.round(r.percentage)}%`;
  return `${r.score}/${r.total ?? "?"}${pct}`;
}

function hasValue(v) {
  return v !== null && v !== undefined && v !== "";
}

function normalizeDraftQuestion(q, i) {
  const rawOptions = Array.isArray(q.options) ? q.options : [];
  const options = rawOptions.map((o, idx) => {
    const isObj = o !== null && typeof o === "object";
    return {
      id: isObj ? o.id ?? idx : idx,
      text: String(isObj ? o.text ?? o.label ?? "" : o ?? ""),
      correct: isObj && (o.correct === true || o.isCorrect === true),
    };
  });
  const correctText = q.correctAnswer ?? q.correctAnswerText ?? q.correctText ?? null;
  options.forEach((o, idx) => {
    if (hasValue(q.correctIndex) && Number(q.correctIndex) === idx) o.correct = true;
    if (correctText !== null && o.text && String(correctText).trim() === o.text.trim()) o.correct = true;
    if (hasValue(q.correctOptionId) && String(q.correctOptionId) === String(o.id)) {
      o.correct = true;
    }
  });
  return {
    id: q.id ?? q.questionId ?? `q${i}`,
    text: String(q.text ?? q.questionText ?? ""),
    options,
    answerText: options.some((o) => o.correct) || correctText === null ? "" : String(correctText),
    explanation: q.explanation || "",
    disabled: String(q.status || "").toUpperCase() === "DISABLED" || q.disabled === true,
  };
}

function normalizeDraft(d, index) {
  const questions = Array.isArray(d.questions) ? d.questions.map(normalizeDraftQuestion) : null;
  return {
    id: d.id ?? d.paperId ?? `draft-${index}`,
    exam: d.examType ?? d.exam ?? "",
    subject: d.subject || "",
    year: d.year ?? null,
    fileName: d.fileName || d.filename || "",
    createdAt: d.createdAt || d.uploadedAt || null,
    questionCount: Number(d.questionCount ?? (questions ? questions.length : 0)) || 0,
    questions,
  };
}

/** Loads one page of a list. Loading is derived (no setState inside the effect body). */
function usePagedList(fetcher, filters, resetKey) {
  // The page falls back to 0 whenever resetKey changes (new filters), so there is no second fetch.
  const [pageState, setPageState] = useState({ page: 0, key: resetKey });
  const page = pageState.key === resetKey ? pageState.page : 0;
  const setPage = useCallback((n) => setPageState({ page: n, key: resetKey }), [resetKey]);
  const [reloadN, setReloadN] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: "" });
  const filtersKey = JSON.stringify(filters);
  const requestKey = `${page}|${filtersKey}|${reloadN}`;

  useEffect(() => {
    let cancelled = false;
    const params = { page, size: PAGE_SIZE };
    Object.entries(JSON.parse(filtersKey)).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    fetcher(params)
      .then((data) => {
        if (!cancelled) setResult({ key: requestKey, data, error: "" });
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({ key: requestKey, data: null, error: apiErrorMessage(err, "Could not load this list.") });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fetcher, page, filtersKey, requestKey]);

  const settled = result.key === requestKey;
  const status = !settled ? "loading" : result.error ? "error" : "ready";
  const reload = useCallback(() => setReloadN((n) => n + 1), []);
  return { state: { status, data: result.data, error: result.error }, page, setPage, reload };
}

/* ================= SMALL PIECES ================= */

export function PracticeViewSwitch({ scope = "admin", value, onChange }) {
  const cfg = SCOPE[scope] || SCOPE.admin;
  return (
    <div className="pa-tabs-normal">
      <style>{TABS_NORMAL_CSS}</style>
      <ScrollTabs
        ariaLabel="Assessment sections"
        value={value}
        onChange={onChange}
        tabs={[
          { id: "assessments", label: "Assessments" },
          { id: "practice", label: cfg.title },
        ]}
        style={{ marginBottom: 16 }}
      />
    </div>
  );
}

function FilterBar({ t, draft, setDraft, onApply, onReset, showTopic, emailLabel = "Employee email" }) {
  const invalidRange = Boolean(draft.from && draft.to && draft.from > draft.to);
  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalidRange) onApply();
      }}
      noValidate
      style={{ ...cardStyle(t), padding: 16, marginBottom: 14 }}
      aria-label="Filters"
    >
      <div className="pa-filters">
        <div>
          <label htmlFor="pa-email" style={labelStyle(t)}>{emailLabel}</label>
          <input
            id="pa-email"
            type="search"
            value={draft.email}
            onChange={set("email")}
            maxLength={EMAIL_MAX}
            autoComplete="off"
            placeholder="name@example.com"
            style={inputStyle(t)}
          />
        </div>
        {showTopic ? (
          <div>
            <label htmlFor="pa-topic" style={labelStyle(t)}>Topic</label>
            <input
              id="pa-topic"
              type="search"
              value={draft.topic}
              onChange={set("topic")}
              maxLength={TOPIC_MAX}
              autoComplete="off"
              placeholder="e.g. Thermodynamics"
              style={inputStyle(t)}
            />
          </div>
        ) : null}
        <div>
          <label htmlFor="pa-from" style={labelStyle(t)}>From</label>
          <input
            id="pa-from"
            type="date"
            value={draft.from}
            max={draft.to || undefined}
            onChange={set("from")}
            aria-invalid={invalidRange}
            aria-describedby={invalidRange ? "pa-range-err" : undefined}
            style={inputStyle(t, invalidRange)}
          />
        </div>
        <div>
          <label htmlFor="pa-to" style={labelStyle(t)}>To</label>
          <input
            id="pa-to"
            type="date"
            value={draft.to}
            min={draft.from || undefined}
            onChange={set("to")}
            aria-invalid={invalidRange}
            aria-describedby={invalidRange ? "pa-range-err" : undefined}
            style={inputStyle(t, invalidRange)}
          />
        </div>
      </div>
      {invalidRange ? (
        <p id="pa-range-err" role="alert" style={{ margin: "8px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
          The start date must be on or before the end date.
        </p>
      ) : null}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <PrimaryButton type="submit" size="sm" disabled={invalidRange}>Apply filters</PrimaryButton>
        <Button type="button" size="sm" variant="secondary" onClick={onReset}>Clear</Button>
      </div>
    </form>
  );
}

function Pager({ t, page, totalPages, totalItems, onPage, disabled }) {
  const last = Math.max(1, Number(totalPages) || 1);
  const items = Number.isFinite(Number(totalItems)) ? Number(totalItems) : 0;
  return (
    <nav
      aria-label="Pagination"
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: 12 }}
    >
      <span style={{ fontSize: FONT_SIZE.bodySmall, color: t.textSub }} aria-live="polite">
        Page {page + 1} of {last} · {items} {items === 1 ? "item" : "items"}
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        <Button size="sm" variant="secondary" icon={ChevronLeft} disabled={disabled || page <= 0} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button size="sm" variant="secondary" icon={ChevronRight} disabled={disabled || page + 1 >= last} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}

function DetailList({ t, rows }) {
  return (
    <dl style={{ margin: 0, display: "grid", gap: 12 }}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt style={{ fontSize: FONT_SIZE.caption, fontWeight: 400, color: t.textSub, textTransform: "uppercase" }}>
            {label}
          </dt>
          <dd style={{ margin: "2px 0 0", fontSize: FONT_SIZE.body, color: t.text, overflowWrap: "anywhere" }}>
            {value === null || value === undefined || value === "" ? "—" : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ListBlock({ t, list, columns, emptyTitle, emptyMessage, onRetry, onPage, onRow }) {
  const { state, page } = list;
  if (state.status === "error") {
    return <ErrorState t={t} message={state.error} onRetry={onRetry} />;
  }
  if (state.status === "loading" && !state.data) {
    return <LoadingState t={t} label="Loading…" />;
  }
  const data = state.data;
  const items = data && Array.isArray(data.items) ? data.items : [];
  if (items.length === 0) {
    return (
      <>
        <EmptyState t={t} title={emptyTitle} message={emptyMessage} />
        {page > 0 ? (
          // A later page can be empty after data changes — give a way back.
          <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
            <Button size="sm" variant="secondary" onClick={() => onPage(0)}>Go to first page</Button>
          </div>
        ) : null}
      </>
    );
  }
  return (
    <div aria-busy={state.status === "loading"} style={{ opacity: state.status === "loading" ? 0.6 : 1 }}>
      <div style={{ ...cardStyle(t), padding: 4, ...tableVars(t) }}>
        <ResponsiveTable columns={columns} rows={items} rowKey="id" onRowClick={onRow} />
      </div>
      <Pager
        t={t}
        page={page}
        totalPages={data.totalPages}
        totalItems={data.totalItems ?? items.length}
        onPage={onPage}
        disabled={state.status === "loading"}
      />
    </div>
  );
}

/* ================= ACTIVITY + AUDIT TABS ================= */

function ActivityList({ t, scope, filters, resetKey }) {
  const cfg = SCOPE[scope];
  const list = usePagedList(cfg.attempts, filters, resetKey);
  const [detail, setDetail] = useState(null);

  const columns = [
    {
      key: "student",
      label: scope === "super" ? "Student" : "Employee",
      primary: true,
      render: (r) => (
        <span>
          {r.studentName ? <span style={{ overflowWrap: "anywhere" }}>{r.studentName}</span> : null}
          {r.studentName ? <br /> : null}
          <span style={{ color: t.textSub, overflowWrap: "anywhere" }}>{r.studentEmail || "—"}</span>
        </span>
      ),
    },
    {
      key: "topic",
      label: "Topic",
      render: (r) => <span style={{ overflowWrap: "anywhere" }}>{[r.subject, r.topic].filter(Boolean).join(" · ") || "—"}</span>,
    },
    { key: "mode", label: "Mode", render: (r) => MODE_LABEL[r.mode] || r.mode || "—" },
    {
      key: "score",
      label: "Score",
      numeric: true,
      render: (r) =>
        r.status === "SUBMITTED" ? scoreText(r) : <Chip t={t} tone="warning">In progress</Chip>,
    },
    { key: "date", label: "Date", render: (r) => formatDate(r.submittedAt || r.startedAt) },
    {
      key: "act",
      label: "",
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={(e) => {
            e.stopPropagation();
            setDetail(r);
          }}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <>
      <ListBlock
        t={t}
        list={list}
        columns={columns}
        emptyTitle="No practice attempts"
        emptyMessage="Nothing matches these filters yet."
        onRetry={list.reload}
        onPage={list.setPage}
        onRow={setDetail}
      />
      <ResponsiveModal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Attempt details"
        panelStyle={modalVars(t)}
        footer={<Button variant="secondary" onClick={() => setDetail(null)}>Close</Button>}
      >
        {detail ? (
          <DetailList
            t={t}
            rows={[
              [scope === "super" ? "Student" : "Employee", detail.studentName],
              ["Email", detail.studentEmail],
              ["Subject", detail.subject],
              ["Topic", detail.topic],
              ["Exam type", detail.examType],
              ["Mode", MODE_LABEL[detail.mode] || detail.mode],
              ["Status", detail.status === "SUBMITTED" ? "Submitted" : "In progress"],
              ["Score", scoreText(detail)],
              ["Started", formatDateTime(detail.startedAt)],
              ["Submitted", formatDateTime(detail.submittedAt)],
              ["Attempt ID", detail.id],
              ...(scope === "super" ? [["Organization ID", detail.organizationId]] : []),
            ]}
          />
        ) : null}
      </ResponsiveModal>
    </>
  );
}

function AuditList({ t, scope, filters, resetKey }) {
  const cfg = SCOPE[scope];
  const list = usePagedList(cfg.audit, filters, resetKey);
  const [detail, setDetail] = useState(null);

  const columns = [
    { key: "when", label: "When", primary: true, render: (r) => formatDateTime(r.createdAt) },
    { key: "action", label: "Action", render: (r) => <Chip t={t}>{r.action || "—"}</Chip> },
    { key: "actor", label: "By", render: (r) => <span style={{ overflowWrap: "anywhere" }}>{r.actor || "—"}</span> },
    { key: "target", label: "Target", render: (r) => <span style={{ overflowWrap: "anywhere" }}>{String(r.target || "—")}</span> },
    {
      key: "act",
      label: "",
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={(e) => {
            e.stopPropagation();
            setDetail(r);
          }}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <>
      <ListBlock
        t={t}
        list={list}
        columns={columns}
        emptyTitle="No audit entries"
        emptyMessage="Nothing matches these filters yet."
        onRetry={list.reload}
        onPage={list.setPage}
        onRow={setDetail}
      />
      <ResponsiveModal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Audit entry"
        panelStyle={modalVars(t)}
        footer={<Button variant="secondary" onClick={() => setDetail(null)}>Close</Button>}
      >
        {detail ? (
          <DetailList
            t={t}
            rows={[
              ["When", formatDateTime(detail.createdAt)],
              ["Action", detail.action],
              ["By", detail.actor],
              ["Target", String(detail.target || "")],
              ["Detail", detail.detail],
              ["Entry ID", detail.id],
            ]}
          />
        ) : null}
      </ResponsiveModal>
    </>
  );
}

/* ================= TRAINER TEMPLATES TAB ================= */

function TemplatesList({ t, scope, filters, resetKey }) {
  const cfg = SCOPE[scope];
  const list = usePagedList(cfg.templates, filters, resetKey);
  const [detail, setDetail] = useState(null);

  const columns = [
    {
      key: "title",
      label: "Template",
      primary: true,
      render: (r) => <span style={{ fontWeight: 400, overflowWrap: "anywhere" }}>{r.title || "Untitled"}</span>,
    },
    { key: "trainer", label: "Trainer", render: (r) => <span style={{ overflowWrap: "anywhere" }}>{r.trainerEmail || "—"}</span> },
    { key: "quizType", label: "Type", render: (r) => r.quizType || "—" },
    { key: "difficulty", label: "Difficulty", render: (r) => r.difficulty || "—" },
    { key: "questions", label: "Questions", numeric: true, render: (r) => r.questionCount ?? 0 },
    { key: "source", label: "Source", render: (r) => <Chip t={t}>{SOURCE_LABEL[r.source] || r.source || "—"}</Chip> },
    { key: "batches", label: "Batches", numeric: true, render: (r) => r.assignedBatchCount ?? 0 },
    { key: "created", label: "Created", render: (r) => formatDate(r.createdAt) },
    {
      key: "act",
      label: "",
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={(e) => {
            e.stopPropagation();
            setDetail(r);
          }}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <>
      <ListBlock
        t={t}
        list={list}
        columns={columns}
        emptyTitle="No trainer templates"
        emptyMessage="Nothing matches these filters yet."
        onRetry={list.reload}
        onPage={list.setPage}
        onRow={setDetail}
      />
      <ResponsiveModal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Template details"
        panelStyle={modalVars(t)}
        footer={<Button variant="secondary" onClick={() => setDetail(null)}>Close</Button>}
      >
        {detail ? (
          <DetailList
            t={t}
            rows={[
              ["Title", detail.title],
              ["Trainer", detail.trainerEmail],
              ["Type", detail.quizType],
              ["Difficulty", detail.difficulty],
              ["Questions", detail.questionCount],
              ["Source", SOURCE_LABEL[detail.source] || detail.source],
              ["Assigned batches", detail.assignedBatchCount],
              ["Created", formatDateTime(detail.createdAt)],
              ["Template ID", detail.id],
              ...(scope === "super" ? [["Organization ID", detail.organizationId]] : []),
            ]}
          />
        ) : null}
      </ResponsiveModal>
    </>
  );
}

/* ================= PAPERS TAB (super admin) ================= */

function PapersTab({ t }) {
  const thisYear = new Date().getFullYear();
  const [form, setForm] = useState({ file: null, exam: EXAM_TYPES[0].value, subject: "", year: "" });
  const [fileKey, setFileKey] = useState(0);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploadError, setUploadError] = useState("");

  const [draftsN, setDraftsN] = useState(0);
  const [draftsResult, setDraftsResult] = useState({ n: null, items: [], error: "" });
  const [preview, setPreview] = useState(null);
  const [disabledIds, setDisabledIds] = useState(() => new Set());
  const [confirmQ, setConfirmQ] = useState(null);
  const [qBusy, setQBusy] = useState(false);
  const [qError, setQError] = useState("");
  const [publishing, setPublishing] = useState(null);
  const [pubBusy, setPubBusy] = useState(false);
  const [pubError, setPubError] = useState("");
  const loadDrafts = useCallback(() => setDraftsN((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    getPracticePaperDrafts()
      .then((raw) => {
        if (cancelled) return;
        const list = Array.isArray(raw) ? raw : [];
        setDraftsResult({ n: draftsN, items: list.map((d, i) => normalizeDraft(d, i)), error: "" });
      })
      .catch((err) => {
        if (!cancelled) {
          setDraftsResult({ n: draftsN, items: [], error: apiErrorMessage(err, "Could not load draft papers.") });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [draftsN]);

  const draftsSettled = draftsResult.n === draftsN;
  const drafts = {
    status: !draftsSettled ? "loading" : draftsResult.error ? "error" : "ready",
    items: draftsResult.items,
    error: draftsResult.error,
  };

  const clearError = (k) => setErrors((er) => (er[k] ? { ...er, [k]: undefined } : er));

  const setField = (k) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    clearError(k);
  };

  const validate = () => {
    const e = {};
    if (!form.file) {
      e.file = "Choose a file to upload.";
    } else {
      const name = String(form.file.name || "");
      const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
      if (!ALLOWED_EXT.includes(ext)) {
        e.file = `Unsupported file type. Use ${ALLOWED_EXT.map((x) => `.${x}`).join(", ")}.`;
      } else if (form.file.size === 0) {
        e.file = "This file is empty. Choose a different file.";
      } else if (form.file.size > MAX_FILE_BYTES) {
        e.file = `The file is larger than ${MAX_FILE_MB} MB.`;
      }
    }
    const subject = form.subject.trim();
    if (!subject) e.subject = "Enter the subject.";
    else if (subject.length > TOPIC_MAX) e.subject = `Use at most ${TOPIC_MAX} characters.`;
    const yearText = String(form.year).trim();
    const year = Number(yearText);
    if (!yearText) e.year = "Enter the exam year.";
    else if (!/^\d{4}$/.test(yearText) || !Number.isInteger(year) || year < 1980 || year > thisYear) {
      e.year = `Enter a 4-digit year from 1980 to ${thisYear}.`;
    }
    return e;
  };

  const onUpload = async (ev) => {
    ev.preventDefault();
    if (uploading) return;
    setNotice("");
    setUploadError("");
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setUploading(true);
    try {
      await uploadPracticePaper({
        file: form.file,
        exam: form.exam,
        subject: form.subject.trim(),
        year: Number(String(form.year).trim()),
      });
      setForm((f) => ({ ...f, file: null, subject: "", year: "" }));
      setFileKey((k) => k + 1);
      setErrors({});
      setNotice("Paper uploaded as a draft. Preview the questions, then publish.");
      loadDrafts();
    } catch (err) {
      setUploadError(apiErrorMessage(err, "The upload failed. Try again."));
    } finally {
      setUploading(false);
    }
  };

  const onDisable = async () => {
    if (!confirmQ || qBusy) return;
    setQBusy(true);
    setQError("");
    try {
      await disablePracticeQuestion(confirmQ);
      setDisabledIds((s) => new Set(s).add(confirmQ));
      setConfirmQ(null);
    } catch (err) {
      setQError(apiErrorMessage(err, "Could not disable this question."));
    } finally {
      setQBusy(false);
    }
  };

  const onPublish = async () => {
    if (!publishing || pubBusy) return;
    setPubBusy(true);
    setPubError("");
    try {
      await publishPracticePaper(publishing.id);
      setPublishing(null);
      setNotice("Paper published.");
      loadDrafts();
    } catch (err) {
      setPubError(apiErrorMessage(err, "Could not publish this paper."));
    } finally {
      setPubBusy(false);
    }
  };

  const closePreview = () => {
    if (qBusy) return; // do not drop the dialog while a disable request is in flight
    setPreview(null);
    setConfirmQ(null);
    setQError("");
  };

  const columns = [
    {
      key: "paper",
      label: "Paper",
      primary: true,
      render: (r) => (
        <span>
          <span style={{ overflowWrap: "anywhere" }}>
            {[r.exam, r.subject].filter(Boolean).join(" · ") || "Untitled paper"}
          </span>
          <br />
          <span style={{ color: t.textSub }}>{sourceLabel(r.year)}</span>
        </span>
      ),
    },
    { key: "count", label: "Questions", numeric: true, render: (r) => r.questionCount },
    { key: "date", label: "Uploaded", render: (r) => formatDate(r.createdAt) },
    {
      key: "act",
      label: "",
      render: (r) => (
        <span style={{ display: "inline-flex", gap: 8, flexWrap: "wrap" }}>
          <Button size="sm" variant="secondary" icon={Eye} onClick={() => setPreview(r)}>Preview</Button>
          <PrimaryButton
            size="sm"
            icon={CheckCircle2}
            onClick={() => {
              setPubError("");
              setPublishing(r);
            }}
          >
            Publish
          </PrimaryButton>
        </span>
      ),
    },
  ];

  const disabledInPaper = publishing?.questions
    ? publishing.questions.filter((q) => q.disabled || disabledIds.has(q.id)).length
    : 0;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Upload form */}
      <form onSubmit={onUpload} noValidate style={{ ...cardStyle(t), padding: 16 }} aria-label="Upload a previous-year paper">
        <p style={{ margin: "0 0 12px", fontSize: FONT_SIZE.sectionTitle, fontWeight: 400, color: t.text }}>
          Upload a previous-year paper
        </p>
        <fieldset disabled={uploading} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
          <div className="pa-filters">
            <div>
              <label htmlFor="pp-exam" style={labelStyle(t)}>Exam type</label>
              <select id="pp-exam" value={form.exam} onChange={setField("exam")} style={inputStyle(t)}>
                {EXAM_TYPES.map((x) => (
                  <option key={x.value} value={x.value}>{x.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pp-subject" style={labelStyle(t)}>Subject</label>
              <input
                id="pp-subject"
                value={form.subject}
                onChange={setField("subject")}
                maxLength={TOPIC_MAX}
                autoComplete="off"
                aria-required="true"
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={errors.subject ? "pp-subject-err" : undefined}
                style={inputStyle(t, Boolean(errors.subject))}
              />
              {errors.subject ? <FieldError t={t} id="pp-subject-err">{errors.subject}</FieldError> : null}
            </div>
            <div>
              <label htmlFor="pp-year" style={labelStyle(t)}>Year</label>
              <input
                id="pp-year"
                type="number"
                inputMode="numeric"
                value={form.year}
                onChange={setField("year")}
                min={1980}
                max={thisYear}
                step={1}
                aria-required="true"
                aria-invalid={Boolean(errors.year)}
                aria-describedby={errors.year ? "pp-year-err" : undefined}
                style={inputStyle(t, Boolean(errors.year))}
              />
              {errors.year ? <FieldError t={t} id="pp-year-err">{errors.year}</FieldError> : null}
            </div>
            <div>
              <label htmlFor="pp-file" style={labelStyle(t)}>File</label>
              <input
                key={fileKey}
                id="pp-file"
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setForm((f) => ({ ...f, file }));
                  clearError("file");
                }}
                aria-required="true"
                aria-invalid={Boolean(errors.file)}
                aria-describedby={errors.file ? "pp-file-err" : "pp-file-hint"}
                style={{ ...inputStyle(t, Boolean(errors.file)), height: "auto", padding: 8 }}
              />
              <span id="pp-file-hint" style={{ fontSize: FONT_SIZE.caption, color: t.textSub }}>
                PDF, DOC, DOCX or TXT · up to {MAX_FILE_MB} MB
              </span>
              {errors.file ? <FieldError t={t} id="pp-file-err">{errors.file}</FieldError> : null}
            </div>
          </div>
        </fieldset>
        {uploadError ? (
          <p role="alert" style={{ margin: "10px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>{uploadError}</p>
        ) : null}
        <div style={{ marginTop: 12 }}>
          <PrimaryButton type="submit" icon={Upload} disabled={uploading}>
            {uploading ? "Uploading…" : "Upload paper"}
          </PrimaryButton>
        </div>
      </form>

      {notice ? (
        <p role="status" style={{ margin: 0, fontSize: FONT_SIZE.body, color: t.statusCompletedText }}>{notice}</p>
      ) : null}

      {/* Drafts */}
      <div>
        <p style={{ margin: "0 0 10px", fontSize: FONT_SIZE.sectionTitle, fontWeight: 400, color: t.text }}>
          Draft papers
        </p>
        {drafts.status === "error" ? (
          <ErrorState t={t} message={drafts.error} onRetry={loadDrafts} />
        ) : drafts.status === "loading" && drafts.items.length === 0 ? (
          <LoadingState t={t} label="Loading drafts…" />
        ) : drafts.items.length === 0 ? (
          <EmptyState t={t} title="No draft papers" message="Uploaded papers wait here until you publish them." />
        ) : (
          <div
            aria-busy={drafts.status === "loading"}
            style={{ ...cardStyle(t), padding: 4, ...tableVars(t), opacity: drafts.status === "loading" ? 0.6 : 1 }}
          >
            <ResponsiveTable columns={columns} rows={drafts.items} rowKey="id" />
          </div>
        )}
      </div>

      {/* Preview */}
      <ResponsiveModal
        open={Boolean(preview)}
        onClose={closePreview}
        title={preview ? `${[preview.exam, preview.subject].filter(Boolean).join(" · ") || "Paper"} — ${sourceLabel(preview.year)}` : "Preview"}
        maxWidth={720}
        panelStyle={modalVars(t)}
        footer={<Button variant="secondary" disabled={qBusy} onClick={closePreview}>Close</Button>}
      >
        {preview && preview.questions === null ? (
          <EmptyState
            t={t}
            title="No questions to preview"
            message="The drafts response did not include the questions."
          />
        ) : null}
        {preview && preview.questions && preview.questions.length === 0 ? (
          <EmptyState t={t} title="No questions found" message="The upload produced no questions." />
        ) : null}
        {preview && preview.questions && preview.questions.length > 0 ? (
          <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 12 }}>
            {preview.questions.map((q, i) => {
              const isOff = q.disabled || disabledIds.has(q.id);
              return (
                <li key={`${q.id}-${i}`} style={{ ...cardStyle(t), padding: 14, opacity: isOff ? 0.65 : 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                    <p style={{ margin: 0, fontSize: FONT_SIZE.body, color: t.text, fontWeight: 400, overflowWrap: "anywhere" }}>
                      {i + 1}. {q.text || "Untitled question"}
                    </p>
                    {isOff ? <Chip t={t} tone="danger">Disabled</Chip> : null}
                  </div>
                  {q.options.length > 0 ? (
                    <ul style={{ margin: "8px 0 0", paddingLeft: 18, color: t.text, fontSize: FONT_SIZE.body, overflowWrap: "anywhere" }}>
                      {q.options.map((o, oi) => (
                        <li key={`${o.id}-${oi}`} style={{ fontWeight: o.correct ? 400 : undefined }}>
                          {o.text}
                          {o.correct ? " ✓" : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {q.answerText ? (
                    <p style={{ margin: "8px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.textSub, overflowWrap: "anywhere" }}>Answer: {q.answerText}</p>
                  ) : null}
                  {q.explanation ? (
                    <p style={{ margin: "6px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.textSub, overflowWrap: "anywhere" }}>{q.explanation}</p>
                  ) : null}
                  {!isOff ? (
                    <div style={{ marginTop: 10 }}>
                      {confirmQ === q.id ? (
                        <div role="alert" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ fontSize: FONT_SIZE.bodySmall, color: t.text }}>Disable this question?</span>
                          <Button size="sm" variant="danger" disabled={qBusy} onClick={onDisable}>
                            {qBusy ? "Disabling…" : "Yes, disable"}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={qBusy}
                            onClick={() => {
                              setConfirmQ(null);
                              setQError("");
                            }}
                          >
                            Cancel
                          </Button>
                          {qError ? <span style={{ fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>{qError}</span> : null}
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Ban}
                          disabled={qBusy}
                          onClick={() => {
                            setQError("");
                            setConfirmQ(q.id);
                          }}
                        >
                          Disable question
                        </Button>
                      )}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : null}
      </ResponsiveModal>

      {/* Publish confirm */}
      <ResponsiveModal
        open={Boolean(publishing)}
        onClose={() => (pubBusy ? undefined : setPublishing(null))}
        title="Publish this paper?"
        maxWidth={460}
        panelStyle={modalVars(t)}
        footer={
          <>
            <Button variant="secondary" disabled={pubBusy} onClick={() => setPublishing(null)}>Cancel</Button>
            <PrimaryButton disabled={pubBusy} onClick={onPublish}>{pubBusy ? "Publishing…" : "Publish"}</PrimaryButton>
          </>
        }
      >
        {publishing ? (
          <div style={{ color: t.text, fontSize: FONT_SIZE.body, display: "grid", gap: 8 }}>
            <p style={{ margin: 0, overflowWrap: "anywhere" }}>
              {[publishing.exam, publishing.subject].filter(Boolean).join(" · ") || "Untitled paper"} — {sourceLabel(publishing.year)} (
              {publishing.questionCount} {publishing.questionCount === 1 ? "question" : "questions"}). Students will see these questions in Exam quizzes.
            </p>
            {disabledInPaper > 0 ? (
              <p style={{ margin: 0, color: t.textSub }}>
                {disabledInPaper} disabled {disabledInPaper === 1 ? "question stays" : "questions stay"} out.
              </p>
            ) : null}
            {pubError ? <p role="alert" style={{ margin: 0, color: t.overdueText }}>{pubError}</p> : null}
          </div>
        ) : null}
      </ResponsiveModal>
    </div>
  );
}

function FieldError({ t, id, children }) {
  return (
    <p id={id} role="alert" style={{ margin: "4px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
      {children}
    </p>
  );
}

/* ================= PANEL ================= */

export default function PracticeActivityPanel({ scope = "admin", hideHeader = false }) {
  const { t } = usePracticeTheme();
  const cfg = SCOPE[scope] || SCOPE.admin;
  const isSuper = scope === "super";
  const [tab, setTab] = useState("activity");
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [resetKey, setResetKey] = useState(0);

  const tabs = [
    { id: "activity", label: "Activity", icon: <Activity size={14} aria-hidden="true" /> },
    { id: "audit", label: "Audit", icon: <ScrollText size={14} aria-hidden="true" /> },
    { id: "templates", label: "Trainer templates", icon: <ClipboardList size={14} aria-hidden="true" /> },
    ...(isSuper ? [{ id: "papers", label: "Papers", icon: <FileUp size={14} aria-hidden="true" /> }] : []),
  ];

  const apply = () => {
    if (draft.from && draft.to && draft.from > draft.to) return; // belt-and-braces; the form also blocks this
    setFilters({ ...draft, email: draft.email.trim(), topic: draft.topic.trim() });
    setResetKey((k) => k + 1);
  };
  const reset = () => {
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setResetKey((k) => k + 1);
  };

  // Audit and template rows are not topic-based, so the topic filter is not sent there.
  const auditFilters = { email: filters.email, from: filters.from, to: filters.to };

  return (
    <div className="pq-root" style={{ fontFamily: FONT_FAMILY, color: t.text }}>
      <PracticeStyles />
      <style>{`
        .pa-filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
        .pa-filters > div { display: grid; gap: 6px; align-content: start; min-width: 0; }
      `}</style>

      {hideHeader ? null : (
        <div className="mb-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-4 dark:border-slate-700 dark:from-slate-800 dark:to-slate-800 sm:mb-5 sm:px-6 sm:py-5">
          <h2 className="text-xl font-normal text-slate-800 dark:text-white sm:text-2xl">{cfg.title}</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{cfg.subtitle}</p>
        </div>
      )}

      <div className="pa-tabs-normal">
        <style>{TABS_NORMAL_CSS}</style>
        <ScrollTabs ariaLabel={`${cfg.title} sections`} value={tab} onChange={setTab} tabs={tabs} style={{ marginBottom: 14 }} />
      </div>

      {tab !== "papers" ? (
        <FilterBar
          t={t}
          draft={draft}
          setDraft={setDraft}
          onApply={apply}
          onReset={reset}
          showTopic={tab === "activity"}
          emailLabel={tab === "templates" ? "Trainer email" : isSuper ? "Student email" : "Employee email"}
        />
      ) : null}

      <div role="tabpanel" aria-label={tabs.find((x) => x.id === tab)?.label}>
        {tab === "activity" ? <ActivityList t={t} scope={scope} filters={filters} resetKey={resetKey} /> : null}
        {tab === "audit" ? <AuditList t={t} scope={scope} filters={auditFilters} resetKey={resetKey} /> : null}
        {tab === "templates" ? <TemplatesList t={t} scope={scope} filters={auditFilters} resetKey={resetKey} /> : null}
        {tab === "papers" && isSuper ? <PapersTab t={t} /> : null}
      </div>
    </div>
  );
}