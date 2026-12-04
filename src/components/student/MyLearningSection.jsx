"use client";

import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { useNavigate } from "@/lib/routerCompat";
import { studentOnboardingService } from "@/services/studentOnboardingService";
import { OPEN_ONBOARDING_EVENT, ONBOARDING_SAVED_EVENT } from "@/components/student/StudentOnboardingGate";
import { FONT_FAMILY, FONT_WEIGHT } from "@/design-system";
import { lockMessage } from "@/services/accessError";

const SOURCE_LABEL = { LANDING: "Free program", BATCH: "Batch", CATALOG: "Catalog" };
const sourceLabel = (s) => SOURCE_LABEL[s] || (s ? String(s).replace(/_/g, " ") : "");

// "My learning" cards + "Recommended for you" row, shown inside MyCourses.
// Props: t (design-system theme tokens), onOpen(courseId).
// Recommended cards are landing programs (GET /courses/recommended-programs) and open the program page.
const MyLearningSection = ({ t, onOpen }) => {
  const navigate = useNavigate();
  const [learning, setLearning] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [onboardingDone, setOnboardingDone] = useState(null); // null = not known yet
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    studentOnboardingService
      .getMyLearning()
      .then((r) => alive && setLearning(Array.isArray(r?.data) ? r.data : []))
      .catch((err) => console.error("[learning] my-learning failed", err?.response?.status || err?.message));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    studentOnboardingService
      .getRecommendedPrograms(10)
      .then((r) => alive && setPrograms(Array.isArray(r?.data) ? r.data : []))
      .catch((err) => console.error("[learning] recommended failed", err?.response?.status || err?.message));
    studentOnboardingService
      .getOnboarding()
      .then((r) => alive && setOnboardingDone(r?.data?.completed === true))
      .catch((err) => console.error("[learning] onboarding status failed", err?.response?.status || err?.message));
    return () => {
      alive = false;
    };
  }, [reload]);

  // The wizard saved: reload the recommended row.
  useEffect(() => {
    const onSaved = () => setReload((n) => n + 1);
    window.addEventListener(ONBOARDING_SAVED_EVENT, onSaved);
    return () => window.removeEventListener(ONBOARDING_SAVED_EVENT, onSaved);
  }, []);

  const openWizard = () => window.dispatchEvent(new Event(OPEN_ONBOARDING_EVENT));
  const needsInterests = onboardingDone === false;

  if (learning.length === 0 && programs.length === 0 && !needsInterests) return null;

  const card = { background: t.courseCardBg, border: `1px solid ${t.border}`, borderRadius: 16, padding: 16, display: "flex", flexDirection: "column", gap: 6, cursor: "pointer", fontFamily: FONT_FAMILY };
  const pill = { fontSize: 10, fontWeight: FONT_WEIGHT.bold, padding: "3px 9px", borderRadius: 999, whiteSpace: "nowrap" };
  const heading = { fontSize: 15, fontWeight: FONT_WEIGHT.bold, color: t.text, margin: "0 0 12px", fontFamily: FONT_FAMILY };

  return (
    <div style={{ marginBottom: 28 }}>
      {learning.length > 0 && (
        <>
          <h2 style={heading}>My learning</h2>
          <div className="courses-grid" style={{ marginBottom: 24 }}>
            {learning.map((c) => {
              const total = c.totalModules ?? 0;
              const open = c.openModules ?? 0;
              const locked = c.lockedModules ?? 0;
              return (
                <div key={c.id} style={card} onClick={() => onOpen(c.id)}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {c.source && <span style={{ ...pill, background: t.statusProgressBg, color: t.statusProgressText }}>{sourceLabel(c.source)}</span>}
                    {locked > 0 && (
                      <span style={{ ...pill, background: t.statusNotStartedBg, color: t.textMuted, display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <Lock size={9} /> {locked} locked
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, margin: 0 }}>{c.title}</h3>
                  <span style={{ fontSize: 11, color: t.textMuted }}>{open} of {total} modules open</span>
                  {c.lockedPreview === true && (c.previewLockedModules ?? 0) > 0 && (
                    <span style={{ fontSize: 11, color: t.textMuted }}>
                      {lockMessage("MODULE_LOCKED")} ({c.previewLockedModules})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {needsInterests && (
        <div style={{ ...card, cursor: "default", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
          <div>
            <h3 style={{ fontSize: 14, fontWeight: FONT_WEIGHT.bold, color: t.text, margin: 0 }}>Complete your interests to get courses picked for you</h3>
            <span style={{ fontSize: 12, color: t.textMuted }}>It takes about a minute. Until then you see our featured programs.</span>
          </div>
          <button
            onClick={openWizard}
            style={{ padding: "9px 16px", borderRadius: 10, border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer", background: "linear-gradient(135deg,#7c3aed,#a855f7)", color: "#fff" }}
          >
            Choose interests
          </button>
        </div>
      )}

      {programs.length > 0 && (
        <>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
            <h2 style={heading}>Recommended for you</h2>
            {onboardingDone === true && (
              <button onClick={openWizard} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#7c3aed", marginBottom: 12 }}>
                Edit interests
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 6 }}>
            {programs.map((p) => (
              <div
                key={p.id}
                role="link"
                tabIndex={0}
                style={{ ...card, padding: 0, overflow: "hidden", minWidth: 240, maxWidth: 260, flexShrink: 0, gap: 0 }}
                onClick={() => navigate(`/course-details/${p.id}`)}
                onKeyDown={(e) => e.key === "Enter" && navigate(`/course-details/${p.id}`)}
              >
                {p.thumbnailUrl ? (
                  <img
                    src={p.thumbnailUrl}
                    alt={p.title}
                    loading="lazy"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }}
                  />
                ) : (
                  <div style={{ height: 120, background: "linear-gradient(135deg,#ede9fe,#ddd6fe)" }} />
                )}
                <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: FONT_WEIGHT.bold, color: p.matched ? "#7c3aed" : t.textMuted }}>{p.reason}</span>
                  <h3 style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, margin: 0 }}>{p.title}</h3>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {p.category && <span style={{ ...pill, background: t.statusNotStartedBg, color: t.textMuted }}>{p.category}</span>}
                    {p.level && <span style={{ ...pill, background: t.statusProgressBg, color: t.statusProgressText }}>{p.level}</span>}
                  </div>
                  <span style={{ fontSize: 11, color: t.textMuted }}>
                    {[p.durationWeeks ? `${p.durationWeeks} weeks` : null, p.lessons ? `${p.lessons} lessons` : null, p.rating ? `${p.rating} ★` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default MyLearningSection;