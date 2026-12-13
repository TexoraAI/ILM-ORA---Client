"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  CheckCircle,
  MinusCircle,
  Tag,
  AlertTriangle,
  Filter,
  GraduationCap,
  Inbox,
} from "lucide-react";
import AddEditProgram from "./AddEditProgram";
import { courseService } from "../../../services/courseService";
import { friendlyError } from "../utils/apiError";

// ─── MOCK DATA ─────────────────────────────────────────────────────────────────
export const COMPANIES = [
  "Google",
  "Adobe",
  "Microsoft",
  "Amazon",
  "Apple",
  "Meta",
  "Netflix",
  "Salesforce",
  "Spotify",
  "Airbnb",
  "Uber",
  "Lyft",
  "Twitter",
  "LinkedIn",
  "Slack",
  "Zoom",
  "Dropbox",
  "Shopify",
  "Stripe",
  "Square",
  "PayPal",
  "Visa",
  "Mastercard",
  "Intel",
  "NVIDIA",
  "Samsung",
  "Sony",
  "LG",
  "Oracle",
  "SAP",
  "IBM",
  "Accenture",
  "Deloitte",
  "McKinsey",
  "BCG",
  "Bain",
  "KPMG",
  "EY",
  "PwC",
  "Infosys",
  "Wipro",
  "TCS",
  "HCL",
  "Cognizant",
  "Razorpay",
  "BYJU's",
  "Zomato",
  "Swiggy",
  "Paytm",
  "Texora",
  "UFS Network",
];

export const mockCategories = [
  { id: 1, name: "Product" },
  { id: 2, name: "Design" },
  { id: 3, name: "Engineering" },
  { id: 4, name: "Marketing" },
  { id: 5, name: "Data Science" },
];

export const mockPrograms = [
  {
    id: 1,
    title: "Product Management Mastery",
    slug: "product-management-mastery",
    categoryId: 1,
    categoryName: "Product",
    instructorName: "Ahmed Raza",
    instructorCompany: "Google",
    difficultyLevel: "Intermediate",
    durationWeeks: 12,
    lessonsCount: 81,
    projectsCount: 3,
    studentsCount: 1240,
    rating: 4.8,
    price: 12999,
    offerText: "50% OFF - Limited Time",
    displayOrder: 1,
    status: "Active",
    createdAt: "2024-01-15",
    thumbnail: null,
    shortDescription: "Master product management from 0 to PM leader.",
    aboutContent: "",
    learningOutcomes: [],
    highlights: [],
    faqs: [],
    programBenefits: [],
    careerOpportunities: [],
    enrollmentButtonText: "Enroll Now",
    enrollmentUrl: "",
    syllabusButtonText: "Download Syllabus",
    syllabus: {
      mode: "manual",
      weeks: [],
      uploadedFile: null,
      generatedPreview: null,
    },
  },
  {
    id: 2,
    title: "UX/UI Design Bootcamp",
    slug: "ux-ui-design-bootcamp",
    categoryId: 2,
    categoryName: "Design",
    instructorName: "Sara Khan",
    instructorCompany: "Adobe",
    difficultyLevel: "Beginner",
    durationWeeks: 8,
    lessonsCount: 60,
    projectsCount: 5,
    studentsCount: 980,
    rating: 4.7,
    price: 9999,
    offerText: "Early Bird - 30% OFF",
    displayOrder: 2,
    status: "Active",
    createdAt: "2024-02-10",
    thumbnail: null,
    shortDescription: "Learn UX/UI design from industry experts.",
    aboutContent: "",
    learningOutcomes: [],
    highlights: [],
    faqs: [],
    programBenefits: [],
    careerOpportunities: [],
    enrollmentButtonText: "Enroll Now",
    enrollmentUrl: "",
    syllabusButtonText: "Download Syllabus",
    syllabus: {
      mode: "manual",
      weeks: [],
      uploadedFile: null,
      generatedPreview: null,
    },
  },
  {
    id: 3,
    title: "Full Stack Development",
    slug: "full-stack-development",
    categoryId: 3,
    categoryName: "Engineering",
    instructorName: "Rahul Sharma",
    instructorCompany: "Microsoft",
    difficultyLevel: "Advanced",
    durationWeeks: 20,
    lessonsCount: 120,
    projectsCount: 8,
    studentsCount: 560,
    rating: 4.9,
    price: 24999,
    offerText: "",
    displayOrder: 3,
    status: "Inactive",
    createdAt: "2024-03-05",
    thumbnail: null,
    shortDescription: "Build full stack applications with modern tech.",
    aboutContent: "",
    learningOutcomes: [],
    highlights: [],
    faqs: [],
    programBenefits: [],
    careerOpportunities: [],
    enrollmentButtonText: "Enroll Now",
    enrollmentUrl: "",
    syllabusButtonText: "Download Syllabus",
    syllabus: {
      mode: "manual",
      weeks: [],
      uploadedFile: null,
      generatedPreview: null,
    },
  },
];


// ─── HELPERS ───────────────────────────────────────────────────────────────────
const PER_PAGE = 10;

const isEmptyVal = (v) => v === null || v === undefined || v === "";

// Sort value lookup – falls back to the same fields the table actually renders,
// so sorting by Category / Course level works for both API and mock shapes.
const getSortValue = (p, field) => {
  if (field === "category") return p.category || p.categoryName || "";
  return p[field];
};

// "2026-10-21T07:27:46.134288" -> "21 Oct 2026"
const formatDate = (value) => {
  if (!value) return "—";
  const str = String(value);
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  const d = m
    ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
    : new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

// 1 2 … 5 6 7 … 20  (keeps the pager short for large lists)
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

// Stat cards use one theme colour (violet) – no green/orange/red variations
const ACCENT = {
  tile: "bg-violet-50 text-violet-600",
  tileDark: "bg-violet-500/10 text-violet-400",
  caption: "text-violet-600",
  captionDark: "text-violet-400",
  badge: "bg-violet-50 text-violet-700",
  badgeDark: "bg-violet-500/10 text-violet-300",
};

// ─── SUB-COMPONENTS ────────────────────────────────────────────────────────────
const DifficultyBadge = ({ level, dark }) => {
  if (!level) return null;
  const light =
    {
      Beginner: "bg-sky-50 text-sky-600",
      Intermediate: "bg-amber-50 text-amber-600",
      Advanced: "bg-violet-50 text-violet-600",
    }[level] || "bg-gray-100 text-gray-600";
  const darkCls =
    {
      Beginner: "bg-sky-500/10 text-sky-400",
      Intermediate: "bg-amber-500/10 text-amber-400",
      Advanced: "bg-violet-500/10 text-violet-400",
    }[level] || "bg-white/10 text-slate-400";
  const dot =
    {
      Beginner: "bg-sky-400",
      Intermediate: "bg-amber-400",
      Advanced: "bg-violet-400",
    }[level] || "bg-slate-400";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${dark ? darkCls : light}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {level}
    </span>
  );
};

const StatCard = ({
  icon,
  value,
  label,
  caption,
  badge,
  dark,
  accent,
  onClick,
  active,
}) => {
  const a = ACCENT;
  const clickable = typeof onClick === "function";
  return (
    <div
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-pressed={clickable ? !!active : undefined}
      title={clickable ? `Filter by: ${label}` : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (clickable && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`rounded-2xl border px-4 py-3.5 flex items-center gap-3 min-w-0 transition-all ${
        dark ? "bg-white/[0.03]" : "bg-white"
      } ${
        active
          ? dark
            ? "border-violet-500/60 ring-2 ring-violet-500/30"
            : "border-violet-300 ring-2 ring-violet-100"
          : dark
            ? "border-white/8"
            : "border-gray-200"
      } ${
        clickable
          ? `cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
              dark ? "hover:bg-white/[0.05]" : "hover:shadow-md hover:-translate-y-px"
            }`
          : ""
      }`}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          dark ? a.tileDark : a.tile
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`text-xl font-semibold leading-none ${dark ? "text-white" : "text-gray-900"}`}
          >
            {value}
          </span>
          {badge && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                dark ? a.badgeDark : a.badge
              }`}
            >
              {badge}
            </span>
          )}
        </div>
        <div
          className={`text-sm mt-1 truncate ${dark ? "text-slate-300" : "text-gray-600"}`}
        >
          {label}
        </div>
        {caption && (
          <div
            className={`text-xs mt-0.5 truncate ${dark ? a.captionDark : a.caption}`}
          >
            {caption}
          </div>
        )}
      </div>
    </div>
  );
};

const SortIcon = ({ field, sortField, sortDir, dark }) => {
  if (sortField !== field)
    return (
      <span
        className={`ml-0.5 inline-flex ${dark ? "text-slate-500" : "text-gray-400"}`}
      >
        <ChevronsUpDown size={13} />
      </span>
    );
  return (
    <span
      className={`ml-0.5 inline-flex ${dark ? "text-violet-300" : "text-violet-600"}`}
    >
      {sortDir === "asc" ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
    </span>
  );
};

const DeleteModal = ({ program, onConfirm, onCancel, dark, busy }) => {
  useEffect(() => {
    if (!program) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [program, busy, onCancel]);

  if (!program) return null;
  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-program-title"
        className={`rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden ${
          dark ? "bg-[#0f0f1a] border border-white/8" : "bg-white"
        }`}
      >
        <div
          className={`px-6 pt-6 pb-4 flex flex-col items-center text-center ${
            dark ? "bg-rose-500/5" : "bg-rose-50/70"
          }`}
        >
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center text-rose-500 mb-2.5 ${
              dark ? "bg-rose-500/10" : "bg-rose-100"
            }`}
          >
            <AlertTriangle size={24} />
          </div>
          <h3
            id="delete-program-title"
            className={`font-semibold text-base ${dark ? "text-white" : "text-gray-900"}`}
          >
            Delete Program
          </h3>
          <p
            className={`text-xs mt-0.5 ${dark ? "text-slate-500" : "text-gray-500"}`}
          >
            This action cannot be undone.
          </p>
        </div>
        <div className="px-6 py-4">
          <p
            className={`text-sm text-center ${dark ? "text-slate-300" : "text-gray-600"}`}
          >
            Are you sure you want to delete{" "}
            <span
              className={`font-semibold break-words ${dark ? "text-white" : "text-gray-900"}`}
            >
              "{program.title}"
            </span>
            ?
          </p>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            disabled={busy}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              dark
                ? "border border-white/8 text-slate-300 hover:bg-white/5"
                : "border border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(program.id)}
            disabled={busy}
            className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};

const SkeletonRows = ({ dark }) => (
  <div
    className={`divide-y ${dark ? "divide-white/[0.05]" : "divide-gray-100"}`}
    aria-busy="true"
    aria-label="Loading programs"
  >
    {Array.from({ length: 6 }).map((_, i) => (
      <div
        key={i}
        className="flex items-center gap-4 px-4 py-4 animate-pulse"
      >
        <div className={`w-5 h-3 rounded ${dark ? "bg-white/[0.06]" : "bg-gray-100"}`} />
        <div className={`w-12 h-10 rounded-lg ${dark ? "bg-white/[0.06]" : "bg-gray-100"}`} />
        <div className="flex-1 space-y-2">
          <div className={`h-3 w-1/3 rounded ${dark ? "bg-white/[0.06]" : "bg-gray-100"}`} />
          <div className={`h-2.5 w-1/5 rounded ${dark ? "bg-white/[0.04]" : "bg-gray-50"}`} />
        </div>
        <div className={`h-5 w-20 rounded-full ${dark ? "bg-white/[0.06]" : "bg-gray-100"}`} />
        <div className={`h-5 w-16 rounded-full ${dark ? "bg-white/[0.06]" : "bg-gray-100"}`} />
      </div>
    ))}
  </div>
);

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function FeaturedProgramsList() {
  // ── consume theme (same pattern as AnalyticsDashboard) ──────────────────────
  // If you have a ThemeContext, swap this line:
  // const { dark } = useTheme();
  // For now we derive it from the html class (Tailwind dark mode = class strategy)
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );
  useEffect(() => {
    const obs = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark")),
    );
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, []);

  const [programs, setPrograms] = useState([]);
  // Categories are derived from the real programs (no category endpoint yet) and
  // merged with any category the admin just created in the drawer, so the filter
  // dropdown and the drawer dropdown always show every category in use.
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const categoryFilterRef = useRef(null);
  const [toast, setToast] = useState(null);
  const notify = (type, message) => {
    setToast({ type, message, key: Date.now() });
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data: progs } =
          await courseService.getAllFeaturedProgramsForAdmin();
        if (!cancelled) setPrograms(Array.isArray(progs) ? progs : []);
      } catch (err) {
        console.error("Failed to load featured programs", err);
        if (!cancelled)
          notify("error", friendlyError(err, "Failed to load featured programs"));
      } finally {
        if (!cancelled) {
          setLoading(false);
          setStatsLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    setCategories((prev) => {
      const known = new Set(prev.map((c) => (c.name || "").trim().toLowerCase()));
      const added = [];
      programs.forEach((p) => {
        const name = (p.category || p.categoryName || "").trim();
        const key = name.toLowerCase();
        if (name && !known.has(key)) {
          known.add(key);
          added.push({ id: name, name });
        }
      });
      if (!added.length) return prev;
      return [...prev, ...added].sort((a, b) => a.name.localeCompare(b.name));
    });
  }, [programs]);

  // Stat cards are computed from the live list so they update instantly after
  // any create / edit / status change / delete (no page refresh needed).
  const stats = useMemo(() => {
    const active = programs.filter((p) => p.status === "Active").length;
    const inactive = programs.filter((p) => p.status === "Inactive").length;
    const cats = new Set(
      programs
        .map((p) => (p.category || p.categoryName || "").trim().toLowerCase())
        .filter(Boolean),
    );
    return {
      totalPrograms: programs.length,
      activePrograms: active,
      inactivePrograms: inactive,
      totalCategories: cats.size,
    };
  }, [programs]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState("displayOrder");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const [deleteModal, setDeleteModal] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState(null);
  const [panelProgram, setPanelProgram] = useState(null);
  const [panelWidth, setPanelWidth] = useState(480);

  // ── Panel resize ─────────────────────────────────────────────────────────────
  const dragRef = useRef({ dragging: false, startX: 0, startW: 480 });
  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current.dragging) return;
      const delta = dragRef.current.startX - e.clientX;
      const newW = Math.max(420, Math.min(900, dragRef.current.startW + delta));
      setPanelWidth(newW);
    };
    const onUp = () => {
      if (dragRef.current.dragging) {
        dragRef.current.dragging = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const onDragStart = (e) => {
    e.preventDefault();
    dragRef.current = { dragging: true, startX: e.clientX, startW: panelWidth };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  // ── Theme shorthands (dashboard look: white canvas, soft borders, rounded-2xl) ─
  const pageBg = dark ? "bg-[#0a0a14]" : "bg-white";
  const cardCls = dark
    ? "bg-white/[0.03] border-white/8"
    : "bg-white border-gray-200";
  const titleText = dark ? "text-white" : "text-gray-900";
  const subText = dark ? "text-slate-400" : "text-gray-500";
  const mutedText = dark ? "text-slate-500" : "text-gray-400";
  const rowHover = dark ? "hover:bg-white/[0.03]" : "hover:bg-gray-50/70";
  const rowDivide = dark ? "divide-white/[0.05]" : "divide-gray-100";
  const theadBg = dark ? "bg-white/[0.04]" : "bg-gray-50/70";
  const inputCls = dark
    ? "bg-white/[0.04] border-white/8 text-white placeholder-slate-600 focus:border-violet-500/60 focus:ring-violet-500/20"
    : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-violet-400 focus:ring-violet-100";
  const selectCls = dark
    ? "bg-white/[0.04] border-white/8 text-white focus:border-violet-500/60"
    : "bg-white border-gray-200 text-gray-700 focus:border-violet-400";

  // ── CRUD helpers ─────────────────────────────────────────────────────────────
  const openPanel = (mode, program = null) => {
    setPanelMode(mode);
    setPanelProgram(program);
    setPanelOpen(true);
  };
  const closePanel = () => {
    setPanelOpen(false);
    setPanelMode(null);
    setPanelProgram(null);
  };

  // Note: handleSave now receives the raw formData from AddEditProgram
  // The DTO transform already happened inside AddEditProgram before the API call,
  // but onSave still passes formData back for local state update.
  const handleSave = (formData, message) => {
    if (message) notify("success", message);
    // Optimistic local update — real data already persisted by AddEditProgram
    if (panelMode === "add") {
      setPrograms((prev) => [
        {
          ...formData,
          id: formData.id ?? Date.now(),
          createdAt: new Date().toISOString().split("T")[0],
        },
        ...prev,
      ]);
    } else {
      const editedId = panelProgram?.id;
      setPrograms((prev) =>
        prev.map((p) => (p.id === editedId ? { ...p, ...formData } : p)),
      );
    }
    closePanel();
  };

  const handleDelete = async (id) => {
    if (deleting) return; // ignore double clicks
    setDeleting(true);
    try {
      await courseService.deleteFeaturedProgram(id);
      setPrograms((prev) => prev.filter((p) => p.id !== id));
      // Don't leave the drawer open on a program that no longer exists
      if (panelProgram?.id === id) closePanel();
      notify("success", "Program deleted successfully");
    } catch (err) {
      notify(
        "error",
        "Delete failed: " + (err?.response?.data?.message || err?.message || "Unknown error"),
      );
    } finally {
      setDeleting(false);
      setDeleteModal(null);
    }
  };

  const filtered = useMemo(() => {
    let data = [...programs];
    const q = search.trim().toLowerCase();
    if (q)
      data = data.filter(
        (p) =>
          (p.title || "").toLowerCase().includes(q) ||
          (p.instructorName || "").toLowerCase().includes(q),
      );
    if (categoryFilter !== "all")
      data = data.filter(
        (p) =>
          (p.category || p.categoryName || "").toLowerCase() ===
          categoryFilter.toLowerCase(),
      );
    if (statusFilter !== "all")
      data = data.filter((p) => p.status === statusFilter);
    data.sort((a, b) => {
      const va = getSortValue(a, sortField);
      const vb = getSortValue(b, sortField);
      // blanks always go last, ties stay stable
      if (isEmptyVal(va) && isEmptyVal(vb)) return 0;
      if (isEmptyVal(va)) return 1;
      if (isEmptyVal(vb)) return -1;
      const r =
        typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb), undefined, {
              numeric: true,
              sensitivity: "base",
            });
      return sortDir === "asc" ? r : -r;
    });
    return data;
  }, [programs, search, categoryFilter, statusFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  // If rows disappear (delete / filter) while on the last page, step back
  // instead of showing an empty "No programs found" screen.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PER_PAGE,
    currentPage * PER_PAGE,
  );

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const hasFilters =
    search !== "" || categoryFilter !== "all" || statusFilter !== "all";
  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setPage(1);
  };

  // ── Sortable <th> (render function, so it is not re-mounted on every render) ─
  const sortTh = (label, field) => (
    <th
      key={label}
      scope="col"
      tabIndex={field ? 0 : undefined}
      aria-sort={
        field && sortField === field
          ? sortDir === "asc"
            ? "ascending"
            : "descending"
          : undefined
      }
      onClick={() => field && handleSort(field)}
      onKeyDown={(e) => {
        if (field && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          handleSort(field);
        }
      }}
      className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap select-none
        ${dark ? "text-slate-400" : "text-gray-500"}
        ${field ? `cursor-pointer transition-colors focus:outline-none focus-visible:bg-violet-50 ${dark ? "hover:text-slate-200" : "hover:text-gray-800"}` : ""}`}
    >
      <span className="inline-flex items-center gap-0.5">
        {label}
        {field && (
          <SortIcon
            field={field}
            sortField={sortField}
            sortDir={sortDir}
            dark={dark}
          />
        )}
      </span>
    </th>
  );

  // ── Status badge ─────────────────────────────────────────────────────────────
  const statusBadge = (status) => {
    const base =
      "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium";
    return status === "Active"
      ? `${base} ${dark ? "bg-emerald-500/10 text-emerald-400" : "bg-emerald-50 text-emerald-600"}`
      : `${base} ${dark ? "bg-rose-500/10 text-rose-400" : "bg-rose-50 text-rose-600"}`;
  };

  const catBadge = dark
    ? "bg-violet-500/10 text-violet-400"
    : "bg-violet-50 text-violet-700";
  const orderPill = dark
    ? "bg-white/[0.06] text-slate-300"
    : "bg-gray-100 text-gray-700";
  const thumbBg = dark
    ? "bg-violet-500/10 border-violet-500/15 text-violet-400"
    : "bg-violet-50 border-violet-100 text-violet-400";

  const pctOfTotal = (n) =>
    stats.totalPrograms > 0
      ? `${Math.round((n / stats.totalPrograms) * 100)}%`
      : undefined;

  const iconBtn = (hoverLight, hoverDark) =>
    `p-2 rounded-lg transition-all ${
      dark
        ? `text-slate-500 ${hoverDark}`
        : `text-gray-400 ${hoverLight}`
    }`;

  return (
    <div className={`min-h-screen flex flex-col ${pageBg}`}>
      {/* ── Body ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Left scrollable content ── */}
        <div className="flex-1 min-w-0 overflow-y-auto">
          <div className="space-y-5">
            {/* Page header – same soft lavender-gray shade as the dashboard card */}
            <div
              style={
                dark
                  ? undefined
                  : {
                      background: "linear-gradient(135deg, #eef2ff 0%, #f5f3ff 100%)",
                      borderColor: "#e4e8fb",
                    }
              }
              className={`rounded-2xl border px-6 py-5 flex items-center justify-between flex-wrap gap-3 ${
                dark ? "bg-white/[0.03] border-white/10" : ""
              }`}
            >
              <div>
                <nav
                  aria-label="Breadcrumb"
                  className={`flex items-center gap-1.5 text-xs mb-1 ${mutedText}`}
                >
                  <span>Landing Pages</span>
                  <ChevronRight size={12} />
                  <span
                    className={`font-medium ${dark ? "text-slate-200" : "text-gray-700"}`}
                  >
                    Featured Programs
                  </span>
                </nav>
                <h1 className={`text-2xl font-semibold ${titleText}`}>
                  Featured Programs
                </h1>
                <p className={`text-sm mt-0.5 ${subText}`}>
                  Manage all featured programs displayed on the platform
                </p>
              </div>
              <button
                onClick={() => openPanel("add")}
                className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors shadow-sm shadow-violet-500/20"
              >
                <Plus size={16} /> Add Program
              </button>
            </div>

            {/* Stats */}
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
              <StatCard
                dark={dark}
                icon={<BookOpen size={20} />}
                value={statsLoading ? "…" : stats.totalPrograms}
                label="Total Programs"
                caption="Show all"
                active={statusFilter === "all" && categoryFilter === "all" && !search}
                onClick={() => {
                  setStatusFilter("all");
                  setCategoryFilter("all");
                  setSearch("");
                  setPage(1);
                }}
              />
              <StatCard
                dark={dark}
                icon={<CheckCircle size={20} />}
                value={statsLoading ? "…" : stats.activePrograms}
                badge={statsLoading ? undefined : pctOfTotal(stats.activePrograms)}
                label="Active"
                caption="Filter active"
                active={statusFilter === "Active"}
                onClick={() => {
                  setStatusFilter(statusFilter === "Active" ? "all" : "Active");
                  setPage(1);
                }}
              />
              <StatCard
                dark={dark}
                icon={<MinusCircle size={20} />}
                value={statsLoading ? "…" : stats.inactivePrograms}
                badge={statsLoading ? undefined : pctOfTotal(stats.inactivePrograms)}
                label="Inactive"
                caption="Filter inactive"
                active={statusFilter === "Inactive"}
                onClick={() => {
                  setStatusFilter(statusFilter === "Inactive" ? "all" : "Inactive");
                  setPage(1);
                }}
              />
              <StatCard
                dark={dark}
                icon={<Tag size={20} />}
                value={statsLoading ? "…" : stats.totalCategories}
                label="Categories"
                caption="Jump to filter"
                onClick={() => categoryFilterRef.current?.focus()}
              />
            </div>

            {/* Filters */}
            <div className={`rounded-2xl border px-4 py-3 ${cardCls}`}>
              <div className="flex flex-wrap gap-2.5 items-center">
                {/* Search */}
                <div className="flex-1 min-w-[220px] relative">
                  <span
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                  >
                    <Search size={16} />
                  </span>
                  <input
                    type="text"
                    aria-label="Search programs"
                    placeholder="Search title or instructor..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-full outline-none focus:ring-2 transition-colors ${inputCls}`}
                  />
                </div>

                <span className={`flex-shrink-0 ${mutedText}`}>
                  <Filter size={15} />
                </span>

                <select
                  ref={categoryFilterRef}
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  className={`px-3 py-2.5 text-sm border rounded-xl outline-none transition-colors ${selectCls}`}
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className={`px-3 py-2.5 text-sm border rounded-xl outline-none transition-colors ${selectCls}`}
                >
                  <option value="all">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>

                {hasFilters && (
                  <button
                    onClick={clearFilters}
                    className={`flex items-center gap-1 px-3 py-2.5 text-sm border rounded-xl transition-colors ${
                      dark
                        ? "border-white/8 text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <X size={14} /> Clear
                  </button>
                )}

                <span
                  className={`text-xs ml-auto ${mutedText}`}
                  aria-live="polite"
                >
                  {loading
                    ? "Loading…"
                    : `${filtered.length} result${filtered.length !== 1 ? "s" : ""}`}
                </span>
              </div>
            </div>

            {/* Table */}
            <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
              {loading ? (
                <SkeletonRows dark={dark} />
              ) : paginated.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div
                    className={`mb-3 w-16 h-16 rounded-2xl flex items-center justify-center ${
                      dark ? "bg-white/[0.04] text-white/20" : "bg-violet-50 text-violet-300"
                    }`}
                  >
                    <Inbox size={30} strokeWidth={1.4} />
                  </div>
                  <h3
                    className={`font-semibold mb-1 ${dark ? "text-slate-300" : "text-gray-800"}`}
                  >
                    {programs.length === 0 ? "No programs yet" : "No programs found"}
                  </h3>
                  <p className={`text-sm mb-4 ${mutedText}`}>
                    {programs.length === 0
                      ? "Add your first featured program to get started"
                      : "Try adjusting your search or filters"}
                  </p>
                  {programs.length === 0 ? (
                    <button
                      onClick={() => openPanel("add")}
                      className="flex items-center gap-1.5 bg-violet-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors"
                    >
                      <Plus size={16} /> Add First Program
                    </button>
                  ) : (
                    <button
                      onClick={clearFilters}
                      className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                        dark
                          ? "border-white/8 text-slate-300 hover:bg-white/5"
                          : "border-gray-200 text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <X size={14} /> Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr
                        className={`border-b ${dark ? "border-white/[0.06]" : "border-gray-200"} ${theadBg}`}
                      >
                        {sortTh("#", null)}
                        {sortTh("Thumb", null)}
                        {sortTh("Course", "title")}
                        {sortTh("Category", "category")}
                        {sortTh("Instructor", "instructorName")}
                        {sortTh("Price", "price")}
                        {sortTh("Status", "status")}
                        {sortTh("Order", "displayOrder")}
                        {sortTh("Created", "createdAt")}
                        <th
                          scope="col"
                          className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider ${dark ? "text-slate-400" : "text-gray-500"}`}
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${rowDivide}`}>
                      {paginated.map((program, rowIdx) => {
                        const isActive =
                          panelProgram?.id === program.id && panelOpen;
                        const category = program.category || program.categoryName;
                        return (
                          <tr
                            key={program.id}
                            className={`transition-colors group
                              ${rowHover}
                              ${
                                isActive
                                  ? dark
                                    ? "bg-violet-500/[0.07] outline outline-1 outline-violet-500/20"
                                    : "bg-violet-50/50 outline outline-1 outline-violet-200"
                                  : ""
                              }`}
                          >
                            {/* Serial No */}
                            <td className={`px-4 py-3 text-xs font-medium ${mutedText}`}>
                              {(currentPage - 1) * PER_PAGE + rowIdx + 1}
                            </td>

                            {/* Thumb */}
                            <td className="px-4 py-3">
                              <div
                                className={`w-12 h-10 rounded-lg flex items-center justify-center overflow-hidden border ${thumbBg}`}
                              >
                                {program.thumbnailUrl || program.thumbnail ? (
                                  <img
                                    src={program.thumbnailUrl || program.thumbnail}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <GraduationCap size={18} />
                                )}
                              </div>
                            </td>

                            {/* Course */}
                            <td className="px-4 py-3">
                              <div
                                title={program.title}
                                className={`font-semibold text-sm max-w-[170px] truncate ${titleText}`}
                              >
                                {program.title}
                              </div>
                              <div
                                title={program.slug}
                                className={`text-xs font-mono mt-0.5 truncate max-w-[170px] ${mutedText}`}
                              >
                                {program.slug}
                              </div>
                              <div className="mt-1.5">
                                <DifficultyBadge
                                  level={program.level || program.difficultyLevel}
                                  dark={dark}
                                />
                              </div>
                            </td>

                            {/* Category */}
                            <td className="px-4 py-3">
                              {category ? (
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${catBadge}`}
                                >
                                  {category}
                                </span>
                              ) : (
                                <span className={mutedText}>—</span>
                              )}
                            </td>

                            {/* Instructor */}
                            <td className="px-4 py-3">
                              <div
                                className={`text-sm font-medium whitespace-nowrap ${dark ? "text-slate-200" : "text-gray-800"}`}
                              >
                                {program.instructorName || "—"}
                              </div>
                              <div className={`text-xs ${mutedText}`}>
                                {program.company || program.instructorCompany}
                              </div>
                            </td>

                            {/* Price */}
                            <td className="px-4 py-3">
                              <div
                                className={`font-semibold text-sm whitespace-nowrap ${titleText}`}
                              >
                                ₹{Number(program.price || 0).toLocaleString("en-IN")}
                              </div>
                              {program.offerText && (
                                <div
                                  title={program.offerText}
                                  className={`text-xs font-medium leading-tight max-w-[110px] truncate ${dark ? "text-emerald-400" : "text-emerald-600"}`}
                                >
                                  {program.offerText}
                                </div>
                              )}
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3">
                              <span className={statusBadge(program.status)}>
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${program.status === "Active" ? "bg-emerald-500" : "bg-rose-400"}`}
                                />
                                {program.status}
                              </span>
                            </td>

                            {/* Order */}
                            <td className="px-4 py-3 text-center">
                              <span
                                className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-xs font-semibold ${orderPill}`}
                              >
                                {program.displayOrder}
                              </span>
                            </td>

                            {/* Created */}
                            <td
                              title={program.createdAt ? String(program.createdAt) : undefined}
                              className={`px-4 py-3 text-xs whitespace-nowrap ${mutedText}`}
                            >
                              {formatDate(program.createdAt)}
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-0.5">
                                <button
                                  onClick={() => openPanel("view", program)}
                                  title="View"
                                  aria-label={`View ${program.title}`}
                                  className={iconBtn(
                                    "hover:bg-sky-50 hover:text-sky-600",
                                    "hover:bg-sky-500/10 hover:text-sky-400",
                                  )}
                                >
                                  <Eye size={15} />
                                </button>
                                <button
                                  onClick={() => openPanel("edit", program)}
                                  title="Edit"
                                  aria-label={`Edit ${program.title}`}
                                  className={iconBtn(
                                    "hover:bg-violet-50 hover:text-violet-600",
                                    "hover:bg-violet-500/10 hover:text-violet-400",
                                  )}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  onClick={() => setDeleteModal(program)}
                                  title="Delete"
                                  aria-label={`Delete ${program.title}`}
                                  className={iconBtn(
                                    "hover:bg-rose-50 hover:text-rose-600",
                                    "hover:bg-rose-500/10 hover:text-rose-400",
                                  )}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {!loading && filtered.length > 0 && (
                <div
                  className={`flex items-center justify-between flex-wrap gap-2 px-5 py-3 border-t ${
                    dark
                      ? "border-white/[0.06] bg-white/[0.02]"
                      : "border-gray-100 bg-gray-50/50"
                  }`}
                >
                  <span className={`text-xs ${mutedText}`}>
                    Showing{" "}
                    <strong className={dark ? "text-slate-200" : "text-gray-700"}>
                      {(currentPage - 1) * PER_PAGE + 1}–
                      {Math.min(currentPage * PER_PAGE, filtered.length)}
                    </strong>{" "}
                    of{" "}
                    <strong className={dark ? "text-slate-200" : "text-gray-700"}>
                      {filtered.length}
                    </strong>
                  </span>
                  {totalPages > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className={`flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                          dark
                            ? "border-white/8 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06] hover:text-slate-200"
                            : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        <ChevronLeft size={12} /> Prev
                      </button>
                      {getPageItems(currentPage, totalPages).map((p) =>
                        typeof p === "string" ? (
                          <span
                            key={p}
                            className={`w-7 text-center text-xs ${mutedText}`}
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={p}
                            onClick={() => setPage(p)}
                            aria-current={p === currentPage ? "page" : undefined}
                            className={`w-8 h-8 text-xs rounded-lg border transition-colors ${
                              p === currentPage
                                ? "bg-violet-600 text-white border-violet-600"
                                : dark
                                  ? "border-white/8 bg-white/[0.03] hover:bg-white/[0.06] text-slate-400 hover:text-slate-200"
                                  : "border-gray-200 bg-white hover:bg-gray-50 text-gray-600"
                            }`}
                          >
                            {p}
                          </button>
                        ),
                      )}
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className={`flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                          dark
                            ? "border-white/8 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06] hover:text-slate-200"
                            : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        Next <ChevronRight size={12} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Right: resizable side panel ── */}
        {panelOpen && (
          <div
            style={{
              width: `${panelWidth}px`,
              minWidth: `${panelWidth}px`,
              maxWidth: "100vw",
            }}
            className={`relative flex-shrink-0 h-full flex flex-col border-l shadow-xl overflow-hidden ${
              dark
                ? "border-white/[0.06] bg-[#0f0f1a]"
                : "border-gray-200 bg-white"
            }`}
          >
            {/* Drag handle */}
            <div
              onMouseDown={onDragStart}
              className={`absolute left-0 top-0 w-1.5 h-full cursor-col-resize z-10 transition-colors ${
                dark ? "hover:bg-violet-500/20" : "hover:bg-violet-400/30"
              }`}
            />
            <AddEditProgram
              mode={panelMode}
              program={panelProgram}
              categories={categories}
              onCategoriesChange={setCategories}
              onSave={handleSave}
              onNotify={notify}
              onClose={closePanel}
              onSwitchToEdit={(prog) => openPanel("edit", prog)}
            />
          </div>
        )}
      </div>

      {toast && (
        <div
          key={toast.key}
          role="status"
          aria-live="polite"
          className={`fixed top-4 right-4 z-[80] max-w-sm flex items-start gap-2 px-4 py-3 rounded-2xl shadow-xl text-sm font-medium text-white ${
            toast.type === "error" ? "bg-rose-600" : "bg-emerald-600"
          }`}
        >
          {toast.type === "error" ? (
            <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
          ) : (
            <CheckCircle size={16} className="mt-0.5 flex-shrink-0" />
          )}
          <span className="break-words whitespace-pre-line">{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-2 opacity-80 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <DeleteModal
        program={deleteModal}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(null)}
        dark={dark}
        busy={deleting}
      />
    </div>
  );
}