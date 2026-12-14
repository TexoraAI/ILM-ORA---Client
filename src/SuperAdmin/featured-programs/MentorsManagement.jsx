"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Users,
  CheckCircle,
  XCircle,
  Star,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import MentorTable from "./components/MentorTable";
import MentorDrawer from "./components/MentorDrawer";
import { courseService } from "../../services/courseService"; // adjust path to match your project

const PAGE_SIZE_OPTIONS = [10, 25, 50];
const SEARCH_DEBOUNCE_MS = 350;

// 1 … 4 5 6 … 20 (always unique, never duplicates)
const getPageItems = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push("…l");
  for (let i = start; i <= end; i++) items.push(i);
  if (end < total - 1) items.push("…r");
  items.push(total);
  return items;
};

// ─── Stat Card (same look as the dashboard cards: one violet theme) ──────────
const StatCard = ({ icon: Icon, label, value, caption, dark, onClick, active, title }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={!!active}
    title={title}
    className={`w-full min-w-0 text-left rounded-2xl border px-4 py-3.5 flex items-center gap-3 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
      dark ? "bg-white/[0.03] hover:bg-white/[0.05]" : "bg-white hover:shadow-md hover:-translate-y-px"
    } ${
      active
        ? dark
          ? "border-violet-500/60 ring-2 ring-violet-500/30"
          : "border-violet-300 ring-2 ring-violet-100"
        : dark
          ? "border-white/10"
          : "border-gray-200"
    }`}
  >
    <div
      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
        dark ? "bg-violet-500/10 text-violet-400" : "bg-violet-50 text-violet-600"
      }`}
    >
      <Icon size={20} />
    </div>
    <div className="min-w-0 flex-1">
      <div className={`text-xl font-semibold leading-none ${dark ? "text-white" : "text-gray-900"}`}>
        {value}
      </div>
      <div className={`text-sm mt-1 truncate ${dark ? "text-slate-300" : "text-gray-600"}`}>{label}</div>
      <div className={`text-xs mt-0.5 truncate ${dark ? "text-violet-400" : "text-violet-600"}`}>{caption}</div>
    </div>
  </button>
);

// ─── Delete Confirmation Modal ────────────────────────────────────────────────
const DeleteModal = ({ mentor, onConfirm, onCancel, dark, busy }) => {
  useEffect(() => {
    if (!mentor) return;
    const onKey = (e) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mentor, busy, onCancel]);

  if (!mentor) return null;
  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-feedback-title"
        className={`rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden ${
          dark ? "bg-[#0f0f1a] border border-white/10" : "bg-white"
        }`}
      >
        <div className={`px-6 pt-6 pb-4 flex flex-col items-center text-center ${dark ? "bg-rose-500/5" : "bg-rose-50/70"}`}>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 ${dark ? "bg-rose-500/10 text-rose-400" : "bg-rose-100 text-rose-600"}`}>
            <AlertTriangle size={22} />
          </div>
          <h3 id="delete-feedback-title" className={`font-semibold text-base ${dark ? "text-white" : "text-gray-900"}`}>
            Delete Feedback?
          </h3>
          <p className={`text-xs mt-0.5 ${dark ? "text-slate-500" : "text-gray-500"}`}>This action cannot be undone.</p>
        </div>
        <div className="px-6 py-4">
          <p className={`text-sm text-center ${dark ? "text-slate-300" : "text-gray-600"}`}>
            Are you sure you want to delete feedback from{" "}
            <span className={`font-semibold break-words ${dark ? "text-white" : "text-gray-900"}`}>
              {mentor.candidateName}
            </span>
            ? This will remove it from the landing page.
          </p>
        </div>
        <div className="flex gap-3 px-6 pb-5">
          <button
            onClick={onCancel}
            disabled={busy}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors disabled:opacity-50 ${
              dark ? "border-white/10 text-slate-300 hover:bg-white/5" : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {busy ? "Deleting…" : "Yes, Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Toast ────────────────────────────────────────────────────────────────────
const Toast = ({ message, type, onClose }) => {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-4 right-4 z-[100] max-w-sm flex items-start gap-2 px-4 py-3 rounded-2xl shadow-xl text-white text-sm font-medium ${
        type === "success" ? "bg-emerald-600" : "bg-rose-600"
      }`}
    >
      <span className="mt-0.5 flex-shrink-0">
        {type === "success" ? <CheckCircle size={16} /> : <XCircle size={16} />}
      </span>
      <span className="break-words">{message}</span>
      <button onClick={onClose} aria-label="Dismiss notification" className="ml-2 opacity-80 hover:opacity-100">
        <X size={14} />
      </button>
    </div>
  );
};

// ─── Pagination ───────────────────────────────────────────────────────────────
const Pagination = ({ currentPage, totalPages, pageSize, totalItems, onPageChange, onPageSizeChange, dark }) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const btnBase = "h-8 min-w-[2rem] px-2 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center";
  const btnOn = "bg-violet-600 text-white border-violet-600";
  const btnOff = dark
    ? "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06] hover:text-white"
    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50";
  const btnDis = "opacity-30 cursor-not-allowed";
  const selectCls = dark
    ? "bg-white/[0.04] border border-white/10 text-white text-xs rounded-lg px-2 py-1 outline-none"
    : "bg-white border border-gray-200 text-gray-700 text-xs rounded-lg px-2 py-1 outline-none";
  const strong = dark ? "text-slate-200" : "text-gray-700";
  const muted = dark ? "text-slate-500" : "text-gray-500";

  const nav = (label, onClick, disabled, icon) => (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`${btnBase} ${btnOff} ${disabled ? btnDis : ""}`}
    >
      {icon}
    </button>
  );

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 border-t ${
        dark ? "border-white/[0.06] bg-white/[0.02]" : "border-gray-100 bg-gray-50/50"
      }`}
    >
      <div className="flex items-center gap-3 flex-wrap justify-center">
        <span className={`text-xs ${muted}`}>
          Showing <strong className={strong}>{startItem}–{endItem}</strong> of{" "}
          <strong className={strong}>{totalItems}</strong> results
        </span>
        <label className="flex items-center gap-1.5">
          <span className={`text-xs ${muted}`}>Per page:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className={selectCls}
          >
            {PAGE_SIZE_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          {nav("First page", () => onPageChange(1), currentPage === 1, <ChevronsLeft size={13} />)}
          {nav("Previous page", () => onPageChange(currentPage - 1), currentPage === 1, <ChevronLeft size={13} />)}
          {getPageItems(currentPage, totalPages).map((p) =>
            typeof p === "string" ? (
              <span key={p} className={`w-7 text-center text-xs ${dark ? "text-slate-600" : "text-gray-400"}`}>…</span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange(p)}
                aria-current={p === currentPage ? "page" : undefined}
                className={`${btnBase} ${p === currentPage ? btnOn : btnOff}`}
              >
                {p}
              </button>
            ),
          )}
          {nav("Next page", () => onPageChange(currentPage + 1), currentPage === totalPages, <ChevronRight size={13} />)}
          {nav("Last page", () => onPageChange(totalPages), currentPage === totalPages, <ChevronsRight size={13} />)}
        </div>
      )}
    </div>
  );
};

const SkeletonTable = ({ dark }) => {
  const bar = dark ? "bg-white/[0.06]" : "bg-gray-100";
  return (
    <div aria-busy="true" aria-label="Loading mentor feedbacks" className="animate-pulse divide-y divide-transparent">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <div className={`w-10 h-10 rounded-full ${bar}`} />
          <div className={`h-3 w-24 rounded ${bar}`} />
          <div className={`h-3 w-28 rounded ${bar}`} />
          <div className={`h-5 w-20 rounded-full ${bar}`} />
          <div className={`h-3 flex-1 rounded ${bar}`} />
          <div className={`h-5 w-16 rounded-full ${bar}`} />
        </div>
      ))}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const MentorsManagement = () => {
  // Dark mode
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  // ── Data state (backend-driven) ──
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverPagination, setServerPagination] = useState({ totalItems: 0, totalPages: 1 });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [featuredFilter, setFeaturedFilter] = useState(false);
  const ratingSelectRef = useRef(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState("add");
  const [selectedMentor, setSelectedMentor] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  const requestId = useRef(0);
  const toastTimer = useRef(null);
  const closeTimer = useRef(null);
  const submitting = useRef(false);
  const toggling = useRef(new Set());

  // ── Stats (backend-driven) ──
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, featured: 0, avg: "0.0" });

  // Theme tokens (dashboard look: white canvas, soft borders, rounded-2xl)
  const pageBg = dark ? "bg-[#0a0a14]" : "bg-white";
  const cardBg = dark ? "bg-white/[0.03] border-white/10" : "bg-white border-gray-200";
  const titleText = dark ? "text-white" : "text-gray-900";
  const subText = dark ? "text-slate-400" : "text-gray-500";
  const mutedText = dark ? "text-slate-500" : "text-gray-400";
  const inputCls = dark
    ? "bg-white/[0.04] border-white/10 text-white placeholder-slate-600 focus:border-violet-500/60 focus:ring-violet-500/20"
    : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-violet-400 focus:ring-violet-100";
  const selectCls = dark
    ? "bg-white/[0.04] border-white/10 text-white focus:border-violet-500/60"
    : "bg-white border-gray-200 text-gray-700 focus:border-violet-400";

  // ── Toast (single timer: an old timeout can never hide a newer toast) ──
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast({ message: "", type: "success" }), 3000);
  }, []);
  useEffect(() => () => {
    clearTimeout(toastTimer.current);
    clearTimeout(closeTimer.current);
  }, []);

  // Debounce search so we don't hit the API on every keystroke; page resets together with it
  const lastSearch = useRef("");
  useEffect(() => {
    const id = setTimeout(() => {
      const next = search.trim();
      if (next === lastSearch.current) return;
      lastSearch.current = next;
      setDebouncedSearch(next);
      setCurrentPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [search]);

  // ── Fetch mentors from backend (stale responses are ignored) ──
  const fetchMentors = useCallback(async () => {
    const myId = ++requestId.current;
    setLoading(true);
    try {
      const { data } = await courseService.getAllMentorFeedbacks({
        search: debouncedSearch || undefined,
        status: statusFilter,
        rating: ratingFilter !== "all" ? ratingFilter : undefined,
        featured: featuredFilter ? true : undefined,
        page: currentPage,
        size: pageSize,
      });
      if (myId !== requestId.current) return;
      setMentors(Array.isArray(data?.content) ? data.content : []);
      setServerPagination({
        totalItems: data?.totalElements ?? 0,
        totalPages: Math.max(1, data?.totalPages ?? 1),
      });
    } catch (err) {
      if (myId !== requestId.current) return;
      console.error("Failed to fetch mentors", err);
      showToast("Failed to load mentor feedbacks.", "error");
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
  }, [debouncedSearch, statusFilter, ratingFilter, featuredFilter, currentPage, pageSize, showToast]);

  // ── Fetch stats from backend ──
  const fetchStats = useCallback(async () => {
    try {
      const { data } = await courseService.getMentorFeedbackStats();
      if (!data) return;
      setStats({
        total: data.total ?? 0,
        active: data.active ?? 0,
        inactive: data.inactive ?? 0,
        featured: data.featured ?? 0,
        avg: Number(data.avgRating || 0).toFixed(1),
      });
    } catch (err) {
      console.error("Failed to fetch stats", err);
    }
  }, []);

  // Re-fetch whenever filters / pagination change
  useEffect(() => {
    fetchMentors();
  }, [fetchMentors]);

  // Fetch stats once on mount
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const totalPages = serverPagination.totalPages;
  // If the page no longer exists (e.g. rows were deleted elsewhere) step back
  useEffect(() => {
    if (!loading && currentPage > totalPages) setCurrentPage(totalPages);
  }, [loading, currentPage, totalPages]);

  // ── Drawer helpers ──
  const openDrawer = (mode, mentor) => {
    clearTimeout(closeTimer.current); // a pending "clear selection" must not wipe the new one
    setSelectedMentor(mentor);
    setDrawerMode(mode);
    setDrawerOpen(true);
  };
  const openAdd = () => openDrawer("add", null);
  const openEdit = (mentor) => openDrawer("edit", mentor);
  const openView = (mentor) => openDrawer("view", mentor);
  const closeDrawer = () => {
    setDrawerOpen(false);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSelectedMentor(null), 300);
  };

  // ── Create / Update ──
  const handleSubmit = async (formData) => {
    if (submitting.current) return; // ignore double clicks
    submitting.current = true;
    try {
      if (drawerMode === "add") {
        await courseService.createMentorFeedback(formData);
        showToast("Mentor feedback added successfully!");
      } else if (drawerMode === "edit") {
        await courseService.updateMentorFeedback(selectedMentor?.id, formData);
        showToast("Mentor feedback updated successfully!");
      }
      closeDrawer();
      fetchMentors();
      fetchStats();
    } catch (err) {
      console.error("Save failed", err);
      showToast("Failed to save mentor feedback.", "error");
    } finally {
      submitting.current = false;
    }
  };

  // ── Toggle Active / Inactive ──
  const handleToggleStatus = async (mentor) => {
    if (toggling.current.has(mentor.id)) return;
    toggling.current.add(mentor.id);
    try {
      const { data } = await courseService.toggleMentorFeedbackStatus(mentor.id);
      const isActive = String(data?.status ?? "").toLowerCase() === "active";
      showToast(`Feedback marked as ${isActive ? "Active" : "Inactive"}.`);
      fetchMentors();
      fetchStats();
    } catch (err) {
      console.error("Toggle status failed", err);
      showToast("Failed to update status.", "error");
    } finally {
      toggling.current.delete(mentor.id);
    }
  };

  // ── Delete ──
  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await courseService.deleteMentorFeedback(deleteTarget.id);
      showToast("Mentor feedback deleted successfully.");
      setDeleteTarget(null);

      const newTotal = Math.max(0, serverPagination.totalItems - 1);
      const newMaxPage = Math.max(1, Math.ceil(newTotal / pageSize));
      if (currentPage > newMaxPage) {
        setCurrentPage(newMaxPage); // triggers refetch
      } else {
        fetchMentors();
      }
      fetchStats();
    } catch (err) {
      console.error("Delete failed", err);
      showToast("Failed to delete mentor feedback.", "error");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // Every filter change goes back to page 1 in the same update (one request, not two)
  const changeStatus = (v) => { setStatusFilter(v); setCurrentPage(1); };
  const changeRating = (v) => { setRatingFilter(v); setCurrentPage(1); };

  const clearFilters = () => {
    setSearch("");
    lastSearch.current = "";
    setDebouncedSearch("");
    setStatusFilter("all");
    setRatingFilter("all");
    setFeaturedFilter(false);
    setCurrentPage(1);
  };

  const hasActiveFilters = search || statusFilter !== "all" || ratingFilter !== "all" || featuredFilter;

  // Summary cards act as quick filters. Clicking the active card again clears it.
  const applyCard = (kind) => {
    setSearch("");
    lastSearch.current = "";
    setDebouncedSearch("");
    setRatingFilter("all");
    setCurrentPage(1);
    if (kind === "total") {
      setStatusFilter("all");
      setFeaturedFilter(false);
    } else if (kind === "featured") {
      setStatusFilter("all");
      setFeaturedFilter((v) => !v);
    } else {
      setFeaturedFilter(false);
      setStatusFilter((v) => (v === kind ? "all" : kind));
    }
  };
  const noFilter = !search && statusFilter === "all" && ratingFilter === "all" && !featuredFilter;
  const firstLoad = loading && mentors.length === 0;

  return (
    <div className={`min-h-screen flex ${pageBg}`}>
      {/* ── LEFT: Main Content ── */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300">
        <div className="space-y-5">
          {/* Page Header – same soft lavender-gray shade as the dashboard card (title only) */}
          <div
            style={dark ? undefined : { background: "linear-gradient(135deg, #eef2ff 0%, #f5f3ff 100%)", borderColor: "#e4e8fb" }}
            className={`rounded-2xl border px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
              dark ? "bg-white/[0.03] border-white/10" : ""
            }`}
          >
            <div className="min-w-0">
              <h1 className={`text-2xl font-semibold ${titleText}`}>Mentors Management</h1>
              <p className={`text-sm mt-1 ${subText}`}>Manage landing page testimonials and mentor feedback cards.</p>
            </div>
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-violet-500/20 whitespace-nowrap self-start sm:self-auto"
            >
              <Plus size={17} /> Add Mentor Feedback
            </button>
          </div>

          {/* Stats — grid adapts to the available width (drawer open ⇒ wraps) */}
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
            <StatCard dark={dark} icon={Users} value={stats.total} label="Total Feedbacks" caption="Show all"
              active={noFilter} onClick={() => applyCard("total")} title="Show all feedbacks" />
            <StatCard dark={dark} icon={CheckCircle} value={stats.active} label="Active" caption="Filter active"
              active={statusFilter === "active" && !featuredFilter} onClick={() => applyCard("active")} title="Show active feedbacks" />
            <StatCard dark={dark} icon={XCircle} value={stats.inactive} label="Inactive" caption="Filter inactive"
              active={statusFilter === "inactive" && !featuredFilter} onClick={() => applyCard("inactive")} title="Show inactive feedbacks" />
            <StatCard dark={dark} icon={Star} value={stats.featured} label="Featured" caption="Filter featured"
              active={featuredFilter} onClick={() => applyCard("featured")} title="Show featured feedbacks" />
            <StatCard dark={dark} icon={Star} value={`${stats.avg}★`} label="Avg Rating" caption="Filter by rating"
              onClick={() => ratingSelectRef.current?.focus()} title="Filter by rating" />
          </div>

          {/* Filters */}
          <div className={`rounded-2xl border px-4 py-3 ${cardBg}`}>
            <div className="flex flex-wrap gap-2.5 items-center">
              <div className="flex-1 min-w-[220px] relative">
                <Search size={16} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  aria-label="Search feedbacks"
                  placeholder="Search name, company, feedback..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-full outline-none focus:ring-2 transition-colors ${inputCls}`}
                />
              </div>

              <Filter size={15} className={`flex-shrink-0 ${mutedText}`} />

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => changeStatus(e.target.value)}
                className={`px-3 py-2.5 text-sm border rounded-xl outline-none transition-colors ${selectCls}`}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              <select
                aria-label="Filter by rating"
                ref={ratingSelectRef}
                value={ratingFilter}
                onChange={(e) => changeRating(e.target.value)}
                className={`px-3 py-2.5 text-sm border rounded-xl outline-none transition-colors ${selectCls}`}
              >
                <option value="all">All Ratings</option>
                <option value="5">⭐⭐⭐⭐⭐ 5 Stars</option>
                <option value="4">⭐⭐⭐⭐ 4 Stars</option>
                <option value="3">⭐⭐⭐ 3 Stars</option>
                <option value="2">⭐⭐ 2 Stars</option>
                <option value="1">⭐ 1 Star</option>
              </select>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className={`flex items-center gap-1 px-3 py-2.5 text-sm border rounded-xl transition-colors ${
                    dark
                      ? "border-white/10 text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <X size={14} /> Clear
                </button>
              )}

              <span className={`text-xs ml-auto ${mutedText}`} aria-live="polite">
                {firstLoad ? "Loading…" : `${serverPagination.totalItems} result${serverPagination.totalItems !== 1 ? "s" : ""}`}
              </span>
            </div>
          </div>

          {/* Table + Pagination */}
          <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
            {firstLoad ? (
              <SkeletonTable dark={dark} />
            ) : (
              // Horizontal scroll lives here so the last (Actions) column can never be cut off
              <div
                className={`overflow-x-auto transition-opacity ${loading ? "opacity-60 pointer-events-none" : ""}`}
                aria-busy={loading}
              >
                <MentorTable
                  mentors={mentors}
                  onView={openView}
                  onEdit={openEdit}
                  onDelete={(mentor) => setDeleteTarget(mentor)}
                  onToggleStatus={handleToggleStatus}
                  dark={dark}
                />
              </div>
            )}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={serverPagination.totalItems}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              dark={dark}
            />
          </div>

          {/* Landing page info card (soft card instead of the saturated gradient) */}
          <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 ${cardBg}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${dark ? "bg-violet-500/10 text-violet-400" : "bg-violet-50 text-violet-600"}`}>
              <Star size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`font-semibold text-sm ${titleText}`}>Landing Page Connection</p>
              <p className={`text-sm mt-0.5 ${subText}`}>
                Only <strong className={titleText}>Active</strong> feedbacks are shown in the{" "}
                <em>"Learn From Industry Experts"</em> section. Currently{" "}
                <strong className={titleText}>{stats.active} feedback(s)</strong> are live.
              </p>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 ${dark ? "bg-violet-500/10 text-violet-300" : "bg-violet-50 text-violet-700"}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
              {stats.active} Live
            </span>
          </div>
        </div>
      </div>

      {/* ── RIGHT: Drawer ── */}
      <MentorDrawer
        isOpen={drawerOpen}
        onClose={closeDrawer}
        onSubmit={handleSubmit}
        editData={selectedMentor}
        mode={drawerMode}
        dark={dark}
      />

      <DeleteModal
        mentor={deleteTarget}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
        dark={dark}
        busy={deleting}
      />

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: "", type: "success" })} />
    </div>
  );
};

export default MentorsManagement;
