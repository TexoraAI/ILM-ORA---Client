"use client";

import { courseService } from "@/services/courseService";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  BookOpen,
  Layers,
  Mail,
  Search,
  Tag,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  RotateCw,
  X,
} from "lucide-react";

/* =====================================================================
   NOTE
   - Visual style mirrors the Super Admin "Assessment System" page
     (lavender banner, clickable stat cards, underline tabs with count
     badges, summary line + search, white rounded table card).
   - Styling uses Tailwind utility classes only (no dynamic class-name
     interpolation, so nothing gets purged in production builds).
   - Business logic is unchanged: same service call
     (courseService.getIndependentTrainerCourses), same field mapping,
     same search fields, same category derivation.
===================================================================== */

const SEARCH_MAX = 100;

const TABS = [
  { key: "courses", label: "Courses", icon: BookOpen, accent: "orange" },
  { key: "categories", label: "Categories", icon: Layers, accent: "purple" },
];

const ACCENTS = {
  orange: {
    text: "text-orange-600 dark:text-orange-400",
    border: "border-orange-500",
    ring: "focus:ring-orange-500",
    badgeBg: "bg-orange-100 dark:bg-orange-500/20",
    badgeText: "text-orange-700 dark:text-orange-300",
  },
  purple: {
    text: "text-purple-600 dark:text-purple-400",
    border: "border-purple-600",
    ring: "focus:ring-purple-500",
    badgeBg: "bg-purple-100 dark:bg-purple-500/20",
    badgeText: "text-purple-700 dark:text-purple-300",
  },
};

// Same neutral stat-card look as the Assessment System page.
const NEUTRAL_TILE = {
  tile: "bg-slate-100 dark:bg-slate-800",
  icon: "text-slate-900 dark:text-white",
  hint: "text-slate-500 dark:text-slate-400",
  activeBorder: "border-slate-400 dark:border-slate-500",
};

// Heading + subheading, driven by the active tab.
const HEADER_META = {
  courses: {
    title: "Course Management",
    subtitle: "Courses created by trainers not linked to any organization",
  },
  categories: {
    title: "Category Management",
    subtitle: "Categories derived from independent trainer courses",
  },
};

const SEARCH_PLACEHOLDERS = {
  courses: "Search by course, trainer, or category…",
  categories: "Search categories…",
};

// Category pill colours (static strings so Tailwind keeps them).
const PILLS = [
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
];

const CARD_WRAP =
  "cm-wrap overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900";

/* ------------------------------ helpers ------------------------------ */

// null / undefined → "" ; everything else → string (prevents .toLowerCase() crashes)
const txt = (v) => (v === null || v === undefined ? "" : String(v));
// show a dash for empty values
const orDash = (v) => (txt(v).trim() === "" ? "—" : txt(v));

// first char code of the value; 0 for empty strings (charCodeAt("") is NaN)
const seed = (val) => {
  const n = txt(val).charCodeAt(0);
  return Number.isFinite(n) ? n : 0;
};
const pillClass = (val) => PILLS[seed(val) % PILLS.length];

function plural(n, one, many) {
  return n === 1 ? one : many;
}

/* --------------------------- small pieces --------------------------- */

function PageHeader({ title, subtitle, animKey }) {
  return (
    <div
      key={animKey}
      className="cm-fade mb-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-4 dark:border-slate-700 dark:from-slate-800 dark:to-slate-800 sm:mb-5 sm:px-6 sm:py-5"
    >
      <h1 className="break-words text-xl font-normal text-slate-800 dark:text-white sm:text-2xl">
        {title}
      </h1>
      <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        {subtitle}
      </p>
    </div>
  );
}

// Stat card for the active tab (display only).
function StatCard({ icon: Icon, label, value, hint }) {
  const t = NEUTRAL_TILE;
  return (
    <div
      className={`cm-fade flex items-center gap-3 rounded-xl border bg-white p-3.5 shadow-md dark:bg-slate-900 ${t.activeBorder}`}
    >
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

function EmptyState({ icon: Icon, title, message }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
        <Icon
          className="h-7 w-7 text-slate-400 dark:text-slate-500"
          aria-hidden="true"
        />
      </div>
      <div className="px-4">
        <p className="break-words text-sm font-normal text-slate-700 dark:text-slate-200">
          {title}
        </p>
        <p className="mx-auto mt-1 max-w-md break-words text-xs text-slate-500 dark:text-slate-400">
          {message}
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ label }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-normal text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> {label}
    </span>
  );
}

function CategoryPill({ name }) {
  const label = orDash(name);
  return (
    <span
      title={label}
      className={`inline-flex max-w-[220px] items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-normal ${pillClass(name)}`}
    >
      <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="cm-pill-txt truncate">{label}</span>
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
        inputMode="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) onChange("");
        }}
        placeholder={placeholder}
        aria-label={placeholder.replace(/…$/, "")}
        maxLength={SEARCH_MAX}
        autoComplete="off"
        spellCheck={false}
        className={`cm-input w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-700 shadow-sm outline-none transition focus:border-transparent focus:ring-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${a.ring}`}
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

/* ------------------------------ tables ------------------------------- */

const TH = "px-4 py-3 font-normal";
const THEAD =
  "bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400";

function CoursesTable({ rows, emptyMessage }) {
  if (rows.length === 0)
    return (
      <EmptyState
        icon={BookOpen}
        title="No courses found"
        message={
          emptyMessage ??
          "Courses created by independent trainers (no organization) will appear here"
        }
      />
    );
  return (
    <div className={CARD_WRAP}>
      <table className="cm-t w-full min-w-[720px] text-sm">
        <thead className={THEAD}>
          <tr>
            <th className={TH}>#</th>
            <th className={TH}>Course</th>
            <th className={TH}>Category</th>
            <th className={TH}>Trainer</th>
            <th className={TH}>Batch ID</th>
            <th className={TH}>Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {rows.map((c, i) => {
            const name = orDash(c.name);
            const email = orDash(c.trainerEmail);
            const hasBatch = txt(c.batchId).trim() !== "";
            return (
              <tr
                key={`${txt(c.id) || "row"}-${i}`}
                className="transition hover:bg-slate-50 dark:hover:bg-slate-700/60"
              >
                <td
                  data-label="#"
                  className="cm-idx px-4 py-3 text-slate-400 dark:text-slate-500"
                >
                  {i + 1}
                </td>
                <td
                  data-label="Course"
                  title={name}
                  className="cm-main max-w-[280px] break-words px-4 py-3 font-normal text-slate-800 dark:text-slate-100"
                >
                  {name}
                </td>
                <td data-label="Category" className="px-4 py-3">
                  <CategoryPill name={c.category} />
                </td>
                <td
                  data-label="Trainer"
                  title={email}
                  className="max-w-[260px] break-all px-4 py-3 text-slate-600 dark:text-slate-300"
                >
                  <span className="inline-flex items-start gap-1.5">
                    <Mail
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500"
                      aria-hidden="true"
                    />
                    <span>{email}</span>
                  </span>
                </td>
                <td
                  data-label="Batch ID"
                  className="break-all px-4 py-3 text-slate-600 dark:text-slate-300"
                >
                  {hasBatch ? `#${c.batchId}` : "—"}
                </td>
                <td data-label="Status" className="px-4 py-3">
                  <StatusBadge label="Published" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CategoriesTable({ rows, emptyMessage }) {
  if (rows.length === 0)
    return (
      <EmptyState
        icon={Layers}
        title="No categories found"
        message={
          emptyMessage ??
          "Categories are derived from independent trainer courses"
        }
      />
    );
  return (
    <div className={CARD_WRAP}>
      <table className="cm-t w-full min-w-[520px] text-sm">
        <thead className={THEAD}>
          <tr>
            <th className={TH}>#</th>
            <th className={TH}>Category</th>
            <th className={TH}>Total Courses</th>
            <th className={TH}>Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
          {rows.map((c, i) => (
            <tr
              key={c.name}
              className="transition hover:bg-slate-50 dark:hover:bg-slate-700/60"
            >
              <td
                data-label="#"
                className="cm-idx px-4 py-3 text-slate-400 dark:text-slate-500"
              >
                {i + 1}
              </td>
              <td data-label="Category" className="cm-main px-4 py-3">
                <CategoryPill name={c.name} />
              </td>
              <td
                data-label="Total Courses"
                className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300"
              >
                {c.count} {c.count === 1 ? "course" : "courses"}
              </td>
              <td data-label="Status" className="px-4 py-3">
                <StatusBadge label="Active" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------- page -------------------------------- */

export default function SuperAdminCourseManagement() {
  const [activeTab, setActiveTab] = useState("courses"); // "courses" | "categories"
  const [searchTerms, setSearchTerms] = useState({ courses: "", categories: "" });
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true; // ignore results after unmount / re-fetch
    setLoading(true);
    setError(null);
    Promise.resolve()
      .then(() => courseService.getIndependentTrainerCourses()) // ← same service method
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        const mapped = list.map((c) => ({
          id: c?.id,
          name: c?.title,
          category: c?.category,
          trainerEmail: c?.ownerEmail,
          batchId: c?.batchId,
        }));
        setCourses(mapped);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load independent courses", err);
        if (!alive) return;
        setError("Couldn't load the courses. Please try again.");
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const handleTabChange = useCallback((key) => setActiveTab(key), []);
  const handleRetry = useCallback(() => setReloadKey((k) => k + 1), []);
  const handleSearchChange = useCallback(
    (val) => setSearchTerms((prev) => ({ ...prev, [activeTab]: val })),
    [activeTab],
  );

  // Derive category counts from the same courses list — no extra API call needed
  const allCategories = useMemo(() => {
    const map = new Map();
    courses.forEach((c) => {
      const cat = c.category || "Uncategorized";
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map, ([name, count]) => ({ name, count }));
  }, [courses]);

  const term = searchTerms[activeTab].trim().toLowerCase();

  const filteredCourses = useMemo(() => {
    if (!term) return courses;
    return courses.filter(
      (c) =>
        txt(c.name).toLowerCase().includes(term) ||
        txt(c.trainerEmail).toLowerCase().includes(term) ||
        txt(c.category).toLowerCase().includes(term),
    );
  }, [courses, term]);

  const filteredCategories = useMemo(() => {
    if (!term) return allCategories;
    return allCategories.filter((c) => txt(c.name).toLowerCase().includes(term));
  }, [allCategories, term]);

  const categoryCount = allCategories.length;

  // Always show a real number (0 until data arrives), never a dash.
  const countFor = (key) => (key === "courses" ? courses.length : categoryCount);

  const hintFor = (key) =>
    key === "courses"
      ? `across ${categoryCount} ${plural(categoryCount, "category", "categories")}`
      : `${courses.length} total ${plural(courses.length, "course", "courses")}`;

  const summaryLine = useMemo(() => {
    if (courses.length === 0) return null;
    return activeTab === "courses"
      ? `${filteredCourses.length} ${plural(filteredCourses.length, "course", "courses")} found`
      : `${filteredCategories.length} ${plural(filteredCategories.length, "category", "categories")} found`;
  }, [courses.length, activeTab, filteredCourses.length, filteredCategories.length]);

  const activeMeta = TABS.find((t) => t.key === activeTab);
  const activeHeader = HEADER_META[activeTab];

  const rawTerm = searchTerms[activeTab].trim();
  const emptyMessage = rawTerm
    ? `No results match “${rawTerm}”. Try a different keyword.`
    : undefined;

  const onTabKey = (e) => {
    const idx = TABS.findIndex((t) => t.key === activeTab);
    let next = null;
    if (e.key === "ArrowRight") next = TABS[(idx + 1) % TABS.length].key;
    if (e.key === "ArrowLeft")
      next = TABS[(idx - 1 + TABS.length) % TABS.length].key;
    if (next) {
      e.preventDefault();
      handleTabChange(next);
      document.getElementById(`cm-tab-${next}`)?.focus();
    }
  };

  return (
    <div className="cm-root mx-auto w-full max-w-[1760px]">
      {/* header — title + subtitle change based on the active tab */}
      <PageHeader
        animKey={`header-${activeTab}`}
        title={activeHeader.title}
        subtitle={activeHeader.subtitle}
      />

      {/* stat card — shows only the card of the active tab */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:mb-5 sm:grid-cols-2 md:grid-cols-4">
        <StatCard
          key={activeTab}
          icon={activeMeta.icon}
          label={activeMeta.label}
          value={countFor(activeTab)}
          hint={hintFor(activeTab)}
        />
      </div>

      {/* tabs */}
      <div
        role="tablist"
        aria-label="Course management sections"
        className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2"
      >
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          const a = ACCENTS[tab.accent];
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              id={`cm-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="cm-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleTabChange(tab.key)}
              onKeyDown={onTabKey}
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
      <div id="cm-panel" role="tabpanel" aria-labelledby={`cm-tab-${activeTab}`}>
        {loading ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-24 text-slate-500 dark:text-slate-400"
          >
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading
            courses…
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 py-24 text-center"
          >
            <AlertTriangle className="h-8 w-8 text-rose-500" aria-hidden="true" />
            <p className="px-4 text-sm font-normal text-slate-600 dark:text-slate-300">
              {error}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" /> Try again
            </button>
          </div>
        ) : (
          <div key={activeTab} className="cm-fade">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p
                className="text-sm text-slate-500 dark:text-slate-400"
                aria-live="polite"
              >
                {summaryLine ?? "No data yet."}
              </p>
              <SearchBar
                value={searchTerms[activeTab]}
                onChange={handleSearchChange}
                placeholder={SEARCH_PLACEHOLDERS[activeTab]}
                accent={activeMeta.accent}
              />
            </div>

            {activeTab === "courses" ? (
              <CoursesTable rows={filteredCourses} emptyMessage={emptyMessage} />
            ) : (
              <CategoriesTable
                rows={filteredCategories}
                emptyMessage={emptyMessage}
              />
            )}
          </div>
        )}
      </div>

      <style>{`
        .cm-root { container-type: inline-size; }
        .cm-fade { animation: cmFade 180ms ease-out; }
        @keyframes cmFade {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .cm-fade { animation: none; }
        }
        /* iOS Safari zooms into inputs below 16px — keep touch inputs at 16px */
        @media (pointer: coarse) {
          .cm-input { font-size: 16px; min-height: 44px; }
        }
        /* Narrow content area (phones, or tablets next to an open sidebar):
           table rows become stacked cards instead of scrolling sideways. */
        @container (max-width: 640px) {
          div.cm-wrap { overflow: visible; }
          table.cm-t { min-width: 0; display: block; }
          .cm-t thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
          .cm-t tbody, .cm-t tr, .cm-t td { display: block; width: 100%; max-width: none; }
          .cm-t tbody tr { padding: 12px 16px; }
          .cm-t td { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 0; text-align: right; }
          .cm-t td::before { content: attr(data-label); flex-shrink: 0; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; color: #64748b; }
          .cm-t td.cm-idx { display: none; }
          .cm-t td.cm-main { display: block; text-align: left; padding-bottom: 8px; }
          .cm-t td.cm-main::before { display: none; }
          .cm-t .cm-pill-txt { white-space: normal; overflow-wrap: anywhere; text-align: left; }
        }
      `}</style>
    </div>
  );
}