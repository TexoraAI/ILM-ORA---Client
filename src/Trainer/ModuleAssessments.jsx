"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Plus, X, Loader2, AlertCircle, Search } from "lucide-react";
import { FONT_FAMILY, FONT_WEIGHT, RADIUS } from "@/design-system";
import {
  attachItem,
  detachItem,
  describeError,
  getUnattachedItems,
  normalizeItemType,
} from "../services/itemLinkService";

const FF = FONT_FAMILY;
const TYPE_LABEL = { QUIZ: "Quiz", ASSIGNMENT: "Assignment", CODING: "Coding" };
const TYPE_COLOR = { QUIZ: "#8b5cf6", ASSIGNMENT: "#3b82f6", CODING: "#10b981" };

const Badge = ({ color, children }) => (
  <span style={{ fontSize: 10, fontWeight: FONT_WEIGHT.bold, padding: "2px 8px", borderRadius: RADIUS.pill, color, background: `${color}1f`, border: `1px solid ${color}4d`, fontFamily: FF, whiteSpace: "nowrap" }}>
    {children}
  </span>
);

// Centered dialog rendered through a portal on document.body: never nested in / clipped by the module row.
function Modal({ t, title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}>
      <div style={{ width: "100%", maxWidth: 520, maxHeight: "80vh", overflowY: "auto", borderRadius: RADIUS.standardCard, background: t.cardBg, border: `1px solid ${t.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 18px", borderBottom: `1px solid ${t.border}`, position: "sticky", top: 0, background: t.cardBg, zIndex: 1 }}>
          <span style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, fontFamily: FF }}>{title}</span>
          <button onClick={onClose} aria-label="Close" style={{ border: "none", background: "transparent", cursor: "pointer", display: "flex", color: t.textMuted }}><X size={16} /></button>
        </div>
        <div style={{ padding: 18 }}>{children}</div>
      </div>
    </div>,
    document.body
  );
}

// "Pick existing": unattached items of the chosen type for the current user, with search.
function PickExistingModal({ t, courseId, contentItemId, type, onClose, onAttached }) {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    getUnattachedItems(courseId)
      .then((list) => alive && setItems(Array.isArray(list) ? list : []))
      .catch((e) => { if (alive) { setErr(describeError(e).message); setItems([]); } });
    return () => { alive = false; };
  }, [courseId]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items || [])
      .filter((it) => normalizeItemType(it.itemType ?? it.type) === type)
      .filter((it) => !s || String(it.title || "").toLowerCase().includes(s));
  }, [items, q, type]);

  const pick = async (it) => {
    const id = it.itemId ?? it.id;
    setBusyId(id);
    setErr("");
    try {
      await attachItem(type, id, { courseId, contentItemId });
      onAttached();
      onClose();
    } catch (e) {
      setErr(describeError(e).message);
      setBusyId(null);
    }
  };

  return (
    <Modal t={t} title={`Pick existing ${TYPE_LABEL[type].toLowerCase()}`} onClose={onClose}>
      <div style={{ position: "relative", marginBottom: 12 }}>
        <Search size={14} color={t.textMuted} style={{ position: "absolute", left: 10, top: 11 }} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title"
          style={{ width: "100%", padding: "9px 12px 9px 30px", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.pageBg, color: t.text, fontFamily: FF, fontSize: 13, outline: "none", boxSizing: "border-box" }} />
      </div>
      {err && <p style={{ fontSize: 12, color: "#f87171", fontFamily: FF, margin: "0 0 8px" }}>{err}</p>}
      {items === null && <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF }}>Loading...</p>}
      {items !== null && shown.length === 0 && !err && (
        <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF }}>No unattached {TYPE_LABEL[type].toLowerCase()} items found.</p>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {shown.map((it) => {
          const id = it.itemId ?? it.id;
          return (
            <div key={`${type}-${id}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "8px 12px", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.pageBg }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, fontFamily: FF, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.title}</p>
                {it.marks != null && <p style={{ margin: 0, fontSize: 11, color: t.textMuted, fontFamily: FF }}>{it.marks} marks</p>}
              </div>
              <button onClick={() => pick(it)} disabled={busyId !== null}
                style={{ padding: "6px 12px", borderRadius: RADIUS.button, border: "none", background: "linear-gradient(135deg,#166534,#16a34a)", color: "#fff", fontSize: 12, fontWeight: FONT_WEIGHT.bold, fontFamily: FF, cursor: busyId !== null ? "not-allowed" : "pointer", opacity: busyId !== null ? 0.6 : 1 }}>
                {busyId === id ? "Attaching..." : "Attach"}
              </button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/**
 * Assessments block under one module. `items` come from the course-level attached-items call made by the page;
 * `onChanged` makes the page re-fetch it. Render only for roles that may manage the course.
 */

// Display only: backend sends status as text.
function statusLabel(s) {
  const v = String(s).trim().toLowerCase();
  if (v === "true" || v === "published" || v === "active") return "Published";
  if (v === "false" || v === "draft") return "Draft";
  return String(s);
}
export default function ModuleAssessments({ t, courseId, module, items, onChanged }) {
  const [menu, setMenu] = useState(false);
  const [pickType, setPickType] = useState(null);   // QUIZ | ASSIGNMENT | CODING
  const [pos, setPos] = useState(null);            // fixed-position anchor of the Add menu
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busyKey, setBusyKey] = useState(null);

  const detach = async (it) => {
    if (!window.confirm(`Detach "${it.title}" from this module? The item itself is not deleted.`)) return;
    const type = normalizeItemType(it.itemType);
    setBusyKey(`${type}-${it.itemId}`);
    setMsg("");
    try {
      await detachItem(type, it.itemId);
      onChanged();
    } catch (e) {
      setMsg(describeError(e).message);
    } finally {
      setBusyKey(null);
    }
  };

  // Create new: go to the real create page; it returns here after saving.
  const createNew = (type) => {
    setMenu(false);
    const page = type === "QUIZ" ? "/trainer/create-quiz" : type === "CODING" ? "/trainer/compiler" : "/trainer/create-assignments";
    const qs = new URLSearchParams({ courseId: String(courseId), contentItemId: String(module.id), returnTo: `/trainer/course/${courseId}/modules` });
    router.push(`${page}?${qs.toString()}`);
  };

  // Place the menu with fixed positioning inside the viewport (flip upward / clamp horizontally).
  useLayoutEffect(() => {
    if (!menu || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const w = 200, h = menuRef.current ? menuRef.current.offsetHeight : 230, m = 8;
    const left = Math.max(m, Math.min(r.right - w, window.innerWidth - w - m));
    const below = r.bottom + 4, top = below + h > window.innerHeight - m ? Math.max(m, r.top - 4 - h) : below;
    setPos({ left, top });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    const onDown = (e) => { if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [menu]);

  const menuBtn = { display: "block", width: "100%", textAlign: "left", padding: "7px 12px", border: "none", background: "transparent", color: t.text, fontSize: 12, fontFamily: FF, cursor: "pointer" };

  return (
    <div style={{ flexBasis: "100%", width: "100%", minWidth: 0, boxSizing: "border-box", marginTop: 8, paddingTop: 8, borderTop: `1px dashed ${t.border}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 10, fontWeight: FONT_WEIGHT.bold, textTransform: "uppercase", letterSpacing: "0.1em", color: t.textMuted, fontFamily: FF }}>Assessments</span>
        <button ref={btnRef} onClick={() => { setPos(null); setMenu((v) => !v); }} style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4, padding: "4px 10px", borderRadius: RADIUS.button, border: `1px solid ${t.border}`, background: t.pageBg, color: t.text, fontSize: 11, fontWeight: FONT_WEIGHT.bold, fontFamily: FF, cursor: "pointer" }}>
          <Plus size={12} /> Add
        </button>
        {menu && typeof document !== "undefined" && createPortal(
          <div ref={menuRef} style={{ position: "fixed", left: pos ? pos.left : -9999, top: pos ? pos.top : 0, zIndex: 1001, width: 200, maxHeight: "calc(100vh - 16px)", overflowY: "auto", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.cardBg, boxShadow: "0 8px 24px rgba(0,0,0,0.25)", padding: "4px 0" }}>
            <p style={{ margin: 0, padding: "4px 12px", fontSize: 10, color: t.textMuted, fontFamily: FF, textTransform: "uppercase" }}>Create new</p>
            <button style={menuBtn} onClick={() => { createNew("QUIZ"); }}>Quiz</button>
            <button style={menuBtn} onClick={() => { createNew("ASSIGNMENT"); }}>Assignment</button>
            <button style={menuBtn} onClick={() => { createNew("CODING"); }}>Coding</button>
            <p style={{ margin: 0, padding: "4px 12px", fontSize: 10, color: t.textMuted, fontFamily: FF, textTransform: "uppercase", borderTop: `1px solid ${t.border}` }}>Pick existing</p>
            {["QUIZ", "ASSIGNMENT", "CODING"].map((tp) => (
              <button key={tp} style={menuBtn} onClick={() => { setMenu(false); setPickType(tp); }}>{TYPE_LABEL[tp]}</button>
            ))}
          </div>,
          document.body
        )}
      </div>

      {msg && (
        <p style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#f87171", margin: "0 0 6px", fontFamily: FF }}>
          <AlertCircle size={12} /> {msg}
        </p>
      )}

      {items.length === 0 ? (
        <p style={{ margin: 0, fontSize: 12, color: t.textMuted, fontFamily: FF }}>No quizzes, assignments or coding problems attached to this module yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {items.map((it) => {
            const type = normalizeItemType(it.itemType);
            const key = `${type}-${it.itemId}`;
            return (
              <div key={key} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", borderRadius: RADIUS.chip, background: t.cardBg, border: `1px solid ${t.border}` }}>
                <Badge color={TYPE_COLOR[type] || "#64748b"}>{TYPE_LABEL[type] || type}</Badge>
                <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: t.text, fontFamily: FF, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.title}</span>
                <span style={{ fontSize: 11, color: t.textMuted, fontFamily: FF, whiteSpace: "nowrap" }}>{it.marks != null ? `${it.marks} marks` : ""}</span>
                {it.status && <Badge color="#f59e0b">{statusLabel(it.status)}</Badge>}
                <button onClick={() => detach(it)} disabled={busyKey === key}
                  style={{ padding: "3px 9px", borderRadius: RADIUS.button, border: "1px solid rgba(248,113,113,0.35)", background: "rgba(248,113,113,0.08)", color: "#f87171", fontSize: 11, fontWeight: FONT_WEIGHT.bold, fontFamily: FF, cursor: busyKey === key ? "not-allowed" : "pointer" }}>
                  {busyKey === key ? <Loader2 size={11} className="animate-spin" /> : "Detach"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {pickType && (
        <PickExistingModal t={t} courseId={courseId} contentItemId={module.id} type={pickType}
          onClose={() => setPickType(null)} onAttached={onChanged} />
      )}
    </div>
  );
}
