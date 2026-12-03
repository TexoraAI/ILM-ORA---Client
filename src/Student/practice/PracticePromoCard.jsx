"use client";

// "Practice on your own" card for the top of Student/Assessments.jsx.
// Shows a Start button and the last 3 practice attempts. If the API fails (or the feature is
// off for this student) the card renders nothing. Practice rows are never mixed into the
// course assessment list.
import React, { useEffect, useState } from "react";
import { Brain, ChevronRight } from "lucide-react";
import { Badge, Button, FONT_FAMILY, FONT_SIZE, FONT_WEIGHT } from "@/design-system";
import { useNavigate } from "@/lib/routerCompat";
import { getMyPracticeAttempts } from "@/services/practiceService";
import { MODE_LABEL, PRACTICE_PATH, cardStyle, formatDate, isPassed, routeTo } from "./practiceShared";

export default function PracticePromoCard({ t }) {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null); // null = not loaded / failed -> hidden

  useEffect(() => {
    let alive = true;
    getMyPracticeAttempts({ page: 0, size: 3 })
      .then((res) => {
        if (alive) setRows(res.items.slice(0, 3));
      })
      .catch(() => {
        if (alive) setRows(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (rows === null) return null;

  const open = (r) =>
    navigate(routeTo(r.status === "SUBMITTED" ? PRACTICE_PATH.result(r.id) : PRACTICE_PATH.attempt(r.id)));

  return (
    <section aria-label="Practice on your own" style={{ ...cardStyle(t), padding: 16, marginBottom: 20, minWidth: 0 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <Brain size={18} aria-hidden="true" color={t.textSub} />
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.body, fontWeight: FONT_WEIGHT.bold, color: t.text }}>
              Practice on your own
            </h2>
            <p style={{ margin: "2px 0 0", fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.bodySmall, color: t.textSub }}>
              Pick a topic or exam and get a quiz in seconds.
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={() => navigate(routeTo(PRACTICE_PATH.hub))}>
          Start practice
        </Button>
      </div>

      {rows.length > 0 ? (
        <div style={{ marginTop: 12 }}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => open(r)}
                  style={{
                    width: "100%",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "10px 12px",
                    textAlign: "left",
                    cursor: "pointer",
                    fontFamily: FONT_FAMILY,
                    fontSize: FONT_SIZE.bodySmall,
                    color: t.text,
                    background: "transparent",
                    border: `1px solid ${t.border}`,
                    borderRadius: 12,
                  }}
                >
                  <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    <span style={{ fontWeight: FONT_WEIGHT.semibold }}>{r.topic || "Untitled"}</span>
                    <span style={{ color: t.textMuted }}> · {MODE_LABEL[r.mode] || r.mode} · {formatDate(r.submittedAt || r.startedAt)}</span>
                  </span>
                  {r.status !== "SUBMITTED" ? (
                    <Badge tone="warning">In progress</Badge>
                  ) : (
                    <Badge tone={isPassed(r.percentage) ? "success" : "danger"}>
                      {r.percentage !== null ? `${Math.round(r.percentage)}%` : "—"}
                    </Badge>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 10 }}>
            <Button variant="ghost" size="sm" onClick={() => navigate(routeTo(PRACTICE_PATH.history))}>
              View all
              <ChevronRight size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
