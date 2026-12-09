"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import PracticeActivityPanel, {
  PracticeViewSwitch,
  getPracticeHeader,
} from "@/components/practice/PracticeActivityPanel";
import {
  getQuizSuperAdminReport,
  getAssignmentSuperAdminReport,
  getCodingProblemSuperAdminReport,
  getStudyPlanSuperAdminReport,
  getQuizAttemptsByQuizId,
  getSubmissionsByAssignment,
  getAssignmentsByProblemIdSuperAdmin,
  getStudyPlanItemsSuperAdmin,
} from "../../services/assessmentService";
import {
  FileQuestion,
  ClipboardList,
  Code2,
  BookOpen,
  Search,
  ChevronDown,
  ChevronRight,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Building2,
  X,
  RotateCw,
} from "lucide-react";

/* =====================================================================
   NOTE ON ASSUMPTIONS
   - Import path "../../services/assessmentService" assumes this file lives
     two levels below the folder that holds assessmentService.js. Adjust the
     path to match your actual project structure.
   - Styling uses Tailwind utility classes (no dynamic class-name
     interpolation, so nothing gets purged in production builds).
   - UI / validation hardening only — no business logic, endpoints or
     data shapes were changed.
===================================================================== */

const SEARCH_MAX = 100;

const TABS = [
  { key: "quiz", label: "Quiz", icon: FileQuestion, accent: "blue" },
  {
    key: "assignment",
    label: "Assignment",
    icon: ClipboardList,
    accent: "orange",
  },
  { key: "problem", label: "Coding Problem", icon: Code2, accent: "green" },
  { key: "studyplan", label: "Study Plan", icon: BookOpen, accent: "purple" },
];

// Soft accents (used for badges / tab underline / search focus ring)
const ACCENTS = {
  blue: {
    text: "text-blue-600 dark:text-blue-400",
    bgSoft: "bg-blue-50",
    bgSolid: "bg-blue-600",
    border: "border-blue-600",
    ring: "focus:ring-blue-500",
    badgeBg: "bg-blue-100 dark:bg-blue-500/20",
    badgeText: "text-blue-700 dark:text-blue-300",
    iconBg: "bg-blue-100",
  },
  orange: {
    text: "text-orange-600 dark:text-orange-400",
    bgSoft: "bg-orange-50",
    bgSolid: "bg-orange-500",
    border: "border-orange-500",
    ring: "focus:ring-orange-500",
    badgeBg: "bg-orange-100 dark:bg-orange-500/20",
    badgeText: "text-orange-700 dark:text-orange-300",
    iconBg: "bg-orange-100",
  },
  green: {
    text: "text-emerald-600 dark:text-emerald-400",
    bgSoft: "bg-emerald-50",
    bgSolid: "bg-emerald-600",
    border: "border-emerald-600",
    ring: "focus:ring-emerald-500",
    badgeBg: "bg-emerald-100 dark:bg-emerald-500/20",
    badgeText: "text-emerald-700 dark:text-emerald-300",
    iconBg: "bg-emerald-100",
  },
  purple: {
    text: "text-purple-600 dark:text-purple-400",
    bgSoft: "bg-purple-50",
    bgSolid: "bg-purple-600",
    border: "border-purple-600",
    ring: "focus:ring-purple-500",
    badgeBg: "bg-purple-100 dark:bg-purple-500/20",
    badgeText: "text-purple-700 dark:text-purple-300",
    iconBg: "bg-purple-100",
  },
};

// Dashboard-style white stat cards: pastel icon tile + coloured hint line.
// All four cards share one neutral look: black icon on a light-gray tile.
const NEUTRAL_TILE = {
  tile: "bg-slate-100 dark:bg-slate-800",
  icon: "text-slate-900 dark:text-white",
  hint: "text-slate-500 dark:text-slate-400",
  activeBorder: "border-slate-400 dark:border-slate-500",
};
const TILES = {
  blue: NEUTRAL_TILE,
  orange: NEUTRAL_TILE,
  green: NEUTRAL_TILE,
  purple: NEUTRAL_TILE,
};

// Heading + subheading shown at the top of the page, driven by the
// currently active tab.
const HEADER_META = {
  quiz: {
    title: "Quiz Management",
    subtitle: "Manage all quizzes created across organizations",
  },
  assignment: {
    title: "Assignment Management",
    subtitle: "Manage all assignments created across organizations",
  },
  problem: {
    title: "Coding Problem Management",
    subtitle: "Manage all coding problems created across organizations",
  },
  studyplan: {
    title: "Study Plan Management",
    subtitle: "Manage all study plans created across organizations",
  },
};

const CARD_WRAP =
  "overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900";

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function sum(list, key) {
  return list.reduce((acc, item) => acc + (Number(item[key]) || 0), 0);
}

function plural(n, one, many) {
  return n === 1 ? one : many;
}

// Display-only helper for the small coloured line under each stat label.
function statHint(key, rows) {
  switch (key) {
    case "quiz":
      return `${sum(rows, "attemptCount")} total attempts`;
    case "assignment":
      return `${sum(rows, "submissionCount")} total submissions`;
    case "problem":
      return `${rows.filter((r) => r.isActive).length} currently active`;
    case "studyplan":
      return `${sum(rows, "itemCount")} total items`;
    default:
      return "";
  }
}

// Keyboard + mouse behaviour shared by every expandable table row.
function rowProps(isOpen, toggle) {
  return {
    onClick: toggle,
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    },
    tabIndex: 0,
    "aria-expanded": isOpen,
    className:
      "cursor-pointer transition hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400 dark:hover:bg-slate-700/60 dark:focus-visible:bg-slate-700/60",
  };
}

/* --------------------------- small pieces --------------------------- */

// Same lavender banner used by every view of this page.
function PageHeader({ title, subtitle, animKey }) {
  return (
    <div
      key={animKey}
      className="assessment-tab-fade mb-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-4 dark:border-slate-700 dark:from-slate-800 dark:to-slate-800 sm:mb-5 sm:px-6 sm:py-5"
    >
      <h1 className="text-xl font-normal text-slate-800 dark:text-white sm:text-2xl">
        {title}
      </h1>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        {subtitle}
      </p>
    </div>
  );
}

// Clickable, colored stat card. Doubles as a tab switcher — clicking any
// card changes the active tab (and drives the page heading) just like
// clicking the tab strip below it does.
function StatCard({ icon: Icon, label, value, accent, hint, isActive, onClick }) {
  const t = TILES[accent];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={`flex items-center gap-3 rounded-xl border bg-white p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:bg-slate-900 ${
        isActive
          ? `${t.activeBorder} shadow-md`
          : "border-slate-200 hover:shadow-md dark:border-slate-700"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${t.tile}`}
      >
        <Icon className={`h-[18px] w-[18px] ${t.icon}`} strokeWidth={2} aria-hidden="true" />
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
    </button>
  );
}

function EmptyState({ icon: Icon, message }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
        <Icon className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
      </div>
      <p className="max-w-md break-words px-4 text-sm font-normal text-slate-500 dark:text-slate-400">
        {message}
      </p>
    </div>
  );
}

function StatusBadge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-normal text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-normal text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Inactive
    </span>
  );
}

function OrgBadge({ organizationId }) {
  if (
    organizationId === null ||
    organizationId === undefined ||
    organizationId === ""
  ) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-normal text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> Standalone
      </span>
    );
  }
  return (
    <span className="inline-flex max-w-[160px] items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-normal text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
      <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{organizationId}</span>
    </span>
  );
}

function SearchBar({ value, onChange, placeholder, accent }) {
  const a = ACCENTS[accent];
  return (
    <div className="relative w-full sm:max-w-xs">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
        aria-hidden="true"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder.replace(/…$/, "")}
        maxLength={SEARCH_MAX}
        autoComplete="off"
        spellCheck={false}
        className={`w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-700 shadow-sm outline-none transition focus:border-transparent focus:ring-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${a.ring}`}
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

/* ----------------------- row-expand drill-downs ---------------------- */

function QuizAttemptsPanel({ quizId }) {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, error: null, rows: [] });
    getQuizAttemptsByQuizId(quizId)
      .then((res) => {
        if (!alive) return;
        const rows = Array.isArray(res.data) ? res.data : [];
        setState({ loading: false, error: null, rows });
      })
      .catch(() => {
        if (!alive) return;
        setState({
          loading: false,
          error: "Couldn't load attempts for this quiz.",
          rows: [],
        });
      });
    return () => {
      alive = false;
    };
  }, [quizId]);

  if (state.loading) return <InlineLoading label="Loading attempts…" />;
  if (state.error) return <InlineError message={state.error} />;
  if (state.rows.length === 0)
    return <InlineEmpty message="No attempts yet for this quiz." />;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <th className="px-4 py-2 font-normal">Student</th>
            <th className="px-4 py-2 font-normal">Score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {state.rows.map((row, i) => (
            <tr key={row.id ?? i}>
              <td className="break-all px-4 py-2 text-slate-700 dark:text-slate-200">
                {row.userEmail ?? "—"}
              </td>
              <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{row.score ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AssignmentSubmissionsPanel({ assignmentId }) {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, error: null, rows: [] });
    getSubmissionsByAssignment(assignmentId)
      .then((res) => {
        if (!alive) return;
        const rows = Array.isArray(res.data) ? res.data : [];
        setState({ loading: false, error: null, rows });
      })
      .catch(() => {
        if (!alive) return;
        setState({
          loading: false,
          error: "Couldn't load submissions for this assignment.",
          rows: [],
        });
      });
    return () => {
      alive = false;
    };
  }, [assignmentId]);

  if (state.loading) return <InlineLoading label="Loading submissions…" />;
  if (state.error) return <InlineError message={state.error} />;
  if (state.rows.length === 0)
    return <InlineEmpty message="No submissions yet for this assignment." />;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <th className="px-4 py-2 font-normal">Student</th>
            <th className="px-4 py-2 font-normal">Status</th>
            <th className="px-4 py-2 font-normal">Marks</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {state.rows.map((row, i) => (
            <tr key={row.id ?? i}>
              <td className="break-all px-4 py-2 text-slate-700 dark:text-slate-200">
                {row.studentEmail ?? "—"}
              </td>
              <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{row.status ?? "—"}</td>
              <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{row.marks ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CodingProblemAssignmentsPanel({ problemId }) {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, error: null, rows: [] });
    getAssignmentsByProblemIdSuperAdmin(problemId)
      .then((res) => {
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          rows: Array.isArray(res.data) ? res.data : [],
        });
      })
      .catch(() => {
        if (!alive) return;
        setState({
          loading: false,
          error: "Couldn't load assigned batches.",
          rows: [],
        });
      });
    return () => {
      alive = false;
    };
  }, [problemId]);

  if (state.loading) return <InlineLoading label="Loading assigned batches…" />;
  if (state.error) return <InlineError message={state.error} />;
  if (state.rows.length === 0)
    return <InlineEmpty message="Not assigned to any batch yet." />;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <th className="px-4 py-2 font-normal">Batch</th>
            <th className="px-4 py-2 font-normal">Assigned By</th>
            <th className="px-4 py-2 font-normal">Due Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {state.rows.map((row, i) => (
            <tr key={row.assignmentId ?? i}>
              <td className="px-4 py-2 text-slate-700 dark:text-slate-200">{row.batchId ?? "—"}</td>
              <td className="break-all px-4 py-2 text-slate-700 dark:text-slate-200">
                {row.assignedByEmail ?? "—"}
              </td>
              <td className="px-4 py-2 text-slate-700 dark:text-slate-200">
                {formatDate(row.dueDate)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StudyPlanItemsPanel({ planId }) {
  const [state, setState] = useState({
    loading: true,
    error: null,
    sections: [],
  });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, error: null, sections: [] });
    getStudyPlanItemsSuperAdmin(planId)
      .then((res) => {
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          sections: Array.isArray(res.data?.sections) ? res.data.sections : [],
        });
      })
      .catch(() => {
        if (!alive) return;
        setState({
          loading: false,
          error: "Couldn't load items for this study plan.",
          sections: [],
        });
      });
    return () => {
      alive = false;
    };
  }, [planId]);

  if (state.loading) return <InlineLoading label="Loading items…" />;
  if (state.error) return <InlineError message={state.error} />;

  const allItems = state.sections.flatMap((s) =>
    Array.isArray(s?.items) ? s.items : [],
  );
  if (allItems.length === 0)
    return <InlineEmpty message="No items in this study plan." />;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <th className="px-4 py-2 font-normal">Problem</th>
            <th className="px-4 py-2 font-normal">Difficulty</th>
            <th className="px-4 py-2 font-normal">Marks</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {allItems.map((item, i) => (
            <tr key={item.id ?? i}>
              <td className="break-words px-4 py-2 text-slate-700 dark:text-slate-200">
                {item.problemTitle ?? "—"}
              </td>
              <td className="px-4 py-2 text-slate-700 dark:text-slate-200">
                {item.problemDifficulty ?? "—"}
              </td>
              <td className="px-4 py-2 text-slate-700 dark:text-slate-200">
                {item.problemTotalMarks ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InlineLoading({ label }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 px-4 py-4 text-sm text-slate-500 dark:text-slate-400"
    >
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {label}
    </div>
  );
}

function InlineError({ message }) {
  return (
    <div role="alert" className="flex items-center gap-2 px-4 py-4 text-sm text-rose-600 dark:text-rose-400">
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /> {message}
    </div>
  );
}

function InlineEmpty({ message }) {
  return <div className="px-4 py-4 text-sm text-slate-400 dark:text-slate-500">{message}</div>;
}

/* ------------------------------ tables ------------------------------- */

function ExpandHeaderCell() {
  return (
    <th className="w-10 px-4 py-3">
      <span className="sr-only">Expand row</span>
    </th>
  );
}

function Chevron({ open }) {
  return open ? (
    <ChevronDown className="h-4 w-4" aria-hidden="true" />
  ) : (
    <ChevronRight className="h-4 w-4" aria-hidden="true" />
  );
}

function QuizTable({ rows, expandedId, onToggle, emptyMessage }) {
  if (rows.length === 0)
    return <EmptyState icon={FileQuestion} message={emptyMessage ?? "No quizzes found."} />;
  return (
    <div className={CARD_WRAP}>
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <ExpandHeaderCell />
            <th className="px-4 py-3 font-normal">#</th>
            <th className="px-4 py-3 font-normal">Title</th>
            <th className="px-4 py-3 font-normal">Creator</th>
            <th className="px-4 py-3 font-normal">Batch</th>
            <th className="px-4 py-3 font-normal">Questions</th>
            <th className="px-4 py-3 font-normal">Attempts</th>
            <th className="px-4 py-3 font-normal">Organization</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {rows.map((row, i) => {
            const rowKey = row.id ?? `row-${i}`;
            const isOpen = expandedId === rowKey;
            return (
              <React.Fragment key={rowKey}>
                <tr {...rowProps(isOpen, () => onToggle(rowKey))}>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">
                    <Chevron open={isOpen} />
                  </td>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">{i + 1}</td>
                  <td className="max-w-[280px] break-words px-4 py-3 font-normal text-slate-800 dark:text-slate-100">
                    {row.title ?? "—"}
                  </td>
                  <td className="break-all px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.trainerEmail ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.batchId ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.questionCount ?? 0}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.attemptCount ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <OrgBadge organizationId={row.organizationId} />
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={8} className="bg-slate-50 px-4 py-3 dark:bg-slate-900">
                      <QuizAttemptsPanel quizId={row.id} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AssignmentTable({ rows, expandedId, onToggle, emptyMessage }) {
  if (rows.length === 0)
    return <EmptyState icon={ClipboardList} message={emptyMessage ?? "No assignments found."} />;
  return (
    <div className={CARD_WRAP}>
      <table className="w-full min-w-[860px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <ExpandHeaderCell />
            <th className="px-4 py-3 font-normal">#</th>
            <th className="px-4 py-3 font-normal">Title</th>
            <th className="px-4 py-3 font-normal">Creator</th>
            <th className="px-4 py-3 font-normal">Batch</th>
            <th className="px-4 py-3 font-normal">Deadline</th>
            <th className="px-4 py-3 font-normal">Submissions</th>
            <th className="px-4 py-3 font-normal">Created</th>
            <th className="px-4 py-3 font-normal">Organization</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {rows.map((row, i) => {
            const rowKey = row.id ?? `row-${i}`;
            const isOpen = expandedId === rowKey;
            return (
              <React.Fragment key={rowKey}>
                <tr {...rowProps(isOpen, () => onToggle(rowKey))}>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">
                    <Chevron open={isOpen} />
                  </td>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">{i + 1}</td>
                  <td className="max-w-[280px] break-words px-4 py-3 font-normal text-slate-800 dark:text-slate-100">
                    {row.title ?? "—"}
                  </td>
                  <td className="break-all px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.trainerEmail ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.batchId ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {formatDate(row.deadline)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.submissionCount ?? 0}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <OrgBadge organizationId={row.organizationId} />
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={9} className="bg-slate-50 px-4 py-3 dark:bg-slate-900">
                      <AssignmentSubmissionsPanel assignmentId={row.id} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ProblemTable({ rows, expandedId, onToggle, emptyMessage }) {
  if (rows.length === 0)
    return <EmptyState icon={Code2} message={emptyMessage ?? "No coding problems found."} />;
  return (
    <div className={CARD_WRAP}>
      <table className="w-full min-w-[960px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <ExpandHeaderCell />
            <th className="px-4 py-3 font-normal">#</th>
            <th className="px-4 py-3 font-normal">Title</th>
            <th className="px-4 py-3 font-normal">Creator</th>
            <th className="px-4 py-3 font-normal">Difficulty</th>
            <th className="px-4 py-3 font-normal">Total Marks</th>
            <th className="px-4 py-3 font-normal">Assigned Batches</th>
            <th className="px-4 py-3 font-normal">Created</th>
            <th className="px-4 py-3 font-normal">Status</th>
            <th className="px-4 py-3 font-normal">Organization</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {rows.map((row, i) => {
            const rowKey = row.id ?? `row-${i}`;
            const isOpen = expandedId === rowKey;
            return (
              <React.Fragment key={rowKey}>
                <tr {...rowProps(isOpen, () => onToggle(rowKey))}>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">
                    <Chevron open={isOpen} />
                  </td>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">{i + 1}</td>
                  <td className="max-w-[280px] break-words px-4 py-3 font-normal text-slate-800 dark:text-slate-100">
                    {row.title ?? "—"}
                  </td>
                  <td className="break-all px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.trainerEmail ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.difficulty ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.totalMarks ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.assignedBatchCount ?? 0}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge active={!!row.isActive} />
                  </td>
                  <td className="px-4 py-3">
                    <OrgBadge organizationId={row.organizationId} />
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={10} className="bg-slate-50 px-4 py-3 dark:bg-slate-900">
                      <CodingProblemAssignmentsPanel problemId={row.id} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StudyPlanTable({ rows, expandedId, onToggle, emptyMessage }) {
  if (rows.length === 0)
    return <EmptyState icon={BookOpen} message={emptyMessage ?? "No study plans found."} />;
  return (
    <div className={CARD_WRAP}>
      <table className="w-full min-w-[900px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <ExpandHeaderCell />
            <th className="px-4 py-3 font-normal">#</th>
            <th className="px-4 py-3 font-normal">Title</th>
            <th className="px-4 py-3 font-normal">Creator</th>
            <th className="px-4 py-3 font-normal">Batch</th>
            <th className="px-4 py-3 font-normal">Items</th>
            <th className="px-4 py-3 font-normal">Due Date</th>
            <th className="px-4 py-3 font-normal">Created</th>
            <th className="px-4 py-3 font-normal">Status</th>
            <th className="px-4 py-3 font-normal">Organization</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {rows.map((row, i) => {
            const rowKey = row.id ?? `row-${i}`;
            const isOpen = expandedId === rowKey;
            return (
              <React.Fragment key={rowKey}>
                <tr {...rowProps(isOpen, () => onToggle(rowKey))}>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">
                    <Chevron open={isOpen} />
                  </td>
                  <td className="px-4 py-3 text-slate-400 dark:text-slate-500">{i + 1}</td>
                  <td className="max-w-[280px] break-words px-4 py-3 font-normal text-slate-800 dark:text-slate-100">
                    {row.title ?? "—"}
                  </td>
                  <td className="break-all px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.trainerEmail ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.batchId ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.itemCount ?? 0}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {formatDate(row.dueDate)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge active={!!row.active} />
                  </td>
                  <td className="px-4 py-3">
                    <OrgBadge organizationId={row.organizationId} />
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={10} className="bg-slate-50 px-4 py-3 dark:bg-slate-900">
                      <StudyPlanItemsPanel planId={row.id} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------- page -------------------------------- */

export default function SuperAdminAssessmentSystem() {
  const [view, setView] = useState("assessments"); // "assessments" | "practice"
  const [activeTab, setActiveTab] = useState("quiz");
  const [expandedId, setExpandedId] = useState(null);
  const [searchTerms, setSearchTerms] = useState({
    quiz: "",
    assignment: "",
    problem: "",
    studyplan: "",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState({
    quiz: [],
    assignment: [],
    problem: [],
    studyplan: [],
  });

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getQuizSuperAdminReport(),
      getAssignmentSuperAdminReport(),
      getCodingProblemSuperAdminReport(),
      getStudyPlanSuperAdminReport(),
    ])
      .then(([quizRes, assignmentRes, problemRes, studyPlanRes]) => {
        if (!alive) return;
        setData({
          quiz: Array.isArray(quizRes.data) ? quizRes.data : [],
          assignment: Array.isArray(assignmentRes.data)
            ? assignmentRes.data
            : [],
          problem: Array.isArray(problemRes.data) ? problemRes.data : [],
          studyplan: Array.isArray(studyPlanRes.data) ? studyPlanRes.data : [],
        });
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setError("Couldn't load the assessment system data. Please try again.");
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const handleTabChange = useCallback((key) => {
    setActiveTab(key);
    setExpandedId(null);
  }, []);

  const handleToggleRow = useCallback((id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const handleRetry = useCallback(() => setReloadKey((k) => k + 1), []);

  const handleSearchChange = useCallback(
    (val) => {
      setSearchTerms((prev) => ({ ...prev, [activeTab]: val }));
      setExpandedId(null);
    },
    [activeTab],
  );

  const filtered = useMemo(() => {
    const term = searchTerms[activeTab].trim().toLowerCase();
    const rows = data[activeTab] || [];
    if (!term) return rows;
    return rows.filter((row) => {
      const title = String(row.title || "").toLowerCase();
      const creator = String(row.trainerEmail || "").toLowerCase();
      return title.includes(term) || creator.includes(term);
    });
  }, [data, activeTab, searchTerms]);

  const summaryLine = useMemo(() => {
    const rows = data[activeTab] || [];
    if (rows.length === 0) return null;
    switch (activeTab) {
      case "quiz": {
        const batches = new Set(rows.map((r) => r.batchId).filter(Boolean))
          .size;
        const attempts = sum(rows, "attemptCount");
        return `${rows.length} ${plural(rows.length, "quiz", "quizzes")} across ${batches} ${plural(batches, "batch", "batches")}, ${attempts} total ${plural(attempts, "attempt", "attempts")}`;
      }
      case "assignment": {
        const batches = new Set(rows.map((r) => r.batchId).filter(Boolean))
          .size;
        const submissions = sum(rows, "submissionCount");
        return `${rows.length} ${plural(rows.length, "assignment", "assignments")} across ${batches} ${plural(batches, "batch", "batches")}, ${submissions} total ${plural(submissions, "submission", "submissions")}`;
      }
      case "problem": {
        const active = rows.filter((r) => r.isActive).length;
        return `${rows.length} coding ${plural(rows.length, "problem", "problems")}, ${active} currently active`;
      }
      case "studyplan": {
        const items = sum(rows, "itemCount");
        return `${rows.length} study ${plural(rows.length, "plan", "plans")} with ${items} ${plural(items, "item", "items")} total`;
      }
      default:
        return null;
    }
  }, [data, activeTab]);

  const activeMeta = TABS.find((t) => t.key === activeTab);
  const activeHeader = HEADER_META[activeTab];

  const searchPlaceholders = {
    quiz: "Search quizzes by title or creator…",
    assignment: "Search assignments by title or creator…",
    problem: "Search problems by title or creator…",
    studyplan: "Search study plans by title or creator…",
  };

  // Counts are not known until the data has loaded (or while it failed),
  // so show a dash instead of a misleading 0.
  const countsReady = !loading && !error;
  const countFor = (key) => (countsReady ? data[key].length : "—");

  const activeTerm = searchTerms[activeTab].trim();
  const emptyMessage = activeTerm
    ? `No results match “${activeTerm}”. Try a different title or creator.`
    : undefined;

  if (view === "practice") {
    const h = getPracticeHeader("super");
    return (
      <div className="w-full">
        <PageHeader title={h.title} subtitle={h.subtitle} />
        <div className="mb-4">
          <PracticeViewSwitch scope="super" value={view} onChange={setView} />
        </div>
        <PracticeActivityPanel scope="super" hideHeader />
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* header — title + subtitle change based on the active tab */}
      <PageHeader
        animKey={`header-${activeTab}`}
        title={activeHeader.title}
        subtitle={activeHeader.subtitle}
      />

      <div className="mb-4">
        <PracticeViewSwitch scope="super" value={view} onChange={setView} />
      </div>

      {/* colored stat cards — also act as tab switchers */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-5 md:grid-cols-4">
        {TABS.map((tab) => (
          <StatCard
            key={tab.key}
            icon={tab.icon}
            label={tab.label}
            value={countFor(tab.key)}
            accent={tab.accent}
            hint={countsReady ? statHint(tab.key, data[tab.key]) : ""}
            isActive={activeTab === tab.key}
            onClick={() => handleTabChange(tab.key)}
          />
        ))}
      </div>

      {/* tabs */}
      <div
        role="tablist"
        aria-label="Assessment types"
        className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2"
      >
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          const a = ACCENTS[tab.accent];
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabChange(tab.key)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg border-b-2 px-3 py-2.5 text-xs font-normal transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:gap-2 sm:px-4 sm:text-sm ${
                isActive
                  ? `${a.border} ${a.text}`
                  : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors duration-150 ${isActive ? a.text : "text-slate-400 dark:text-slate-500"}`}
                aria-hidden="true"
              />
              {tab.label}
              <span
                className={`ml-1 shrink-0 rounded-full px-2 py-0.5 text-xs font-normal transition-colors duration-150 ${
                  isActive
                    ? `${a.badgeBg} ${a.badgeText}`
                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {countFor(tab.key)}
              </span>
            </button>
          );
        })}
      </div>

      {/* body */}
      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 py-24 text-slate-500 dark:text-slate-400"
        >
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading assessment data…
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 py-24 text-center"
        >
          <AlertTriangle className="h-8 w-8 text-rose-500" aria-hidden="true" />
          <p className="px-4 text-sm font-normal text-slate-600 dark:text-slate-300">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" /> Try again
          </button>
        </div>
      ) : (
        <div key={activeTab} className="assessment-tab-fade">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
              {summaryLine ?? "No data yet."}
            </p>
            <SearchBar
              value={searchTerms[activeTab]}
              onChange={handleSearchChange}
              placeholder={searchPlaceholders[activeTab]}
              accent={activeMeta.accent}
            />
          </div>

          {activeTab === "quiz" && (
            <QuizTable
              rows={filtered}
              expandedId={expandedId}
              onToggle={handleToggleRow}
              emptyMessage={emptyMessage}
            />
          )}
          {activeTab === "assignment" && (
            <AssignmentTable
              rows={filtered}
              expandedId={expandedId}
              onToggle={handleToggleRow}
              emptyMessage={emptyMessage}
            />
          )}
          {activeTab === "problem" && (
            <ProblemTable
              rows={filtered}
              expandedId={expandedId}
              onToggle={handleToggleRow}
              emptyMessage={emptyMessage}
            />
          )}
          {activeTab === "studyplan" && (
            <StudyPlanTable
              rows={filtered}
              expandedId={expandedId}
              onToggle={handleToggleRow}
              emptyMessage={emptyMessage}
            />
          )}
        </div>
      )}

      <style>{`
        .assessment-tab-fade {
          animation: assessmentTabFade 180ms ease-out;
        }
        @keyframes assessmentTabFade {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .assessment-tab-fade { animation: none; }
        }
      `}</style>
    </div>
  );
}