"use client";

import { Check, Loader2 } from "lucide-react";
import RuModal from "./RuModal";

/**
 * AI-generated article inline in a modal + explicit "Mark done".
 * Props: title, contentBody, completed, pending, onComplete, onClose
 */
export default function ArticleModal({ title, contentBody, completed, pending, onComplete, onClose }) {
  // Blank lines split paragraphs; single newlines are kept (white-space: pre-line).
  const paragraphs = String(contentBody || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const footer =
    paragraphs.length > 0 ? (
      completed ? (
        <span className="ru-res-check" style={{ padding: "8px 14px" }}><Check size={14} /> Done</span>
      ) : (
        <button type="button" className="ru-btn ru-btn-primary" disabled={pending} onClick={onComplete}>
          {pending ? <><Loader2 size={16} className="ru-spin" /> Saving…</> : <><Check size={16} /> Mark done</>}
        </button>
      )
    ) : null;

  return (
    <RuModal title={title} onClose={onClose} width={720} footer={footer}>
      {paragraphs.length === 0 ? (
        <div className="ru-mh-sub">This article couldn't be loaded. Try regenerating the roadmap.</div>
      ) : (
        <article className="ru-article">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </article>
      )}
    </RuModal>
  );
}
