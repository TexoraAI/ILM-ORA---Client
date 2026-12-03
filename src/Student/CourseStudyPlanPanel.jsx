"use client";

import { useState } from "react";
import { CheckCircle, Circle } from "lucide-react";
import { markCoursePlanItem, planErrorText } from "../services/courseStudyPlanService";
import { completionKey } from "../services/courseCompletionService";

const FF = "'Poppins',sans-serif";

// Student view of the course study plans: progress bar per plan, sections in order,
// problems with done state and "Mark done" (marksObtained = the problem's total marks).
// Build the demo-shell URL of the problem solver. The section is carried in ?section= (the
// shell resolves it via ilmDemoContentRegistry); returnTo is where "Back to study plan" goes.
const problemHref = (courseId, problemId, returnTo) =>
  `/onboarding?section=${encodeURIComponent(`/student/course/${courseId}/problem/${problemId}`)}` +
  `&returnTo=${encodeURIComponent(returnTo)}`;

// A problem is done when the plan says so OR my-completions has it (the same problem opened from the
// module list or directly). `completions` is optional: without it behaviour is exactly as before.
const completionOf = (completions, it) =>
  it.problemId != null && completions ? completions[completionKey("PROBLEM", it.problemId)] || null : null;
const isItemDone = (completions, it) => !!it.completed || !!completionOf(completions, it);

export default function CourseStudyPlanPanel({ t, plans, modules, onChanged, courseId, returnTo, completions }) {
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState("");

  const markDone = async (item) => {
    setBusy(item.id);
    setErr("");
    try {
      await markCoursePlanItem(item.id, item.problemTotalMarks ?? 0);
      await onChanged();
    } catch (e) {
      setErr(planErrorText(e));
    } finally {
      setBusy(null);
    }
  };

  const openProblem = (it) => {
    const cid = courseId ?? it.courseId;
    const back = returnTo || (cid ? `/onboarding?section=${encodeURIComponent(`/student/course/${cid}`)}&tab=plan` : "/onboarding?section=%2Fstudent%2Fstudy-plan");
    window.location.assign(problemHref(cid, it.problemId, back));
  };

  const moduleTitle = (id) => (id ? (modules || []).find((m) => m.id === id)?.title : null);
  const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {err && <p style={{ fontSize: 12, color: "#f87171", fontFamily: FF, margin: 0 }}>{err}</p>}
      {plans.map((p) => {
        const all = (p.sections || []).flatMap((s) => s.items || []);
        const total = all.length;
        const done = all.filter((i) => isItemDone(completions, i)).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        return (
          <div key={p.id} style={{ background: t.cardBg, border: `1px solid ${t.border}`, borderRadius: 20, boxShadow: t.shadow, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: t.text, fontFamily: FF }}>{p.title}</div>
            {p.description && <p style={{ fontSize: 12, color: t.textSub, fontFamily: FF, margin: "4px 0 0" }}>{p.description}</p>}
            <div style={{ display: "flex", justifyContent: "space-between", margin: "12px 0 6px" }}>
              <span style={{ fontSize: 11, color: t.textMuted, fontFamily: FF }}>{done} of {total} problems completed</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: t.text, fontFamily: FF }}>{pct}%</span>
            </div>
            <div style={{ height: 8, background: t.barBg, borderRadius: 99, overflow: "hidden", marginBottom: 14 }}>
              <div style={{ height: "100%", width: `${pct}%`, background: "#34d399", borderRadius: 99, transition: "width 0.5s ease" }} />
            </div>
            {[...(p.sections || [])].sort(byOrder).map((s) => {
              const mt = moduleTitle(s.contentItemId);
              return (
                <div key={s.id} style={{ border: `1px solid ${t.border}`, borderRadius: 12, padding: 12, marginBottom: 10, background: t.pageBg }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: FF }}>{s.title}</span>
                    {mt && <span style={{ fontSize: 10, color: t.textMuted, border: `1px solid ${t.border}`, borderRadius: 99, padding: "1px 8px", fontFamily: FF }}>{mt}</span>}
                  </div>
                  {s.description && <p style={{ fontSize: 11, color: t.textSub, fontFamily: FF, margin: "4px 0 0" }}>{s.description}</p>}
                  {(s.items || []).length === 0 && <p style={{ fontSize: 12, color: t.textMuted, fontFamily: FF, margin: "8px 0 0" }}>No problems in this section.</p>}
                  {[...(s.items || [])].sort(byOrder).map((it) => {
                    const itDone = isItemDone(completions, it);
                    const comp = completionOf(completions, it);
                    const shownMarks = it.marksObtained ?? comp?.score ?? null;
                    return (
                    <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, padding: "8px 10px", borderRadius: 10, border: `1px solid ${t.border}`, background: t.cardBg }}>
                      {itDone ? <CheckCircle size={16} color="#34d399" aria-label="Completed" /> : <Circle size={16} color={t.textMuted} aria-label="Not completed" />}
                      <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: t.text, fontFamily: FF }}>{it.problemTitle}</span>
                      <span style={{ fontSize: 11, color: t.textMuted, fontFamily: FF }}>
                        {it.problemDifficulty}{it.problemTotalMarks != null ? ` · ${itDone && shownMarks != null ? `${shownMarks}/` : ""}${it.problemTotalMarks} pts` : ""}
                      </span>
                      {it.problemId != null ? (
                        <>
                          {itDone && (
                            <span style={{ padding: "6px 12px", borderRadius: 8, background: t.border, color: t.textMuted, fontSize: 11, fontWeight: 700, fontFamily: FF }}>Done</span>
                          )}
                          <button
                            onClick={() => openProblem(it)}
                            style={{ padding: "6px 12px", borderRadius: 8, border: itDone ? `1px solid ${t.border}` : "none", background: itDone ? "transparent" : "#7c3aed", color: itDone ? t.text : "#fff", fontSize: 11, fontWeight: 700, fontFamily: FF, cursor: "pointer" }}
                          >
                            {itDone ? "Review / Open again" : "Solve"}
                          </button>
                        </>
                      ) : (
                        <button
                          disabled={it.completed || busy === it.id}
                          onClick={() => markDone(it)}
                          style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: it.completed ? t.border : "#16a34a", color: it.completed ? t.textMuted : "#fff", fontSize: 11, fontWeight: 700, fontFamily: FF, cursor: it.completed ? "default" : "pointer", opacity: busy === it.id ? 0.6 : 1 }}
                        >
                          {it.completed ? "Done" : busy === it.id ? "Saving..." : "Mark done"}
                        </button>
                      )}
                    </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
