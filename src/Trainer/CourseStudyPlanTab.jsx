"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Pencil, Trash2, X, ChevronUp, ChevronDown } from "lucide-react";
import { FONT_FAMILY, FONT_WEIGHT, RADIUS } from "@/design-system";
import {
  createCoursePlan,
  deleteCoursePlan,
  describeError,
  getCoursePlans,
  updateCoursePlan,
} from "../services/itemLinkService";
import { getMyProblems } from "../services/assessmentService";

const FF = FONT_FAMILY;
const norm = (i) => ({
  problemId: i.problemId,
  title: i.problemTitle ?? i.title ?? `Problem #${i.problemId}`,
  difficulty: i.problemDifficulty ?? i.difficulty ?? "",
  marks: i.problemTotalMarks ?? i.totalMarks ?? null,
});

// Centered dialog: the trainer's coding problems, search by title, multi-select.
function ProblemPicker({ t, taken, onAdd, onClose }) {
  const [list, setList] = useState(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState([]);
  useEffect(() => {
    getMyProblems().then((r) => setList(Array.isArray(r.data) ? r.data : [])).catch(() => setList([]));
  }, []);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const shown = (list || []).filter((p) => (p.title || "").toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id) => setSel((x) => (x.includes(id) ? x.filter((v) => v !== id) : [...x, id]));
  return createPortal(
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 560, maxHeight: "80vh", display: "flex", flexDirection: "column", background: t.cardBg, border: `1px solid ${t.border}`, borderRadius: RADIUS.standardCard, padding: 16, boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 14, fontWeight: FONT_WEIGHT.bold, color: t.text, fontFamily: FF }}>Add problems</span>
          <button onClick={onClose} style={{ border: "none", background: "transparent", color: t.textMuted, cursor: "pointer", display: "flex" }}><X size={16} /></button>
        </div>
        <input autoFocus placeholder="Search by title" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.pageBg, color: t.text, fontFamily: FF, fontSize: 13, outline: "none", boxSizing: "border-box", marginBottom: 10 }} />
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, minHeight: 80 }}>
          {list === null ? <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF }}>Loading...</p>
            : shown.length === 0 ? <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF }}>No problems found.</p>
            : shown.map((p) => {
              const off = taken.includes(p.id);
              return (
                <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.pageBg, opacity: off ? 0.5 : 1, cursor: off ? "not-allowed" : "pointer" }}>
                  <input type="checkbox" disabled={off} checked={off || sel.includes(p.id)} onChange={() => toggle(p.id)} />
                  <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: t.text, fontFamily: FF }}>{p.title}{off ? " (already added)" : ""}</span>
                  <span style={{ fontSize: 11, color: t.textMuted, fontFamily: FF }}>{p.difficulty}{p.totalMarks != null ? ` · ${p.totalMarks} pts` : ""}</span>
                </label>
              );
            })}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button style={{ padding: "8px 16px", borderRadius: RADIUS.button, border: "none", background: "#2563eb", color: "#fff", fontSize: 12, fontWeight: FONT_WEIGHT.bold, fontFamily: FF, cursor: "pointer", opacity: sel.length ? 1 : 0.5 }} disabled={!sel.length} onClick={() => onAdd((list || []).filter((p) => sel.includes(p.id)).map((p) => norm({ problemId: p.id, title: p.title, difficulty: p.difficulty, totalMarks: p.totalMarks })))}>Add{sel.length ? ` (${sel.length})` : ""}</button>
          <button style={{ padding: "8px 16px", borderRadius: RADIUS.button, background: "transparent", color: t.textSub, border: `1px solid ${t.border}`, fontSize: 12, fontFamily: FF, cursor: "pointer" }} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

const emptyPlan = { title: "", description: "", dueDate: "", thumbnailColor: "#6366f1", icon: "book", sections: [] };

// Same fields as the batch study plan form (title, description, due date, sections),
// with courseId instead of batchId and an optional module per section.
export default function CourseStudyPlanTab({ t, courseId, modules }) {
  const [plans, setPlans] = useState(null);
  const [form, setForm] = useState(null); // null = list view
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pickerFor, setPickerFor] = useState(null); // section index with the dialog open
  const [msg, setMsg] = useState({ text: "", error: false });

  const flash = (text, error = false) => setMsg({ text, error });

  const load = useCallback(async () => {
    try {
      const list = await getCoursePlans(courseId);
      setPlans(Array.isArray(list) ? list : []);
    } catch (e) {
      const d = describeError(e);
      setPlans([]);
      flash(d.message, true);
    }
  }, [courseId]);

  useEffect(() => { load(); }, [load]);

  const input = { width: "100%", padding: "9px 12px", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.pageBg, color: t.text, fontFamily: FF, fontSize: 13, outline: "none", boxSizing: "border-box" };
  const label = { display: "block", fontSize: 10, fontWeight: FONT_WEIGHT.bold, textTransform: "uppercase", letterSpacing: "0.1em", color: t.textMuted, marginBottom: 5, fontFamily: FF };
  const btn = (bg) => ({ padding: "8px 16px", borderRadius: RADIUS.button, border: "none", background: bg, color: "#fff", fontSize: 12, fontWeight: FONT_WEIGHT.bold, fontFamily: FF, cursor: "pointer" });

  const startCreate = () => { setEditingId(null); setForm({ ...emptyPlan }); flash(""); };
  const startEdit = (p) => {
    setEditingId(p.id);
    setForm({
      title: p.title || "",
      description: p.description || "",
      dueDate: p.dueDate ? p.dueDate.substring(0, 16) : "",
      thumbnailColor: p.thumbnailColor || "#6366f1",
      icon: p.icon || "book",
      // keep the problems already in a section so an edit never drops them
      sections: (p.sections || []).map((s) => ({
        title: s.title || "",
        description: s.description || "",
        contentItemId: s.contentItemId ?? "",
        items: [...(s.items || [])].sort((a, b) => a.orderIndex - b.orderIndex).map(norm),
      })),
    });
    flash("");
  };

  const setSection = (i, field, val) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s, k) => (k === i ? { ...s, [field]: val } : s)) }));

  const addItems = (i, picked) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s, k) => (k === i ? { ...s, items: [...(s.items || []), ...picked.filter((p) => !(s.items || []).some((x) => x.problemId === p.problemId))] } : s)) }));
  const removeItem = (i, j) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s, k) => (k === i ? { ...s, items: s.items.filter((_, m) => m !== j) } : s)) }));
  const moveItem = (i, j, d) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s, k) => {
      if (k !== i || j + d < 0 || j + d >= s.items.length) return s;
      const items = [...s.items];
      [items[j], items[j + d]] = [items[j + d], items[j]];
      return { ...s, items };
    }) }));

  const save = async () => {
    if (!form.title.trim()) return flash("Title is required.", true);
    if (form.sections.some((s) => !s.title.trim())) return flash("Every section needs a title.", true);
    const body = {
      title: form.title.trim(),
      description: form.description,
      courseId: Number(courseId),
      thumbnailColor: form.thumbnailColor,
      icon: form.icon,
      dueDate: form.dueDate || null,
      sections: form.sections.map((s, i) => ({
        title: s.title.trim(),
        description: s.description,
        orderIndex: i,
        contentItemId: s.contentItemId ? Number(s.contentItemId) : null,
        items: (s.items || []).map((it, k) => ({ problemId: it.problemId, orderIndex: k })),
      })),
    };
    setSaving(true);
    try {
      if (editingId) await updateCoursePlan(editingId, body);
      else await createCoursePlan(body);
      flash(editingId ? "Study plan updated." : "Study plan created.");
      setForm(null);
      setEditingId(null);
      load();
    } catch (e) {
      flash(describeError(e).message, true);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete study plan "${p.title}"?`)) return;
    try {
      await deleteCoursePlan(p.id);
      flash("Study plan deleted.");
      load();
    } catch (e) {
      flash(describeError(e).message, true);
    }
  };

  return (
    <div style={{ background: t.cardBg, border: `1px solid ${t.border}`, borderRadius: RADIUS.standardCard, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontSize: 14, fontWeight: FONT_WEIGHT.bold, color: t.text, fontFamily: FF }}>Study plans for this course</span>
        {!form && <button style={btn("linear-gradient(135deg,#166534,#16a34a)")} onClick={startCreate}><Plus size={12} style={{ verticalAlign: -2 }} /> Create plan</button>}
      </div>
      {msg.text && <p style={{ fontSize: 12, color: msg.error ? "#f87171" : "#34d399", fontFamily: FF, margin: "0 0 10px" }}>{msg.text}</p>}

      {form ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div><label style={label}>Title *</label><input style={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><label style={label}>Description</label><input style={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label style={label}>Due date (optional)</label><input type="datetime-local" style={input} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{ ...label, margin: 0 }}>Sections</label>
            <button style={btn("#2563eb")} onClick={() => setForm({ ...form, sections: [...form.sections, { title: "", description: "", contentItemId: "", items: [] }] })}>Add section</button>
          </div>
          {form.sections.length === 0 && <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF, margin: 0 }}>No sections yet.</p>}
          {form.sections.map((s, i) => (
            <div key={i} style={{ padding: 12, borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.pageBg, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 11, fontWeight: FONT_WEIGHT.bold, color: t.textSub, fontFamily: FF }}>Section {i + 1}</span>
                <button onClick={() => setForm({ ...form, sections: form.sections.filter((_, k) => k !== i) })} style={{ border: "none", background: "transparent", color: "#f87171", cursor: "pointer", display: "flex" }}><X size={14} /></button>
              </div>
              <input style={input} placeholder="Section title *" value={s.title} onChange={(e) => setSection(i, "title", e.target.value)} />
              <input style={input} placeholder="Description" value={s.description} onChange={(e) => setSection(i, "description", e.target.value)} />
              <select style={input} value={s.contentItemId} onChange={(e) => setSection(i, "contentItemId", e.target.value)}>
                <option value="">No module (optional)</option>
                {(modules || []).map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, color: t.textMuted, fontFamily: FF }}>{(s.items || []).length} problems</span>
                <button style={btn("#2563eb")} onClick={() => setPickerFor(i)}>Add problems</button>
              </div>
              {(s.items || []).length === 0 ? (
                <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF, margin: 0 }}>No problems in this section yet.</p>
              ) : (s.items || []).map((it, j) => (
                <div key={it.problemId} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.cardBg }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: t.text, fontFamily: FF }}>{it.title}</span>
                  <span style={{ fontSize: 11, color: t.textMuted, fontFamily: FF }}>{it.difficulty}{it.marks != null ? ` · ${it.marks} pts` : ""}</span>
                  <button title="Move up" disabled={j === 0} onClick={() => moveItem(i, j, -1)} style={{ border: "none", background: "transparent", color: t.textMuted, cursor: "pointer", display: "flex", opacity: j === 0 ? 0.3 : 1 }}><ChevronUp size={14} /></button>
                  <button title="Move down" disabled={j === s.items.length - 1} onClick={() => moveItem(i, j, 1)} style={{ border: "none", background: "transparent", color: t.textMuted, cursor: "pointer", display: "flex", opacity: j === s.items.length - 1 ? 0.3 : 1 }}><ChevronDown size={14} /></button>
                  <button title="Remove" onClick={() => removeItem(i, j)} style={{ border: "none", background: "transparent", color: "#f87171", cursor: "pointer", display: "flex" }}><X size={14} /></button>
                </div>
              ))}
            </div>
          ))}
          {pickerFor !== null && form.sections[pickerFor] && (
            <ProblemPicker t={t} taken={(form.sections[pickerFor].items || []).map((x) => x.problemId)} onClose={() => setPickerFor(null)} onAdd={(picked) => { addItems(pickerFor, picked); setPickerFor(null); }} />
          )}

          <div style={{ display: "flex", gap: 8 }}>
            <button style={{ ...btn("linear-gradient(135deg,#166534,#16a34a)"), opacity: saving ? 0.6 : 1 }} disabled={saving} onClick={save}>{saving ? "Saving..." : editingId ? "Save changes" : "Create plan"}</button>
            <button style={{ ...btn("transparent"), color: t.textSub, border: `1px solid ${t.border}` }} onClick={() => { setForm(null); setEditingId(null); }}>Cancel</button>
          </div>
        </div>
      ) : plans === null ? (
        <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF }}>Loading...</p>
      ) : plans.length === 0 ? (
        <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF }}>No study plans for this course yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {plans.map((p) => (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: RADIUS.chip, border: `1px solid ${t.border}`, background: t.pageBg }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, fontFamily: FF }}>{p.title}</p>
                <p style={{ margin: 0, fontSize: 11, color: t.textMuted, fontFamily: FF }}>
                  {(p.sections || []).length} sections · {(p.sections || []).reduce((n, x) => n + (x.items || []).length, 0)} problems · {p.active ? "Active" : "Inactive"}{p.dueDate ? ` · Due ${new Date(p.dueDate).toLocaleDateString()}` : ""}
                </p>
              </div>
              <button title="Edit" onClick={() => startEdit(p)} style={{ border: "none", background: "transparent", color: t.textMuted, cursor: "pointer", display: "flex" }}><Pencil size={15} /></button>
              <button title="Delete" onClick={() => remove(p)} style={{ border: "none", background: "transparent", color: "#f87171", cursor: "pointer", display: "flex" }}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
