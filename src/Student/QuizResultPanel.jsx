"use client";

import { CheckCircle, XCircle } from "lucide-react";
import { entryIsCorrect, getPerQuestionCorrectness } from "./quizResultUtils";

const FF = "'Poppins',sans-serif";

// ── ATTEMPTS-LEFT PLACEHOLDER ────────────────────────────────────────────────
// TODO(attempts-left): there is no endpoint yet that returns attempts left (a later backend task
// adds it; do NOT invent one). When it exists, pass numbers as `attemptsUsed` / `attemptsLimit`
// and this line renders "X of Y attempts used". Until then both are undefined and nothing shows.
export function AttemptsUsedSlot({ attemptsUsed, attemptsLimit, t }) {
  if (typeof attemptsUsed !== "number" || typeof attemptsLimit !== "number") return null;
  return <p style={{ margin: "0 0 10px", fontSize: 12, color: t.textMuted, fontFamily: FF }}>{attemptsUsed} of {attemptsLimit} attempts used</p>;
}

// Result of POST /attempts/submit.
//   result     { score, percentage, totalQuestions, correctAnswers, perQuestionCorrectness|null }
//   questions  optional [{ id, text|question }] for order and labels (from GET /quizzes/{id})
//   backHref   "Back to course" target (course view refreshes completions on load)
// Works when perQuestionCorrectness is null or {}: only the summary shows, nothing breaks.
export default function QuizResultPanel({ t, result, questions, backHref, backLabel = "Back to course", attemptsUsed, attemptsLimit }) {
  if (!result) return null;
  const detail = getPerQuestionCorrectness(result);
  const ids = Object.keys(detail);
  const labelOf = (id) => {
    const q = (questions || []).find((x) => String(x?.id) === String(id));
    return q?.text || q?.question || `Question ${id}`;
  };
  const ordered = (questions || []).length
    ? [...(questions || []).map((q) => String(q?.id)).filter((id) => id in detail), ...ids.filter((id) => !(questions || []).some((q) => String(q?.id) === id))]
    : ids;
  const pct = typeof result.percentage === "number" ? Math.round(result.percentage) : null;

  return (
    <div style={{ background: t.cardBg, color: t.text, border: `1px solid ${t.border}`, borderRadius: 20, boxShadow: t.shadow, padding: 22, fontFamily: FF }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 6px" }}>Quiz submitted</h2>
      <p style={{ fontSize: 28, fontWeight: 800, margin: "0 0 4px" }}>
        {result.score ?? "-"}{result.totalQuestions != null ? <span style={{ fontSize: 14, fontWeight: 600, color: t.textMuted }}> / {result.totalQuestions}</span> : null}
      </p>
      <p style={{ fontSize: 12, color: t.textMuted, margin: "0 0 12px" }}>
        {pct !== null ? `${pct}%` : ""}{pct !== null && result.correctAnswers != null ? " · " : ""}{result.correctAnswers != null ? `${result.correctAnswers} correct` : ""}
      </p>
      <AttemptsUsedSlot t={t} attemptsUsed={attemptsUsed} attemptsLimit={attemptsLimit} />
      {ordered.length > 0 && (
        <ul style={{ listStyle: "none", margin: "0 0 14px", padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
          {ordered.map((id) => {
            const ok = entryIsCorrect(detail[id]);
            if (ok === null) return null;
            return (
              <li key={id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", border: `1px solid ${t.border}`, borderRadius: 10, fontSize: 12 }}>
                {ok ? <CheckCircle size={14} color="#34d399" aria-label="Correct" /> : <XCircle size={14} color="#f87171" aria-label="Incorrect" />}
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{labelOf(id)}</span>
              </li>
            );
          })}
        </ul>
      )}
      {backHref && (
        <a href={backHref} style={{ display: "inline-flex", padding: "10px 18px", borderRadius: 10, background: "linear-gradient(135deg,#7c3aed,#a855f7)", color: "#fff", fontSize: 13, fontWeight: 700, textDecoration: "none" }}>
          {backLabel}
        </a>
      )}
    </div>
  );
}
