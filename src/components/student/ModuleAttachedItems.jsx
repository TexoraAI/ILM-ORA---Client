"use client";

import { CheckCircle, ClipboardList, Code2, ListChecks, Lock } from "lucide-react";
import { completionKey, normalizeCompletionType } from "../../services/courseCompletionService";
import { itemHref } from "../../services/courseItemRoutes";

const FF = "'Poppins',sans-serif";

const TYPE_META = {
  QUIZ: { label: "Quiz", Icon: ListChecks, color: "#8b5cf6" },
  ASSIGNMENT: { label: "Assignment", Icon: ClipboardList, color: "#3b82f6" },
  PROBLEM: { label: "Coding problem", Icon: Code2, color: "#10b981" },
};

// Visible keyboard focus (inline styles cannot express :focus-visible).
const FOCUS_CSS = `.sx-item:focus-visible{outline:2px solid #7c3aed;outline-offset:2px}`;

// Display state of one attached item. Locked wins over done: a locked item is never opened.
export const attachedItemState = (it, moduleLocked, completions) => {
  const type = normalizeCompletionType(it.itemType);
  const locked = moduleLocked || it.locked === true;
  const done = completions?.[completionKey(type, it.itemId)] || null;
  return { type, locked, done: !locked && !!done, score: done?.score ?? null };
};

// Attached quizzes / assignments / coding problems under one module.
//   items         [{ itemType, itemId, title, ... }]  (from GET /courses/{id}/attached-items)
//   moduleLocked  true when the module is Pro and the student only has free access (or plan-locked)
//   lockReason    NOT_ENROLLED | MODULE_LOCKED | COURSE_INACTIVE | "" -> passed to onLockedClick
//   completions   map from useCourseCompletions
// Locked items are real <button>s that open the existing LockedModuleModal; open/done items are
// real <a href> links to the item's own page. Nothing of a locked item is fetched or shown but
// its title. Every row reserves the same status slot, so states never shift the layout.
export default function ModuleAttachedItems({ t, items, moduleLocked, lockReason, courseId, returnTo, completions, onLockedClick }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const base = { display: "flex", alignItems: "center", gap: 8, width: "100%", boxSizing: "border-box", minHeight: 36, padding: "6px 10px", borderRadius: 10, border: `1px solid ${t.border}`, background: t.cardBg, color: t.text, fontFamily: FF, textAlign: "left", textDecoration: "none", cursor: "pointer" };

  return (
    <div role="list" aria-label="Quizzes, assignments and coding problems in this module" style={{ display: "flex", flexDirection: "column", gap: 4, margin: "4px 0 0 18px" }}>
      <style>{FOCUS_CSS}</style>
      {items.map((it) => {
        const { type, locked, done, score } = attachedItemState(it, moduleLocked, completions);
        const meta = TYPE_META[type] || { label: "Item", Icon: ClipboardList, color: "#64748b" };
        const { Icon } = meta;
        const title = it.title || meta.label;
        const stateText = locked ? "locked" : done ? `completed${score !== null ? `, score ${score}` : ""}` : "not completed";
        const aria = `${title}, ${meta.label}, ${stateText}${locked ? ". Opens an unlock dialog" : ""}`;
        const inner = (
          <>
            <Icon size={13} color={locked ? t.textMuted : meta.color} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0, fontSize: 11.5, fontWeight: 600, color: locked ? t.textMuted : t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
            <span style={{ flexShrink: 0, minWidth: 74, display: "inline-flex", alignItems: "center", justifyContent: "flex-end", gap: 4, fontSize: 10, fontWeight: 700, whiteSpace: "nowrap", color: locked ? t.textMuted : done ? t.statusCompletedText : meta.color }}>
              {locked ? (<><Lock size={10} aria-hidden="true" /> Locked</>) : done ? (<><CheckCircle size={11} aria-hidden="true" /> Done{score !== null ? ` · ${score}` : ""}</>) : "Open"}
            </span>
          </>
        );
        const key = `${type}-${it.itemId}`;
        return locked ? (
          <div role="listitem" key={key}>
            <button type="button" className="sx-item" aria-label={aria} aria-haspopup="dialog" onClick={() => onLockedClick && onLockedClick(lockReason)} style={{ ...base, opacity: 0.75 }}>
              {inner}
            </button>
          </div>
        ) : (
          <div role="listitem" key={key}>
            <a className="sx-item" aria-label={aria} href={itemHref({ type, itemId: it.itemId, courseId, returnTo })} style={{ ...base, background: done ? t.statusCompletedBg : t.cardBg }}>
              {inner}
            </a>
          </div>
        );
      })}
    </div>
  );
}
