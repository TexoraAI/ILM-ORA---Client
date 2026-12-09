"use client";

import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronRight,
  GitBranch,
  GripVertical,
  Layers,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@/lib/routerCompat";

import {
  createBatch,
  createBranch,
  createDepartment,
  deleteBatch,
  deleteBranch,
  deleteDepartment,
  getAllBatches,
  getBranches,
  getDepartments,
  getGlobalDepartments,
  getGlobalBranches,
  getGlobalBatches,
  updateBranch,
  updateDepartment,
  getTrainerStudents,
  getAvailableTrainersGlobal,
  getAvailableStudentsGlobal,
  assignTrainer,
  removeTrainerFromBatch,
  assignStudentsToTrainer,
  removeStudentFromTrainer,
} from "../../services/batchService";

/* ─── CONSTANTS ─────────────────────────────────────────────── */
const DEPT_OPTIONS = [
  "Engineering",
  "Computer Science",
  "Electronics & Communication",
  "Mechanical Engineering",
  "Civil Engineering",
  "Information Technology",
  "MBA",
  "Business Administration",
  "Finance & Accounting",
  "Human Resources",
  "Marketing",
  "Sales & Business Development",
  "Data Science & AI",
  "Cybersecurity",
  "Cloud Computing",
  "Product Management",
  "Operations",
  "Research & Development",
  "Legal & Compliance",
  "Quality Assurance",
  "Design & UX",
  "Content & Communications",
  "Customer Support",
  "Logistics & Supply Chain",
  "Healthcare Management",
  "Biotechnology",
  "Architecture",
  "Physics",
  "Mathematics",
  "Chemistry",
];

const CITY_OPTIONS = [
  "Delhi",
  "Mumbai",
  "Kolkata",
  "Chennai",
  "Bangalore",
  "Hyderabad",
  "Pune",
  "Ahmedabad",
  "Jaipur",
  "Surat",
  "Lucknow",
  "Kanpur",
  "Nagpur",
  "Indore",
  "Bhopal",
  "Patna",
  "Chandigarh",
  "Noida",
  "Gurgaon",
  "Meerut",
  "Agra",
  "Varanasi",
  "Dehradun",
  "Kochi",
  "Coimbatore",
  "Visakhapatnam",
  "Vijayawada",
  "Tirupati",
  "Bhubaneswar",
  "Guwahati",
];

const TABS = ["Departments", "Branches", "Batches"];
const NAME_MAX = 100; // max length for names / city / head (UI guard)

const AVATAR_COLORS = [["#1e293b", "#475569"]];
const avatarGrad = (name = "") =>
  AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

/* ─── PER-TAB VISUAL IDENTITY ───────────────────────────────────
   Each tab gets its own accent hue (used for the tab pill, card
   badge, create button, search focus ring, and panel header),
   while sharing the same overall design language/shape language. */
const NEUTRAL_HEX = "#334155";
const NEUTRAL_GRAD = ["#1e293b", "#334155"];
const TAB_META = {
  Departments: { hex: NEUTRAL_HEX, dark: "#0f172a", grad: NEUTRAL_GRAD, Icon: Building2 },
  Branches: { hex: NEUTRAL_HEX, dark: "#0f172a", grad: NEUTRAL_GRAD, Icon: GitBranch },
  Batches: { hex: NEUTRAL_HEX, dark: "#0f172a", grad: NEUTRAL_GRAD, Icon: Layers },
};

/* Page heading/subtitle changes with the active tab */
const PAGE_META = {
  Departments: {
    title: "Department Management",
    subtitle: "Manage all departments across organisations",
  },
  Branches: {
    title: "Branch Management",
    subtitle: "Manage all branches across organisations",
  },
  Batches: {
    title: "Batch Management",
    subtitle: "Manage all batches across organisations",
  },
};

/* ─── COLOR HELPERS ──────────────────────────────────────────── */
const hexToRgba = (hex, alpha) => {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const int = parseInt(full, 16);
  const r = (int >> 16) & 255,
    g = (int >> 8) & 255,
    b = int & 255;
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Theme-aware colored "chip" (badge) — same hue reads correctly on
 *  both light and dark surfaces, only the tint/alpha shifts. */
const baseChipStyle = (hex, theme) => ({
  background: hexToRgba(hex, theme === "dark" ? 0.16 : 0.1),
  border: `1px solid ${hexToRgba(hex, theme === "dark" ? 0.4 : 0.22)}`,
  color: theme === "dark" ? hexToRgba(hex, 1) : hex,
});
const chipStyle = (hex, theme) =>
  hex === NEUTRAL_HEX
    ? theme === "dark"
      ? {
          background: "rgba(255,255,255,0.07)",
          border: "1px solid rgba(255,255,255,0.16)",
          color: "#e7ecf7",
        }
      : { background: "#f1f5f9", border: "1px solid #e2e8f0", color: "#0f172a" }
    : baseChipStyle(hex, theme);

/* ─── THEME TOKENS ───────────────────────────────────────────── */
const THEMES = {
  light: {
    pageBg: "transparent",
    headerBg: "#ffffff",
    theadBg: "#f8fafc",
    cardBg: "#ffffff",
    dropdownBg: "#ffffff",
    border: "#e5e7eb",
    borderSub: "#f1f5f9",
    text: "#0f172a",
    textSub: "#64748b",
    textMuted: "#94a3b8",
    accent: "#0f172a",
    accentBg: "#f1f5f9",
    accentLt: "#cbd5e1",
    inputBg: "#ffffff",
    danger: "#ef4444",
    dangerBg: "#fee2e2",
    success: "#10b981",
    successBg: "#d1fae5",
    rowHov: "#f9fafb",
    skeleton: "#e2e8f0",
    overlayIcon: "rgba(255,255,255,0.2)",
    overlayIconHov: "rgba(255,255,255,0.3)",
    shadow: "0 1px 3px rgba(0,0,0,0.06)",
    shadowMd: "0 4px 16px rgba(0,0,0,0.10)",
  },
  dark: {
    pageBg: "#0a0f1c",
    headerBg: "#0f1626",
    theadBg: "#101828",
    cardBg: "#131b2e",
    dropdownBg: "#161f34",
    border: "#26314a",
    borderSub: "#1b2338",
    text: "#e7ecf7",
    textSub: "#9aa7c2",
    textMuted: "#6b7794",
    accent: "#e2e8f0",
    accentBg: "rgba(255,255,255,0.08)",
    accentLt: "rgba(255,255,255,0.22)",
    inputBg: "#1a2338",
    danger: "#f87171",
    dangerBg: "rgba(248,113,113,0.14)",
    success: "#34d399",
    successBg: "rgba(52,211,153,0.14)",
    rowHov: "#17203533",
    skeleton: "#233049",
    overlayIcon: "rgba(255,255,255,0.14)",
    overlayIconHov: "rgba(255,255,255,0.24)",
    shadow: "0 1px 3px rgba(0,0,0,0.35)",
    shadowMd: "0 10px 28px rgba(0,0,0,0.55)",
  },
};

/* ─── DRAG LIST ──────────────────────────────────────────────── */
function useDragList(items, setItems) {
  const dragIdx = useRef(null),
    overIdx = useRef(null);
  const [active, setActive] = useState(null),
    [over, setOver] = useState(null);
  const handlers = (i) => ({
    draggable: true,
    onDragStart: () => {
      dragIdx.current = i;
      setActive(i);
    },
    onDragOver: (e) => {
      e.preventDefault();
      overIdx.current = i;
      setOver(i);
    },
    onDrop: () => {
      const f = dragIdx.current,
        t = overIdx.current;
      if (f !== null && t !== null && f !== t) {
        const n = [...items];
        const [m] = n.splice(f, 1);
        n.splice(t, 0, m);
        setItems(n);
      }
      dragIdx.current = null;
      overIdx.current = null;
      setActive(null);
      setOver(null);
    },
    onDragEnd: () => {
      dragIdx.current = null;
      overIdx.current = null;
      setActive(null);
      setOver(null);
    },
  });
  return { handlers, active, over };
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════ */
const SuperAdminBatchControl = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Departments");
  const [search, setSearch] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelVisible, setPanelVisible] = useState(false);
  const [panelMode, setPanelMode] = useState("create");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [globalError, setGlobalError] = useState(null);

  const [departments, setDepartments] = useState([]);
  const [branches, setBranches] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const [deptForm, setDeptForm] = useState({ id: null, name: "", head: "" });
  const [deptDropOpen, setDeptDropOpen] = useState(false);
  const [customDeptOpts, setCustomDeptOpts] = useState([]);
  const [branchForm, setBranchForm] = useState({
    id: null,
    name: "",
    city: "",
    departmentId: "",
  });
  const [cityOpts, setCityOpts] = useState(CITY_OPTIONS);
  const [batchForm, setBatchForm] = useState({ batchName: "", branchId: "" });

  const [managePanelOpen, setManagePanelOpen] = useState(false);
  const [managePanelVisible, setManagePanelVisible] = useState(false);
  const [manageBatch, setManageBatch] = useState(null);
  const [manageLoading, setManageLoading] = useState(false);
  const [assignedMap, setAssignedMap] = useState({}); // { trainerEmail: [studentEmails] }
  const [availableTrainers, setAvailableTrainers] = useState([]);
  const [availableStudentsMap, setAvailableStudentsMap] = useState({}); // { trainerEmail: [students] }
  const [manageError, setManageError] = useState("");
  const [manageBusy, setManageBusy] = useState(false);
  const manageBusyRef = useRef(false); // blocks double-clicks on assign/remove
  const manageSeq = useRef(0); // ignores stale manage-panel responses
  const loadSeq = useRef(0); // ignores stale list responses (fast tab switching)
  const deptDropRef = useRef(null); // closes the dept dropdown on outside click

  /* ── THEME — synced with the app's real global Light/Dark toggle ──
     (previously this used its own independent system-preference check,
     which didn't match the app's actual Light Mode / Dark Mode button
     in the top nav. This now reads the same signal the app uses and
     stays in sync if it changes.) */
  const detectAppTheme = () => {
    if (typeof document === "undefined") return "light";
    const root = document.documentElement;
    if (root.classList.contains("dark")) return "dark";
    if (root.dataset && root.dataset.theme === "dark") return "dark";
    try {
      const stored = window.localStorage.getItem("theme");
      if (stored === "dark") return "dark";
      if (stored === "light") return "light";
    } catch (e) {
      /* localStorage may be unavailable — ignore */
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
    return "light";
  };
  const [theme, setTheme] = useState(detectAppTheme);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(detectAppTheme());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    window.addEventListener("storage", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("storage", sync);
    };
  }, []);
  const T = THEMES[theme];
  const accent = TAB_META[activeTab];

  const inputStyle = {
    width: "100%",
    height: 36,
    borderRadius: 8,
    border: `1px solid ${T.border}`,
    background: T.cardBg,
    color: T.text,
    fontSize: 13,
    fontFamily: "Inter, -apple-system, sans-serif",
    padding: "0 11px",
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle = {
    fontSize: 10,
    fontWeight: 400,
    letterSpacing: "0.07em",
    textTransform: "uppercase",
    color: T.textMuted,
    fontFamily: "Inter, -apple-system, sans-serif",
    display: "flex",
    alignItems: "center",
    gap: 5,
    marginBottom: 5,
  };

  /* ── LOAD ── */
  const load = async () => {
    const seq = ++loadSeq.current;
    setLoading(true);
    setGlobalError(null);
    try {
      if (activeTab === "Departments") {
        const res = await getGlobalDepartments();
        if (seq !== loadSeq.current) return;
        setDepartments(res?.data || []);
      } else if (activeTab === "Branches") {
        const [br, dp] = await Promise.all([
          getGlobalBranches(),
          getGlobalDepartments(),
        ]);
        if (seq !== loadSeq.current) return;
        setBranches(br?.data?.data ?? br?.data ?? []);
        setDepartments(dp?.data || []);
      } else {
        const [bt, br] = await Promise.all([
          getGlobalBatches(),
          getGlobalBranches(),
        ]);
        if (seq !== loadSeq.current) return;
        const list = bt?.data?.data ?? bt?.data?.batches ?? bt?.data ?? [];
        setBatches(Array.isArray(list) ? list : []);
        const blist = br?.data?.data ?? br?.data ?? [];
        setBranches(Array.isArray(blist) ? blist : []);
      }
    } catch (e) {
      if (seq !== loadSeq.current) return;
      console.error(e);
      setGlobalError("Failed to load data. Please retry.");
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  };
  useEffect(() => {
    load();
    setSearch("");
    closePanel();
  }, [activeTab]);

  /* ── FILTER ── */
  const q = search.trim().toLowerCase();
  const filteredDepts = departments.filter((d) =>
    String(d.name ?? "").toLowerCase().includes(q),
  );
  const filteredBranches = branches.filter((b) =>
    String(b.name ?? "").toLowerCase().includes(q),
  );
  const filteredBatches = batches.filter((b) =>
    String(b.batchName ?? "").toLowerCase().includes(q),
  );

  /* ── DRAG ── */
  const {
    handlers: deptDragRaw,
    active: dActive,
    over: dOver,
  } = useDragList(departments, setDepartments);
  const {
    handlers: branchDragRaw,
    active: brActive,
    over: brOver,
  } = useDragList(branches, setBranches);
  const {
    handlers: batchDragRaw,
    active: baActive,
    over: baOver,
  } = useDragList(batches, setBatches);

  // Reordering uses positions in the full list, so it is off while a search filter is active.
  const deptDrag = (i) => (q ? { draggable: false } : deptDragRaw(i));
  const branchDrag = (i) => (q ? { draggable: false } : branchDragRaw(i));
  const batchDrag = (i) => (q ? { draggable: false } : batchDragRaw(i));

  /* ── PANEL ── */
  const openCreate = () => {
    setDeptDropOpen(false);
    setPanelMode("create");
    setFormError("");
    if (activeTab === "Departments")
      setDeptForm({ id: null, name: "", head: "" });
    if (activeTab === "Branches")
      setBranchForm({ id: null, name: "", city: "", departmentId: "" });
    if (activeTab === "Batches") setBatchForm({ batchName: "", branchId: "" });
    setPanelOpen(true);
    setTimeout(() => setPanelVisible(true), 10);
  };
  const openEdit = (item) => {
    setDeptDropOpen(false);
    setPanelMode("edit");
    setFormError("");
    if (activeTab === "Departments")
      setDeptForm({ id: item.id, name: item.name, head: item.head || "" });
    if (activeTab === "Branches")
      setBranchForm({
        id: item.id,
        name: item.name,
        city: item.city,
        departmentId: item.departmentId || "",
      });
    setPanelOpen(true);
    setTimeout(() => setPanelVisible(true), 10);
  };
  const closePanel = () => {
    setPanelVisible(false);
    setTimeout(() => {
      setPanelOpen(false);
      setFormError("");
    }, 260);
  };

  /* ── SAVE ── */
  const handleSave = async () => {
    if (saving) return;
    setFormError("");
    setSaving(true);
    try {
      if (activeTab === "Departments") {
        if (!deptForm.name.trim()) {
          setFormError("Department name is required.");
          setSaving(false);
          return;
        }
        if (!deptForm.head.trim()) {
          setFormError("Department head is required.");
          setSaving(false);
          return;
        }
        if (deptForm.name.trim().length > NAME_MAX) {
          setFormError(`Department name must be at most ${NAME_MAX} characters.`);
          setSaving(false);
          return;
        }
        if (deptForm.head.trim().length > NAME_MAX) {
          setFormError(`Department head must be at most ${NAME_MAX} characters.`);
          setSaving(false);
          return;
        }
        if (!/\p{L}/u.test(deptForm.head)) {
          setFormError("Department head must contain letters.");
          setSaving(false);
          return;
        }
        panelMode === "create"
          ? await createDepartment({
              name: deptForm.name.trim(),
              head: deptForm.head.trim(),
            })
          : await updateDepartment(deptForm.id, {
              name: deptForm.name.trim(),
              head: deptForm.head.trim(),
            });
      } else if (activeTab === "Branches") {
        if (!branchForm.name.trim()) {
          setFormError("Branch name is required.");
          setSaving(false);
          return;
        }
        if (!branchForm.city.trim()) {
          setFormError("City is required.");
          setSaving(false);
          return;
        }
        if (branchForm.name.trim().length > NAME_MAX) {
          setFormError(`Branch name must be at most ${NAME_MAX} characters.`);
          setSaving(false);
          return;
        }
        if (!/[\p{L}\p{N}]/u.test(branchForm.name)) {
          setFormError("Branch name must contain letters or numbers.");
          setSaving(false);
          return;
        }
        if (branchForm.city.trim().length > NAME_MAX || !/\p{L}/u.test(branchForm.city)) {
          setFormError("Enter a valid city name.");
          setSaving(false);
          return;
        }
        panelMode === "create"
          ? await createBranch({
              name: branchForm.name.trim(),
              city: branchForm.city.trim(),
              departmentId: branchForm.departmentId
                ? Number(branchForm.departmentId)
                : undefined,
            })
          : await updateBranch(branchForm.id, {
              name: branchForm.name.trim(),
              city: branchForm.city.trim(),
            });
      } else {
        if (!batchForm.batchName.trim()) {
          setFormError("Batch name is required.");
          setSaving(false);
          return;
        }
        if (!batchForm.branchId) {
          setFormError("Branch is required.");
          setSaving(false);
          return;
        }
        if (batchForm.batchName.trim().length > NAME_MAX) {
          setFormError(`Batch name must be at most ${NAME_MAX} characters.`);
          setSaving(false);
          return;
        }
        if (!/[\p{L}\p{N}]/u.test(batchForm.batchName)) {
          setFormError("Batch name must contain letters or numbers.");
          setSaving(false);
          return;
        }
        await createBatch({
          batchName: batchForm.batchName.trim(),
          branchId: Number(batchForm.branchId),
        });
      }
      closePanel();
      load();
    } catch (e) {
      const msg =
        e?.response?.data?.message || e?.response?.data || "Save failed.";
      setFormError(typeof msg === "string" ? msg : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  /* ── DELETE ── */
  const handleDelete = async (item) => {
    if (deleting !== null) return;
    const label = activeTab === "Batches" ? item.batchName : item.name;
    const cascade =
      activeTab === "Departments"
        ? "\nAll branches and batches will also be deleted."
        : activeTab === "Branches"
          ? "\nAll batches under it will also be deleted."
          : "";
    if (!window.confirm(`Delete "${label}"?${cascade}`)) return;
    setDeleting(item.id);
    try {
      if (activeTab === "Departments") await deleteDepartment(item.id);
      else if (activeTab === "Branches") await deleteBranch(item.id);
      else await deleteBatch(item.id);
      const editingId =
        activeTab === "Departments"
          ? deptForm.id
          : activeTab === "Branches"
            ? branchForm.id
            : null;
      if (panelOpen && panelMode === "edit" && editingId === item.id) closePanel();
      load();
    } catch {
      alert("Delete failed. Please retry.");
    } finally {
      setDeleting(null);
    }
  };
  const loadManageData = async (batchId) => {
    const seq = ++manageSeq.current;
    setManageLoading(true);
    setManageError("");
    try {
      const map = await getTrainerStudents(batchId);
      if (seq !== manageSeq.current) return;
      setAssignedMap(map || {});

      const t = await getAvailableTrainersGlobal(batchId);
      if (seq !== manageSeq.current) return;
      setAvailableTrainers(t?.data || []);

      // load available students for each assigned trainer
      const studentsMap = {};
      for (const trainerEmail of Object.keys(map || {})) {
        const s = await getAvailableStudentsGlobal(batchId, trainerEmail);
        if (seq !== manageSeq.current) return;
        const list = s?.data?.data || s?.data?.students || s?.data || [];
        studentsMap[trainerEmail] = Array.isArray(list) ? list : [];
      }
      setAvailableStudentsMap(studentsMap);
    } catch (e) {
      if (seq !== manageSeq.current) return;
      console.error("Failed to load manage data", e);
      setManageError("Failed to load trainer/student data.");
    } finally {
      if (seq === manageSeq.current) setManageLoading(false);
    }
  };

  const openManagePanel = (batch) => {
    setManageBatch(batch);
    setManagePanelOpen(true);
    setTimeout(() => setManagePanelVisible(true), 10);
    loadManageData(batch.id);
  };

  const closeManagePanel = () => {
    manageSeq.current += 1;
    setManagePanelVisible(false);
    setTimeout(() => {
      setManagePanelOpen(false);
      setManageBatch(null);
      setAssignedMap({});
      setAvailableTrainers([]);
      setAvailableStudentsMap({});
      setManageError("");
    }, 260);
  };

  // Runs one assign/remove action at a time so double-clicks cannot fire it twice.
  const guardManage =
    (fn) =>
    async (...args) => {
      if (manageBusyRef.current) return;
      manageBusyRef.current = true;
      setManageBusy(true);
      try {
        await fn(...args);
      } finally {
        manageBusyRef.current = false;
        setManageBusy(false);
      }
    };

  const handleAssignTrainer = guardManage(async (trainerEmail) => {
    if (!manageBatch) return;
    try {
      await assignTrainer(manageBatch.id, trainerEmail);
      await loadManageData(manageBatch.id);
      load(); // refresh main batches table
    } catch (e) {
      console.error(e);
      alert("Failed to assign trainer.");
    }
  });

  const handleRemoveTrainer = guardManage(async (trainerEmail) => {
    if (!manageBatch) return;
    if (
      !window.confirm(`Remove trainer ${trainerEmail} and all their students?`)
    )
      return;
    try {
      await removeTrainerFromBatch(manageBatch.id, trainerEmail);
      await loadManageData(manageBatch.id);
      load();
    } catch (e) {
      console.error(e);
      alert("Failed to remove trainer.");
    }
  });

  const handleAssignStudent = guardManage(async (trainerEmail, studentEmail) => {
    if (!manageBatch) return;
    try {
      const current = (assignedMap[trainerEmail] || []).filter(
        (e) => e && e !== "__EMPTY__",
      );
      const updated = [...current, studentEmail];
      await assignStudentsToTrainer(manageBatch.id, trainerEmail, updated);
      await loadManageData(manageBatch.id);
    } catch (e) {
      console.error(e);
      alert("Failed to assign student.");
    }
  });

  const handleRemoveStudent = guardManage(async (trainerEmail, studentEmail) => {
    if (!manageBatch) return;
    try {
      await removeStudentFromTrainer(
        manageBatch.id,
        trainerEmail,
        studentEmail,
      );
      await loadManageData(manageBatch.id);
    } catch (e) {
      console.error(e);
      alert("Failed to remove student.");
    }
  });
  /* ── KEYBOARD / OUTSIDE CLICK ── */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (deptDropOpen) {
        setDeptDropOpen(false);
        return;
      }
      if (managePanelOpen) {
        closeManagePanel();
        return;
      }
      if (panelOpen && !saving) closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deptDropOpen, managePanelOpen, panelOpen, saving]);

  useEffect(() => {
    if (!deptDropOpen) return undefined;
    const onDown = (e) => {
      if (deptDropRef.current && !deptDropRef.current.contains(e.target)) {
        setDeptDropOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [deptDropOpen]);

  /* ── COUNTS ── */
  const current =
    activeTab === "Departments"
      ? filteredDepts
      : activeTab === "Branches"
        ? filteredBranches
        : filteredBatches;

  /* ═══════════════════════════════════════════════════════════
     PANEL FORM CONTENT
     NOTE: this is intentionally a plain function (not rendered as
     <PanelContent/>) — see the FIX note at the top of this file.
  ═══════════════════════════════════════════════════════════ */
  const PanelContent = () => {
    const allDeptOpts = [...DEPT_OPTIONS, ...customDeptOpts];

    /* Department form */
    if (activeTab === "Departments") {
      return (
        <div
          style={{
            padding: "18px 20px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          {formError && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "9px 12px",
                borderRadius: 8,
                background: T.dangerBg,
                border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                color: T.danger,
                fontSize: 12,
              }}
            >
              <AlertCircle size={13} /> <span>{formError}</span>
            </div>
          )}
          <div>
            <label style={labelStyle}>
              <Building2 size={10} /> Department Type *
            </label>
            <div ref={deptDropRef} style={{ position: "relative" }}>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={deptDropOpen}
                onClick={() => setDeptDropOpen((o) => !o)}
                style={{
                  ...inputStyle,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  height: 36,
                }}
              >
                <span
                  style={{
                    color: deptForm.name ? T.text : T.textMuted,
                    fontSize: 13,
                  }}
                >
                  {deptForm.name || "Select department type"}
                </span>
                <ChevronRight
                  size={12}
                  color={T.textMuted}
                  style={{
                    transform: deptDropOpen ? "rotate(90deg)" : "none",
                    transition: "transform 0.18s",
                  }}
                />
              </button>
              {deptDropOpen && (
                <div
                  role="listbox"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 4px)",
                    left: 0,
                    right: 0,
                    background: T.dropdownBg,
                    border: `1px solid ${T.border}`,
                    borderRadius: 10,
                    boxShadow: T.shadowMd,
                    zIndex: 999,
                    maxHeight: 220,
                    overflowY: "auto",
                  }}
                >
                  {allDeptOpts.map((d) => (
                    <div
                      key={d}
                      role="option"
                      aria-selected={deptForm.name === d}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setDeptForm((f) => ({ ...f, name: d }));
                          setDeptDropOpen(false);
                        }
                      }}
                      onClick={() => {
                        setDeptForm((f) => ({ ...f, name: d }));
                        setDeptDropOpen(false);
                      }}
                      style={{
                        padding: "8px 13px",
                        fontSize: 13,
                        cursor: "pointer",
                        color: T.text,
                        background:
                          deptForm.name === d ? T.accentBg : "transparent",
                        fontWeight: 400,
                      }}
                    >
                      {d}
                    </div>
                  ))}
                  <div
                    onClick={() => {
                      const v = window.prompt("Enter new department type:");
                      const name = (v || "").trim();
                      if (!name) return;
                      setDeptDropOpen(false);
                      if (name.length > NAME_MAX) {
                        setFormError(`Department type must be at most ${NAME_MAX} characters.`);
                        return;
                      }
                      if (!/[\p{L}\p{N}]/u.test(name)) {
                        setFormError("Department type must contain letters or numbers.");
                        return;
                      }
                      const existing = allDeptOpts.find(
                        (o) => o.toLowerCase() === name.toLowerCase(),
                      );
                      if (existing) {
                        setDeptForm((f) => ({ ...f, name: existing }));
                      } else {
                        setCustomDeptOpts((p) => [...p, name]);
                        setDeptForm((f) => ({ ...f, name }));
                      }
                      setFormError("");
                    }}
                    style={{
                      padding: "8px 13px",
                      fontSize: 12,
                      cursor: "pointer",
                      color: T.accent,
                      fontWeight: 400,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      borderTop: `1px solid ${T.borderSub}`,
                    }}
                  >
                    <Plus size={11} /> Add custom type…
                  </div>
                </div>
              )}
            </div>
          </div>
          <div>
            <label htmlFor="bca-dept-head" style={labelStyle}>Department Head *</label>
            <input id="bca-dept-head" maxLength={NAME_MAX} autoComplete="off"
              placeholder="Enter full name"
              value={deptForm.head}
              onChange={(e) =>
                setDeptForm((f) => ({ ...f, head: e.target.value }))
              }
              style={inputStyle}
            />
          </div>
          {deptForm.name && deptForm.head && (
            <div
              style={{
                borderRadius: 10,
                border: `1px solid ${T.accentLt}`,
                background: T.accentBg,
                padding: 13,
              }}
            >
              <p
                style={{
                  fontSize: 10,
                  fontWeight: 400,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: T.accent,
                  margin: "0 0 9px",
                }}
              >
                Preview
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 9,
                    background: `linear-gradient(135deg,${avatarGrad(deptForm.name)[0]},${avatarGrad(deptForm.name)[1]})`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontWeight: 400,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {deptForm.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p
                    style={{
                      fontSize: 13,
                      fontWeight: 400,
                      color: T.text,
                      margin: 0,
                    }}
                  >
                    {deptForm.name}
                  </p>
                  <p
                    style={{
                      fontSize: 11,
                      color: T.textSub,
                      margin: "2px 0 0",
                    }}
                  >
                    {deptForm.head}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    /* Branch form */
    if (activeTab === "Branches") {
      return (
        <div
          style={{
            padding: "18px 20px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          {formError && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "9px 12px",
                borderRadius: 8,
                background: T.dangerBg,
                border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                color: T.danger,
                fontSize: 12,
              }}
            >
              <AlertCircle size={13} /> <span>{formError}</span>
            </div>
          )}
          <div>
            <label htmlFor="bca-branch-dept" style={labelStyle}>
              <Building2 size={10} /> Department
            </label>
            <select id="bca-branch-dept" disabled={panelMode === "edit"} title={panelMode === "edit" ? "Department cannot be changed after creation" : undefined}
              value={branchForm.departmentId}
              onChange={(e) =>
                setBranchForm((f) => ({ ...f, departmentId: e.target.value }))
              }
              style={{ ...inputStyle, cursor: "pointer" }}
            >
              <option value="">Select Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bca-branch-name" style={labelStyle}>
              <GitBranch size={10} /> Branch Name *
            </label>
            <input id="bca-branch-name" maxLength={NAME_MAX} autoComplete="off"
              placeholder="e.g. North Campus"
              value={branchForm.name}
              onChange={(e) =>
                setBranchForm((f) => ({ ...f, name: e.target.value }))
              }
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor="bca-branch-city" style={labelStyle}>
              <MapPin size={10} /> City *
            </label>
            <div style={{ display: "flex", gap: 7 }}>
              <select
                id="bca-branch-city"
                value={branchForm.city}
                onChange={(e) =>
                  setBranchForm((f) => ({ ...f, city: e.target.value }))
                }
                style={{ ...inputStyle, flex: 1, cursor: "pointer" }}
              >
                <option value="">Select City</option>
                {branchForm.city && !cityOpts.includes(branchForm.city) && (
                  <option value={branchForm.city}>{branchForm.city}</option>
                )}
                {cityOpts.map((c, i) => (
                  <option key={i} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="button" aria-label="Add a custom city" title="Add a custom city" onClick={() => {
                  const v = window.prompt("Enter new city:");
                  const city = (v || "").trim();
                  if (!city) return;
                  if (city.length > NAME_MAX || !/\p{L}/u.test(city)) {
                    setFormError("Enter a valid city name.");
                    return;
                  }
                  const existing = cityOpts.find(
                    (c) => c.toLowerCase() === city.toLowerCase(),
                  );
                  if (existing) {
                    setBranchForm((f) => ({ ...f, city: existing }));
                  } else {
                    setCityOpts((p) => [...p, city]);
                    setBranchForm((f) => ({ ...f, city }));
                  }
                  setFormError("");
                }}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  flexShrink: 0,
                  border: `1px solid ${T.border}`,
                  background: T.inputBg,
                  color: T.textMuted,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
          {branchForm.name && branchForm.city && (
            <div
              style={{
                borderRadius: 10,
                border: `1px solid ${T.accentLt}`,
                background: T.accentBg,
                padding: 13,
              }}
            >
              <p
                style={{
                  fontSize: 10,
                  fontWeight: 400,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: T.accent,
                  margin: "0 0 9px",
                }}
              >
                Preview
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 9,
                    background: `linear-gradient(135deg,${avatarGrad(branchForm.name)[0]},${avatarGrad(branchForm.name)[1]})`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontWeight: 400,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {branchForm.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p
                    style={{
                      fontSize: 13,
                      fontWeight: 400,
                      color: T.text,
                      margin: 0,
                    }}
                  >
                    {branchForm.name}
                  </p>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      marginTop: 2,
                    }}
                  >
                    <MapPin size={10} color={T.accent} />
                    <span
                      style={{ fontSize: 11, color: T.accent, fontWeight: 400 }}
                    >
                      {branchForm.city}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    /* Batch form */
    return (
      <div
        style={{
          padding: "18px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {panelMode === "create" && activeTab === "Batches" && (
          <div
            role="note"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              padding: "12px 14px",
              borderRadius: 10,
              background: chipStyle(accent.hex, theme).background,
              border: chipStyle(accent.hex, theme).border,
              color: T.text,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 12,
                lineHeight: 1.5,
                color: T.text,
              }}
            >
              Recommended: create a batch from a template. It sets course,
              dates, capacity and mode for you.
            </p>
            <button
              type="button"
              onClick={() => {
                closePanel();
                navigate("/staff/batch-templates");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                minHeight: 44,
                padding: "10px 16px",
                borderRadius: 8,
                border: "none",
                background: `linear-gradient(135deg,${accent.grad[0]},${accent.grad[1]})`,
                color: "#fff",
                fontSize: 12,
                fontWeight: 400,
                cursor: "pointer",
                fontFamily: "inherit",
                boxShadow: T.shadow,
              }}
            >
              Create from template
            </button>
          </div>
        )}
        {formError && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "9px 12px",
              borderRadius: 8,
              background: T.dangerBg,
              border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
              color: T.danger,
              fontSize: 12,
            }}
          >
            <AlertCircle size={13} /> <span>{formError}</span>
          </div>
        )}
        <div>
          <label htmlFor="bca-batch-name" style={labelStyle}>
            <Layers size={10} /> Batch Name *
          </label>
          <input id="bca-batch-name" maxLength={NAME_MAX} autoComplete="off"
            placeholder="Enter batch name"
            value={batchForm.batchName}
            onChange={(e) =>
              setBatchForm((f) => ({ ...f, batchName: e.target.value }))
            }
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="bca-batch-branch" style={labelStyle}>
            <GitBranch size={10} /> Branch *
          </label>
          <select id="bca-batch-branch"
            value={batchForm.branchId}
            onChange={(e) =>
              setBatchForm((f) => ({ ...f, branchId: e.target.value }))
            }
            style={{ ...inputStyle, cursor: "pointer" }}
          >
            <option value="">Select Branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — {b.city}
              </option>
            ))}
          </select>
          {branches.length === 0 && (
            <p style={{ fontSize: 11, color: T.textMuted, margin: "6px 0 0" }}>
              No branches available. Create a branch first.
            </p>
          )}
        </div>
        {batchForm.batchName &&
          batchForm.branchId &&
          (() => {
            const br = branches.find(
              (b) => String(b.id) === String(batchForm.branchId),
            );
            return (
              <div
                style={{
                  borderRadius: 10,
                  border: `1px solid ${T.accentLt}`,
                  background: T.accentBg,
                  padding: 13,
                }}
              >
                <p
                  style={{
                    fontSize: 10,
                    fontWeight: 400,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: T.accent,
                    margin: "0 0 9px",
                  }}
                >
                  Preview
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      background: `linear-gradient(135deg,${avatarGrad(batchForm.batchName)[0]},${avatarGrad(batchForm.batchName)[1]})`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      fontWeight: 400,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    {batchForm.batchName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p
                      style={{
                        fontSize: 13,
                        fontWeight: 400,
                        color: T.text,
                        margin: 0,
                      }}
                    >
                      {batchForm.batchName}
                    </p>
                    {br && (
                      <p
                        style={{
                          fontSize: 11,
                          color: T.textSub,
                          margin: "2px 0 0",
                        }}
                      >
                        {br.name} · {br.city}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
      </div>
    );
  };

  /* ─── Skeleton row (rendered via function call too, same reasoning) ─── */
  const SkeletonRow = (key) => (
    <tr key={key} style={{ borderBottom: `1px solid ${T.borderSub}` }}>
      {[28, 140, 110, 90, 70].map((w, i) => (
        <td key={i} style={{ padding: "12px 14px" }}>
          <div
            style={{
              height: 9,
              width: w,
              borderRadius: 5,
              background: T.skeleton,
              animation: "shimmer 1.4s infinite",
            }}
          />
        </td>
      ))}
    </tr>
  );

  /* ═══════════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════════ */
  return (
    <>
      <style>{`
        @keyframes shimmer { 0%,100%{opacity:1} 50%{opacity:0.45} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes panelIn { from{transform:translateX(32px);opacity:0} to{transform:translateX(0);opacity:1} }
        .bca-row { transition: background 0.12s; }
        .bca-row:hover { background: ${T.rowHov} !important; }
        .bca-row:hover .bca-grip { opacity: 1 !important; }
        .bca-row:hover .bca-acts { opacity: 1 !important; }
        .bca-row:hover .bca-rname { color: ${T.text} !important; }
        .bca-rname { transition: color 0.12s; }
        .bca-tab:hover { color: ${T.text} !important; }
        .bca-icnbtn:hover { opacity: 0.78; }
        .bca-search:focus-within { border-color: ${accent.hex} !important; box-shadow: 0 0 0 3px ${hexToRgba(accent.hex, 0.15)} !important; }
        .bca-root, .bca-root * { box-sizing: border-box; }

        /* ── RESPONSIVE: laptops/small desktops & iPad landscape ── */
        @media (max-width: 1100px) {
          .bca-container { padding: 0 0 48px !important; }
          .bca-main-layout { flex-direction: column !important; }
          .bca-side-panel { width: 100% !important; max-width: 100% !important; }
        }

        /* ── RESPONSIVE: tablets / iPad mini / iPad portrait ── */
        @media (max-width: 820px) {
          .bca-header-row h1 { font-size: 19px !important; }
          .bca-actionbar { flex-direction: column !important; align-items: stretch !important; }
          .bca-tabstrip { width: 100% !important; }
          .bca-search-create { flex-direction: column !important; align-items: stretch !important; width: 100% !important; }
          .bca-search-input { width: 100% !important; }
          .bca-create-btn { width: 100% !important; }
        }

        /* ── RESPONSIVE: phones / iPhone / small Android ── */
        @media (max-width: 480px) {
          .bca-container { padding: 0 0 36px !important; }
          .bca-header-row h1 { font-size: 17px !important; }
          .bca-header-row p { font-size: 12px !important; }
        }

        /* ── QA / DEVICE HARDENING (UI only) ── */
        .bca-root button:disabled { opacity: 0.55; cursor: not-allowed !important; }
        .bca-root button:focus-visible,
        .bca-root input:focus-visible,
        .bca-root select:focus-visible,
        .bca-root [role="option"]:focus-visible,
        .bca-root [role="tab"]:focus-visible { outline: 2px solid #94a3b8; outline-offset: 2px; }
        .bca-root td { overflow-wrap: anywhere; }
        .bca-row:focus-within .bca-acts { opacity: 1 !important; }
        .bca-container { max-width: 1760px; margin-left: auto; margin-right: auto; }
        .bca-backdrop { display: none; }

        /* touch screens have no hover: keep row actions visible, hide the drag grip */
        @media (hover: none) {
          .bca-acts { opacity: 1 !important; }
          .bca-grip { display: none !important; }
        }
        @media (pointer: coarse) {
          .bca-icnbtn { min-width: 36px; min-height: 36px; }
          .bca-root select, .bca-root input { min-height: 40px; }
        }

        /* panels become a slide-in drawer on laptops-small / tablets / phones */
        @media (max-width: 1100px) {
          .bca-backdrop { display: block; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); z-index: 999; }
          .bca-side-panel { position: fixed !important; top: 0; right: 0; bottom: 0; height: 100vh; height: 100dvh; width: min(440px, 100vw) !important; max-width: 100vw !important; z-index: 1000; transform: none !important; }
          .bca-panel-card { height: 100%; max-height: none !important; border-radius: 0 !important; display: flex !important; flex-direction: column; padding-bottom: env(safe-area-inset-bottom, 0px); }
          .bca-panel-body { flex: 1 1 auto; max-height: none !important; overflow-y: auto; -webkit-overflow-scrolling: touch; }
        }

        /* iPad / tablets / phones: 16px fields stop iOS from zooming on focus */
        @media (max-width: 820px) {
          .bca-root input, .bca-root select, .bca-root textarea { font-size: 16px !important; }
          .bca-tabstrip { -webkit-overflow-scrolling: touch; }
        }

        /* small phones (iPhone SE, Galaxy Fold, Pixel) */
        @media (max-width: 480px) {
          .bca-header-row { padding: 16px !important; border-radius: 14px !important; }
          .bca-header-row > div:first-child { gap: 12px !important; }
          .bca-tab { padding-left: 12px !important; padding-right: 12px !important; }
        }
        @media (max-width: 360px) {
          .bca-header-row h1 { font-size: 16px !important; }
        }

        @media (prefers-reduced-motion: reduce) {
          .bca-root *, .bca-root *::before, .bca-root *::after { animation: none !important; transition: none !important; }
        }
      `}</style>

      <div
        className="bca-root"
        style={{
          minHeight: "auto",
          background: T.pageBg,
          color: T.text,
          fontFamily:
            "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          transition: "background 0.3s ease, color 0.2s ease",
        }}
      >
        <div
          className="bca-container"
          style={{
            width: "100%",
            padding: "0 0 60px",
            boxSizing: "border-box",
          }}
        >
          {/* ── PAGE HEADER (plain, no boxed card — sits directly on the page) ── */}
          <div
            className="bca-header-row"
            style={{
              animation: "fadeUp 0.35s ease both",
              marginBottom: 20,
              padding: "20px 24px",
              borderRadius: 16,
              background:
                theme === "dark"
                  ? T.headerBg
                  : "linear-gradient(to right, #eef2ff, #f5f3ff)",
              border: `1px solid ${theme === "dark" ? T.border : "#e0e7ff"}`,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h1
                    style={{
                      fontSize: 24,
                      fontWeight: 400,
                      color: T.text,
                      margin: "0 0 4px",
                      letterSpacing: "-0.3px",
                    }}
                  >
                    {PAGE_META[activeTab].title}
                  </h1>
                  <p
                    style={{
                      fontSize: 13,
                      color: T.textSub,
                      margin: 0,
                    }}
                  >
                    {PAGE_META[activeTab].subtitle}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                {/* Stats pills */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[
                    {
                      label: "Departments",
                      val: departments.length,
                      hex: TAB_META.Departments.hex,
                      Icon: Building2,
                    },
                    {
                      label: "Branches",
                      val: branches.length,
                      hex: TAB_META.Branches.hex,
                      Icon: GitBranch,
                    },
                    {
                      label: "Batches",
                      val: batches.length,
                      hex: TAB_META.Batches.hex,
                      Icon: Layers,
                    },
                  ].map(({ label, val, hex, Icon }) => {
                    const c = chipStyle(hex, theme);
                    return (
                      <div
                        key={label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "7px 14px",
                          borderRadius: 99,
                          background: c.background,
                          border: c.border,
                        }}
                      >
                        <Icon size={13} color={c.color} />
                        <span
                          style={{
                            fontSize: 17,
                            fontWeight: 400,
                            color: c.color,
                          }}
                        >
                          {val}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 400,
                            color: c.color,
                          }}
                        >
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── GLOBAL ERROR ── */}
            {globalError && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "11px 16px",
                  borderRadius: 10,
                  marginTop: 18,
                  background: T.dangerBg,
                  border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                  color: T.danger,
                  fontSize: 12,
                }}
              >
                <AlertCircle size={14} />
                <span style={{ flex: 1 }}>{globalError}</span>
                <button
                  onClick={load}
                  style={{
                    padding: "3px 11px",
                    borderRadius: 7,
                    background: hexToRgba(T.danger, 0.12),
                    border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                    color: T.danger,
                    fontSize: 11,
                    fontWeight: 400,
                    cursor: "pointer",
                  }}
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          {/* ── ACTION BAR ── */}
          <div
            className="bca-actionbar"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 18,
            }}
          >
            {/* Sub-tabs */}
            <div
              className="bca-tabstrip"
              role="tablist"
              style={{
                display: "flex",
                gap: 4,
                borderBottom: `1px solid ${T.border}`,
                overflowX: "auto",
                maxWidth: "100%",
              }}
            >
              {TABS.map((tab) => {
                const meta = TAB_META[tab];
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab)}
                    className={isActive ? "" : "bca-tab"}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 16px",
                      marginBottom: -1,
                      border: "none",
                      borderBottom: `2px solid ${isActive ? T.text : "transparent"}`,
                      background: "transparent",
                      cursor: "pointer",
                      fontFamily: "inherit",
                      fontSize: 13,
                      fontWeight: 400,
                      whiteSpace: "nowrap",
                      color: isActive ? T.text : T.textSub,
                      transition: "all 0.15s",
                    }}
                  >
                    <meta.Icon size={14} /> {tab}
                  </button>
                );
              })}
            </div>

            {/* Search + Create */}
            <div
              className="bca-search-create"
              style={{ display: "flex", alignItems: "center", gap: 9 }}
            >
              <div
                className="bca-search"
                style={{
                  position: "relative",
                  borderRadius: 8,
                  border: `1px solid ${T.border}`,
                  transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                  flex: "1 1 auto",
                }}
              >
                <Search
                  size={13}
                  style={{
                    position: "absolute",
                    left: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: T.textMuted,
                    pointerEvents: "none",
                  }}
                />
                <input
                  placeholder={`Search ${activeTab.toLowerCase()}…`}
                  aria-label={`Search ${activeTab.toLowerCase()}`}
                  maxLength={NAME_MAX}
                  autoComplete="off"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bca-search-input"
                  style={{
                    paddingLeft: 32,
                    paddingRight: 12,
                    height: 35,
                    width: 210,
                    borderRadius: 8,
                    border: "none",
                    background: T.cardBg,
                    color: T.text,
                    fontSize: 12,
                    fontFamily: "inherit",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <button
                onClick={openCreate}
                className="bca-create-btn"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  padding: "7px 16px",
                  borderRadius: 8,
                  background: `linear-gradient(135deg,${accent.grad[0]},${accent.grad[1]})`,
                  border: "none",
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 400,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  boxShadow: T.shadow,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                <Plus size={13} />
                {activeTab === "Departments"
                  ? "Add Department"
                  : activeTab === "Branches"
                    ? "Add Branch"
                    : "Create Batch"}
              </button>
            </div>
          </div>

          {/* ── MAIN LAYOUT ── */}
          <div
            className="bca-main-layout"
            style={{ display: "flex", gap: 16, alignItems: "flex-start" }}
          >
            {/* ── TABLE CARD ── */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  background: T.cardBg,
                  border: `1px solid ${T.border}`,
                  borderRadius: 16,
                  overflow: "hidden",
                  boxShadow: T.shadow,
                }}
              >
                {/* Signature top accent strip — identifies the active tab */}
                <div
                  style={{
                    height: 0,
                  }}
                />

                {/* Card header */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "16px 22px",
                    borderBottom: `1px solid ${T.borderSub}`,
                    background: T.headerBg,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 12 }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: chipStyle(accent.hex, theme).background,
                        border: chipStyle(accent.hex, theme).border,
                      }}
                    >
                      <accent.Icon
                        size={16}
                        color={chipStyle(accent.hex, theme).color}
                      />
                    </div>
                    <div>
                      <p
                        style={{
                          fontSize: 14,
                          fontWeight: 400,
                          color: T.text,
                          margin: 0,
                          letterSpacing: "-0.1px",
                        }}
                      >
                        {activeTab === "Departments"
                          ? "All Departments"
                          : activeTab === "Branches"
                            ? "All Branches"
                            : "All Batches"}
                      </p>
                      <p
                        style={{
                          fontSize: 11.5,
                          color: T.textMuted,
                          margin: "2px 0 0",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        {loading
                          ? "Loading…"
                          : `${current.length} record${current.length !== 1 ? "s" : ""} found`}
                        {!loading && current.length > 0 && (
                          <>
                            <span
                              style={{
                                width: 3,
                                height: 3,
                                borderRadius: "50%",
                                background: T.textMuted,
                                display: "inline-block",
                              }}
                            />
                            <span style={{ color: T.textMuted }}>
                              Drag to reorder
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  {(() => {
                    const c = chipStyle(accent.hex, theme);
                    return (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 10,
                          fontWeight: 400,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          padding: "5px 12px",
                          borderRadius: 99,
                          background: c.background,
                          color: c.color,
                          border: c.border,
                          flexShrink: 0,
                        }}
                      >
                        <span
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: "50%",
                            background: c.color,
                            display: "inline-block",
                          }}
                        />
                        {activeTab}
                      </span>
                    );
                  })()}
                </div>

                {/* Table */}
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", minWidth: 640, borderCollapse: "collapse" }}>
                    <thead>
                      <tr
                        style={{
                          background: T.theadBg,
                          borderBottom: `1px solid ${T.border}`,
                        }}
                      >
                        {activeTab === "Departments" &&
                          ["", "#", "Department", "Head", "Actions"].map(
                            (h, i) => (
                              <th
                                key={i}
                                style={{
                                  padding:
                                    i === 0
                                      ? "13px 6px 13px 16px"
                                      : "13px 14px",
                                  textAlign: i === 4 ? "right" : "left",
                                  fontSize: 10,
                                  fontWeight: 400,
                                  letterSpacing: "0.07em",
                                  textTransform: "uppercase",
                                  color: T.textMuted,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {h}
                              </th>
                            ),
                          )}
                        {activeTab === "Branches" &&
                          [
                            "",
                            "#",
                            "Branch",
                            "City",
                            "Department",
                            "Actions",
                          ].map((h, i) => (
                            <th
                              key={i}
                              style={{
                                padding:
                                  i === 0 ? "13px 6px 13px 16px" : "13px 14px",
                                textAlign: i === 5 ? "right" : "left",
                                fontSize: 10,
                                fontWeight: 400,
                                letterSpacing: "0.07em",
                                textTransform: "uppercase",
                                color: T.textMuted,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {h}
                            </th>
                          ))}
                        {activeTab === "Batches" &&
                          [
                            "",
                            "#",
                            "Batch",
                            "Branch",
                            "Trainer",
                            "Actions",
                          ].map((h, i) => (
                            <th
                              key={i}
                              style={{
                                padding:
                                  i === 0 ? "13px 6px 13px 16px" : "13px 14px",
                                textAlign: i === 5 ? "right" : "left",
                                fontSize: 10,
                                fontWeight: 400,
                                letterSpacing: "0.07em",
                                textTransform: "uppercase",
                                color: T.textMuted,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {h}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading && [1, 2, 3, 4].map((i) => SkeletonRow(i))}

                      {/* DEPARTMENTS */}
                      {!loading &&
                        activeTab === "Departments" &&
                        (filteredDepts.length === 0 ? (
                          <tr>
                            <td colSpan={5}>
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "56px 0",
                                  gap: 12,
                                }}
                              >
                                <div
                                  style={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: 16,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: chipStyle(
                                      TAB_META.Departments.hex,
                                      theme,
                                    ).background,
                                    border: chipStyle(
                                      TAB_META.Departments.hex,
                                      theme,
                                    ).border,
                                  }}
                                >
                                  <Building2
                                    size={24}
                                    color={
                                      chipStyle(TAB_META.Departments.hex, theme)
                                        .color
                                    }
                                  />
                                </div>
                                <div style={{ textAlign: "center" }}>
                                  <p
                                    style={{
                                      fontSize: 14,
                                      color: T.text,
                                      fontWeight: 400,
                                      margin: 0,
                                    }}
                                  >
                                    {search.trim() ? "No departments match your search"
                                      : "No departments yet"}
                                  </p>
                                  {!search.trim() && (
                                    <p
                                      style={{
                                        fontSize: 12,
                                        color: T.textMuted,
                                        margin: "4px 0 0",
                                      }}
                                    >
                                      Create your first department to get
                                      started
                                    </p>
                                  )}
                                </div>
                                {!search.trim() && (
                                  <button
                                    onClick={openCreate}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 6,
                                      marginTop: 4,
                                      padding: "8px 18px",
                                      borderRadius: 9,
                                      background: `linear-gradient(135deg,${TAB_META.Departments.grad[0]},${TAB_META.Departments.grad[1]})`,
                                      border: "none",
                                      color: "#fff",
                                      fontSize: 12,
                                      fontWeight: 400,
                                      cursor: "pointer",
                                      fontFamily: "inherit",
                                      boxShadow: `0 2px 8px ${hexToRgba(TAB_META.Departments.hex, 0.35)}`,
                                    }}
                                  >
                                    <Plus size={13} /> Add Department
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredDepts.map((dept, index) => {
                            const dh = deptDrag(index);
                            const isDragging = dActive === index,
                              isOver = dOver === index && dActive !== index;
                            const isDeleting = deleting === dept.id;
                            const [c1, c2] = avatarGrad(dept.head || dept.name);
                            const dc = chipStyle(
                              TAB_META.Departments.hex,
                              theme,
                            );
                            return (
                              <tr
                                key={dept.id}
                                {...dh}
                                className="bca-row"
                                style={{
                                  borderBottom: `1px solid ${T.borderSub}`,
                                  background: isDragging
                                    ? T.inputBg
                                    : isOver
                                      ? T.accentBg
                                      : "transparent",
                                  opacity: isDragging || isDeleting ? 0.5 : 1,
                                  outline: isOver
                                    ? `2px solid ${accent.hex}`
                                    : "none",
                                  outlineOffset: -1,
                                }}
                              >
                                <td
                                  style={{
                                    padding: "12px 6px 12px 16px",
                                    width: 28,
                                  }}
                                >
                                  <div
                                    className="bca-grip"
                                    style={{
                                      cursor: "grab",
                                      padding: 4,
                                      borderRadius: 6,
                                      background: T.inputBg,
                                      display: "inline-flex",
                                      opacity: 0,
                                    }}
                                  >
                                    <GripVertical
                                      size={12}
                                      color={T.textMuted}
                                    />
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px", width: 38 }}>
                                  <span
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 400,
                                      color: T.textMuted,
                                    }}
                                  >
                                    {String(index + 1).padStart(2, "0")}
                                  </span>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 9,
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 9,
                                        background: dc.background,
                                        border: dc.border,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        flexShrink: 0,
                                      }}
                                    >
                                      <Building2 size={14} color={dc.color} />
                                    </div>
                                    <div>
                                      <span
                                        className="bca-rname"
                                        style={{
                                          fontSize: 13,
                                          fontWeight: 400,
                                          color: T.text,
                                          display: "block",
                                        }}
                                      >
                                        {dept.name}
                                      </span>
                                      {dept.organizationId && (
                                        <span
                                          style={{
                                            fontSize: 10,
                                            color: T.textMuted,
                                          }}
                                        >
                                          Org:{" "}
                                          {dept.organizationId
                                            .toString()
                                            .slice(0, 8)}
                                          …
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 8,
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 28,
                                        height: 28,
                                        borderRadius: "50%",
                                        background: `linear-gradient(135deg,${c1},${c2})`,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#fff",
                                        fontWeight: 400,
                                        fontSize: 9,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {(dept.head || "?")
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase()}
                                    </div>
                                    <span
                                      style={{
                                        fontSize: 12,
                                        color: T.textSub,
                                        fontWeight: 400,
                                      }}
                                    >
                                      {dept.head || "—"}
                                    </span>
                                  </div>
                                </td>
                                <td
                                  style={{
                                    padding: "12px 20px 12px 14px",
                                    textAlign: "right",
                                  }}
                                >
                                  <div
                                    className="bca-acts"
                                    style={{
                                      display: "flex",
                                      justifyContent: "flex-end",
                                      gap: 5,
                                      opacity: 0,
                                    }}
                                  >
                                    <button
                                      type="button" aria-label={`Edit ${dept.name}`} title="Edit" onClick={() => openEdit(dept)}
                                      disabled={isDeleting}
                                      className="bca-icnbtn"
                                      style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: 7,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        background: T.accentBg,
                                        border: `1px solid ${T.accentLt}`,
                                        color: T.accent,
                                        cursor: "pointer",
                                      }}
                                    >
                                      <Pencil size={12} />
                                    </button>
                                    <button
                                      type="button" aria-label={`Delete ${dept.name ?? dept.batchName}`} title="Delete" onClick={() => handleDelete(dept)}
                                      disabled={isDeleting}
                                      className="bca-icnbtn"
                                      style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: 7,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        background: T.dangerBg,
                                        border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                                        color: T.danger,
                                        cursor: isDeleting
                                          ? "not-allowed"
                                          : "pointer",
                                      }}
                                    >
                                      {isDeleting ? (
                                        <Loader2
                                          size={12}
                                          style={{
                                            animation:
                                              "spin 0.8s linear infinite",
                                          }}
                                        />
                                      ) : (
                                        <Trash2 size={12} />
                                      )}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        ))}

                      {/* BRANCHES */}
                      {!loading &&
                        activeTab === "Branches" &&
                        (filteredBranches.length === 0 ? (
                          <tr>
                            <td colSpan={6}>
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "56px 0",
                                  gap: 12,
                                }}
                              >
                                <div
                                  style={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: 16,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: chipStyle(
                                      TAB_META.Branches.hex,
                                      theme,
                                    ).background,
                                    border: chipStyle(
                                      TAB_META.Branches.hex,
                                      theme,
                                    ).border,
                                  }}
                                >
                                  <GitBranch
                                    size={24}
                                    color={
                                      chipStyle(TAB_META.Branches.hex, theme)
                                        .color
                                    }
                                  />
                                </div>
                                <div style={{ textAlign: "center" }}>
                                  <p
                                    style={{
                                      fontSize: 14,
                                      color: T.text,
                                      fontWeight: 400,
                                      margin: 0,
                                    }}
                                  >
                                    {search.trim() ? "No branches match your search"
                                      : "No branches yet"}
                                  </p>
                                  {!search.trim() && (
                                    <p
                                      style={{
                                        fontSize: 12,
                                        color: T.textMuted,
                                        margin: "4px 0 0",
                                      }}
                                    >
                                      Create your first branch to get started
                                    </p>
                                  )}
                                </div>
                                {!search.trim() && (
                                  <button
                                    onClick={openCreate}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 6,
                                      marginTop: 4,
                                      padding: "8px 18px",
                                      borderRadius: 9,
                                      background: `linear-gradient(135deg,${TAB_META.Branches.grad[0]},${TAB_META.Branches.grad[1]})`,
                                      border: "none",
                                      color: "#fff",
                                      fontSize: 12,
                                      fontWeight: 400,
                                      cursor: "pointer",
                                      fontFamily: "inherit",
                                      boxShadow: `0 2px 8px ${hexToRgba(TAB_META.Branches.hex, 0.35)}`,
                                    }}
                                  >
                                    <Plus size={13} /> Add Branch
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredBranches.map((b, index) => {
                            const bh = branchDrag(index);
                            const isDragging = brActive === index,
                              isOver = brOver === index && brActive !== index;
                            const isDeleting = deleting === b.id;
                            const [c1, c2] = avatarGrad(b.name);
                            const parentDept = departments.find(
                              (d) => d.id === b.departmentId,
                            );
                            const brc = chipStyle(TAB_META.Branches.hex, theme);
                            const dpc = chipStyle(
                              TAB_META.Departments.hex,
                              theme,
                            );
                            return (
                              <tr
                                key={b.id}
                                {...bh}
                                className="bca-row"
                                style={{
                                  borderBottom: `1px solid ${T.borderSub}`,
                                  background: isDragging
                                    ? T.inputBg
                                    : isOver
                                      ? T.accentBg
                                      : "transparent",
                                  opacity: isDragging || isDeleting ? 0.5 : 1,
                                  outline: isOver
                                    ? `2px solid ${accent.hex}`
                                    : "none",
                                  outlineOffset: -1,
                                }}
                              >
                                <td
                                  style={{
                                    padding: "12px 6px 12px 16px",
                                    width: 28,
                                  }}
                                >
                                  <div
                                    className="bca-grip"
                                    style={{
                                      cursor: "grab",
                                      padding: 4,
                                      borderRadius: 6,
                                      background: T.inputBg,
                                      display: "inline-flex",
                                      opacity: 0,
                                    }}
                                  >
                                    <GripVertical
                                      size={12}
                                      color={T.textMuted}
                                    />
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px", width: 38 }}>
                                  <span
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 400,
                                      color: T.textMuted,
                                    }}
                                  >
                                    {String(index + 1).padStart(2, "0")}
                                  </span>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 9,
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 9,
                                        background: `linear-gradient(135deg,${c1},${c2})`,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#fff",
                                        fontWeight: 400,
                                        fontSize: 13,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {b.name?.charAt(0)?.toUpperCase()}
                                    </div>
                                    <span
                                      className="bca-rname"
                                      style={{
                                        fontSize: 13,
                                        fontWeight: 400,
                                        color: T.text,
                                      }}
                                    >
                                      {b.name}
                                    </span>
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 5,
                                    }}
                                  >
                                    <MapPin size={11} color={brc.color} />
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        padding: "2px 9px",
                                        borderRadius: 99,
                                        background: brc.background,
                                        border: brc.border,
                                        fontSize: 11,
                                        fontWeight: 400,
                                        color: brc.color,
                                      }}
                                    >
                                      {b.city}
                                    </span>
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  {parentDept ? (
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 4,
                                        padding: "2px 9px",
                                        borderRadius: 99,
                                        background: dpc.background,
                                        border: dpc.border,
                                        fontSize: 11,
                                        fontWeight: 400,
                                        color: dpc.color,
                                      }}
                                    >
                                      <Building2 size={9} /> {parentDept.name}
                                    </span>
                                  ) : (
                                    <span
                                      style={{
                                        fontSize: 11,
                                        color: T.textMuted,
                                      }}
                                    >
                                      —
                                    </span>
                                  )}
                                </td>
                                <td
                                  style={{
                                    padding: "12px 20px 12px 14px",
                                    textAlign: "right",
                                  }}
                                >
                                  <div
                                    className="bca-acts"
                                    style={{
                                      display: "flex",
                                      justifyContent: "flex-end",
                                      gap: 5,
                                      opacity: 0,
                                    }}
                                  >
                                    <button
                                      type="button" aria-label={`Edit ${b.name}`} title="Edit" onClick={() => openEdit(b)}
                                      disabled={isDeleting}
                                      className="bca-icnbtn"
                                      style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: 7,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        background: T.accentBg,
                                        border: `1px solid ${T.accentLt}`,
                                        color: T.accent,
                                        cursor: "pointer",
                                      }}
                                    >
                                      <Pencil size={12} />
                                    </button>
                                    <button
                                      type="button" aria-label={`Delete ${b.name ?? b.batchName}`} title="Delete" onClick={() => handleDelete(b)}
                                      disabled={isDeleting}
                                      className="bca-icnbtn"
                                      style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: 7,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        background: T.dangerBg,
                                        border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                                        color: T.danger,
                                        cursor: isDeleting
                                          ? "not-allowed"
                                          : "pointer",
                                      }}
                                    >
                                      {isDeleting ? (
                                        <Loader2
                                          size={12}
                                          style={{
                                            animation:
                                              "spin 0.8s linear infinite",
                                          }}
                                        />
                                      ) : (
                                        <Trash2 size={12} />
                                      )}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        ))}

                      {/* BATCHES */}
                      {!loading &&
                        activeTab === "Batches" &&
                        (filteredBatches.length === 0 ? (
                          <tr>
                            <td colSpan={6}>
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "56px 0",
                                  gap: 12,
                                }}
                              >
                                <div
                                  style={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: 16,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: chipStyle(
                                      TAB_META.Batches.hex,
                                      theme,
                                    ).background,
                                    border: chipStyle(
                                      TAB_META.Batches.hex,
                                      theme,
                                    ).border,
                                  }}
                                >
                                  <Layers
                                    size={24}
                                    color={
                                      chipStyle(TAB_META.Batches.hex, theme)
                                        .color
                                    }
                                  />
                                </div>
                                <div style={{ textAlign: "center" }}>
                                  <p
                                    style={{
                                      fontSize: 14,
                                      color: T.text,
                                      fontWeight: 400,
                                      margin: 0,
                                    }}
                                  >
                                    {search.trim() ? "No batches match your search"
                                      : "No batches yet"}
                                  </p>
                                  {!search.trim() && (
                                    <p
                                      style={{
                                        fontSize: 12,
                                        color: T.textMuted,
                                        margin: "4px 0 0",
                                      }}
                                    >
                                      Create your first batch to get started
                                    </p>
                                  )}
                                </div>
                                {!search.trim() && (
                                  <button
                                    onClick={openCreate}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 6,
                                      marginTop: 4,
                                      padding: "8px 18px",
                                      borderRadius: 9,
                                      background: `linear-gradient(135deg,${TAB_META.Batches.grad[0]},${TAB_META.Batches.grad[1]})`,
                                      border: "none",
                                      color: "#fff",
                                      fontSize: 12,
                                      fontWeight: 400,
                                      cursor: "pointer",
                                      fontFamily: "inherit",
                                      boxShadow: `0 2px 8px ${hexToRgba(TAB_META.Batches.hex, 0.35)}`,
                                    }}
                                  >
                                    <Plus size={13} /> Create Batch
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredBatches.map((b, index) => {
                            const bh = batchDrag(index);
                            const isDragging = baActive === index,
                              isOver = baOver === index && baActive !== index;
                            const isDeleting = deleting === b.id;
                            const [c1, c2] = avatarGrad(b.batchName);
                            const branchName =
                              branches.find((br) => br.id === b.branchId)
                                ?.name || `Branch #${b.branchId}`;
                            const warnc = chipStyle("#f59e0b", theme);
                            const okc = chipStyle(T.success, theme);
                            return (
                              <tr
                                key={b.id}
                                {...bh}
                                className="bca-row"
                                style={{
                                  borderBottom: `1px solid ${T.borderSub}`,
                                  background: isDragging
                                    ? T.inputBg
                                    : isOver
                                      ? T.accentBg
                                      : "transparent",
                                  opacity: isDragging || isDeleting ? 0.5 : 1,
                                  outline: isOver
                                    ? `2px solid ${accent.hex}`
                                    : "none",
                                  outlineOffset: -1,
                                }}
                              >
                                <td
                                  style={{
                                    padding: "12px 6px 12px 16px",
                                    width: 28,
                                  }}
                                >
                                  <div
                                    className="bca-grip"
                                    style={{
                                      cursor: "grab",
                                      padding: 4,
                                      borderRadius: 6,
                                      background: T.inputBg,
                                      display: "inline-flex",
                                      opacity: 0,
                                    }}
                                  >
                                    <GripVertical
                                      size={12}
                                      color={T.textMuted}
                                    />
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px", width: 38 }}>
                                  <span
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 400,
                                      color: T.textMuted,
                                    }}
                                  >
                                    {String(index + 1).padStart(2, "0")}
                                  </span>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 9,
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 9,
                                        background: `linear-gradient(135deg,${c1},${c2})`,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#fff",
                                        fontWeight: 400,
                                        fontSize: 13,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {b.batchName?.charAt(0)?.toUpperCase()}
                                    </div>
                                    <div>
                                      <span
                                        className="bca-rname"
                                        style={{
                                          fontSize: 13,
                                          fontWeight: 400,
                                          color: T.text,
                                          display: "block",
                                        }}
                                      >
                                        {b.batchName}
                                      </span>
                                      <span
                                        style={{
                                          fontSize: 10,
                                          color: T.textMuted,
                                        }}
                                      >
                                        ID: {b.id}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 5,
                                      fontSize: 12,
                                      color: T.textSub,
                                    }}
                                  >
                                    <GitBranch size={11} color={T.textMuted} />{" "}
                                    {branchName}
                                  </div>
                                </td>
                                <td style={{ padding: "12px 14px" }}>
                                  {b.trainerEmail ? (
                                    <span
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 4,
                                        fontSize: 11,
                                        fontWeight: 400,
                                        color: okc.color,
                                      }}
                                    >
                                      <CheckCircle2
                                        size={11}
                                        color={okc.color}
                                      />{" "}
                                      {b.trainerEmail}
                                    </span>
                                  ) : (
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 5,
                                        padding: "2px 9px",
                                        borderRadius: 99,
                                        background: warnc.background,
                                        border: warnc.border,
                                        fontSize: 11,
                                        fontWeight: 400,
                                        color: warnc.color,
                                      }}
                                    >
                                      <span
                                        style={{
                                          width: 5,
                                          height: 5,
                                          borderRadius: "50%",
                                          background: warnc.color,
                                          display: "inline-block",
                                        }}
                                      />{" "}
                                      Not assigned
                                    </span>
                                  )}
                                </td>
                                <td
                                  style={{
                                    padding: "12px 20px 12px 14px",
                                    textAlign: "right",
                                  }}
                                >
                                  <div
                                    className="bca-acts"
                                    style={{
                                      display: "flex",
                                      justifyContent: "flex-end",
                                      gap: 5,
                                      opacity: 0,
                                    }}
                                  >
                                    <button
                                      onClick={() => openManagePanel(b)}
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 5,
                                        padding: "5px 11px",
                                        borderRadius: 7,
                                        background: T.accentBg,
                                        border: `1px solid ${T.accentLt}`,
                                        color: T.accent,
                                        cursor: "pointer",
                                        fontSize: 11,
                                        fontWeight: 400,
                                        fontFamily: "inherit",
                                      }}
                                    >
                                      <UserCheck size={11} /> Manage
                                    </button>
                                    <button
                                      type="button" aria-label={`Delete ${b.name ?? b.batchName}`} title="Delete" onClick={() => handleDelete(b)}
                                      disabled={isDeleting}
                                      className="bca-icnbtn"
                                      style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: 7,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        background: T.dangerBg,
                                        border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                                        color: T.danger,
                                        cursor: isDeleting
                                          ? "not-allowed"
                                          : "pointer",
                                      }}
                                    >
                                      {isDeleting ? (
                                        <Loader2
                                          size={12}
                                          style={{
                                            animation:
                                              "spin 0.8s linear infinite",
                                          }}
                                        />
                                      ) : (
                                        <Trash2 size={12} />
                                      )}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Backdrop for the drawer layout (tablet / phone only — hidden by CSS on desktop) */}
            {(panelOpen || (managePanelOpen && manageBatch)) && (
              <div
                className="bca-backdrop"
                aria-hidden="true"
                onClick={() => {
                  if (managePanelOpen) closeManagePanel();
                  else if (!saving) closePanel();
                }}
              />
            )}

            {/* ── INLINE SLIDE PANEL ── */}
            {panelOpen && (
              <div
                className="bca-side-panel" role="dialog" aria-label="Edit form"
                style={{
                  flexShrink: 0,
                  width: 340,
                  maxWidth: "100%",
                  opacity: panelVisible ? 1 : 0,
                  transform: panelVisible
                    ? "translateX(0)"
                    : "translateX(20px)",
                  transition: "opacity 0.25s ease, transform 0.25s ease",
                  pointerEvents: panelVisible ? "auto" : "none",
                }}
              >
                <div
                  className="bca-panel-card"
                  style={{
                    borderRadius: 14,
                    border: `1px solid ${T.border}`,
                    background: T.cardBg,
                    overflow: "hidden",
                    boxShadow: T.shadowMd,
                    animation: "panelIn 0.25s ease",
                  }}
                >
                  {/* Panel header */}
                  <div
                    style={{
                      background: `linear-gradient(135deg,${accent.grad[0]},${accent.grad[1]})`,
                      padding: "16px 18px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 9,
                            background: T.overlayIcon,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {panelMode === "create" ? (
                            <Plus size={14} color="#fff" />
                          ) : (
                            <Pencil size={14} color="#fff" />
                          )}
                        </div>
                        <div>
                          <p
                            style={{
                              fontSize: 13,
                              fontWeight: 400,
                              color: "#fff",
                              margin: 0,
                            }}
                          >
                            {panelMode === "create"
                              ? activeTab === "Departments"
                                ? "New Department"
                                : activeTab === "Branches"
                                  ? "New Branch"
                                  : "New Batch"
                              : `Edit ${activeTab.slice(0, -1)}`}
                          </p>
                          <p
                            style={{
                              fontSize: 11,
                              color: "rgba(255,255,255,0.75)",
                              margin: "2px 0 0",
                            }}
                          >
                            Fill in the details below
                          </p>
                        </div>
                      </div>
                      <button
                        type="button" aria-label="Close panel" onClick={closePanel}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 7,
                          background: T.overlayIcon,
                          border: "none",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <X size={13} color="#fff" />
                      </button>
                    </div>
                  </div>

                  {/* Panel body */}
                  <div
                    className="bca-panel-body"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.target.tagName === "INPUT") {
                        e.preventDefault();
                        handleSave();
                      }
                    }}
                    style={{
                      overflowY: "auto",
                      maxHeight: "calc(100vh - 320px)",
                    }}
                  >
                    {/* FIX: call as a function, NOT as <PanelContent /> */}
                    {PanelContent()}
                  </div>

                  {/* Panel footer */}
                  <div
                    style={{
                      borderTop: `1px solid ${T.borderSub}`,
                      padding: "13px 18px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <button
                      onClick={closePanel}
                      disabled={saving}
                      style={{
                        padding: "7px 16px",
                        borderRadius: 8,
                        border: `1px solid ${T.border}`,
                        background: T.cardBg,
                        color: T.textSub,
                        fontSize: 12,
                        fontWeight: 400,
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "7px 18px",
                        borderRadius: 8,
                        background: saving
                          ? T.accentLt
                          : `linear-gradient(135deg,${accent.grad[0]},${accent.grad[1]})`,
                        border: "none",
                        color: "#fff",
                        fontSize: 12,
                        fontWeight: 400,
                        cursor: saving ? "not-allowed" : "pointer",
                        fontFamily: "inherit",
                        boxShadow: saving
                          ? "none"
                          : T.shadow,
                      }}
                    >
                      {saving ? (
                        <>
                          <Loader2
                            size={12}
                            style={{ animation: "spin 0.8s linear infinite" }}
                          />{" "}
                          Saving…
                        </>
                      ) : (
                        <>
                          {panelMode === "create" ? "Create" : "Save Changes"}{" "}
                          <ChevronRight size={12} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* ── MANAGE TRAINER/STUDENT PANEL ── */}
            {managePanelOpen && manageBatch && (
              <div
                className="bca-side-panel" role="dialog" aria-label="Manage trainers and students"
                style={{
                  flexShrink: 0,
                  width: 420,
                  maxWidth: "100%",
                  opacity: managePanelVisible ? 1 : 0,
                  transform: managePanelVisible
                    ? "translateX(0)"
                    : "translateX(20px)",
                  transition: "opacity 0.25s ease, transform 0.25s ease",
                  pointerEvents: managePanelVisible ? "auto" : "none",
                }}
              >
                <div
                  className="bca-panel-card"
                  style={{
                    borderRadius: 14,
                    border: `1px solid ${T.border}`,
                    background: T.cardBg,
                    overflow: "hidden",
                    boxShadow: T.shadowMd,
                    animation: "panelIn 0.25s ease",
                    maxHeight: "calc(100vh - 56px)",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  {/* Header */}
                  <div
                    style={{
                      background: `linear-gradient(135deg,${TAB_META.Batches.grad[0]},${TAB_META.Batches.grad[1]})`,
                      padding: "16px 18px",
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 9,
                            background: T.overlayIcon,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <UserCheck size={14} color="#fff" />
                        </div>
                        <div>
                          <p
                            style={{
                              fontSize: 13,
                              fontWeight: 400,
                              color: "#fff",
                              margin: 0,
                            }}
                          >
                            Manage Trainers &amp; Students
                          </p>
                          <p
                            style={{
                              fontSize: 11,
                              color: "rgba(255,255,255,0.75)",
                              margin: "2px 0 0",
                            }}
                          >
                            {manageBatch.batchName}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button" aria-label="Close panel" onClick={closeManagePanel}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 7,
                          background: T.overlayIcon,
                          border: "none",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <X size={13} color="#fff" />
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  <div
                    className="bca-panel-body"
                    style={{ overflowY: "auto", padding: "14px 16px", flex: 1 }}
                  >
                    {manageError && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 7,
                          padding: "9px 12px",
                          borderRadius: 8,
                          background: T.dangerBg,
                          border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                          color: T.danger,
                          fontSize: 12,
                          marginBottom: 12,
                        }}
                      >
                        <AlertCircle size={13} /> <span>{manageError}</span>
                      </div>
                    )}

                    {manageLoading ? (
                      <div
                        style={{
                          padding: "30px 0",
                          textAlign: "center",
                          color: T.textMuted,
                          fontSize: 12,
                        }}
                      >
                        Loading…
                      </div>
                    ) : (
                      <>
                        {/* ASSIGNED TRAINERS */}
                        {Object.keys(assignedMap).length === 0 ? (
                          <div
                            style={{
                              padding: "8px 0 14px",
                              fontSize: 11,
                              color: T.textMuted,
                            }}
                          >
                            No trainer assigned yet. Choose one below.
                          </div>
                        ) : (
                          Object.entries(assignedMap).map(
                            ([trainerEmail, students]) => {
                              const assignedStudents = (students || []).filter(
                                (e) => e && e !== "__EMPTY__",
                              );
                              const avail =
                                availableStudentsMap[trainerEmail] || [];
                              return (
                                <div
                                  key={trainerEmail}
                                  style={{
                                    border: `1px solid ${T.border}`,
                                    borderRadius: 12,
                                    marginBottom: 14,
                                    overflow: "hidden",
                                  }}
                                >
                                  {/* Trainer header */}
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      padding: "10px 12px",
                                      background: T.accentBg,
                                      borderBottom: `1px solid ${T.borderSub}`,
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 7,
                                      }}
                                    >
                                      <div
                                        style={{
                                          width: 28,
                                          height: 28,
                                          borderRadius: 8,
                                          background: `linear-gradient(135deg,${avatarGrad(trainerEmail)[0]},${avatarGrad(trainerEmail)[1]})`,
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          color: "#fff",
                                          fontWeight: 400,
                                          fontSize: 11,
                                          flexShrink: 0,
                                        }}
                                      >
                                        {trainerEmail.slice(0, 2).toUpperCase()}
                                      </div>
                                      <div>
                                        <p
                                          style={{
                                            fontSize: 12,
                                            fontWeight: 400,
                                            color: T.text,
                                            margin: 0,
                                          }}
                                        >
                                          {trainerEmail}
                                        </p>
                                        <p
                                          style={{
                                            fontSize: 10,
                                            color: T.textMuted,
                                            margin: 0,
                                          }}
                                        >
                                          {assignedStudents.length} student
                                          {assignedStudents.length !== 1 && "s"}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      onClick={() =>
                                        handleRemoveTrainer(trainerEmail)
                                      }
 disabled={manageBusy}
                                      style={{
                                        width: 28,
                                        height: 28,
                                        borderRadius: 7,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        background: T.dangerBg,
                                        border: `1px solid ${hexToRgba(T.danger, 0.3)}`,
                                        color: T.danger,
                                        cursor: "pointer",
                                      }}
                                    >
                                      <UserMinus size={12} />
                                    </button>
                                  </div>

                                  {/* Assigned students */}
                                  <div style={{ padding: "10px 12px" }}>
                                    <p
                                      style={{
                                        fontSize: 9.5,
                                        fontWeight: 400,
                                        letterSpacing: "0.07em",
                                        textTransform: "uppercase",
                                        color: T.textMuted,
                                        margin: "0 0 6px",
                                      }}
                                    >
                                      Assigned Students
                                    </p>
                                    {assignedStudents.length === 0 ? (
                                      <p
                                        style={{
                                          fontSize: 11,
                                          color: T.textMuted,
                                          fontStyle: "italic",
                                          margin: 0,
                                        }}
                                      >
                                        No students assigned
                                      </p>
                                    ) : (
                                      <div
                                        style={{
                                          display: "flex",
                                          flexDirection: "column",
                                          gap: 5,
                                        }}
                                      >
                                        {assignedStudents.map((email) => (
                                          <div
                                            key={email}
                                            style={{
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "space-between",
                                              padding: "5px 8px",
                                              borderRadius: 7,
                                              background: T.successBg,
                                              border: `1px solid ${hexToRgba(T.success, 0.25)}`,
                                            }}
                                          >
                                            <span
                                              style={{
                                                fontSize: 11,
                                                color: T.text,
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 4,
                                              }}
                                            >
                                              <Mail
                                                size={10}
                                                color={T.textMuted}
                                              />{" "}
                                              {email}
                                            </span>
                                            <button
                                              onClick={() =>
                                                handleRemoveStudent(
                                                  trainerEmail,
                                                  email,
                                                )
                                              }
 disabled={manageBusy}
                                              style={{
                                                width: 22,
                                                height: 22,
                                                borderRadius: 6,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                background: "transparent",
                                                border: "none",
                                                color: T.danger,
                                                cursor: "pointer",
                                              }}
                                            >
                                              <UserMinus size={11} />
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    {/* Available students for this trainer */}
                                    <p
                                      style={{
                                        fontSize: 9.5,
                                        fontWeight: 400,
                                        letterSpacing: "0.07em",
                                        textTransform: "uppercase",
                                        color: T.textMuted,
                                        margin: "10px 0 6px",
                                      }}
                                    >
                                      Available Students (no org)
                                    </p>
                                    {avail.length === 0 ? (
                                      <p
                                        style={{
                                          fontSize: 11,
                                          color: T.textMuted,
                                          fontStyle: "italic",
                                          margin: 0,
                                        }}
                                      >
                                        None available
                                      </p>
                                    ) : (
                                      <div
                                        style={{
                                          display: "flex",
                                          flexDirection: "column",
                                          gap: 5,
                                        }}
                                      >
                                        {avail.map((s) => (
                                          <div
                                            key={s.email}
                                            style={{
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "space-between",
                                              padding: "5px 8px",
                                              borderRadius: 7,
                                              background: T.inputBg,
                                              border: `1px solid ${T.border}`,
                                            }}
                                          >
                                            <span
                                              style={{
                                                fontSize: 11,
                                                color: T.text,
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 4,
                                              }}
                                            >
                                              <Mail
                                                size={10}
                                                color={T.textMuted}
                                              />{" "}
                                              {s.displayName || s.email}
                                            </span>
                                            <button
                                              onClick={() =>
                                                handleAssignStudent(
                                                  trainerEmail,
                                                  s.email,
                                                )
                                              }
 disabled={manageBusy}
                                              style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 4,
                                                padding: "3px 8px",
                                                borderRadius: 6,
                                                background: "#1e293b",
                                                border: "none",
                                                color: "#fff",
                                                fontSize: 10,
                                                fontWeight: 400,
                                                cursor: "pointer",
                                              }}
                                            >
                                              <UserPlus size={10} /> Add
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            },
                          )
                        )}

                        {/* AVAILABLE TRAINERS — only show if NO trainer assigned yet */}
                        {Object.keys(assignedMap).length === 0 && (
                          <>
                            <p
                              style={{
                                fontSize: 9.5,
                                fontWeight: 400,
                                letterSpacing: "0.07em",
                                textTransform: "uppercase",
                                color: T.textMuted,
                                margin: "0 0 8px",
                              }}
                            >
                              Available Trainers (no org)
                            </p>
                            {availableTrainers.length === 0 ? (
                              <p
                                style={{
                                  fontSize: 11,
                                  color: T.textMuted,
                                  fontStyle: "italic",
                                }}
                              >
                                No available trainers without an organization.
                              </p>
                            ) : (
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 6,
                                }}
                              >
                                {availableTrainers.map((t) => (
                                  <div
                                    key={t.email}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      padding: "8px 10px",
                                      borderRadius: 9,
                                      border: `1px solid ${T.border}`,
                                      background: T.inputBg,
                                    }}
                                  >
                                    <div>
                                      <p
                                        style={{
                                          fontSize: 12,
                                          fontWeight: 400,
                                          color: T.text,
                                          margin: 0,
                                        }}
                                      >
                                        {t.displayName || t.email}
                                      </p>
                                      <p
                                        style={{
                                          fontSize: 10,
                                          color: T.textMuted,
                                          margin: 0,
                                        }}
                                      >
                                        {t.email}
                                      </p>
                                    </div>
                                    <button
                                      onClick={() =>
                                        handleAssignTrainer(t.email)
                                      }
 disabled={manageBusy}
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 5,
                                        padding: "5px 11px",
                                        borderRadius: 7,
                                        background: `linear-gradient(135deg,${TAB_META.Batches.grad[0]},${TAB_META.Batches.grad[1]})`,
                                        border: "none",
                                        color: "#fff",
                                        fontSize: 11,
                                        fontWeight: 400,
                                        cursor: "pointer",
                                      }}
                                    >
                                      <UserPlus size={11} /> Assign
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          {/* end main layout */}
        </div>
      </div>
    </>
  );
};

export default SuperAdminBatchControl;