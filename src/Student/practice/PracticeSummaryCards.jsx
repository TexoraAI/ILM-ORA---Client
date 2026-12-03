"use client";

// Summary cards for the Practice history tab: total attempts, average score, and one
// clickable card per exam type that has attempts. Clicking a card sets the exam-type filter.
import React from "react";
import { FONT_FAMILY, FONT_SIZE, FONT_WEIGHT, RADIUS, CLAUDE_ACCENT } from "@/design-system";
import { EXAM_TYPES, cardStyle } from "./practiceShared";

const examLabel = (v) => EXAM_TYPES.find((e) => e.value === v)?.label || v;
const pct = (n) => `${Math.round(n)}%`;

export default function PracticeSummaryCards({ t, summary, activeExamType, onPickExamType }) {
  if (!summary || summary.totalAttempts === 0) return null;

  const stat = (label, value, sub) => (
    <div style={{ ...cardStyle(t), padding: "14px 16px", minWidth: 0 }}>
      <div style={{ fontSize: FONT_SIZE.caption, color: t.textSub, fontWeight: FONT_WEIGHT.semibold }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: FONT_WEIGHT.bold, color: t.text, marginTop: 4 }}>{value}</div>
      {sub ? <div style={{ fontSize: FONT_SIZE.caption, color: t.textMuted, marginTop: 2 }}>{sub}</div> : null}
    </div>
  );

  return (
    <div
     
      role="group"
      aria-label="Practice summary"
      style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12, marginBottom: 16, fontFamily: FONT_FAMILY }}
    >
      {stat("Total attempts", summary.totalAttempts, `${summary.submittedAttempts} submitted`)}
      {stat("Average score", pct(summary.averagePercentage), "Submitted attempts")}
      {summary.byExamType
        .filter((x) => x.attempts > 0)
        .map((x) => {
          const active = activeExamType === x.examType;
          return (
            <button
              key={x.examType}
              type="button"
              aria-pressed={active}
              onClick={() => onPickExamType(active ? "ALL" : x.examType)}
              style={{
                ...cardStyle(t),
                padding: "14px 16px",
                minWidth: 0,
                textAlign: "left",
                cursor: "pointer",
                color: t.text,
                borderRadius: RADIUS.standardCard,
                border: `1px solid ${active ? CLAUDE_ACCENT : t.border}`,
                boxShadow: active ? `0 0 0 1px ${CLAUDE_ACCENT}` : t.shadow,
              }}
            >
              <div style={{ fontSize: FONT_SIZE.caption, color: t.textSub, fontWeight: FONT_WEIGHT.semibold }}>{examLabel(x.examType)}</div>
              <div style={{ fontSize: 24, fontWeight: FONT_WEIGHT.bold, marginTop: 4 }}>{pct(x.averagePercentage)}</div>
              <div style={{ fontSize: FONT_SIZE.caption, color: t.textMuted, marginTop: 2 }}>
                {x.attempts} {x.attempts === 1 ? "attempt" : "attempts"} · avg
              </div>
            </button>
          );
        })}
    </div>
  );
}
