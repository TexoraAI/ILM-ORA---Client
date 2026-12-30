// "use client";

// // export default OrganizationPage;
// // OrganizationPage.jsx — connected to real backend API
// import { useState, useMemo, useEffect, useRef, lazy, Suspense } from "react";
// import {
//   X, Plus, Pencil, Save, AlertTriangle, Building2, Maximize2, Minimize2, Eye, Archive, RotateCcw,
// } from "lucide-react";
// import { useNavigate } from "@/lib/routerCompat";
// import authService from "../../services/authService";
// import userService from "../../services/userService";
// import { useTheme } from "../context/ThemeContext";
// // Shared closed-organization rules (adjust the path if orgClosed.js lives elsewhere)
// import {
//   isClosedOrg, closedBadgeFor, statusLabel, orgActionRules,
//   purgedText, purgeSuccessText,
//   CLOSE_TITLE, CLOSE_BUTTON, closeConfirmText, closeRestoreErrorMessage,
//   RESTORE_TITLE, RESTORE_BUTTON, restoreConfirmText, purgeCountdownText,
//   closeSuccessText,
// } from "./orgClosed";
// import PurgeOrganizationDialog, { PurgeButton } from "./PurgeOrganizationDialog";

// const ICON_INLINE = { display: "inline-block", verticalAlign: "-2px", marginRight: 4, flexShrink: 0 };
// // Full details open inside the docked panel (no page change)
// const OrganizationDetailsPage = lazy(() => import("./OrganizationDetailsPage"));

// const ORG_FONT =
//   "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// // Dashboard jaisa look: Inter, weight 400/500, dark-mode safe
// const orgUiCss = (dark) => `
//   .org-ui { font-family: ${ORG_FONT}; }
//   .org-ui button, .org-ui input, .org-ui select, .org-ui textarea { font-family: inherit; }
//   .org-ui [style*="font-weight: 800"], .org-ui [style*="font-weight: 700"], .org-ui [style*="font-weight: 600"] { font-weight: 500 !important; }
//   .org-ui h1[style] { font-weight: 400 !important; letter-spacing: -0.01em; }
//   .org-ui input, .org-ui select, .org-ui textarea { color-scheme: ${dark ? "dark" : "light"}; }
//   .org-ui input::placeholder, .org-ui textarea::placeholder { color: ${dark ? "#64748b" : "#94a3b8"}; }
//   .org-ui input:-webkit-autofill, .org-ui input:-webkit-autofill:focus {
//     -webkit-box-shadow: 0 0 0 100px ${dark ? "#1a1a22" : "#ffffff"} inset !important;
//     -webkit-text-fill-color: ${dark ? "#e5e7eb" : "#1e293b"} !important;
//   }
//   ${dark ? '.org-ui [style*="background: rgb(15, 23, 42)"], .org-ui [style*="background: rgb(17, 24, 39)"] { background: #14141a !important; }' : ""}
// `;


// // ─────────────────────────────────────────────
// // HELPERS
// // ─────────────────────────────────────────────
// const formatDate = (d) =>
//   d
//     ? new Date(d).toLocaleDateString("en-GB", {
//         day: "2-digit",
//         month: "short",
//         year: "numeric",
//       })
//     : "—";

// const STATUS_CONFIG = {
//   active: { label: "Active", bg: "#dcfce7", color: "#16a34a", dot: "#16a34a" },
//   inactive: {
//     label: "Inactive",
//     bg: "#fee2e2",
//     color: "#dc2626",
//     dot: "#dc2626",
//   },
//   trial: { label: "Trial", bg: "#fef9c3", color: "#ca8a04", dot: "#ca8a04" },
// };

// // One grid for the table header and every row (keeps columns aligned)
// const GRID_COLS = "2.2fr 1fr 1fr 1fr 190px";

// // Badge for any status (closed + unknown values never render an empty cell)
// const statusBadgeFor = (org) => {
//   if (isClosedOrg(org)) return closedBadgeFor(org);
//   const s = String(org?.status || "active").toLowerCase();
//   return (
//     STATUS_CONFIG[s] || { label: statusLabel(s), bg: "#f1f5f9", color: "#64748b", dot: "#94a3b8" }
//   );
// };

// // Edit-form limits: blank is allowed (backend default), otherwise a whole number >= 1
// const LIMIT_FIELDS = [
//   { key: "maxStudents", label: "Max Students" },
//   { key: "maxTrainers", label: "Max Trainers" },
//   { key: "maxDepartments", label: "Max Departments" },
//   { key: "maxBranchesPerDept", label: "Max Branches Per Dept" },
//   { key: "maxBatchesPerBranch", label: "Max Batches Per Branch" },
// ];
// const limitFieldError = (v) => {
//   const t = String(v ?? "").trim();
//   if (t === "") return "";
//   if (!/^\d+$/.test(t)) return "Enter a whole number";
//   if (Number(t) < 1) return "Must be at least 1";
//   return "";
// };
// const toLimit = (v) => {
//   const t = String(v ?? "").trim();
//   return t === "" ? null : parseInt(t, 10);
// };
// // Display placeholder "—" (from mapOrg) must never be sent back to the server
// const cleanText = (v) => (v == null || v === "—" || String(v).trim() === "" ? null : String(v).trim());

// const PLAN_CONFIG = {
//   free: { label: "Free", bg: "#f1f5f9", color: "#64748b" },
//   trial: { label: "Trial", bg: "#fef9c3", color: "#ca8a04" },
//   starter: { label: "Starter", bg: "#ccfbf1", color: "#0d9488" },
//   growth: { label: "Growth", bg: "#ede9fe", color: "#7c3aed" },
//   // legacy names (older rows) — kept only so their badges still render
//   pro: { label: "Pro", bg: "#ede9fe", color: "#7c3aed" },
//   enterprise: { label: "Enterprise", bg: "#dbeafe", color: "#1d4ed8" },
// };

// // Product catalogue (keep same as NewOrganizationPage)
// const CATALOGUE = [
//   { key: "lms", label: "LMS", roles: [
//     { key: "student", label: "Student" },
//     { key: "trainer", label: "Trainer" },
//     { key: "business_partnership", label: "Business & Partnership" },
//   ] },
//   { key: "workshop", label: "ILM ORA Workshop", roles: [] },
//   { key: "workspace", label: "ILM ORA Workspace", roles: [] },
//   { key: "calendry", label: "ILM ORA Calendry", roles: [] },
//   { key: "sis", label: "SIS", roles: [] },
//   { key: "educate_tech", label: "Educate Tech", roles: [] },
// ];
// const productLabel = (k) => CATALOGUE.find((p) => p.key === k)?.label || k;
// const roleLabel = (pk, rk) =>
//   CATALOGUE.find((p) => p.key === pk)?.roles.find((r) => r.key === rk)?.label || rk;

// // Demo rows: shown ONLY when the real API returns nothing or fails
// const DEMO_ORGS = [
//   {
//     id: "demo-1", isDemo: true, name: "Texora AI", email: "contact@texora.ai",
//     city: "New Delhi", phone: "—", plan: "growth", status: "active",
//     managerName: "Priya Sharma", managerEmail: "priya@texora.ai", ownerId: null,
//     products: [
//       { product: "lms", roles: ["student", "trainer"] },
//       { product: "workspace", roles: [] },
//     ],
//     createdAt: "2026-10-01T10:00:00Z", updatedAt: null,
//   },
//   {
//     id: "demo-2", isDemo: true, name: "Corporate Educate Tech", email: "info@cet.com",
//     city: "Mumbai", phone: "—", plan: "starter", status: "active",
//     managerName: "Rahul Verma", managerEmail: "rahul@cet.com", ownerId: null,
//     products: [
//       { product: "sis", roles: [] },
//       { product: "educate_tech", roles: [] },
//     ],
//     createdAt: "2026-10-15T10:00:00Z", updatedAt: null,
//   },
//   {
//     id: "demo-3", isDemo: true, name: "Demo Academy", email: "hello@demo.edu",
//     city: "Pune", phone: "—", plan: "trial", status: "inactive",
//     managerName: "Anita Rao", managerEmail: "anita@demo.edu", ownerId: null,
//     products: [{ product: "lms", roles: ["student"] }],
//     createdAt: "2026-11-01T10:00:00Z", updatedAt: null,
//   },
// ];

// // Map backend org shape → UI shape
// // Read-only display helper: empty -> "-" (a date may arrive as [y, m, d])
// const dash = (v) =>
//   v == null || v === ""
//     ? "-"
//     : Array.isArray(v)
//       ? v.map((n) => String(n).padStart(2, "0")).join("-")
//       : String(v);

// function mapOrg(o) {
//   return {
//     id: o.id,
//     name: o.name || "—",
//     email: o.email || "—",
//     city: o.city || "—",
//     phone: o.phone || "—",
//     plan: (o.plan || "trial").toLowerCase(),
//     status: (o.status || "active").toLowerCase(),
//     managerName: o.managerName || "—",
//     managerEmail: o.managerEmail || "—",
//     // plan expiry and limits: exact OrganizationResponse field names
//     planExpiryDate: o.planExpiryDate ?? null,
//     maxStudents: o.maxStudents ?? null,
//     maxTrainers: o.maxTrainers ?? null,
//     maxDepartments: o.maxDepartments ?? null,
//     maxBranchesPerDept: o.maxBranchesPerDept ?? null,
//     maxBatchesPerBranch: o.maxBatchesPerBranch ?? null,
//         ownerId: o.ownerId || null,
//     products: Array.isArray(o.products) ? o.products : [],
//     createdAt: o.createdAt || null,
//     updatedAt: o.updatedAt || null,
//     // close/trash info (null when the backend does not send it)
//     deletedAt: o.deletedAt ?? null,
//     purgeAfter: o.purgeAfter ?? null,
//     purgedAt: o.purgedAt ?? null,
//     daysLeft: typeof o.daysLeft === "number" ? o.daysLeft : null,
//   };
// }

// // ─────────────────────────────────────────────
// // BADGE
// // ─────────────────────────────────────────────
// const Badge = ({ cfg }) => {
//   if (!cfg) return null;
//   return (
//     <span
//       style={{
//         display: "inline-flex",
//         alignItems: "center",
//         gap: 5,
//         padding: "2px 10px",
//         borderRadius: 99,
//         fontSize: 11,
//         fontWeight: 700,
//         background: /^#[0-9a-f]{6}$/i.test(cfg.color) ? cfg.color + "1f" : cfg.bg,
//         color: cfg.color,
//       }}
//     >
//       {cfg.dot && (
//         <span
//           style={{
//             width: 5,
//             height: 5,
//             borderRadius: "50%",
//             background: cfg.dot,
//           }}
//         />
//       )}
//       {cfg.label}
//     </span>
//   );
// };

// // ─────────────────────────────────────────────
// // AVATAR
// // ─────────────────────────────────────────────
// const AVATAR_COLORS = [
//   ["#6366f1", "#818cf8"],
//   ["#8b5cf6", "#a78bfa"],
//   ["#ec4899", "#f472b6"],
//   ["#14b8a6", "#2dd4bf"],
//   ["#f59e0b", "#fbbf24"],
//   ["#10b981", "#34d399"],
//   ["#3b82f6", "#60a5fa"],
//   ["#ef4444", "#f87171"],
// ];
// const avatarGrad = (name = "") =>
//   AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
// const initials = (name = "") =>
//   name
//     .split(" ")
//     .map((w) => w[0] || "")
//     .join("")
//     .slice(0, 2)
//     .toUpperCase() || "??";

// const OrgAvatar = ({ name, size = 38 }) => {
//   const [a, b] = avatarGrad(name);
//   return (
//     <div
//       style={{
//         width: size,
//         height: size,
//         borderRadius: size * 0.28,
//         background: `linear-gradient(135deg,${a},${b})`,
//         display: "flex",
//         alignItems: "center",
//         justifyContent: "center",
//         color: "#fff",
//         fontSize: size * 0.33,
//         fontWeight: 800,
//         flexShrink: 0,
//       }}
//     >
//       {initials(name)}
//     </div>
//   );
// };

// // ─────────────────────────────────────────────
// // SIDE PANEL
// // ─────────────────────────────────────────────
// const OrgDetailsPanel = ({
//   org,
//   onClose,
//   onStatusToggle,
//   onDeleteClick,
//   onRestoreClick,
//   onPurgeClick,
//   onOrgChanged,
//   dark,
//   expanded,
//   onToggleExpand,
//   busy,
// }) => {
//   const [capacity, setCapacity] = useState(null);

//   // ── NEW: inline edit state ──
//   const [editing, setEditing] = useState(false);
//   const [editForm, setEditForm] = useState({});
//   const [saving, setSaving] = useState(false);
//   const [formErrors, setFormErrors] = useState({});
//   const [notice, setNotice] = useState("");
//   const [prodNotice, setProdNotice] = useState("");

//   // const [onboardingData, setOnboardingData] = useState(null);
//   // const [resending, setResending] = useState(false);
//     const [onboardingData, setOnboardingData] = useState(null);
//   const [resending, setResending] = useState(false);

//   // ── Invite code / link (from backend) ──
//   const [invite, setInvite] = useState(null); // { organizationCode, inviteLink, inviteStatus, expiresAt }
//   const [inviteBusy, setInviteBusy] = useState(false);
//     const [copiedKey, setCopiedKey] = useState("");

//   // ── Products edit ──
//   const [prodEditing, setProdEditing] = useState(false);
//   const [prodDraft, setProdDraft] = useState({});
//   const [prodSaving, setProdSaving] = useState(false);

//   // ── Drag-to-resize (side panel) ──
//   const [panelW, setPanelW] = useState(440);
//   const dragRef = useRef(null);
//   useEffect(() => {
//     const onMove = (e) => {
//       if (!dragRef.current) return;
//       const max = Math.min(900, Math.round(window.innerWidth * 0.6));
//       setPanelW(
//         Math.max(
//           340,
//           Math.min(max, dragRef.current.w + (dragRef.current.x - e.clientX)),
//         ),
//       );
//     };
//     const onUp = () => {
//       if (!dragRef.current) return;
//       dragRef.current = null;
//       document.body.style.cursor = "";
//       document.body.style.userSelect = "";
//     };
//     window.addEventListener("pointermove", onMove);
//     window.addEventListener("pointerup", onUp);
//     return () => {
//       window.removeEventListener("pointermove", onMove);
//       window.removeEventListener("pointerup", onUp);
//     };
//   }, []);
//   const onDragStart = (e) => {
//     e.preventDefault();
//     dragRef.current = { x: e.clientX, w: panelW };
//     document.body.style.cursor = "col-resize";
//     document.body.style.userSelect = "none";
//   };

//     useEffect(() => {
//     if (!org?.id) return;
//     if (org.isDemo) {
//       setInvite({
//         organizationCode: "ILM-DEMO-8X92K",
//         inviteLink: "https://example.com/join/ILM-DEMO-8X92K",
//         inviteStatus: "ACTIVE",
//       });
//       return;
//     }
//     authService
//       .getOrgInvite?.(org.id)
//       .then((d) => setInvite(d || null))
//       .catch(() => setInvite(null));
//   }, [org?.id]);
//     useEffect(() => {
//     if (!org?.id || org.isDemo) return;
//     authService
//       .getOrgCapacity(org.id)
//       .then(setCapacity)
//       .catch(() => {});
//   }, [org?.id]);

//     useEffect(() => {
//     if (!org?.managerEmail || org.isDemo) return;
//     authService
//       .getAdminOnboardingByEmail(org.managerEmail)
//       .then((data) => {
//         setOnboardingData(data || null);
//       })
//       .catch(() => {});
//   }, [org?.managerEmail]);

//   if (!org) return null;

//   // Re-send the set-password email to the organization admin
//   const handleResendInvite = async () => {
//     if (!org?.managerEmail || org.managerEmail === "—" || resending) return;
//     if (org.isDemo) { alert("Demo data: no invite is sent."); return; }
//     setResending(true);
//     try {
//       await authService.adminResendSetPasswordEmailByEmail(org.managerEmail);
//       alert(`Invite sent to ${org.managerEmail}`);
//     } catch (err) {
//       alert(
//         err?.response?.status === 400
//           ? "This admin has already set a password."
//           : "Failed to send the invite. Please try again.",
//       );
//     } finally {
//       setResending(false);
//     }
//   };

//    const copyInvite = async (text, key) => {
//     try {
//       await navigator.clipboard.writeText(text);
//       setCopiedKey(key);
//       setTimeout(() => setCopiedKey(""), 1800);
//     } catch (e) {
//       console.error("Copy failed", e);
//     }
//   };

//   const handleRegenerateInvite = async () => {
//     if (org.isDemo) { alert("Demo data: nothing is changed."); return; }
//     if (!window.confirm("Regenerate code/link? The old link will stop working.")) return;
//     setInviteBusy(true);
//     try {
//       const d = await authService.regenerateOrgInvite(org.id);
//       setInvite(d || null);
//     } catch (e) {
//       alert("Failed to regenerate. Please try again.");
//     } finally {
//       setInviteBusy(false);
//     }
//   };

//   const handleRevokeInvite = async () => {
//     if (org.isDemo) { alert("Demo data: nothing is changed."); return; }
//     if (!window.confirm("Deactivate this invite link? New users will not be able to join with it.")) return;
//     setInviteBusy(true);
//     try {
//       const d = await authService.revokeOrgInvite(org.id);
//       setInvite(d || null);
//     } catch (e) {
//       alert("Failed to deactivate. Please try again.");
//     } finally {
//       setInviteBusy(false);
//     }
//   };

//     const startProdEdit = () => {
//     const d = {};
//     (org.products || []).forEach((p) => {
//       d[p.product] = p.roles || [];
//     });
//     setProdDraft(d);
//     setProdNotice("");
//     setProdEditing(true);
//   };

//   const toggleProdDraft = (k) =>
//     setProdDraft((prev) => {
//       const n = { ...prev };
//       if (n[k]) delete n[k];
//       else n[k] = [];
//       return n;
//     });

//   const toggleProdRole = (k, r) =>
//     setProdDraft((prev) => {
//       const cur = prev[k] || [];
//       return {
//         ...prev,
//         [k]: cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r],
//       };
//     });

//   const saveProducts = async () => {
//     const keys = Object.keys(prodDraft);
//     const invalid = keys.some(
//       (k) =>
//         (CATALOGUE.find((p) => p.key === k)?.roles || []).length > 0 &&
//         prodDraft[k].length === 0,
//     );
//     if (keys.length === 0 || invalid) {
//       setProdNotice("Select at least one product, and at least one role for products with roles.");
//       return;
//     }
//     if (org.isDemo) {
//       setProdNotice("Demo data: changes are not saved.");
//       return;
//     }
//     setProdNotice("");
//     setProdSaving(true);
//     try {
//       await authService.updateOrgProducts(
//         org.id,
//         keys.map((product) => ({ product, roles: prodDraft[product] })),
//       );
//       setProdEditing(false);
//       onClose();
//       window.location.reload();
//     } catch (e) {
//       setProdNotice("Failed to save products. Please try again.");
//     } finally {
//       setProdSaving(false);
//     }
//   };

//   const handleSaveEdit = async () => {
//     if (saving) return;
//     const errs = {};
//     LIMIT_FIELDS.forEach(({ key }) => {
//       const m = limitFieldError(editForm[key]);
//       if (m) errs[key] = m;
//     });
//     setFormErrors(errs);
//     if (Object.keys(errs).length > 0) {
//       setNotice("Please fix the highlighted fields.");
//       return;
//     }
//     if (org.isDemo) {
//       setNotice("Demo data: changes are not saved.");
//       return;
//     }
//     setNotice("");
//     setSaving(true);
//     let firstDone = false;
//     try {
//       // Call 1: super admin fields (plan, status, limits)
//       await authService.updateOrganization(org.id, {
//         name: cleanText(editForm.name),
//         email: cleanText(editForm.email),
//         city: cleanText(editForm.city),
//         phone: cleanText(editForm.phone),
//         plan: editForm.plan,
//         status: editForm.status,
//         managerName: cleanText(editForm.managerName),
//         managerEmail: cleanText(editForm.managerEmail),
//         maxStudents: toLimit(editForm.maxStudents),
//         maxTrainers: toLimit(editForm.maxTrainers),
//         maxDepartments: toLimit(editForm.maxDepartments),
//         maxBranchesPerDept: toLimit(editForm.maxBranchesPerDept),
//         maxBatchesPerBranch: toLimit(editForm.maxBatchesPerBranch),
//       });
//       firstDone = true;
//       // Call 2: admin self-fill profile fields
//       await authService.updateAdminOrgProfile(org.id, {
//         organizationName: editForm.organizationName,
//         domain: editForm.domain,
//         contactEmail: editForm.contactEmail,
//         location: editForm.location,
//         industry: editForm.industry,
//         description: editForm.description,
//         mobileNumber: editForm.mobileNumber,
//       });
//       setEditing(false);
//       onClose();
//       window.location.reload();
//     } catch (err) {
//       setNotice(
//         firstDone
//           ? "Plan and limits were saved, but the profile details could not be saved. Please try again."
//           : "Failed to save. Please try again.",
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   const panelBg = dark ? "#14141a" : "#ffffff";

//   const txtMain = dark ? "#e5e7eb" : "#1e293b";
//   const txtSub = dark ? "#94a3b8" : "#64748b";
//   const divClr = dark ? "rgba(255,255,255,0.06)" : "#eef0f3";

//   const Row = ({ label, value, color }) => (
//     <div
//       style={{
//         display: "flex",
//         justifyContent: "space-between",
//         alignItems: "center",
//         padding: "9px 0",
//         borderBottom: `1px solid ${divClr}`,
//       }}
//     >
//       <span style={{ fontSize: 12, color: txtSub }}>{label}</span>
//       <span
//         style={{
//           fontSize: 12,
//           fontWeight: 700,
//           color: color || txtMain,
//           maxWidth: 180,
//           textAlign: "right",
//           wordBreak: "break-all",
//         }}
//       >
//         {value || "—"}
//       </span>
//     </div>
//   );

//   const statusCfg = statusBadgeFor(org);
//   const rules = orgActionRules(org);
//   const planCfg = PLAN_CONFIG[(org.plan || "trial").toLowerCase()] || {
//     label: org.plan || "-",
//     bg: "#f1f5f9",
//     color: "#64748b",
//   };

//   return (
//     <aside
//       className={"org-aside" + (expanded ? " is-expanded" : "")}
//       style={{ "--aside-w": panelW + "px" }}
//     >
//       {/* Drag handle (resize) - desktop only */}
//       <div
//         className="org-grip"
//         onPointerDown={onDragStart}
//         title="Drag to resize"
//         style={{
//           position: "absolute", top: 0, bottom: 0, left: -9, width: 14, zIndex: 2,
//           cursor: "col-resize", touchAction: "none",
//           display: "flex", alignItems: "center", justifyContent: "center",
//         }}
//         onMouseEnter={(e) => (e.currentTarget.firstChild.style.background = "#6366f1")}
//         onMouseLeave={(e) =>
//           (e.currentTarget.firstChild.style.background = dark ? "rgba(255,255,255,0.25)" : "#cbd5e1")
//         }
//       >
//         <div style={{ width: 3, height: 44, borderRadius: 4, background: dark ? "rgba(255,255,255,0.25)" : "#cbd5e1", transition: "background 0.2s" }} />
//       </div>
//       <div
//         className="org-panel-in"
//         style={{
//           width: "100%",
//           height: "100%",
//           background: panelBg,
//           border: dark ? "1px solid rgba(255,255,255,0.10)" : "1px solid #e6e8f0",
//           borderRadius: 14,
//           boxShadow: dark ? "0 10px 30px rgba(0,0,0,0.35)" : "0 10px 30px rgba(15,23,42,0.08)",
//           padding: "20px 18px",
//           display: "flex",
//           flexDirection: "column",
//           gap: 16,
//           overflowY: "auto",
//           overflowX: "hidden",
//           animation: "slideIn 0.22s ease",
//         }}
//       >
//         <style>{`
//           @keyframes slideIn { from { transform:translateX(24px); opacity:0; } to { transform:translateX(0); opacity:1; } }
//           @keyframes spin { to { transform:rotate(360deg); } }
//           .org-aside { position:sticky; top:12px; flex:0 0 var(--aside-w); width:var(--aside-w); height:calc(100vh - 24px); height:calc(100dvh - 24px); min-width:0; }
//           .org-aside.is-expanded { flex:1 1 100%; width:100%; }
//           .org-aside.is-expanded .org-grip { display:none !important; }
//           @media (max-width: 1023px) {
//             .org-aside { position:fixed; inset:0; z-index:100; width:100% !important; height:100dvh; flex:none; }
//             .org-aside .org-panel-in { border-radius:0 !important; border:none !important; padding-top:calc(16px + env(safe-area-inset-top, 0px)) !important; padding-bottom:calc(16px + env(safe-area-inset-bottom, 0px)) !important; }
//             .org-aside .org-grip { display:none !important; }
//           }
//         `}</style>

//         {/* Header */}
//         <div
//           style={{
//             display: "flex",
//             justifyContent: "space-between",
//             alignItems: "flex-start",
//           }}
//         >
//           <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
//             <OrgAvatar name={org.name} size={44} />
//             <div>
//               <div
//                 style={{
//                   fontSize: 15,
//                   fontWeight: 800,
//                   color: txtMain,
//                   lineHeight: 1.2,
//                 }}
//               >
//                 {org.name}
//               </div>
//               <div style={{ fontSize: 11, color: txtSub, marginTop: 3 }}>
//                 {org.email}
//               </div>
//             </div>
//           </div>
// <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
//             <button
//               onClick={onToggleExpand}
//               aria-label={expanded ? "Collapse details" : "Expand details"}
//               title={expanded ? "Collapse details" : "Expand details"}
//               style={{ background: "none", border: "none", cursor: "pointer", color: txtSub, padding: 6, borderRadius: 8, display: "inline-flex" }}
//             >
//               {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
//             </button>
//             <button
//               onClick={onClose}
//               aria-label="Close"
//               title="Close"
//               style={{ background: "none", border: "none", cursor: "pointer", color: txtSub, padding: 6, borderRadius: 8, display: "inline-flex" }}
//             >
//               <X size={16} />
//             </button>
//           </div>
//         </div>

//         {expanded ? (
//           <Suspense
//             fallback={
//               <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
//                 <div style={{ width: 28, height: 28, border: "3px solid #e2e8f0", borderTop: "3px solid #6366f1", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
//               </div>
//             }
//           >
//             <OrganizationDetailsPage orgId={org.id} embedded onOrgChanged={onOrgChanged} />
//           </Suspense>
//         ) : (
//           <>
//         {/* Badges */}
//         <div style={{ display: "flex", gap: 6 }}>
//           <Badge cfg={statusCfg} />
//           <Badge cfg={planCfg} />
//         </div>
//         {rules.showRestore && purgeCountdownText(org) && (
//           <div style={{ fontSize: 12, color: txtSub }}>{purgeCountdownText(org)}</div>
//         )}
//         {purgedText(org) && (
//           <div style={{ fontSize: 12, color: txtSub }}>{purgedText(org)}</div>
//         )}

//         {/* Owner / Manager info */}
//         <div
//           style={{
//             background: dark ? "rgba(99,102,241,0.08)" : "#f0f0ff",
//             border: `1px solid ${dark ? "rgba(99,102,241,0.25)" : "#c7d2fe"}`,
//             borderRadius: 10,
//             padding: "12px 14px",
//           }}
//         >
//           <div
//             style={{
//               fontSize: 10,
//               fontWeight: 700,
//               color: "#6366f1",
//               textTransform: "uppercase",
//               letterSpacing: "0.08em",
//               marginBottom: 8,
//             }}
//           >
//             Organization Owner
//           </div>
//           <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
//             <div
//               style={{
//                 width: 34,
//                 height: 34,
//                 borderRadius: "50%",
//                 background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
//                 display: "flex",
//                 alignItems: "center",
//                 justifyContent: "center",
//                 color: "#fff",
//                 fontSize: 12,
//                 fontWeight: 700,
//                 flexShrink: 0,
//               }}
//             >
//               {initials(org.managerName)}
//             </div>
//             <div>
//               <div style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>
//                 {org.managerName}
//               </div>
//               <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 500 }}>
//                 {org.managerEmail}
//               </div>
//             </div>
//           </div>
//           <button
//             onClick={handleResendInvite}
//             disabled={resending || !org.managerEmail || org.managerEmail === "—"}
//             style={{
//               marginTop: 10,
//               padding: "6px 12px",
//               borderRadius: 7,
//               fontSize: 11,
//               fontWeight: 700,
//               border: "1px solid #6366f140",
//               background: "#6366f10d",
//               color: "#6366f1",
//               cursor: resending ? "not-allowed" : "pointer",
//               opacity: resending ? 0.6 : 1,
//             }}
//           >
//             {resending ? "Sending..." : "Resend invite"}
//           </button>
//         </div>
//                 {/* ── Organization Code & Invite Link ── */}
//         <div
//           style={{
//             background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
//             border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
//             borderRadius: 10,
//             padding: "12px 14px",
//           }}
//         >
//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
//             <div style={{ fontSize: 11, fontWeight: 700, color: txtMain, textTransform: "uppercase", letterSpacing: "0.07em" }}>
//               Organization Code & Invite Link
//             </div>
//             {invite?.inviteStatus && (
//               <span
//                 style={{
//                   fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 99,
//                   background: String(invite.inviteStatus).toUpperCase() === "ACTIVE" ? "#dcfce7" : "#fee2e2",
//                   color: String(invite.inviteStatus).toUpperCase() === "ACTIVE" ? "#16a34a" : "#dc2626",
//                 }}
//               >
//                 {String(invite.inviteStatus).toUpperCase()}
//               </span>
//             )}
//           </div>

//           {invite && (invite.organizationCode || invite.inviteLink) ? (
//             <>
//               {[
//                 { label: "Code", val: invite.organizationCode, key: "code", mono: true },
//                 { label: "Link", val: invite.inviteLink, key: "link", mono: false },
//               ].filter((r) => r.val).map((r) => (
//                 <div key={r.key} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: `1px solid ${divClr}` }}>
//                   <div style={{ flex: 1, minWidth: 0 }}>
//                     <div style={{ fontSize: 10, color: txtSub, marginBottom: 2 }}>{r.label}</div>
//                     <div style={{
//                       fontSize: 12, fontWeight: 600, color: txtMain,
//                       fontFamily: r.mono ? "monospace" : "inherit",
//                       overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
//                     }}>
//                       {r.val}
//                     </div>
//                   </div>
//                   <button
//                     onClick={() => copyInvite(r.val, r.key)}
//                     style={{
//                       fontSize: 10, fontWeight: 700, padding: "4px 9px", borderRadius: 6,
//                       border: "1px solid #6366f140", background: "#6366f10d", color: "#6366f1", cursor: "pointer",
//                     }}
//                   >
//                     {copiedKey === r.key ? "Copied" : "Copy"}
//                   </button>
//                 </div>
//               ))}
//               {invite.expiresAt && (
//                 <div style={{ fontSize: 11, color: txtSub, marginTop: 8 }}>
//                   Expires: {formatDate(invite.expiresAt)}
//                 </div>
//               )}
//               <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
//                 <button
//                   onClick={handleRegenerateInvite}
//                   disabled={inviteBusy}
//                   style={{
//                     flex: 1, padding: "6px 0", borderRadius: 7, fontSize: 11, fontWeight: 700,
//                     border: "1px solid #6366f140", background: "#6366f10d", color: "#6366f1",
//                     cursor: inviteBusy ? "not-allowed" : "pointer", opacity: inviteBusy ? 0.6 : 1,
//                   }}
//                 >
//                   Regenerate
//                 </button>
//                 <button
//                   onClick={handleRevokeInvite}
//                   disabled={inviteBusy || String(invite.inviteStatus).toUpperCase() !== "ACTIVE"}
//                   style={{
//                     flex: 1, padding: "6px 0", borderRadius: 7, fontSize: 11, fontWeight: 700,
//                     border: "none", background: "#fee2e2", color: "#dc2626",
//                     cursor: inviteBusy ? "not-allowed" : "pointer",
//                     opacity: inviteBusy || String(invite.inviteStatus).toUpperCase() !== "ACTIVE" ? 0.5 : 1,
//                   }}
//                 >
//                   Deactivate
//                 </button>
//               </div>
//             </>
//           ) : (
//             <div style={{ fontSize: 12, color: "#94a3b8", padding: "4px 0" }}>
//               No invite code generated yet.
//             </div>
//           )}
//         </div>
//         {/* ── Organization Details ── */}
//         <div
//           style={{
//             background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
//             border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
//             borderRadius: 10,
//             padding: "12px 14px",
//           }}
//         >
//           {/* Header row with Edit / Save / Cancel */}
//           <div
//             style={{
//               display: "flex",
//               justifyContent: "space-between",
//               alignItems: "center",
//               marginBottom: 10,
//             }}
//           >
//             <div
//               style={{
//                 fontSize: 11,
//                 fontWeight: 700,
//                 color: txtMain,
//                 textTransform: "uppercase",
//                 letterSpacing: "0.07em",
//               }}
//             >
//               Organization Details
//             </div>

//             {/* ── EDIT / SAVE / CANCEL buttons ── */}
//             {!editing ? (
//               <button
//                 onClick={() => {
//                   // setEditForm({
//                   //   name: org.name,
//                   //   email: org.email,
//                   //   city: org.city,
//                   //   phone: org.phone,
//                   //   plan: org.plan,
//                   //   status: org.status,
//                   //   managerName: org.managerName,
//                   //   managerEmail: org.managerEmail,
//                   //   // maxStudents: ownerProfile?.maxStudents ?? "",
//                   //   // maxTrainers: ownerProfile?.maxTrainers ?? "",
//                   //   maxStudents: capacity?.maxStudents ?? "",
//                   //   maxTrainers: capacity?.maxTrainers ?? "",
//                   // });
//                   setEditForm({
//                     // Super admin fields
//                     name: org.name,
//                     email: org.email,
//                     city: org.city,
//                     phone: org.phone,
//                     plan: org.plan,
//                     status: org.status,
//                     managerName: org.managerName,
//                     managerEmail: org.managerEmail,
//                     maxStudents: capacity?.maxStudents ?? "",
//                     maxTrainers: capacity?.maxTrainers ?? "",
//                     maxDepartments: capacity?.maxDepartments ?? "",
//                     maxBranchesPerDept: capacity?.maxBranchesPerDept ?? "",
//                     maxBatchesPerBranch: capacity?.maxBatchesPerBranch ?? "",
//                     // ✅ Admin self-fill fields pre-populated from capacity
//                     organizationName: capacity?.organizationName ?? "",
//                     domain: capacity?.domain ?? "",
//                     contactEmail: capacity?.contactEmail ?? "",
//                     location: capacity?.location ?? "",
//                     industry: capacity?.industry ?? "",
//                     description: capacity?.description ?? "",
//                     mobileNumber: capacity?.mobileNumber ?? "",
//                   });
//                   setFormErrors({});
//                   setNotice("");
//                   setEditing(true);
//                 }}
//                 style={{
//                   fontSize: 11,
//                   fontWeight: 700,
//                   padding: "4px 10px",
//                   borderRadius: 6,
//                   border: "1px solid #6366f140",
//                   background: "#6366f110",
//                   color: "#6366f1",
//                   cursor: "pointer",
//                 }}
//               >
//                 <Pencil size={12} style={ICON_INLINE} />Edit
//               </button>
//             ) : (
//               <div style={{ display: "flex", gap: 5 }}>
//                 <button
//                   onClick={() => { setEditing(false); setFormErrors({}); setNotice(""); }}
//                   disabled={saving}
//                   style={{
//                     fontSize: 11,
//                     fontWeight: 700,
//                     padding: "4px 9px",
//                     borderRadius: 6,
//                     border: "1px solid #e2e8f0",
//                     background: "#fff",
//                     color: "#64748b",
//                     cursor: "pointer",
//                   }}
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   // onClick={async () => {
//                   //   setSaving(true);
//                   //   try {
//                   //     await authService.updateOrganization(org.id, {
//                   //       name: editForm.name,
//                   //       email: editForm.email,
//                   //       city: editForm.city,
//                   //       phone: editForm.phone,
//                   //       plan: editForm.plan,
//                   //       status: editForm.status,
//                   //       managerName: editForm.managerName,
//                   //       managerEmail: editForm.managerEmail,
//                   //       maxStudents: editForm.maxStudents
//                   //         ? parseInt(editForm.maxStudents)
//                   //         : null,
//                   //       maxTrainers: editForm.maxTrainers
//                   //         ? parseInt(editForm.maxTrainers)
//                   //         : null,
//                   //     });
//                   //     setEditing(false);
//                   //     onClose();
//                   //     window.location.reload();
//                   //   } catch (err) {
//                   //     alert("Failed to save. Please try again.");
//                   //   } finally {
//                   //     setSaving(false);
//                   //   }
//                   // }}
//                   onClick={handleSaveEdit}
//                   disabled={saving}
//                   style={{
//                     fontSize: 11,
//                     fontWeight: 700,
//                     padding: "4px 10px",
//                     borderRadius: 6,
//                     border: "none",
//                     background: "#6366f1",
//                     color: "#fff",
//                     cursor: "pointer",
//                     opacity: saving ? 0.6 : 1,
//                   }}
//                 >
//                   {saving ? "Saving…" : <><Save size={13} style={ICON_INLINE} />Save</>}
//                 </button>
//               </div>
//             )}
//           </div>

//           {notice && (
//             <div role="alert" style={{ fontSize: 12, color: "#dc2626", background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "7px 10px", marginBottom: 8 }}>
//               {notice}
//             </div>
//           )}
//           {/* Static org fields */}
//           <Row label="Created" value={formatDate(org.createdAt)} />
//           <Row label="Updated" value={formatDate(org.updatedAt)} />

//           {/* ── INLINE EDIT FORM (shown only when editing) ── */}
//           {editing && (
//             <div
//               style={{
//                 marginTop: 8,
//                 display: "flex",
//                 flexDirection: "column",
//                 gap: 8,
//               }}
//             >
//               {/* {[
                
//                 { key: "name", label: "Org Name" },
//                 { key: "email", label: "Email" },
//                 { key: "city", label: "City" },
//                 { key: "phone", label: "Phone" },
//                 { key: "managerName", label: "Manager Name" },
//                 { key: "managerEmail", label: "Manager Email" },
//                 { key: "maxStudents", label: "Max Students" },
//                 { key: "maxTrainers", label: "Max Trainers" },
//                 { key: "maxDepartments", label: "Max Departments" },
//                 { key: "maxBranchesPerDept", label: "Max Branches Per Dept" },
//                 { key: "maxBatchesPerBranch", label: "Max Batches Per Branch" },
//                 // ✅ Admin self-fill fields
//                 { key: "organizationName", label: "Organization Name" },
//                 { key: "domain", label: "Domain" },
//                 { key: "contactEmail", label: "Contact Email" },
//                 { key: "location", label: "Location" },
//                 { key: "industry", label: "Industry" },
//                 { key: "description", label: "Description" },
//                 { key: "mobileNumber", label: "Mobile Number" },
//               ].map(({ key, label }) => ( */}
//               {LIMIT_FIELDS.map(({ key, label }) => (
//                 <div key={key}>
//                   <div
//                     style={{
//                       fontSize: 10,
//                       fontWeight: 600,
//                       color: "#94a3b8",
//                       textTransform: "uppercase",
//                       letterSpacing: "0.06em",
//                       marginBottom: 3,
//                     }}
//                   >
//                     {label}
//                   </div>
//                   <input
//                     value={editForm[key] ?? ""}
//                     inputMode="numeric"
//                     maxLength={9}
//                     placeholder="Plan default"
//                     aria-invalid={!!formErrors[key]}
//                     onChange={(e) => {
//                       const v = e.target.value.replace(/\D/g, "");
//                       setEditForm((prev) => ({ ...prev, [key]: v }));
//                       setFormErrors((prev) => ({ ...prev, [key]: limitFieldError(v) }));
//                     }}
//                     style={{
//                       width: "100%",
//                       padding: "6px 9px",
//                       borderRadius: 7,
//                       border: `1.5px solid ${formErrors[key] ? "#ef4444" : "#6366f140"}`,
//                       fontSize: 12,
//                       background: "#6366f106",
//                       color: txtMain,
//                       outline: "none",
//                       boxSizing: "border-box",
//                     }}
//                   />
//                   {formErrors[key] && (
//                     <div style={{ fontSize: 11, color: "#ef4444", marginTop: 3 }}>{formErrors[key]}</div>
//                   )}
//                 </div>
//               ))}

//               {/* Plan dropdown */}
//               <div>
//                 <div
//                   style={{
//                     fontSize: 10,
//                     fontWeight: 600,
//                     color: "#94a3b8",
//                     textTransform: "uppercase",
//                     letterSpacing: "0.06em",
//                     marginBottom: 3,
//                   }}
//                 >
//                   Plan
//                 </div>
//                 <select
//                   value={editForm.plan || "trial"}
//                   onChange={(e) =>
//                     setEditForm((prev) => ({ ...prev, plan: e.target.value }))
//                   }
//                   style={{
//                     width: "100%",
//                     padding: "6px 9px",
//                     borderRadius: 7,
//                     border: "1.5px solid #6366f140",
//                     fontSize: 12,
//                     background: "#6366f106",
//                     color: txtMain,
//                     outline: "none",
//                   }}
//                 >
//                   {["trial", "starter", "growth"].map((p) => (
//                     <option key={p} value={p}>
//                       {p}
//                     </option>
//                   ))}
//                 </select>
//               </div>

//               {/* Status dropdown */}
//               <div>
//                 <div
//                   style={{
//                     fontSize: 10,
//                     fontWeight: 600,
//                     color: "#94a3b8",
//                     textTransform: "uppercase",
//                     letterSpacing: "0.06em",
//                     marginBottom: 3,
//                   }}
//                 >
//                   Status
//                 </div>
//                 <select
//                   value={editForm.status || "active"}
//                   onChange={(e) =>
//                     setEditForm((prev) => ({ ...prev, status: e.target.value }))
//                   }
//                   style={{
//                     width: "100%",
//                     padding: "6px 9px",
//                     borderRadius: 7,
//                     border: "1.5px solid #6366f140",
//                     fontSize: 12,
//                     background: "#6366f106",
//                     color: txtMain,
//                     outline: "none",
//                   }}
//                 >
//                   {["active", "inactive"].map((s) => (
//                     <option key={s} value={s}>
//                       {s}
//                     </option>
//                   ))}
//                 </select>
//               </div>
//             </div>
//           )}

//           {!editing && (
//             <>
//               {/* Plan, expiry and limits: read-only, "-" when empty */}
//               {[
//                 { label: "Plan", val: capacity?.plan ?? org.plan },
//                 {
//                   label: "Plan Expiry",
//                   val: capacity?.planExpiryDate ?? org.planExpiryDate,
//                 },
//                 {
//                   label: "Max Students",
//                   val: capacity?.maxStudents ?? org.maxStudents,
//                 },
//                 {
//                   label: "Max Trainers",
//                   val: capacity?.maxTrainers ?? org.maxTrainers,
//                 },
//                 {
//                   label: "Max Departments",
//                   val: capacity?.maxDepartments ?? org.maxDepartments,
//                 },
//                 {
//                   label: "Max Branches/Dept",
//                   val: capacity?.maxBranchesPerDept ?? org.maxBranchesPerDept,
//                 },
//                 {
//                   label: "Max Batches/Branch",
//                   val: capacity?.maxBatchesPerBranch ?? org.maxBatchesPerBranch,
//                 },
//               ].map(({ label, val }) => (
//                 <Row key={label} label={label} value={dash(val)} />
//               ))}
//               {capacity ? (
//                 <>
//                   {[
//                     {
//                       label: "Organization Name",
//                       val: capacity.organizationName,
//                     },
//                     { label: "Domain", val: capacity.domain },
//                     { label: "Contact Email", val: capacity.contactEmail },
//                     { label: "Location", val: capacity.location },
//                     { label: "Industry", val: capacity.industry },
//                     { label: "Mobile Number", val: capacity.mobileNumber },
//                     { label: "Description", val: capacity.description },
//                     { label: "Status", val: capacity.status },
//                   ]
//                     .filter(({ val }) => val != null && val !== "")
//                     .map(({ label, val }) => (
//                       <Row key={label} label={label} value={String(val)} />
//                     ))}
//                 </>
//               ) : (
//                 <div
//                   style={{ fontSize: 12, color: "#94a3b8", padding: "8px 0" }}
//                 >
//                   No profile details filled yet.
//                 </div>
//               )}
//             </>
//           )}
//         </div>

//                 {/* ── Products & Roles ── */}
//         <div
//           style={{
//             background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
//             border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
//             borderRadius: 10,
//             padding: "12px 14px",
//           }}
//         >
//           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
//             <div style={{ fontSize: 11, fontWeight: 700, color: txtMain, textTransform: "uppercase", letterSpacing: "0.07em" }}>
//               Products & Roles
//             </div>
//             {!prodEditing ? (
//               <button
//                 onClick={startProdEdit}
//                 style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 6, border: "1px solid #6366f140", background: "#6366f110", color: "#6366f1", cursor: "pointer" }}
//               >
//                 Edit
//               </button>
//             ) : (
//               <div style={{ display: "flex", gap: 5 }}>
//                 <button
//                   onClick={() => { setProdEditing(false); setProdNotice(""); }}
//                   disabled={prodSaving}
//                   style={{ fontSize: 11, fontWeight: 700, padding: "4px 9px", borderRadius: 6, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", cursor: "pointer" }}
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   onClick={saveProducts}
//                   disabled={prodSaving}
//                   style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 6, border: "none", background: "#6366f1", color: "#fff", cursor: "pointer", opacity: prodSaving ? 0.6 : 1 }}
//                 >
//                   {prodSaving ? "Saving…" : "Save"}
//                 </button>
//               </div>
//             )}
//           </div>

//           {prodNotice && (
//             <div role="alert" style={{ fontSize: 12, color: "#dc2626", background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "7px 10px", marginBottom: 8 }}>
//               {prodNotice}
//             </div>
//           )}
//           {!prodEditing ? (
//             (org.products || []).length === 0 ? (
//               <div style={{ fontSize: 12, color: "#94a3b8" }}>No products assigned yet.</div>
//             ) : (
//               (org.products || []).map((p) => (
//                 <div key={p.product} style={{ padding: "7px 0", borderBottom: `1px solid ${divClr}` }}>
//                   <div style={{ fontSize: 12, fontWeight: 700, color: txtMain }}>{productLabel(p.product)}</div>
//                   {(p.roles || []).length > 0 && (
//                     <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
//                       {p.roles.map((r) => (
//                         <span key={r} style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: "#6366f115", color: "#6366f1", border: "1px solid #6366f130" }}>
//                           {roleLabel(p.product, r)}
//                         </span>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               ))
//             )
//           ) : (
//             CATALOGUE.map((p) => {
//               const sel = !!prodDraft[p.key];
//               return (
//                 <div key={p.key} style={{ padding: "7px 0", borderBottom: `1px solid ${divClr}` }}>
//                   <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, color: txtMain }}>
//                     <input type="checkbox" checked={sel} onChange={() => toggleProdDraft(p.key)} />
//                     {p.label}
//                   </label>
//                   {sel && p.roles.length > 0 && (
//                     <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6, paddingLeft: 22 }}>
//                       {p.roles.map((r) => {
//                         const on = (prodDraft[p.key] || []).includes(r.key);
//                         return (
//                           <button
//                             key={r.key}
//                             type="button"
//                             onClick={() => toggleProdRole(p.key, r.key)}
//                             style={{ fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 999, border: `1px solid ${on ? "#6366f1" : "#e2e8f0"}`, background: on ? "#6366f115" : "transparent", color: on ? "#6366f1" : "#94a3b8", cursor: "pointer" }}
//                           >
//                             {r.label}
//                           </button>
//                         );
//                       })}
//                     </div>
//                   )}
//                 </div>
//               );
//             })
//           )}
//         </div>

//         {/* Members with real capacity */}
//         <div
//           style={{
//             background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
//             border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
//             borderRadius: 10,
//             padding: "12px 14px",
//           }}
//         >
//           <div
//             style={{
//               fontSize: 11,
//               fontWeight: 700,
//               color: txtMain,
//               textTransform: "uppercase",
//               letterSpacing: "0.07em",
//               marginBottom: 10,
//             }}
//           >
//             Members
//           </div>

//           {/* Trainers row */}
//           <div
//             style={{ padding: "6px 0", borderBottom: `1px solid ${divClr}` }}
//           >
//             <div
//               style={{
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 marginBottom: 4,
//               }}
//             >
//               <span style={{ fontSize: 12, color: txtSub }}>Trainers</span>
//               <span
//                 style={{
//                   fontSize: 13,
//                   fontWeight: 700,
//                   color:
//                     capacity?.maxTrainers != null &&
//                     (capacity?.currentTrainers || 0) >= capacity.maxTrainers
//                       ? "#ef4444"
//                       : "#8b5cf6",
//                 }}
//               >
//                 {capacity
//                   ? `${capacity.currentTrainers ?? 0} / ${capacity.maxTrainers ?? "∞"}`
//                   : "—"}
//               </span>
//             </div>
//             {capacity?.maxTrainers != null && (
//               <div
//                 style={{
//                   height: 4,
//                   borderRadius: 2,
//                   background: "#e2e8f0",
//                   overflow: "hidden",
//                 }}
//               >
//                 <div
//                   style={{
//                     height: "100%",
//                     width: `${Math.min(100, ((capacity.currentTrainers || 0) / capacity.maxTrainers) * 100)}%`,
//                     background:
//                       (capacity.currentTrainers || 0) >= capacity.maxTrainers
//                         ? "#ef4444"
//                         : "#8b5cf6",
//                     borderRadius: 2,
//                     transition: "width 0.4s ease",
//                   }}
//                 />
//               </div>
//             )}
//           </div>

//           {/* Students row */}
//           <div
//             style={{ padding: "6px 0", borderBottom: `1px solid ${divClr}` }}
//           >
//             <div
//               style={{
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 marginBottom: 4,
//               }}
//             >
//               <span style={{ fontSize: 12, color: txtSub }}>Students</span>
//               <span
//                 style={{
//                   fontSize: 13,
//                   fontWeight: 700,
//                   color:
//                     capacity?.maxStudents != null &&
//                     (capacity?.currentStudents || 0) >= capacity.maxStudents
//                       ? "#ef4444"
//                       : "#14b8a6",
//                 }}
//               >
//                 {capacity
//                   ? `${capacity.currentStudents ?? 0} / ${capacity.maxStudents ?? "∞"}`
//                   : "—"}
//               </span>
//             </div>
//             {capacity?.maxStudents != null && (
//               <div
//                 style={{
//                   height: 4,
//                   borderRadius: 2,
//                   background: "#e2e8f0",
//                   overflow: "hidden",
//                 }}
//               >
//                 <div
//                   style={{
//                     height: "100%",
//                     width: `${Math.min(100, ((capacity.currentStudents || 0) / capacity.maxStudents) * 100)}%`,
//                     background:
//                       (capacity.currentStudents || 0) >= capacity.maxStudents
//                         ? "#ef4444"
//                         : "#14b8a6",
//                     borderRadius: 2,
//                     transition: "width 0.4s ease",
//                   }}
//                 />
//               </div>
//             )}
//           </div>

//           <div style={{ padding: "6px 0" }}>
//             <div
//               style={{
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//               }}
//             >
//               <span style={{ fontSize: 12, color: txtSub }}>Batches</span>
//               <span style={{ fontSize: 13, fontWeight: 700, color: "#3b82f6" }}>
//                 coming soon
//               </span>
//             </div>
//           </div>
//         </div>
//         {/* ── Admin Onboarding Responses ── */}
//         {onboardingData &&
//           onboardingData.onboardingAnswers &&
//           Object.keys(onboardingData.onboardingAnswers).length > 0 && (
//             <div
//               style={{
//                 background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
//                 border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
//                 borderRadius: 10,
//                 padding: "12px 14px",
//               }}
//             >
//               <div
//                 style={{
//                   fontSize: 11,
//                   fontWeight: 700,
//                   color: txtMain,
//                   textTransform: "uppercase",
//                   letterSpacing: "0.07em",
//                   marginBottom: 10,
//                 }}
//               >
//                 Admin Onboarding Responses
//               </div>
//               {Object.entries(onboardingData.onboardingAnswers)
//                 .sort(([a], [b]) => a.localeCompare(b))
//                 .map(([stepKey, selections]) => {
//                   const stepLabels = {
//                     role: "Selected Role",
//                     interest: "Area of Interest",
//                   };
//                   return (
//                     <div
//                       key={stepKey}
//                       style={{
//                         padding: "7px 0",
//                         borderBottom: `1px solid ${divClr}`,
//                       }}
//                     >
//                       <div
//                         style={{
//                           fontSize: 9.5,
//                           fontWeight: 700,
//                           color: txtSub,
//                           textTransform: "uppercase",
//                           letterSpacing: "0.07em",
//                           marginBottom: 5,
//                         }}
//                       >
//                         {stepLabels[stepKey] || stepKey}
//                       </div>
//                       <div
//                         style={{ display: "flex", flexWrap: "wrap", gap: 4 }}
//                       >
//                         {(Array.isArray(selections) ? selections : []).map(
//                           (sel, i) => (
//                             <span
//                               key={i}
//                               style={{
//                                 fontSize: 10,
//                                 fontWeight: 600,
//                                 padding: "3px 8px",
//                                 borderRadius: 20,
//                                 background: "#6366f115",
//                                 color: "#6366f1",
//                                 border: "1px solid #6366f130",
//                               }}
//                             >
//                               {sel}
//                             </span>
//                           ),
//                         )}
//                       </div>
//                     </div>
//                   );
//                 })}
//             </div>
//           )}

//         {/* Actions */}
//         <div
//           style={{
//             display: "flex",
//             flexDirection: "column",
//             gap: 8,
//             marginTop: "auto",
//           }}
//         >
//           <button
//             onClick={onToggleExpand}
//             style={{
//               width: "100%",
//               padding: "10px 0",
//               borderRadius: 8,
//               fontSize: 13,
//               fontWeight: 700,
//               background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
//               color: "#fff",
//               border: "none",
//               cursor: "pointer",
//               display: "flex",
//               alignItems: "center",
//               justifyContent: "center",
//               gap: 6,
//             }}
//           >
//             <Maximize2 size={14} />
//             View Full Details
//           </button>
//           {rules.showRestore && (
//             <button
//               onClick={() => onRestoreClick(org)}
//               disabled={busy}
//               style={{
//                 width: "100%",
//                 padding: "9px 0",
//                 borderRadius: 8,
//                 fontSize: 12,
//                 fontWeight: 700,
//                 cursor: busy ? "not-allowed" : "pointer",
//                 opacity: busy ? 0.6 : 1,
//                 border: "none",
//                 background: "#dcfce7",
//                 color: "#16a34a",
//               }}
//             >
//               {RESTORE_BUTTON}
//             </button>
//           )}
//           {rules.showPurge && (
//             <PurgeButton
//               fullWidth
//               orgName={org.name}
//               disabled={busy}
//               onClick={() => onPurgeClick(org)}
//             />
//           )}
//           {(rules.showStatusToggle || rules.showClose) && (
//             <div style={{ display: "flex", gap: 8 }}>
//               {rules.showStatusToggle && (
//                 <button
//                   onClick={() => onStatusToggle(org)}
//                   disabled={busy}
//                   style={{
//                     flex: 1,
//                     padding: "8px 0",
//                     borderRadius: 8,
//                     fontSize: 12,
//                     fontWeight: 700,
//                     cursor: busy ? "not-allowed" : "pointer",
//                     opacity: busy ? 0.6 : 1,
//                     border: "none",
//                     background: org.status === "active" ? "#fee2e2" : "#dcfce7",
//                     color: org.status === "active" ? "#dc2626" : "#16a34a",
//                   }}
//                 >
//                   {org.status === "active" ? "Deactivate" : "Activate"}
//                 </button>
//               )}
//               {rules.showClose && (
//                 <button
//                   onClick={() => onDeleteClick(org)}
//                   disabled={busy}
//                   style={{
//                     flex: 1,
//                     padding: "8px 0",
//                     borderRadius: 8,
//                     fontSize: 12,
//                     fontWeight: 700,
//                     cursor: busy ? "not-allowed" : "pointer",
//                     opacity: busy ? 0.6 : 1,
//                     border: "none",
//                     background: "#fee2e2",
//                     color: "#dc2626",
//                   }}
//                 >
//                   {CLOSE_BUTTON}
//                 </button>
//               )}
//             </div>
//           )}
//         </div>
//           </>
//         )}
//       </div>
//     </aside>
//   );
// };

// // ─────────────────────────────────────────────
// // ORG ROW
// // ─────────────────────────────────────────────
// const OrgRow = ({
//   org,
//   dark,
//   txtMain,
//   txtSub,
//   border,
//   selected,
//   busy,
//   onRowClick,
//   onStatusToggle,
//   onDeleteClick,
//   onRestoreClick,
//   onPurgeClick,
// }) => {
//   const [hov, setHov] = useState(false);
//   const statusCfg = statusBadgeFor(org);
//   const rules = orgActionRules(org);
//   const planCfg = PLAN_CONFIG[(org.plan || "trial").toLowerCase()] || {
//     label: org.plan || "-",
//     bg: "#f1f5f9",
//     color: "#64748b",
//   };
//   const iconBtn = {
//     width: 28,
//     height: 28,
//     borderRadius: 6,
//     border: "none",
//     cursor: busy ? "not-allowed" : "pointer",
//     opacity: busy ? 0.6 : 1,
//     display: "flex",
//     alignItems: "center",
//     justifyContent: "center",
//     flexShrink: 0,
//   };

//   return (
//     <div
//       onClick={onRowClick}
//       onMouseEnter={() => setHov(true)}
//       onMouseLeave={() => setHov(false)}
//       style={{
//         display: "grid",
//         gridTemplateColumns: GRID_COLS,
//         padding: "13px 18px",
//         cursor: "pointer",
//         background: selected
//           ? "rgba(99,102,241,0.08)"
//           : hov
//             ? dark
//               ? "rgba(255,255,255,0.04)"
//               : "#f8fafc"
//             : "transparent",
//         boxShadow: selected ? "inset 3px 0 0 #6366f1" : "none",
//         transition: "background 0.15s",
//         borderBottom: `1px solid ${border}`,
//         alignItems: "center",
//       }}
//     >
//       {/* Name + email */}
//       <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
//         <OrgAvatar name={org.name} size={34} />
//         <div style={{ minWidth: 0 }}>
//           <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
//             {org.name}
//           </div>
//           <div style={{ fontSize: 11, color: txtSub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{org.email}</div>
//         </div>
//       </div>

//       {/* Status */}
//       <div>
//         <Badge cfg={statusCfg} />
//         {rules.showRestore && purgeCountdownText(org) && (
//           <div style={{ fontSize: 10, color: txtSub, marginTop: 3, lineHeight: 1.3 }}>
//             {purgeCountdownText(org)}
//           </div>
//         )}
//         {purgedText(org) && (
//           <div style={{ fontSize: 10, color: txtSub, marginTop: 3, lineHeight: 1.3 }}>
//             {purgedText(org)}
//           </div>
//         )}
//       </div>

//       {/* Plan */}
//       <div>
//         <Badge cfg={planCfg} />
//       </div>

//       {/* Owner */}
//       <div style={{ minWidth: 0 }}>
//         <div style={{ fontSize: 12, fontWeight: 600, color: txtMain, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
//           {org.managerName}
//         </div>
//         <div
//           style={{
//             fontSize: 11,
//             color: txtSub,
//             overflow: "hidden",
//             textOverflow: "ellipsis",
//             whiteSpace: "nowrap",
//             maxWidth: 160,
//           }}
//         >
//           {org.managerEmail}
//         </div>
//       </div>

//       {/* Actions */}
//       <div
//         style={{ display: "flex", gap: 6, alignItems: "center" }}
//         onClick={(e) => e.stopPropagation()}
//       >
//         <button
//           onClick={onRowClick}
//           title="View details"
//           aria-label={`View details of ${org.name}`}
//           style={{
//             height: 28,
//             padding: "0 10px",
//             borderRadius: 6,
//             border: "1px solid #6366f140",
//             background: "#6366f10d",
//             color: "#6366f1",
//             fontSize: 11,
//             fontWeight: 600,
//             cursor: "pointer",
//             display: "inline-flex",
//             alignItems: "center",
//             gap: 5,
//             whiteSpace: "nowrap",
//             flexShrink: 0,
//           }}
//         >
//           <Eye size={13} />
//           View details
//         </button>
//         {rules.showStatusToggle && (
//           <button
//             onClick={() => onStatusToggle(org)}
//             disabled={busy}
//             title={org.status === "active" ? "Deactivate" : "Activate"}
//             aria-label={org.status === "active" ? `Deactivate ${org.name}` : `Activate ${org.name}`}
//             style={{
//               ...iconBtn,
//               background: org.status === "active" ? "#dcfce7" : "#fee2e2",
//               color: org.status === "active" ? "#16a34a" : "#dc2626",
//             }}
//           >
//             <svg
//               width={12}
//               height={12}
//               viewBox="0 0 24 24"
//               fill="none"
//               stroke="currentColor"
//               strokeWidth={2.5}
//             >
//               {org.status === "active" ? (
//                 <path d="M18.36 6.64A9 9 0 0 1 20.77 15M6.16 6.16a9 9 0 1 0 12.68 12.68M2 2l20 20" />
//               ) : (
//                 <path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10" />
//               )}
//             </svg>
//           </button>
//         )}
//         {rules.showRestore && (
//           <button
//             onClick={() => onRestoreClick(org)}
//             disabled={busy}
//             title={RESTORE_BUTTON}
//             aria-label={`${RESTORE_BUTTON}: ${org.name}`}
//             style={{
//               height: 28,
//               padding: "0 10px",
//               borderRadius: 6,
//               border: "1px solid #16a34a40",
//               background: "#dcfce7",
//               color: "#16a34a",
//               fontSize: 11,
//               fontWeight: 600,
//               cursor: busy ? "not-allowed" : "pointer",
//               opacity: busy ? 0.6 : 1,
//               display: "inline-flex",
//               alignItems: "center",
//               gap: 5,
//               whiteSpace: "nowrap",
//               flexShrink: 0,
//             }}
//           >
//             <RotateCcw size={13} />
//             Restore
//           </button>
//         )}
//         {rules.showPurge && (
//           <PurgeButton
//             compact
//             orgName={org.name}
//             disabled={busy}
//             onClick={() => onPurgeClick(org)}
//           />
//         )}
//         {rules.showClose && (
//           <button
//             onClick={() => onDeleteClick(org)}
//             disabled={busy}
//             title={CLOSE_BUTTON}
//             aria-label={`${CLOSE_BUTTON}: ${org.name}`}
//             style={{ ...iconBtn, background: "#fee2e2", color: "#dc2626" }}
//           >
//             <Archive size={13} />
//           </button>
//         )}
//       </div>
//     </div>
//   );
// };

// // ─────────────────────────────────────────────
// // MAIN PAGE
// // ─────────────────────────────────────────────
// const OrganizationPage = () => {
//   const navigate = useNavigate();
//   const { dark } = useTheme();

//   const [organizations, setOrganizations] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [apiError, setApiError] = useState(null);

//   const [search, setSearch] = useState("");
//   const [statusFilter, setStatusFilter] = useState("all");
//   const [planFilter, setPlanFilter] = useState("all");

//   const [selectedOrg, setSelectedOrg] = useState(null);
//   const [detailsExpanded, setDetailsExpanded] = useState(false);
//   useEffect(() => {
//     if (!selectedOrg) setDetailsExpanded(false);
//   }, [selectedOrg]);
//   const [confirmDelete, setConfirmDelete] = useState(null);
//   const [actionLoading, setActionLoading] = useState(false);
//   const [closeError, setCloseError] = useState("");
//   const [closeNotice, setCloseNotice] = useState(""); // success text after Close (org is in Trash)
//   const [confirmMode, setConfirmMode] = useState("close"); // "close" | "restore"
//   const [purgeTarget, setPurgeTarget] = useState(null); // org shown in the Delete permanently dialog

//   // Re-read the list from the server (no spinner, keeps the current list on failure).
//   // Returns the fresh rows, or null if the refresh failed.
//   const refreshOrganizations = async () => {
//     try {
//       const data = await authService.getAllOrganizations();
//       const real = (data || []).map(mapOrg);
//       setOrganizations(real);
//       setSelectedOrg((cur) => (cur ? real.find((o) => o.id === cur.id) || null : cur));
//       return real;
//     } catch (err) {
//       console.error("Failed to refresh organizations:", err);
//       alert("The change was saved, but the list could not be refreshed. Please reload the page.");
//       return null;
//     }
//   };

//   // ── Fetch orgs from backend ──
//   useEffect(() => {
//     setLoading(true);
//     authService
//       .getAllOrganizations()
//             .then((data) => {
//         const real = (data || []).map(mapOrg);
//         setOrganizations(real.length > 0 ? real : DEMO_ORGS);
//         setLoading(false);
//       })
//       .catch((err) => {
//         console.error("Failed to load organizations:", err);
//         setOrganizations(DEMO_ORGS); // fallback so UI can be demoed
//         setLoading(false);
//       });
//   }, []);

//   // ── Filter ──
//   const filtered = useMemo(() => {
//     return organizations.filter((o) => {
//       const q = search.trim().toLowerCase();
//       const matchSearch =
//         !q ||
//         o.name?.toLowerCase().includes(q) ||
//         o.email?.toLowerCase().includes(q) ||
//         o.managerName?.toLowerCase().includes(q) ||
//         o.managerEmail?.toLowerCase().includes(q);
//       const matchStatus = statusFilter === "all" || o.status === statusFilter;
//       const matchPlan = planFilter === "all" || o.plan === planFilter;
//       return matchSearch && matchStatus && matchPlan;
//     });
//   }, [organizations, search, statusFilter, planFilter]);

//   // ── Status toggle ──
//   const handleStatusToggle = async (org) => {
//     if (actionLoading) return;
//         const next = org.status === "active" ? "inactive" : "active";
//     if (org.isDemo) {
//       setOrganizations((prev) =>
//         prev.map((o) => (o.id === org.id ? { ...o, status: next } : o)),
//       );
//       if (selectedOrg?.id === org.id)
//         setSelectedOrg((v) => (v ? { ...v, status: next } : v));
//       return;
//     }
//     setActionLoading(true);
//     try {
//       await authService.updateOrganizationStatus(org.id, next);
//       setOrganizations((prev) =>
//         prev.map((o) => (o.id === org.id ? { ...o, status: next } : o)),
//       );
//       if (selectedOrg?.id === org.id)
//         setSelectedOrg((v) => (v ? { ...v, status: next } : v));
//     } catch (err) {
//       console.error("Status update failed:", err);
//       alert("Failed to update status. Please try again.");
//     } finally {
//       setActionLoading(false);
//     }
//   };

//   // ── Close (backend DELETE now closes the organization) ──
//   const askClose = (org) => {
//     setCloseError("");
//     setConfirmMode("close");
//     setConfirmDelete(org);
//   };
//   const askRestore = (org) => {
//     setCloseError("");
//     setConfirmMode("restore");
//     setConfirmDelete(org);
//   };
//   const askPurge = (org) => {
//     if (org?.isDemo) return; // demo rows have no server data
//     setPurgeTarget(org);
//   };
//   // Purge worked: close the dialog, read the list again from the server, show the green notice
//   const handlePurged = async (name) => {
//     setPurgeTarget(null);
//     await refreshOrganizations();
//     setCloseNotice(purgeSuccessText(name));
//     setTimeout(() => setCloseNotice(""), 6000);
//   };
//   const cancelClose = () => {
//     if (actionLoading) return;
//     setConfirmDelete(null);
//     setCloseError("");
//   };
//   useEffect(() => {
//     if (!confirmDelete) return;
//     const onKey = (e) => {
//       if (e.key === "Escape" && !actionLoading) {
//         setConfirmDelete(null);
//         setCloseError("");
//       }
//     };
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, [confirmDelete, actionLoading]);

//   const confirmDeleteOrg = async () => {
//     if (!confirmDelete || actionLoading) return;
//     if (confirmDelete.isDemo) {
//       setOrganizations((prev) => prev.filter((o) => o.id !== confirmDelete.id));
//       if (selectedOrg?.id === confirmDelete.id) setSelectedOrg(null);
//       setConfirmDelete(null);
//       return;
//     }
//     setActionLoading(true);
//     setCloseError("");
//     const restoring = confirmMode === "restore";
//     try {
//       if (restoring) await authService.restoreOrganization(confirmDelete.id);
//       else await authService.deleteOrganizationById(confirmDelete.id);
//       // Close/restore worked: read the list again from the server (row stays, as Closed or Active)
//       await refreshOrganizations();
//       if (!restoring) {
//         setCloseNotice(closeSuccessText(confirmDelete.name));
//         setTimeout(() => setCloseNotice(""), 6000);
//       }
//       setConfirmDelete(null);
//     } catch (err) {
//       console.error(restoring ? "Restore failed:" : "Close failed:", err);
//       setCloseError(closeRestoreErrorMessage(err, restoring ? "restore" : "close"));
//     } finally {
//       setActionLoading(false);
//     }
//   };

//   // ── Colors ──
//   const bg = "transparent";
//   const cardBg = dark ? "rgba(255,255,255,0.03)" : "#ffffff";
//   const txtMain = dark ? "#e5e7eb" : "#1e293b";
//   const txtSub = dark ? "#94a3b8" : "#64748b";
//   const border = dark ? "rgba(255,255,255,0.08)" : "#eef0f3";
//   const inputBg = dark ? "rgba(255,255,255,0.05)" : "#f8fafc";
//   const heroBg = dark
//     ? "linear-gradient(120deg, rgba(139,92,246,0.14) 0%, rgba(56,189,248,0.08) 100%)"
//     : "linear-gradient(120deg, #f5f3ff 0%, #f0f9ff 100%)";
//   const heroBdr = dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #ece9fb";

//   const activeCount = organizations.filter((o) => o.status === "active").length;

//   // ── Loading ──
//   if (loading)
//     return (
//       <div
//         style={{
//           display: "flex",
//           flexDirection: "column",
//           alignItems: "center",
//           justifyContent: "center",
//           height: "60vh",
//           gap: 12,
//           fontFamily: "Inter,sans-serif",
//         }}
//       >
//         <div
//           style={{
//             width: 32,
//             height: 32,
//             border: "3px solid #e2e8f0",
//             borderTop: "3px solid #6366f1",
//             borderRadius: "50%",
//             animation: "spin 0.7s linear infinite",
//           }}
//         />
//         <span style={{ fontSize: 13, color: "#94a3b8" }}>
//           Loading organizations…
//         </span>
//         <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
//       </div>
//     );

//   // ── Error ──
//   if (apiError)
//     return (
//       <div
//         style={{
//           display: "flex",
//           flexDirection: "column",
//           alignItems: "center",
//           justifyContent: "center",
//           height: "60vh",
//           gap: 12,
//           fontFamily: "Inter,sans-serif",
//         }}
//       >
//         <AlertTriangle size={32} color="#f59e0b" strokeWidth={1.75} />
//         <span style={{ fontSize: 14, color: "#374151", fontWeight: 600 }}>
//           {apiError}
//         </span>
//         <button
//           onClick={() => window.location.reload()}
//           style={{
//             padding: "8px 18px",
//             borderRadius: 8,
//             border: "none",
//             background: "#6366f1",
//             color: "#fff",
//             fontSize: 12,
//             fontWeight: 700,
//             cursor: "pointer",
//           }}
//         >
//           Retry
//         </button>
//       </div>
//     );

//   return (
//     <div
//       className="org-ui"
//       style={{
//         background: bg,
//         width: "100%",
//         maxWidth: 1600,
//         margin: "0 auto",
//         fontFamily: ORG_FONT,
//         minHeight: "100vh",
//       }}
//     >
//       <style>{`@keyframes spin { to { transform:rotate(360deg); } } * { box-sizing:border-box; } ${orgUiCss(dark)}
//         .org-split { display:flex; gap:16px; align-items:flex-start; width:100%; }
//         .org-list { flex:1 1 0; min-width:0; }
//         .org-split.is-expanded .org-list { display:none; }
//         .org-tbl { overflow-x:auto !important; }
//         .org-tbl > * { min-width:780px; }
//         @media (max-width: 1023px) { .org-split { display:block; } .org-split.is-expanded .org-list { display:block; } }
//       `}</style>

//       {/* ── Header ── */}
//       <div
//         style={{
//           display: "flex",
//           justifyContent: "space-between",
//           alignItems: "center",
//           gap: 12,
//           flexWrap: "wrap",
//           padding: "16px 20px",
//           borderRadius: 14,
//           background: heroBg,
//           border: heroBdr,
//           marginBottom: 16,
//         }}
//       >
//         <div>
//           <h1
//             style={{
//               fontSize: 22,
//               fontWeight: 400,
//               color: txtMain,
//               margin: 0,
//               lineHeight: 1.25,
//             }}
//           >
//             Organizations
//           </h1>
//           <p style={{ fontSize: 12, color: txtSub, margin: "4px 0 0" }}>
//             {organizations.length} total · {activeCount} active
//           </p>
//         </div>
//         <button
//           onClick={() => navigate("/superadmin/organizations/new")}
//           style={{
//             padding: "9px 18px",
//             borderRadius: 8,
//             fontSize: 13,
//             fontWeight: 700,
//             background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
//             color: "#fff",
//             border: "none",
//             cursor: "pointer",
//             display: "flex",
//             alignItems: "center",
//             gap: 6,
//             boxShadow: "0 2px 10px rgba(99,102,241,0.35)",
//           }}
//         >
//           <Plus size={15} />
//           New Organization
//         </button>
//       </div>

//             {organizations.some((o) => o.isDemo) && (
//         <div
//           style={{
//             marginBottom: 16, padding: "9px 14px", borderRadius: 10, fontSize: 12,
//             fontWeight: 600, background: "#fef9c3", color: "#a16207",
//             border: "1px solid #fde68a",
//           }}
//         >
//           Demo data: no real organizations were returned by the API.
//         </div>
//       )}

//       <div className={"org-split" + (selectedOrg && detailsExpanded ? " is-expanded" : "")}>
//       <div className="org-list">
//       {/* ── Stat cards ── */}
//       <div
//         style={{
//           display: "grid",
//           gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
//           gap: 12,
//           marginBottom: 16,
//         }}
//       >
//         {[
//           {
//             label: "Total",
//             val: organizations.length,
//             color: "#6366f1",
//             icon: "M3 21h18M5 21V7l7-4 7 4v14M9 9h1M9 13h1M14 9h1M14 13h1",
//           },
//           {
//             label: "Active",
//             val: organizations.filter((o) => o.status === "active").length,
//             color: "#16a34a",
//             icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
//           },
//           {
//             label: "Trial",
//             val: organizations.filter((o) => o.plan === "trial").length,
//             color: "#ca8a04",
//             icon: "M12 6v6l4 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
//           },
//           {
//             label: "Inactive",
//             val: organizations.filter((o) => o.status === "inactive").length,
//             color: "#dc2626",
//             icon: "M4.93 4.93l14.14 14.14M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
//           },
//         ].map(({ label, val, color, icon }) => (
//           <div
//             key={label}
//             style={{
//               display: "flex",
//               alignItems: "center",
//               gap: 12,
//               background: cardBg,
//               border: `1px solid ${border}`,
//               borderRadius: 12,
//               padding: "12px 14px",
//             }}
//           >
//             <div
//               style={{
//                 width: 38,
//                 height: 38,
//                 borderRadius: 10,
//                 flexShrink: 0,
//                 display: "flex",
//                 alignItems: "center",
//                 justifyContent: "center",
//                 background: color + "1a",
//                 color,
//               }}
//             >
//               <svg
//                 width={18}
//                 height={18}
//                 viewBox="0 0 24 24"
//                 fill="none"
//                 stroke="currentColor"
//                 strokeWidth={1.6}
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//               >
//                 <path d={icon} />
//               </svg>
//             </div>
//             <div style={{ minWidth: 0 }}>
//               <div
//                 style={{
//                   fontSize: 18,
//                   fontWeight: 500,
//                   lineHeight: 1.2,
//                   color: txtMain,
//                 }}
//               >
//                 {Number(val).toLocaleString()}
//               </div>
//               <div style={{ fontSize: 12, color: txtSub, marginTop: 1 }}>
//                 {label}
//               </div>
//             </div>
//           </div>
//         ))}
//       </div>

//       {/* ── Filters ── */}
//       <div
//         style={{
//           display: "flex",
//           gap: 10,
//           marginBottom: 18,
//           flexWrap: "wrap",
//         }}
//       >
//         <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
//           <svg
//             width={14}
//             height={14}
//             viewBox="0 0 24 24"
//             fill="none"
//             stroke={txtSub}
//             strokeWidth={2}
//             style={{
//               position: "absolute",
//               left: 10,
//               top: "50%",
//               transform: "translateY(-50%)",
//             }}
//           >
//             <circle cx="11" cy="11" r="8" />
//             <path d="M21 21l-4.35-4.35" />
//           </svg>
//           <input
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             placeholder="Search by name, email, owner…"
//             style={{
//               width: "100%",
//               padding: "8px 12px 8px 30px",
//               borderRadius: 8,
//               border: `1px solid ${border}`,
//               background: inputBg,
//               color: txtMain,
//               fontSize: 13,
//               outline: "none",
//               boxSizing: "border-box",
//             }}
//           />
//         </div>
//         {[
//           [
//             statusFilter,
//             setStatusFilter,
//             ["all", "active", "inactive", "deleted"],
//             "All Status",
//           ],
//           [
//             planFilter,
//             setPlanFilter,
//             ["all", "trial", "starter", "growth"],
//             "All Plans",
//           ],
//         ].map(([val, setter, opts, placeholder], i) => (
//           <select
//             key={i}
//             value={val}
//             onChange={(e) => setter(e.target.value)}
//             style={{
//               padding: "8px 12px",
//               borderRadius: 8,
//               border: `1px solid ${border}`,
//               background: inputBg,
//               color: txtMain,
//               fontSize: 13,
//               cursor: "pointer",
//               outline: "none",
//             }}
//           >
//             {opts.map((o) => (
//               <option key={o} value={o}>
//                 {o === "all" ? placeholder : statusLabel(o)}
//               </option>
//             ))}
//           </select>
//         ))}
//         <span
//           style={{
//             fontSize: 11,
//             color: txtSub,
//             alignSelf: "center",
//             marginLeft: "auto",
//           }}
//         >
//           {filtered.length} result{filtered.length !== 1 ? "s" : ""}
//         </span>
//       </div>

//       {/* ── Table ── */}
//       <div
//         style={{
//           background: cardBg,
//           borderRadius: 12,
//           border: `1px solid ${border}`,
//           overflow: "hidden",
//         }}
//         className="org-tbl"
//       >
//         {/* Table header */}
//         <div
//           style={{
//             display: "grid",
//             gridTemplateColumns: GRID_COLS,
//             padding: "10px 18px",
//             background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
//             borderBottom: `1px solid ${border}`,
//           }}
//         >
//           {["Organization", "Status", "Plan", "Owner / Manager", "Actions"].map(
//             (h) => (
//               <div
//                 key={h}
//                 style={{
//                   fontSize: 10,
//                   fontWeight: 700,
//                   color: txtSub,
//                   textTransform: "uppercase",
//                   letterSpacing: "0.06em",
//                 }}
//               >
//                 {h}
//               </div>
//             ),
//           )}
//         </div>

//         {/* Rows */}
//         {filtered.length === 0 ? (
//           <div style={{ padding: "52px 0", textAlign: "center" }}>
//             <div style={{ marginBottom: 10, display: "flex", justifyContent: "center", color: txtSub }}><Building2 size={36} strokeWidth={1.5} /></div>
//             <div style={{ fontSize: 14, fontWeight: 600, color: txtMain }}>
//               No organizations found
//             </div>
//             <div style={{ fontSize: 12, color: txtSub, marginTop: 4 }}>
//               {search
//                 ? "Try a different search term"
//                 : "Create your first organization to get started"}
//             </div>
//           </div>
//         ) : (
//           filtered.map((org) => (
//             <OrgRow
//               key={org.id}
//               org={org}
//               dark={dark}
//               txtMain={txtMain}
//               txtSub={txtSub}
//               border={border}
//               selected={selectedOrg?.id === org.id}
//               busy={actionLoading}
//               onRowClick={() => setSelectedOrg(org)}
//               onStatusToggle={handleStatusToggle}
//               onDeleteClick={askClose}
//               onRestoreClick={askRestore}
//               onPurgeClick={askPurge}
//             />
//           ))
//         )}
//       </div>

//       </div>

//       {/* ── Side Panel (docked inside the page, no overlay/blur) ── */}
//       {selectedOrg && (
//         <OrgDetailsPanel
//           org={selectedOrg}
//           expanded={detailsExpanded}
//           onToggleExpand={() => setDetailsExpanded((v) => !v)}
//           dark={dark}
//           onClose={() => setSelectedOrg(null)}
//           onStatusToggle={handleStatusToggle}
//           busy={actionLoading}
//           onDeleteClick={(org) => {
//             setSelectedOrg(null);
//             askClose(org);
//           }}
//           onRestoreClick={(org) => {
//             setSelectedOrg(null);
//             askRestore(org);
//           }}
//           onPurgeClick={(org) => {
//             setSelectedOrg(null);
//             askPurge(org);
//           }}
//           onOrgChanged={refreshOrganizations}
//         />
//       )}
//       </div>

//       {/* ── Close Confirm ── */}
//       {closeNotice && (
//         <div
//           role="status"
//           style={{
//             position: "fixed",
//             top: 24,
//             right: 24,
//             zIndex: 99999,
//             maxWidth: 360,
//             padding: "12px 16px",
//             borderRadius: 12,
//             background: "#065f46",
//             color: "#fff",
//             fontSize: 13,
//             fontWeight: 600,
//             lineHeight: 1.45,
//             boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
//           }}
//         >
//           {closeNotice}
//         </div>
//       )}
//       {purgeTarget && (
//         <PurgeOrganizationDialog
//           org={purgeTarget}
//           dark={dark}
//           onClose={() => setPurgeTarget(null)}
//           onPurged={handlePurged}
//         />
//       )}
//       {confirmDelete && (
//         <div
//           onClick={cancelClose}
//           style={{
//             position: "fixed",
//             inset: 0,
//             zIndex: 200,
//             background: "rgba(0,0,0,0.5)",
//             display: "flex",
//             alignItems: "center",
//             justifyContent: "center",
//             padding: 16,
//           }}
//         >
//           <div
//             role="dialog"
//             aria-modal="true"
//             aria-labelledby="close-org-title"
//             onClick={(e) => e.stopPropagation()}
//             style={{
//               background: cardBg,
//               borderRadius: 14,
//               padding: "28px 32px",
//               width: "100%",
//               maxWidth: 400,
//               border: `1px solid ${border}`,
//             }}
//           >
//             <div style={{ textAlign: "center", marginBottom: 16 }}>
//               <div
//                 style={{
//                   width: 48,
//                   height: 48,
//                   borderRadius: "50%",
//                   background: confirmMode === "restore" ? "#dcfce7" : "#fee2e2",
//                   color: confirmMode === "restore" ? "#16a34a" : "#dc2626",
//                   display: "flex",
//                   alignItems: "center",
//                   justifyContent: "center",
//                   margin: "0 auto 12px",
//                 }}
//               >
//                 {confirmMode === "restore" ? <RotateCcw size={22} /> : <Archive size={22} />}
//               </div>
//               <div
//                 id="close-org-title"
//                 style={{ fontSize: 16, fontWeight: 800, color: txtMain, marginBottom: 6 }}
//               >
//                 {confirmMode === "restore" ? RESTORE_TITLE : CLOSE_TITLE}
//               </div>
//               <div style={{ fontSize: 13, color: txtSub, lineHeight: 1.5 }}>
//                 {confirmMode === "restore"
//                   ? restoreConfirmText(confirmDelete.name)
//                   : closeConfirmText(confirmDelete.name)}
//               </div>
//               {closeError && (
//                 <div
//                   role="alert"
//                   style={{
//                     marginTop: 12,
//                     fontSize: 12,
//                     color: "#dc2626",
//                     background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2",
//                     border: "1px solid #fecaca",
//                     borderRadius: 8,
//                     padding: "8px 10px",
//                     textAlign: "left",
//                   }}
//                 >
//                   {closeError}
//                 </div>
//               )}
//             </div>
//             <div style={{ display: "flex", gap: 10 }}>
//               <button
//                 onClick={cancelClose}
//                 disabled={actionLoading}
//                 style={{
//                   flex: 1,
//                   padding: "9px 0",
//                   borderRadius: 8,
//                   fontSize: 13,
//                   fontWeight: 600,
//                   background: inputBg,
//                   color: txtMain,
//                   border: `1px solid ${border}`,
//                   cursor: actionLoading ? "not-allowed" : "pointer",
//                 }}
//               >
//                 Cancel
//               </button>
//               <button
//                 onClick={confirmDeleteOrg}
//                 disabled={actionLoading}
//                 style={{
//                   flex: 1,
//                   padding: "9px 0",
//                   borderRadius: 8,
//                   fontSize: 13,
//                   fontWeight: 700,
//                   background: confirmMode === "restore" ? "#16a34a" : "#ef4444",
//                   color: "#fff",
//                   border: "none",
//                   cursor: actionLoading ? "not-allowed" : "pointer",
//                   opacity: actionLoading ? 0.6 : 1,
//                 }}
//               >
//                 {confirmMode === "restore"
//                   ? actionLoading ? "Restoring…" : RESTORE_BUTTON
//                   : actionLoading ? "Closing…" : CLOSE_BUTTON}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default OrganizationPage;
























"use client";

// export default OrganizationPage;
// OrganizationPage.jsx — connected to real backend API
import { useState, useMemo, useEffect, useRef } from "react";
import {
  X, Plus, Pencil, Save, AlertTriangle, Building2, Eye, Archive, RotateCcw, User, Users, Package,
} from "lucide-react";
import OrganizationDetailsPage from "./OrganizationDetailsPage";
import { useNavigate } from "@/lib/routerCompat";
import authService from "../../services/authService";
import { cleanGst, gstError } from "../../utils/gst";
import userService from "../../services/userService";
import { useTheme } from "../context/ThemeContext";
// Shared closed-organization rules (adjust the path if orgClosed.js lives elsewhere)
import {
  isClosedOrg, closedBadgeFor, statusLabel, orgActionRules,
  purgedText, purgeSuccessText,
  CLOSE_TITLE, CLOSE_BUTTON, closeConfirmText, closeRestoreErrorMessage,
  RESTORE_TITLE, RESTORE_BUTTON, restoreConfirmText, purgeCountdownText,
  closeSuccessText,
} from "./orgClosed";
import PurgeOrganizationDialog, { PurgeButton } from "./PurgeOrganizationDialog";

const ICON_INLINE = { display: "inline-block", verticalAlign: "-2px", marginRight: 4, flexShrink: 0 };

const ORG_FONT =
  "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// Dashboard jaisa look: Inter, weight 400/500, dark-mode safe
const orgUiCss = (dark) => `
  .org-ui { font-family: ${ORG_FONT}; }
  .org-ui button, .org-ui input, .org-ui select, .org-ui textarea { font-family: inherit; }
  .org-ui [style*="font-weight: 800"], .org-ui [style*="font-weight: 700"], .org-ui [style*="font-weight: 600"] { font-weight: 500 !important; }
  .org-ui h1[style] { font-weight: 400 !important; letter-spacing: -0.01em; }
  .org-ui input, .org-ui select, .org-ui textarea { color-scheme: ${dark ? "dark" : "light"}; }
  .org-ui input::placeholder, .org-ui textarea::placeholder { color: ${dark ? "#64748b" : "#94a3b8"}; }
  .org-ui input:-webkit-autofill, .org-ui input:-webkit-autofill:focus {
    -webkit-box-shadow: 0 0 0 100px ${dark ? "#1a1a22" : "#ffffff"} inset !important;
    -webkit-text-fill-color: ${dark ? "#e5e7eb" : "#1e293b"} !important;
  }
  ${dark ? '.org-ui [style*="background: rgb(15, 23, 42)"], .org-ui [style*="background: rgb(17, 24, 39)"] { background: #14141a !important; }' : ""}
`;


// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const STATUS_CONFIG = {
  active: { label: "Active", bg: "#dcfce7", color: "#16a34a", dot: "#16a34a" },
  inactive: {
    label: "Inactive",
    bg: "#fee2e2",
    color: "#dc2626",
    dot: "#dc2626",
  },
  trial: { label: "Trial", bg: "#fef9c3", color: "#ca8a04", dot: "#ca8a04" },
};

// One grid for the table header and every row (keeps columns aligned)
const GRID_COLS = "minmax(0,1.7fr) minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,.8fr) minmax(0,.6fr) minmax(0,1.3fr) minmax(0,1.9fr)";

const LAYOUT_CSS = `
  .org-stat:hover { border-color:#6366f1 !important; }
  .org-stat:focus-visible, .org-back:focus-visible { outline:2px solid #6366f1; outline-offset:2px; }
  .org-stat[aria-pressed="true"] { border-color:#6366f1 !important; box-shadow:0 0 0 1px #6366f1; }
  .org-tbl { container-type:inline-size; }
  .org-row > * { overflow-wrap:anywhere; }
  .org-actions { flex-wrap:wrap; }
  @container (max-width: 920px) {
    .org-thead { display:none !important; }
    .org-row { grid-template-columns:repeat(2,minmax(0,1fr)) !important; gap:12px; }
    .org-actions { grid-column:1 / -1; }
  }
  @container (max-width: 420px) { .org-row { grid-template-columns:minmax(0,1fr) !important; } }
  .org-full { display:flex; flex-direction:column; gap:16px; min-width:0; }
    .org-back { align-self:flex-start; min-height:30px; padding:0 10px; border-radius:8px; border:1px solid #6366f140; background:#6366f10d; color:#6366f1; font-size:12px; cursor:pointer; }
  .org-manage { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; padding:16px; border-radius:14px; }
  .org-manage > div:not(.org-actionbar) { height:420px; overflow-y:auto; }
  .org-owner { cursor:pointer; }
  .org-owner:hover, .org-owner:focus-visible { outline:2px solid #6366f1; outline-offset:-2px; }
  @media (max-width: 900px) { .org-manage { grid-template-columns:minmax(0,1fr); } }
  .org-manage > * { min-width:0; }
  @media (max-width: 640px) {
    .org-ui input, .org-ui select, .org-ui textarea { font-size:16px !important; }
    .org-manage { padding:10px; }
    .org-manage > div:not(.org-actionbar) { height:auto; }
  }
`;

// Badge for any status (closed + unknown values never render an empty cell)
const statusBadgeFor = (org) => {
  if (isClosedOrg(org)) return closedBadgeFor(org);
  const s = String(org?.status || "active").toLowerCase();
  return (
    STATUS_CONFIG[s] || { label: statusLabel(s), bg: "#f1f5f9", color: "#64748b", dot: "#94a3b8" }
  );
};

// Edit-form limits: blank is allowed (backend default), otherwise a whole number >= 1
const LIMIT_FIELDS = [
  { key: "maxStudents", label: "Max Students" },
  { key: "maxTrainers", label: "Max Trainers" },
  { key: "maxDepartments", label: "Max Departments" },
  { key: "maxBranchesPerDept", label: "Max Branches Per Dept" },
  { key: "maxBatchesPerBranch", label: "Max Batches Per Branch" },
];
const limitFieldError = (v) => {
  const t = String(v ?? "").trim();
  if (t === "") return "";
  if (!/^\d+$/.test(t)) return "Enter a whole number";
  if (Number(t) < 1) return "Must be at least 1";
  return "";
};
const toLimit = (v) => {
  const t = String(v ?? "").trim();
  return t === "" ? null : parseInt(t, 10);
};
// Display placeholder "—" (from mapOrg) must never be sent back to the server
const cleanText = (v) => (v == null || v === "—" || String(v).trim() === "" ? null : String(v).trim());

const PLAN_CONFIG = {
  free: { label: "Free", bg: "#f1f5f9", color: "#64748b" },
  trial: { label: "Trial", bg: "#fef9c3", color: "#ca8a04" },
  starter: { label: "Starter", bg: "#ccfbf1", color: "#0d9488" },
  growth: { label: "Growth", bg: "#ede9fe", color: "#7c3aed" },
  // legacy names (older rows) — kept only so their badges still render
  pro: { label: "Pro", bg: "#ede9fe", color: "#7c3aed" },
  enterprise: { label: "Enterprise", bg: "#dbeafe", color: "#1d4ed8" },
};

// Product catalogue (keep same as NewOrganizationPage)
const CATALOGUE = [
  { key: "lms", label: "LMS", roles: [
    { key: "student", label: "Student" },
    { key: "trainer", label: "Trainer" },
    { key: "business_partnership", label: "Business & Partnership" },
  ] },
  { key: "workshop", label: "ILM ORA Workshop", roles: [] },
  { key: "workspace", label: "ILM ORA Workspace", roles: [] },
  { key: "calendry", label: "ILM ORA Calendry", roles: [] },
  { key: "sis", label: "SIS", roles: [] },
  { key: "educate_tech", label: "Educate Tech", roles: [] },
];
const productLabel = (k) => CATALOGUE.find((p) => p.key === k)?.label || k;
const roleLabel = (pk, rk) =>
  CATALOGUE.find((p) => p.key === pk)?.roles.find((r) => r.key === rk)?.label || rk;

// Demo rows: shown ONLY when the real API returns nothing or fails
const DEMO_ORGS = [
  {
    id: "demo-1", isDemo: true, name: "Texora AI", email: "contact@texora.ai",
    city: "New Delhi", phone: "—", plan: "growth", status: "active",
    managerName: "Priya Sharma", managerEmail: "priya@texora.ai", ownerId: null,
    products: [
      { product: "lms", roles: ["student", "trainer"] },
      { product: "workspace", roles: [] },
    ],
    createdAt: "2026-10-01T10:00:00Z", updatedAt: null,
  },
  {
    id: "demo-2", isDemo: true, name: "Corporate Educate Tech", email: "info@cet.com",
    city: "Mumbai", phone: "—", plan: "starter", status: "active",
    managerName: "Rahul Verma", managerEmail: "rahul@cet.com", ownerId: null,
    products: [
      { product: "sis", roles: [] },
      { product: "educate_tech", roles: [] },
    ],
    createdAt: "2026-10-15T10:00:00Z", updatedAt: null,
  },
  {
    id: "demo-3", isDemo: true, name: "Demo Academy", email: "hello@demo.edu",
    city: "Pune", phone: "—", plan: "trial", status: "inactive",
    managerName: "Anita Rao", managerEmail: "anita@demo.edu", ownerId: null,
    products: [{ product: "lms", roles: ["student"] }],
    createdAt: "2026-11-01T10:00:00Z", updatedAt: null,
  },
];

// Map backend org shape → UI shape
// Read-only display helper: empty -> "-" (a date may arrive as [y, m, d])
const dash = (v) =>
  v == null || v === ""
    ? "-"
    : Array.isArray(v)
      ? v.map((n) => String(n).padStart(2, "0")).join("-")
      : String(v);

function mapOrg(o) {
  return {
    id: o.id,
    name: o.name || "—",
    email: o.email || "—",
    city: o.city || "—",
    phone: o.phone || "—",
    plan: (o.plan || "trial").toLowerCase(),
    status: (o.status || "active").toLowerCase(),
    managerName: o.managerName || "—",
    managerEmail: o.managerEmail || "—",
    // plan expiry and limits: exact OrganizationResponse field names
    planExpiryDate: o.planExpiryDate ?? null,
    maxStudents: o.maxStudents ?? null,
    maxTrainers: o.maxTrainers ?? null,
    maxDepartments: o.maxDepartments ?? null,
    maxBranchesPerDept: o.maxBranchesPerDept ?? null,
    maxBatchesPerBranch: o.maxBatchesPerBranch ?? null,
        ownerId: o.ownerId || null,
    products: Array.isArray(o.products) ? o.products : [],
    createdAt: o.createdAt || null,
    updatedAt: o.updatedAt || null,
    // close/trash info (null when the backend does not send it)
    deletedAt: o.deletedAt ?? null,
    purgeAfter: o.purgeAfter ?? null,
    purgedAt: o.purgedAt ?? null,
    daysLeft: typeof o.daysLeft === "number" ? o.daysLeft : null,
  };
}

// ─────────────────────────────────────────────
// BADGE
// ─────────────────────────────────────────────
const Badge = ({ cfg }) => {
  if (!cfg) return null;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "2px 10px",
        borderRadius: 99,
        fontSize: 11,
        fontWeight: 700,
        background: /^#[0-9a-f]{6}$/i.test(cfg.color) ? cfg.color + "1f" : cfg.bg,
        color: cfg.color,
      }}
    >
      {cfg.dot && (
        <span
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: cfg.dot,
          }}
        />
      )}
      {cfg.label}
    </span>
  );
};

// ─────────────────────────────────────────────
// AVATAR
// ─────────────────────────────────────────────
const AVATAR_COLORS = [
  ["#6366f1", "#818cf8"],
  ["#8b5cf6", "#a78bfa"],
  ["#ec4899", "#f472b6"],
  ["#14b8a6", "#2dd4bf"],
  ["#f59e0b", "#fbbf24"],
  ["#10b981", "#34d399"],
  ["#3b82f6", "#60a5fa"],
  ["#ef4444", "#f87171"],
];
const avatarGrad = (name = "") =>
  AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
const initials = (name = "") =>
  name
    .split(" ")
    .map((w) => w[0] || "")
    .join("")
    .slice(0, 2)
    .toUpperCase() || "??";

const OrgAvatar = ({ name, size = 38 }) => {
  const [a, b] = avatarGrad(name);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: `linear-gradient(135deg,${a},${b})`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        fontSize: size * 0.33,
        fontWeight: 800,
        flexShrink: 0,
      }}
    >
      {initials(name)}
    </div>
  );
};

// ─────────────────────────────────────────────
// SIDE PANEL
// ─────────────────────────────────────────────
const OrgDetailsPanel = ({
  org,
  onClose,
  onStatusToggle,
  onDeleteClick,
  onRestoreClick,
  onPurgeClick,
  onOrgChanged,
  dark,
  busy,
}) => {
  const [capacity, setCapacity] = useState(null);
    const [usersReq, setUsersReq] = useState(0); // owner card -> All Users tab
  const [panel, setPanel] = useState(null);
  const editRef = useRef(null);

  // ── NEW: inline edit state ──
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [prodNotice, setProdNotice] = useState("");

  // const [onboardingData, setOnboardingData] = useState(null);
  // const [resending, setResending] = useState(false);
    const [onboardingData, setOnboardingData] = useState(null);
  const [resending, setResending] = useState(false);

  // ── Products edit ──
  const [prodEditing, setProdEditing] = useState(false);
  const [prodDraft, setProdDraft] = useState({});
  const [prodSaving, setProdSaving] = useState(false);

    useEffect(() => {
    if (!org?.id || org.isDemo) return;
    authService
      .getOrgCapacity(org.id)
      .then(setCapacity)
      .catch(() => {});
  }, [org?.id]);

    useEffect(() => {
    if (!org?.managerEmail || org.isDemo) return;
    authService
      .getAdminOnboardingByEmail(org.managerEmail)
      .then((data) => {
        setOnboardingData(data || null);
      })
      .catch(() => {});
  }, [org?.managerEmail]);

  if (!org) return null;

  // Re-send the set-password email to the organization admin
  const handleResendInvite = async () => {
    if (!org?.managerEmail || org.managerEmail === "—" || resending) return;
    if (org.isDemo) { alert("Demo data: no invite is sent."); return; }
    setResending(true);
    try {
      await authService.adminResendSetPasswordEmailByEmail(org.managerEmail);
      alert(`Invite sent to ${org.managerEmail}`);
    } catch (err) {
      alert(
        err?.response?.status === 400
          ? "This admin has already set a password."
          : "Failed to send the invite. Please try again.",
      );
    } finally {
      setResending(false);
    }
  };

    const startProdEdit = () => {
    const d = {};
    (org.products || []).forEach((p) => {
      d[p.product] = p.roles || [];
    });
    setProdDraft(d);
    setProdNotice("");
    setProdEditing(true);
  };

  const toggleProdDraft = (k) =>
    setProdDraft((prev) => {
      const n = { ...prev };
      if (n[k]) delete n[k];
      else n[k] = [];
      return n;
    });

  const toggleProdRole = (k, r) =>
    setProdDraft((prev) => {
      const cur = prev[k] || [];
      return {
        ...prev,
        [k]: cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r],
      };
    });

  const saveProducts = async () => {
    const keys = Object.keys(prodDraft);
    const invalid = keys.some(
      (k) =>
        (CATALOGUE.find((p) => p.key === k)?.roles || []).length > 0 &&
        prodDraft[k].length === 0,
    );
    if (keys.length === 0 || invalid) {
      setProdNotice("Select at least one product, and at least one role for products with roles.");
      return;
    }
    if (org.isDemo) {
      setProdNotice("Demo data: changes are not saved.");
      return;
    }
    setProdNotice("");
    setProdSaving(true);
    try {
      await authService.updateOrgProducts(
        org.id,
        keys.map((product) => ({ product, roles: prodDraft[product] })),
      );
      setProdEditing(false);
      onClose();
      window.location.reload();
    } catch (e) {
      setProdNotice("Failed to save products. Please try again.");
    } finally {
      setProdSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (saving) return;
    const errs = {};
    LIMIT_FIELDS.forEach(({ key }) => {
      const m = limitFieldError(editForm[key]);
      if (m) errs[key] = m;
    });
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      setNotice("Please fix the highlighted fields.");
      return;
    }
    const gstMessage = gstError(editForm.gstNumber, editForm.plan || "trial");
    if (gstMessage) {
      setNotice(gstMessage);
      return;
    }
    if (org.isDemo) {
      setNotice("Demo data: changes are not saved.");
      return;
    }
    setNotice("");
    setSaving(true);
    let firstDone = false;
    try {
      // Call 1: super admin fields (plan, status, limits)
      await authService.updateOrganization(org.id, {
        name: cleanText(editForm.name),
        email: cleanText(editForm.email),
        city: cleanText(editForm.city),
        phone: cleanText(editForm.phone),
        plan: editForm.plan,
        gstNumber: cleanGst(editForm.gstNumber) || null,
        status: editForm.status,
        managerName: cleanText(editForm.managerName),
        managerEmail: cleanText(editForm.managerEmail),
        maxStudents: toLimit(editForm.maxStudents),
        maxTrainers: toLimit(editForm.maxTrainers),
        maxDepartments: toLimit(editForm.maxDepartments),
        maxBranchesPerDept: toLimit(editForm.maxBranchesPerDept),
        maxBatchesPerBranch: toLimit(editForm.maxBatchesPerBranch),
      });
      firstDone = true;
      // Call 2: admin self-fill profile fields
      await authService.updateAdminOrgProfile(org.id, {
        organizationName: editForm.organizationName,
        domain: editForm.domain,
        contactEmail: editForm.contactEmail,
        location: editForm.location,
        industry: editForm.industry,
        description: editForm.description,
        mobileNumber: editForm.mobileNumber,
      });
      setEditing(false);
      onClose();
      window.location.reload();
    } catch (err) {
      setNotice(
        firstDone
          ? "Plan and limits were saved, but the profile details could not be saved. Please try again."
          : "Failed to save. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

    const panelBg = dark ? "#111117" : "#ffffff";

  const txtMain = dark ? "#e5e7eb" : "#1e293b";
  const txtSub = dark ? "#94a3b8" : "#64748b";
  const divClr = dark ? "rgba(255,255,255,0.06)" : "#eef0f3";

  const Row = ({ label, value, color }) => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "9px 0",
        borderBottom: `1px solid ${divClr}`,
      }}
    >
      <span style={{ fontSize: 12, color: txtSub }}>{label}</span>
      <span
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: color || txtMain,
          maxWidth: 180,
          textAlign: "right",
          wordBreak: "break-all",
        }}
      >
        {value || "—"}
      </span>
    </div>
  );

  const statusCfg = statusBadgeFor(org);
  const rules = orgActionRules(org);
  const planCfg = PLAN_CONFIG[(org.plan || "trial").toLowerCase()] || {
    label: org.plan || "-",
    bg: "#f1f5f9",
    color: "#64748b",
  };

  // shown by the details page itself, so it never appears before the header
  const manage = (
      <div className="org-manage" data-open={panel || undefined} style={{ background: panelBg, border: `1px solid ${divClr}` }}>

        {/* Owner / Manager info */}
        <div
          className="org-owner"
          role="button"
          tabIndex={0}
          title="Show all users"
          onClick={() => setUsersReq((n) => n + 1)}
          onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setUsersReq((n) => n + 1); } }}
          style={{
            background: dark ? "rgba(99,102,241,0.08)" : "#f0f0ff",
            border: `1px solid ${dark ? "rgba(99,102,241,0.25)" : "#c7d2fe"}`,
            borderRadius: 10,
            padding: "12px 14px",
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "#6366f1",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 8,
            }}
          >
            Organization Owner
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {initials(org.managerName)}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>
                {org.managerName}
              </div>
              <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 500 }}>
                {org.managerEmail}
              </div>
            </div>
          </div>
          
        </div>
        {/* ── Organization Details ── */}
        <div
          style={{
            background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
            border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
            borderRadius: 10,
            padding: "12px 14px",
          }}
        >
          {/* Header row with Edit / Save / Cancel */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: txtMain,
                textTransform: "uppercase",
                letterSpacing: "0.07em",
              }}
            >
              Organization Details
            </div>

            {/* ── EDIT / SAVE / CANCEL buttons ── */}
                        {!editing ? (
              <button
                ref={editRef}
                onClick={() => {
                  // setEditForm({
                  //   name: org.name,
                  //   email: org.email,
                  //   city: org.city,
                  //   phone: org.phone,
                  //   plan: org.plan,
                  //   status: org.status,
                  //   managerName: org.managerName,
                  //   managerEmail: org.managerEmail,
                  //   // maxStudents: ownerProfile?.maxStudents ?? "",
                  //   // maxTrainers: ownerProfile?.maxTrainers ?? "",
                  //   maxStudents: capacity?.maxStudents ?? "",
                  //   maxTrainers: capacity?.maxTrainers ?? "",
                  // });
                  setEditForm({
                    // Super admin fields
                    name: org.name,
                    email: org.email,
                    city: org.city,
                    phone: org.phone,
                    plan: org.plan,
                    gstNumber: org.gstNumber ?? capacity?.gstNumber ?? "",
                    status: org.status,
                    managerName: org.managerName,
                    managerEmail: org.managerEmail,
                    maxStudents: capacity?.maxStudents ?? "",
                    maxTrainers: capacity?.maxTrainers ?? "",
                    maxDepartments: capacity?.maxDepartments ?? "",
                    maxBranchesPerDept: capacity?.maxBranchesPerDept ?? "",
                    maxBatchesPerBranch: capacity?.maxBatchesPerBranch ?? "",
                    // ✅ Admin self-fill fields pre-populated from capacity
                    organizationName: capacity?.organizationName ?? "",
                    domain: capacity?.domain ?? "",
                    contactEmail: capacity?.contactEmail ?? "",
                    location: capacity?.location ?? "",
                    industry: capacity?.industry ?? "",
                    description: capacity?.description ?? "",
                    mobileNumber: capacity?.mobileNumber ?? "",
                  });
                  setFormErrors({});
                  setNotice("");
                  setEditing(true);
                }}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: 6,
                  border: "1px solid #6366f140",
                  background: "#6366f110",
                  color: "#6366f1",
                  cursor: "pointer",
                }}
              >
                <Pencil size={12} style={ICON_INLINE} />Edit
              </button>
            ) : (
              <div style={{ display: "flex", gap: 5 }}>
                <button
                  onClick={() => { setEditing(false); setFormErrors({}); setNotice(""); }}
                  disabled={saving}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "4px 9px",
                    borderRadius: 6,
                    border: "1px solid #e2e8f0",
                    background: "#fff",
                    color: "#64748b",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  // onClick={async () => {
                  //   setSaving(true);
                  //   try {
                  //     await authService.updateOrganization(org.id, {
                  //       name: editForm.name,
                  //       email: editForm.email,
                  //       city: editForm.city,
                  //       phone: editForm.phone,
                  //       plan: editForm.plan,
                  //       status: editForm.status,
                  //       managerName: editForm.managerName,
                  //       managerEmail: editForm.managerEmail,
                  //       maxStudents: editForm.maxStudents
                  //         ? parseInt(editForm.maxStudents)
                  //         : null,
                  //       maxTrainers: editForm.maxTrainers
                  //         ? parseInt(editForm.maxTrainers)
                  //         : null,
                  //     });
                  //     setEditing(false);
                  //     onClose();
                  //     window.location.reload();
                  //   } catch (err) {
                  //     alert("Failed to save. Please try again.");
                  //   } finally {
                  //     setSaving(false);
                  //   }
                  // }}
                  onClick={handleSaveEdit}
                  disabled={saving}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: 6,
                    border: "none",
                    background: "#6366f1",
                    color: "#fff",
                    cursor: "pointer",
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving ? "Saving…" : <><Save size={13} style={ICON_INLINE} />Save</>}
                </button>
              </div>
            )}
          </div>

          {notice && (
            <div role="alert" style={{ fontSize: 12, color: "#dc2626", background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "7px 10px", marginBottom: 8 }}>
              {notice}
            </div>
          )}
          {/* Static org fields */}
          <Row label="Created" value={formatDate(org.createdAt)} />
          <Row label="Updated" value={formatDate(org.updatedAt)} />

          {/* ── INLINE EDIT FORM (shown only when editing) ── */}
          {editing && (
            <div
              style={{
                marginTop: 8,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {/* {[
                
                { key: "name", label: "Org Name" },
                { key: "email", label: "Email" },
                { key: "city", label: "City" },
                { key: "phone", label: "Phone" },
                { key: "managerName", label: "Manager Name" },
                { key: "managerEmail", label: "Manager Email" },
                { key: "maxStudents", label: "Max Students" },
                { key: "maxTrainers", label: "Max Trainers" },
                { key: "maxDepartments", label: "Max Departments" },
                { key: "maxBranchesPerDept", label: "Max Branches Per Dept" },
                { key: "maxBatchesPerBranch", label: "Max Batches Per Branch" },
                // ✅ Admin self-fill fields
                { key: "organizationName", label: "Organization Name" },
                { key: "domain", label: "Domain" },
                { key: "contactEmail", label: "Contact Email" },
                { key: "location", label: "Location" },
                { key: "industry", label: "Industry" },
                { key: "description", label: "Description" },
                { key: "mobileNumber", label: "Mobile Number" },
              ].map(({ key, label }) => ( */}
              {LIMIT_FIELDS.map(({ key, label }) => (
                <div key={key}>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: "#94a3b8",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginBottom: 3,
                    }}
                  >
                    {label}
                  </div>
                  <input
                    value={editForm[key] ?? ""}
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="Plan default"
                    aria-invalid={!!formErrors[key]}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "");
                      setEditForm((prev) => ({ ...prev, [key]: v }));
                      setFormErrors((prev) => ({ ...prev, [key]: limitFieldError(v) }));
                    }}
                    style={{
                      width: "100%",
                      padding: "6px 9px",
                      borderRadius: 7,
                      border: `1.5px solid ${formErrors[key] ? "#ef4444" : "#6366f140"}`,
                      fontSize: 12,
                      background: "#6366f106",
                      color: txtMain,
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                  {formErrors[key] && (
                    <div style={{ fontSize: 11, color: "#ef4444", marginTop: 3 }}>{formErrors[key]}</div>
                  )}
                </div>
              ))}

              {/* Plan dropdown */}
              <div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: "#94a3b8",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    marginBottom: 3,
                  }}
                >
                  Plan
                </div>
                <select
                  value={editForm.plan || "trial"}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, plan: e.target.value }))
                  }
                  style={{
                    width: "100%",
                    padding: "6px 9px",
                    borderRadius: 7,
                    border: "1.5px solid #6366f140",
                    fontSize: 12,
                    background: "#6366f106",
                    color: txtMain,
                    outline: "none",
                  }}
                >
                  {["trial", "starter", "growth"].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", marginBottom: 3 }}>
                  GST Number
                </div>
                <input
                  value={editForm.gstNumber || ""}
                  maxLength={15}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, gstNumber: e.target.value.toUpperCase() }))}
                  style={{ width: "100%", padding: "6px 9px", borderRadius: 7, border: "1.5px solid #6366f140", fontSize: 12, background: "#6366f106", color: txtMain, outline: "none" }}
                />
              </div>

              {/* Status dropdown */}
              <div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: "#94a3b8",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    marginBottom: 3,
                  }}
                >
                  Status
                </div>
                <select
                  value={editForm.status || "active"}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                  style={{
                    width: "100%",
                    padding: "6px 9px",
                    borderRadius: 7,
                    border: "1.5px solid #6366f140",
                    fontSize: 12,
                    background: "#6366f106",
                    color: txtMain,
                    outline: "none",
                  }}
                >
                  {["active", "inactive"].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {!editing && (
            <>
              {/* Plan, expiry and limits: read-only, "-" when empty */}
              {[
                { label: "Plan", val: capacity?.plan ?? org.plan },
                {
                  label: "Plan Expiry",
                  val: capacity?.planExpiryDate ?? org.planExpiryDate,
                },
                {
                  label: "Max Students",
                  val: capacity?.maxStudents ?? org.maxStudents,
                },
                {
                  label: "Max Trainers",
                  val: capacity?.maxTrainers ?? org.maxTrainers,
                },
                {
                  label: "Max Departments",
                  val: capacity?.maxDepartments ?? org.maxDepartments,
                },
                {
                  label: "Max Branches/Dept",
                  val: capacity?.maxBranchesPerDept ?? org.maxBranchesPerDept,
                },
                {
                  label: "Max Batches/Branch",
                  val: capacity?.maxBatchesPerBranch ?? org.maxBatchesPerBranch,
                },
              ].map(({ label, val }) => (
                <Row key={label} label={label} value={dash(val)} />
              ))}
              {capacity ? (
                <>
                  {[
                    {
                      label: "Organization Name",
                      val: capacity.organizationName,
                    },
                    { label: "Domain", val: capacity.domain },
                    { label: "Contact Email", val: capacity.contactEmail },
                    { label: "Location", val: capacity.location },
                    { label: "Industry", val: capacity.industry },
                    { label: "Mobile Number", val: capacity.mobileNumber },
                    { label: "Description", val: capacity.description },
                    { label: "Status", val: capacity.status },
                  ]
                    .filter(({ val }) => val != null && val !== "")
                    .map(({ label, val }) => (
                      <Row key={label} label={label} value={String(val)} />
                    ))}
                </>
              ) : (
                <div
                  style={{ fontSize: 12, color: "#94a3b8", padding: "8px 0" }}
                >
                  No profile details filled yet.
                </div>
              )}
            </>
          )}
        </div>

                {/* ── Products & Roles ── */}
        <div
          style={{
            background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
            border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
            borderRadius: 10,
            padding: "12px 14px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: txtMain, textTransform: "uppercase", letterSpacing: "0.07em" }}>
              Products & Roles
            </div>
            {!prodEditing ? (
              <button
                onClick={startProdEdit}
                style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 6, border: "1px solid #6366f140", background: "#6366f110", color: "#6366f1", cursor: "pointer" }}
              >
                Edit
              </button>
            ) : (
              <div style={{ display: "flex", gap: 5 }}>
                <button
                  onClick={() => { setProdEditing(false); setProdNotice(""); }}
                  disabled={prodSaving}
                  style={{ fontSize: 11, fontWeight: 700, padding: "4px 9px", borderRadius: 6, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  onClick={saveProducts}
                  disabled={prodSaving}
                  style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 6, border: "none", background: "#6366f1", color: "#fff", cursor: "pointer", opacity: prodSaving ? 0.6 : 1 }}
                >
                  {prodSaving ? "Saving…" : "Save"}
                </button>
              </div>
            )}
          </div>

          {prodNotice && (
            <div role="alert" style={{ fontSize: 12, color: "#dc2626", background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "7px 10px", marginBottom: 8 }}>
              {prodNotice}
            </div>
          )}
          {!prodEditing ? (
            (org.products || []).length === 0 ? (
              <div style={{ fontSize: 12, color: "#94a3b8" }}>No products assigned yet.</div>
            ) : (
              (org.products || []).map((p) => (
                <div key={p.product} style={{ padding: "7px 0", borderBottom: `1px solid ${divClr}` }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: txtMain }}>{productLabel(p.product)}</div>
                  {(p.roles || []).length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                      {p.roles.map((r) => (
                        <span key={r} style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: "#6366f115", color: "#6366f1", border: "1px solid #6366f130" }}>
                          {roleLabel(p.product, r)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )
          ) : (
            CATALOGUE.map((p) => {
              const sel = !!prodDraft[p.key];
              return (
                <div key={p.key} style={{ padding: "7px 0", borderBottom: `1px solid ${divClr}` }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, color: txtMain }}>
                    <input type="checkbox" checked={sel} onChange={() => toggleProdDraft(p.key)} />
                    {p.label}
                  </label>
                  {sel && p.roles.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6, paddingLeft: 22 }}>
                      {p.roles.map((r) => {
                        const on = (prodDraft[p.key] || []).includes(r.key);
                        return (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => toggleProdRole(p.key, r.key)}
                            style={{ fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 999, border: `1px solid ${on ? "#6366f1" : "#e2e8f0"}`, background: on ? "#6366f115" : "transparent", color: on ? "#6366f1" : "#94a3b8", cursor: "pointer" }}
                          >
                            {r.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Members with real capacity */}
        <div
          style={{
            background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
            border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
            borderRadius: 10,
            padding: "12px 14px",
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: txtMain,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              marginBottom: 10,
            }}
          >
            Members
          </div>

          {/* Trainers row */}
          <div
            style={{ padding: "6px 0", borderBottom: `1px solid ${divClr}` }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <span style={{ fontSize: 12, color: txtSub }}>Trainers</span>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color:
                    capacity?.maxTrainers != null &&
                    (capacity?.currentTrainers || 0) >= capacity.maxTrainers
                      ? "#ef4444"
                      : "#8b5cf6",
                }}
              >
                {capacity
                  ? `${capacity.currentTrainers ?? 0} / ${capacity.maxTrainers ?? "∞"}`
                  : "—"}
              </span>
            </div>
            {capacity?.maxTrainers != null && (
              <div
                style={{
                  height: 4,
                  borderRadius: 2,
                  background: "#e2e8f0",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, ((capacity.currentTrainers || 0) / capacity.maxTrainers) * 100)}%`,
                    background:
                      (capacity.currentTrainers || 0) >= capacity.maxTrainers
                        ? "#ef4444"
                        : "#8b5cf6",
                    borderRadius: 2,
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
            )}
          </div>

          {/* Students row */}
          <div
            style={{ padding: "6px 0", borderBottom: `1px solid ${divClr}` }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <span style={{ fontSize: 12, color: txtSub }}>Students</span>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color:
                    capacity?.maxStudents != null &&
                    (capacity?.currentStudents || 0) >= capacity.maxStudents
                      ? "#ef4444"
                      : "#14b8a6",
                }}
              >
                {capacity
                  ? `${capacity.currentStudents ?? 0} / ${capacity.maxStudents ?? "∞"}`
                  : "—"}
              </span>
            </div>
            {capacity?.maxStudents != null && (
              <div
                style={{
                  height: 4,
                  borderRadius: 2,
                  background: "#e2e8f0",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, ((capacity.currentStudents || 0) / capacity.maxStudents) * 100)}%`,
                    background:
                      (capacity.currentStudents || 0) >= capacity.maxStudents
                        ? "#ef4444"
                        : "#14b8a6",
                    borderRadius: 2,
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
            )}
          </div>

          <div style={{ padding: "6px 0" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 12, color: txtSub }}>Batches</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#3b82f6" }}>
                coming soon
              </span>
            </div>
          </div>
        </div>
        {/* ── Admin Onboarding Responses ── */}
        {onboardingData &&
          onboardingData.onboardingAnswers &&
          Object.keys(onboardingData.onboardingAnswers).length > 0 && (
            <div
              style={{
                background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
                border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#e5e7eb"}`,
                borderRadius: 10,
                padding: "12px 14px",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: txtMain,
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                  marginBottom: 10,
                }}
              >
                Admin Onboarding Responses
              </div>
              {Object.entries(onboardingData.onboardingAnswers)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([stepKey, selections]) => {
                  const stepLabels = {
                    role: "Selected Role",
                    interest: "Area of Interest",
                  };
                  return (
                    <div
                      key={stepKey}
                      style={{
                        padding: "7px 0",
                        borderBottom: `1px solid ${divClr}`,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          color: txtSub,
                          textTransform: "uppercase",
                          letterSpacing: "0.07em",
                          marginBottom: 5,
                        }}
                      >
                        {stepLabels[stepKey] || stepKey}
                      </div>
                      <div
                        style={{ display: "flex", flexWrap: "wrap", gap: 4 }}
                      >
                        {(Array.isArray(selections) ? selections : []).map(
                          (sel, i) => (
                            <span
                              key={i}
                              style={{
                                fontSize: 10,
                                fontWeight: 600,
                                padding: "3px 8px",
                                borderRadius: 20,
                                background: "#6366f115",
                                color: "#6366f1",
                                border: "1px solid #6366f130",
                              }}
                            >
                              {sel}
                            </span>
                          ),
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

              </div>
  );

    const btn = { padding: "6px 10px", borderRadius: 8, border: "1px solid #6366f140", background: "#6366f10d", color: "#6366f1", fontSize: 11, fontWeight: 600, cursor: "pointer" };

  const actions = (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginLeft: "auto" }}>
      <button type="button" style={btn} onClick={handleResendInvite}
        disabled={resending || !org.managerEmail || org.managerEmail === "—"}>
        {resending ? "Sending..." : "Resend invite"}
      </button>
            <button type="button" style={btn} onClick={() => { setPanel("details"); editRef.current?.click(); }}>
        Edit
      </button>
      {rules.showStatusToggle && (
        <button type="button" disabled={busy} onClick={() => onStatusToggle(org)}
          style={{ ...btn, color: org.status === "active" ? "#dc2626" : "#16a34a" }}>
          {org.status === "active" ? "Deactivate" : "Activate"}
        </button>
      )}
      {rules.showClose && (
        <button type="button" disabled={busy} onClick={() => onDeleteClick(org)}
          style={{ ...btn, background: "#dc2626", borderColor: "#dc2626", color: "#fff" }}>
          {CLOSE_BUTTON}
        </button>
      )}
    </div>
  );

  const count = (now, max) => (capacity ? `${now ?? 0} / ${max ?? "∞"}` : "—");

  const heroCards = ({ batchCount }) => (
    <>
      <style>{`
        .org-manage { grid-template-columns:minmax(0,1fr) !important; margin-top:12px; }
        .org-manage:not([data-open]), .org-manage > * { display:none !important; }
        .org-manage[data-open] > div:not(.org-actionbar) { height:auto; max-height:460px; }
        .org-manage[data-open="owner"] > :nth-child(1),
        .org-manage[data-open="owner"] > :nth-child(5),
        .org-manage[data-open="details"] > :nth-child(2),
        .org-manage[data-open="products"] > :nth-child(3),
        .org-manage[data-open="members"] > :nth-child(4) { display:block !important; }
      `}</style>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(200px,100%),1fr))", gap: 10, marginTop: 10 }}>
        {[
          ["owner", "Organization Owner", User, "#6366f1", [org.managerName, org.managerEmail]],
          ["details", "Organization Details", Building2, "#3b82f6", [`Domain: ${capacity?.domain || "-"}`, `Industry: ${capacity?.industry || "-"}`]],
          ["products", "Products & Roles", Package, "#16a34a", [(org.products || []).map((p) => productLabel(p.product)).join(", ") || "No products assigned yet."]],
          ["members", "Members", Users, "#ca8a04", [`Trainers: ${count(capacity?.currentTrainers, capacity?.maxTrainers)}`, `Students: ${count(capacity?.currentStudents, capacity?.maxStudents)}`, `Batches: ${batchCount}`]],
        ].map(([key, title, Icon, color, lines]) => (
          <button type="button" key={key} onClick={() => setPanel(panel === key ? null : key)}
            style={{ display: "flex", alignItems: "flex-start", gap: 10, textAlign: "left", padding: "10px 12px", borderRadius: 12, cursor: "pointer", minWidth: 0, border: `1px solid ${panel === key ? color : dark ? "#1f1f25" : "#eef0f3"}`, background: dark ? "#1a1a20" : "#ffffff" }}>
            <span style={{ display: "flex", padding: 7, borderRadius: 9, background: color + "1a", color }}>
              <Icon size={16} />
            </span>
            <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, overflowWrap: "anywhere" }}>
              <span style={{ fontSize: 13, color: txtMain }}>{title}</span>
              {lines.map((line, i) => <span key={i} style={{ fontSize: 11, color: txtSub }}>{line}</span>)}
            </span>
          </button>
        ))}
      </div>
      {manage}
    </>
  );

  return (
    <div className="org-full">
      <button type="button" className="org-back" onClick={onClose}>
        ← Back to organizations
      </button>
      <OrganizationDetailsPage key={`${org.id}-${org.status}`} orgId={org.id} initialOrg={org} embedded onOrgChanged={onOrgChanged} openUsersSignal={usersReq} heroActions={actions} heroCards={heroCards} />
    </div>
  );
};

// ─────────────────────────────────────────────
// ORG ROW
// ─────────────────────────────────────────────
const OrgRow = ({
  org,
  dark,
  txtMain,
  txtSub,
  border,
  selected,
  busy,
  onRowClick,
  onStatusToggle,
  onDeleteClick,
  onRestoreClick,
  onPurgeClick,
}) => {
  const [hov, setHov] = useState(false);
  const [idCopied, setIdCopied] = useState(false);
  const copyId = async (event) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(String(org.id));
      setIdCopied(true);
      setTimeout(() => setIdCopied(false), 1800);
    } catch (error) {
      console.error("Copy failed", error);
    }
  };
  const statusCfg = statusBadgeFor(org);
  const rules = orgActionRules(org);
  const planCfg = PLAN_CONFIG[(org.plan || "trial").toLowerCase()] || {
    label: org.plan || "-",
    bg: "#f1f5f9",
    color: "#64748b",
  };
  const iconBtn = {
    width: 28,
    height: 28,
    borderRadius: 6,
    border: "none",
    cursor: busy ? "not-allowed" : "pointer",
    opacity: busy ? 0.6 : 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };

  return (
    <div
      className="org-row"
      onClick={onRowClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "grid",
        gridTemplateColumns: GRID_COLS,
        padding: "13px 18px",
        cursor: "pointer",
        background: selected
          ? "rgba(99,102,241,0.08)"
          : hov
            ? dark
              ? "rgba(255,255,255,0.04)"
              : "#f8fafc"
            : "transparent",
        boxShadow: selected ? "inset 3px 0 0 #6366f1" : "none",
        transition: "background 0.15s",
        borderBottom: `1px solid ${border}`,
        alignItems: "center",
      }}
    >
      {/* Name + email */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <OrgAvatar name={org.name} size={34} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: txtMain, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {org.name}
          </div>
          <div style={{ fontSize: 11, color: txtSub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{org.email}</div>
        </div>
      </div>

      {/* Status */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <code title={org.id} style={{ fontSize: 11, color: txtSub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>
          {org.id}
        </code>
        <button type="button" onClick={copyId} style={{ fontSize: 11, color: "#6366f1", background: "none", border: "none", cursor: "pointer", flexShrink: 0 }}>
          {idCopied ? "Copied" : "Copy"}
        </button>
      </div>

      <div style={{ fontSize: 12, color: txtMain }}>{org.gstNumber || "—"}</div>

      <div>
        <Badge cfg={statusCfg} />
        {rules.showRestore && purgeCountdownText(org) && (
          <div style={{ fontSize: 10, color: txtSub, marginTop: 3, lineHeight: 1.3 }}>
            {purgeCountdownText(org)}
          </div>
        )}
        {purgedText(org) && (
          <div style={{ fontSize: 10, color: txtSub, marginTop: 3, lineHeight: 1.3 }}>
            {purgedText(org)}
          </div>
        )}
      </div>

      {/* Plan */}
      <div>
        <Badge cfg={planCfg} />
      </div>

      {/* Owner */}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: txtMain, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {org.managerName}
        </div>
        <div
          style={{
            fontSize: 11,
            color: txtSub,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            maxWidth: 160,
          }}
        >
          {org.managerEmail}
        </div>
      </div>

      {/* Actions */}
      <div
        className="org-actions"
        style={{ display: "flex", gap: 6, alignItems: "center" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onRowClick}
          title="View details"
          aria-label={`View details of ${org.name}`}
          style={{
            height: 28,
            padding: "0 10px",
            borderRadius: 6,
            border: "1px solid #6366f140",
            background: "#6366f10d",
            color: "#6366f1",
            fontSize: 11,
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <Eye size={13} />
          View details
        </button>
        {rules.showStatusToggle && (
          <button
            onClick={() => onStatusToggle(org)}
            disabled={busy}
            title={org.status === "active" ? "Deactivate" : "Activate"}
            aria-label={org.status === "active" ? `Deactivate ${org.name}` : `Activate ${org.name}`}
            style={{
              ...iconBtn,
              background: org.status === "active" ? "#dcfce7" : "#fee2e2",
              color: org.status === "active" ? "#16a34a" : "#dc2626",
            }}
          >
            <svg
              width={12}
              height={12}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              {org.status === "active" ? (
                <path d="M18.36 6.64A9 9 0 0 1 20.77 15M6.16 6.16a9 9 0 1 0 12.68 12.68M2 2l20 20" />
              ) : (
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10" />
              )}
            </svg>
          </button>
        )}
        {rules.showRestore && (
          <button
            onClick={() => onRestoreClick(org)}
            disabled={busy}
            title={RESTORE_BUTTON}
            aria-label={`${RESTORE_BUTTON}: ${org.name}`}
            style={{
              height: 28,
              padding: "0 10px",
              borderRadius: 6,
              border: "1px solid #16a34a40",
              background: "#dcfce7",
              color: "#16a34a",
              fontSize: 11,
              fontWeight: 600,
              cursor: busy ? "not-allowed" : "pointer",
              opacity: busy ? 0.6 : 1,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            <RotateCcw size={13} />
            Restore
          </button>
        )}
        {rules.showPurge && (
          <PurgeButton
            compact
            orgName={org.name}
            disabled={busy}
            onClick={() => onPurgeClick(org)}
          />
        )}
        {rules.showClose && (
          <button
            onClick={() => onDeleteClick(org)}
            disabled={busy}
            title={CLOSE_BUTTON}
            aria-label={`${CLOSE_BUTTON}: ${org.name}`}
            style={{ ...iconBtn, background: "#fee2e2", color: "#dc2626" }}
          >
            <Archive size={13} />
          </button>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
const OrganizationPage = () => {
  const navigate = useNavigate();
  const { dark } = useTheme();

  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");

  const [selectedOrg, setSelectedOrg] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [closeError, setCloseError] = useState("");
  const [closeNotice, setCloseNotice] = useState(""); // success text after Close (org is in Trash)
  const [confirmMode, setConfirmMode] = useState("close"); // "close" | "restore"
  const [purgeTarget, setPurgeTarget] = useState(null); // org shown in the Delete permanently dialog

  // Re-read the list from the server (no spinner, keeps the current list on failure).
  // Returns the fresh rows, or null if the refresh failed.
  const refreshOrganizations = async () => {
    try {
      const data = await authService.getAllOrganizations();
      const real = (data || []).map(mapOrg);
      setOrganizations(real);
      setSelectedOrg((cur) => (cur ? real.find((o) => o.id === cur.id) || null : cur));
      return real;
    } catch (err) {
      console.error("Failed to refresh organizations:", err);
      alert("The change was saved, but the list could not be refreshed. Please reload the page.");
      return null;
    }
  };

  // ── Fetch orgs from backend ──
  useEffect(() => {
    setLoading(true);
    authService
      .getAllOrganizations()
            .then((data) => {
        const real = (data || []).map(mapOrg);
        setOrganizations(real.length > 0 ? real : DEMO_ORGS);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load organizations:", err);
        setOrganizations(DEMO_ORGS); // fallback so UI can be demoed
        setLoading(false);
      });
  }, []);

  // ── Filter ──
  const filtered = useMemo(() => {
    return organizations.filter((o) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.name?.toLowerCase().includes(q) ||
        o.email?.toLowerCase().includes(q) ||
        o.managerName?.toLowerCase().includes(q) ||
        o.managerEmail?.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || o.status === statusFilter;
      const matchPlan = planFilter === "all" || o.plan === planFilter;
      return matchSearch && matchStatus && matchPlan;
    });
  }, [organizations, search, statusFilter, planFilter]);

  // ── Status toggle ──
  const handleStatusToggle = async (org) => {
    if (actionLoading) return;
        const next = org.status === "active" ? "inactive" : "active";
    if (org.isDemo) {
      setOrganizations((prev) =>
        prev.map((o) => (o.id === org.id ? { ...o, status: next } : o)),
      );
      if (selectedOrg?.id === org.id)
        setSelectedOrg((v) => (v ? { ...v, status: next } : v));
      return;
    }
    setActionLoading(true);
    try {
      await authService.updateOrganizationStatus(org.id, next);
      setOrganizations((prev) =>
        prev.map((o) => (o.id === org.id ? { ...o, status: next } : o)),
      );
      if (selectedOrg?.id === org.id)
        setSelectedOrg((v) => (v ? { ...v, status: next } : v));
    } catch (err) {
      console.error("Status update failed:", err);
      alert("Failed to update status. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  // ── Close (backend DELETE now closes the organization) ──
  const askClose = (org) => {
    setCloseError("");
    setConfirmMode("close");
    setConfirmDelete(org);
  };
  const askRestore = (org) => {
    setCloseError("");
    setConfirmMode("restore");
    setConfirmDelete(org);
  };
  const askPurge = (org) => {
    if (org?.isDemo) return; // demo rows have no server data
    setPurgeTarget(org);
  };
  // Purge worked: close the dialog, read the list again from the server, show the green notice
  const handlePurged = async (name) => {
    setPurgeTarget(null);
    await refreshOrganizations();
    setCloseNotice(purgeSuccessText(name));
    setTimeout(() => setCloseNotice(""), 6000);
  };
  const cancelClose = () => {
    if (actionLoading) return;
    setConfirmDelete(null);
    setCloseError("");
  };
  useEffect(() => {
    if (!confirmDelete) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !actionLoading) {
        setConfirmDelete(null);
        setCloseError("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDelete, actionLoading]);

  const confirmDeleteOrg = async () => {
    if (!confirmDelete || actionLoading) return;
    if (confirmDelete.isDemo) {
      setOrganizations((prev) => prev.filter((o) => o.id !== confirmDelete.id));
      if (selectedOrg?.id === confirmDelete.id) setSelectedOrg(null);
      setConfirmDelete(null);
      return;
    }
    setActionLoading(true);
    setCloseError("");
    const restoring = confirmMode === "restore";
    try {
      if (restoring) await authService.restoreOrganization(confirmDelete.id);
      else await authService.deleteOrganizationById(confirmDelete.id);
      // Close/restore worked: read the list again from the server (row stays, as Closed or Active)
      await refreshOrganizations();
      if (!restoring) {
        setCloseNotice(closeSuccessText(confirmDelete.name));
        setTimeout(() => setCloseNotice(""), 6000);
      }
      setConfirmDelete(null);
    } catch (err) {
      console.error(restoring ? "Restore failed:" : "Close failed:", err);
      setCloseError(closeRestoreErrorMessage(err, restoring ? "restore" : "close"));
    } finally {
      setActionLoading(false);
    }
  };

  // ── Colors ──
  const bg = "transparent";
  const cardBg = dark ? "rgba(255,255,255,0.03)" : "#ffffff";
  const txtMain = dark ? "#e5e7eb" : "#1e293b";
  const txtSub = dark ? "#94a3b8" : "#64748b";
  const border = dark ? "rgba(255,255,255,0.08)" : "#eef0f3";
  const inputBg = dark ? "rgba(255,255,255,0.05)" : "#f8fafc";
  const heroBg = dark
    ? "linear-gradient(120deg, rgba(139,92,246,0.14) 0%, rgba(56,189,248,0.08) 100%)"
    : "linear-gradient(120deg, #f5f3ff 0%, #f0f9ff 100%)";
  const heroBdr = dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #ece9fb";

  const activeCount = organizations.filter((o) => o.status === "active").length;

  // ── Loading ──
  if (loading)
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "60vh",
          gap: 12,
          fontFamily: "Inter,sans-serif",
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            border: "3px solid #e2e8f0",
            borderTop: "3px solid #6366f1",
            borderRadius: "50%",
            animation: "spin 0.7s linear infinite",
          }}
        />
        <span style={{ fontSize: 13, color: "#94a3b8" }}>
          Loading organizations…
        </span>
        <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
      </div>
    );

  // ── Error ──
  if (apiError)
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "60vh",
          gap: 12,
          fontFamily: "Inter,sans-serif",
        }}
      >
        <AlertTriangle size={32} color="#f59e0b" strokeWidth={1.75} />
        <span style={{ fontSize: 14, color: "#374151", fontWeight: 600 }}>
          {apiError}
        </span>
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: "8px 18px",
            borderRadius: 8,
            border: "none",
            background: "#6366f1",
            color: "#fff",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Retry
        </button>
      </div>
    );

  return (
    <div
      className="org-ui"
      style={{
        background: bg,
        width: "100%",
        maxWidth: 1600,
        margin: "0 auto",
        fontFamily: ORG_FONT,
        minHeight: "100vh",
      }}
    >
      <style>{`@keyframes spin { to { transform:rotate(360deg); } } * { box-sizing:border-box; } ${orgUiCss(dark)}
        ${LAYOUT_CSS}
      `}</style>

      {!selectedOrg && (
      <>
      {/* ── Header ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          padding: "16px 20px",
          borderRadius: 14,
          background: heroBg,
          border: heroBdr,
          marginBottom: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 400,
              color: txtMain,
              margin: 0,
              lineHeight: 1.25,
            }}
          >
            Organizations
          </h1>
          <p style={{ fontSize: 12, color: txtSub, margin: "4px 0 0" }}>
            {organizations.length} total · {activeCount} active
          </p>
        </div>
        <button
          onClick={() => navigate("/superadmin/organizations/new")}
          style={{
            padding: "9px 18px",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
            background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
            color: "#fff",
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
            boxShadow: "0 2px 10px rgba(99,102,241,0.35)",
          }}
        >
          <Plus size={15} />
          New Organization
        </button>
      </div>

            {organizations.some((o) => o.isDemo) && (
        <div
          style={{
            marginBottom: 16, padding: "9px 14px", borderRadius: 10, fontSize: 12,
            fontWeight: 600, background: "#fef9c3", color: "#a16207",
            border: "1px solid #fde68a",
          }}
        >
          Demo data: no real organizations were returned by the API.
        </div>
      )}

      <div className="org-list">
      {/* ── Stat cards ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(140px, 100%), 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        {[
          {
            label: "Total",
            status: "all",
            plan: "all",
            val: organizations.length,
            color: "#6366f1",
            icon: "M3 21h18M5 21V7l7-4 7 4v14M9 9h1M9 13h1M14 9h1M14 13h1",
          },
          {
            label: "Active",
            status: "active",
            plan: "all",
            val: organizations.filter((o) => o.status === "active").length,
            color: "#16a34a",
            icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
          },
          {
            label: "Trial",
            status: "all",
            plan: "trial",
            val: organizations.filter((o) => o.plan === "trial").length,
            color: "#ca8a04",
            icon: "M12 6v6l4 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
          },
          {
            label: "Inactive",
            status: "inactive",
            plan: "all",
            val: organizations.filter((o) => o.status === "inactive").length,
            color: "#dc2626",
            icon: "M4.93 4.93l14.14 14.14M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
          },
        ].map(({ label, val, color, icon, status, plan }) => (
          <button
            type="button"
            className="org-stat"
            key={label}
            aria-pressed={!search && statusFilter === status && planFilter === plan}
            onClick={() => { setSearch(""); setStatusFilter(status); setPlanFilter(plan); }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: cardBg,
              border: `1px solid ${border}`,
              borderRadius: 12,
              padding: "12px 14px",
              textAlign: "left",
              cursor: "pointer",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: color + "1a",
                color,
              }}
            >
              <svg
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={icon} />
              </svg>
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 500,
                  lineHeight: 1.2,
                  color: txtMain,
                }}
              >
                {Number(val).toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: txtSub, marginTop: 1 }}>
                {label}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* ── Filters ── */}
      <div
        style={{
          display: "flex",
          gap: 10,
          marginBottom: 18,
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <svg
            width={14}
            height={14}
            viewBox="0 0 24 24"
            fill="none"
            stroke={txtSub}
            strokeWidth={2}
            style={{
              position: "absolute",
              left: 10,
              top: "50%",
              transform: "translateY(-50%)",
            }}
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, owner…"
            style={{
              width: "100%",
              padding: "8px 12px 8px 30px",
              borderRadius: 8,
              border: `1px solid ${border}`,
              background: inputBg,
              color: txtMain,
              fontSize: 13,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
        {[
          [
            statusFilter,
            setStatusFilter,
            ["all", "active", "inactive", "deleted"],
            "All Status",
          ],
          [
            planFilter,
            setPlanFilter,
            ["all", "trial", "starter", "growth"],
            "All Plans",
          ],
        ].map(([val, setter, opts, placeholder], i) => (
          <select
            key={i}
            value={val}
            onChange={(e) => setter(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: `1px solid ${border}`,
              background: inputBg,
              color: txtMain,
              fontSize: 13,
              cursor: "pointer",
              outline: "none",
            }}
          >
            {opts.map((o) => (
              <option key={o} value={o}>
                {o === "all" ? placeholder : statusLabel(o)}
              </option>
            ))}
          </select>
        ))}
        <span
          style={{
            fontSize: 11,
            color: txtSub,
            alignSelf: "center",
            marginLeft: "auto",
          }}
        >
          {filtered.length} result{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* ── Table ── */}
      <div
        style={{
          background: cardBg,
          borderRadius: 12,
          border: `1px solid ${border}`,
          overflow: "hidden",
        }}
        className="org-tbl"
      >
        {/* Table header */}
        <div
          className="org-thead"
          style={{
            display: "grid",
            gridTemplateColumns: GRID_COLS,
            padding: "10px 18px",
            background: dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
            borderBottom: `1px solid ${border}`,
          }}
        >
          {["Organization", "Organization ID", "GST Number", "Status", "Plan", "Owner / Manager", "Actions"].map(
            (h) => (
              <div
                key={h}
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: txtSub,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                {h}
              </div>
            ),
          )}
        </div>

        {/* Rows */}
        {filtered.length === 0 ? (
          <div style={{ padding: "52px 0", textAlign: "center" }}>
            <div style={{ marginBottom: 10, display: "flex", justifyContent: "center", color: txtSub }}><Building2 size={36} strokeWidth={1.5} /></div>
            <div style={{ fontSize: 14, fontWeight: 600, color: txtMain }}>
              No organizations found
            </div>
            <div style={{ fontSize: 12, color: txtSub, marginTop: 4 }}>
              {search
                ? "Try a different search term"
                : "Create your first organization to get started"}
            </div>
          </div>
        ) : (
          filtered.map((org) => (
            <OrgRow
              key={org.id}
              org={org}
              dark={dark}
              txtMain={txtMain}
              txtSub={txtSub}
              border={border}
              selected={selectedOrg?.id === org.id}
              busy={actionLoading}
              onRowClick={() => setSelectedOrg(org)}
              onStatusToggle={handleStatusToggle}
              onDeleteClick={askClose}
              onRestoreClick={askRestore}
              onPurgeClick={askPurge}
            />
          ))
        )}
      </div>

      </div>
      </>
      )}

      {/* ── Full details (one page) ── */}
      {selectedOrg && (
        <OrgDetailsPanel
          key={selectedOrg.id}
          org={selectedOrg}
          dark={dark}
          onClose={() => setSelectedOrg(null)}
          onStatusToggle={handleStatusToggle}
          busy={actionLoading}
          onDeleteClick={(org) => {
            setSelectedOrg(null);
            askClose(org);
          }}
          onRestoreClick={(org) => {
            setSelectedOrg(null);
            askRestore(org);
          }}
          onPurgeClick={(org) => {
            setSelectedOrg(null);
            askPurge(org);
          }}
          onOrgChanged={refreshOrganizations}
        />
      )}

      {/* ── Close Confirm ── */}
      {closeNotice && (
        <div
          role="status"
          style={{
            position: "fixed",
            top: 24,
            right: 24,
            zIndex: 99999,
            maxWidth: "min(360px, calc(100vw - 48px))",
            padding: "12px 16px",
            borderRadius: 12,
            background: "#065f46",
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            lineHeight: 1.45,
            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          }}
        >
          {closeNotice}
        </div>
      )}
      {purgeTarget && (
        <PurgeOrganizationDialog
          org={purgeTarget}
          dark={dark}
          onClose={() => setPurgeTarget(null)}
          onPurged={handlePurged}
        />
      )}
      {confirmDelete && (
        <div
          onClick={cancelClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="close-org-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: cardBg,
              borderRadius: 14,
              padding: "28px 32px",
              width: "100%",
              maxWidth: 400,
              maxHeight: "90dvh",
              overflowY: "auto",
              border: `1px solid ${border}`,
            }}
          >
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: confirmMode === "restore" ? "#dcfce7" : "#fee2e2",
                  color: confirmMode === "restore" ? "#16a34a" : "#dc2626",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 12px",
                }}
              >
                {confirmMode === "restore" ? <RotateCcw size={22} /> : <Archive size={22} />}
              </div>
              <div
                id="close-org-title"
                style={{ fontSize: 16, fontWeight: 800, color: txtMain, marginBottom: 6 }}
              >
                {confirmMode === "restore" ? RESTORE_TITLE : CLOSE_TITLE}
              </div>
              <div style={{ fontSize: 13, color: txtSub, lineHeight: 1.5 }}>
                {confirmMode === "restore"
                  ? restoreConfirmText(confirmDelete.name)
                  : closeConfirmText(confirmDelete.name)}
              </div>
              {closeError && (
                <div
                  role="alert"
                  style={{
                    marginTop: 12,
                    fontSize: 12,
                    color: "#dc2626",
                    background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: 8,
                    padding: "8px 10px",
                    textAlign: "left",
                  }}
                >
                  {closeError}
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={cancelClose}
                disabled={actionLoading}
                style={{
                  flex: 1,
                  padding: "9px 0",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  background: inputBg,
                  color: txtMain,
                  border: `1px solid ${border}`,
                  cursor: actionLoading ? "not-allowed" : "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteOrg}
                disabled={actionLoading}
                style={{
                  flex: 1,
                  padding: "9px 0",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  background: confirmMode === "restore" ? "#16a34a" : "#ef4444",
                  color: "#fff",
                  border: "none",
                  cursor: actionLoading ? "not-allowed" : "pointer",
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                {confirmMode === "restore"
                  ? actionLoading ? "Restoring…" : RESTORE_BUTTON
                  : actionLoading ? "Closing…" : CLOSE_BUTTON}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationPage;