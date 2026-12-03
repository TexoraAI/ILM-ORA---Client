"use client";

import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import { studentOnboardingService } from "@/services/studentOnboardingService";
import { FONT_FAMILY, FONT_WEIGHT } from "@/design-system";
import { lockMessage } from "@/services/accessError";

const SOURCE_LABEL = { LANDING: "Free program", BATCH: "Batch", CATALOG: "Catalog" };
const sourceLabel = (s) => SOURCE_LABEL[s] || (s ? String(s).replace(/_/g, " ") : "");

// "My learning" cards + "Recommended for you" row, shown inside MyCourses.
// Props: t (design-system theme tokens), onOpen(courseId).
const MyLearningSection = ({ t, onOpen }) => {
  const [learning, setLearning] = useState([]);
  const [recommended, setRecommended] = useState([]);

  useEffect(() => {
    let alive = true;
    studentOnboardingService
      .getMyLearning()
      .then((r) => alive && setLearning(Array.isArray(r?.data) ? r.data : []))
      .catch(() => {});
    studentOnboardingService
      .getRecommended(10)
      .then((r) => alive && setRecommended(Array.isArray(r?.data) ? r.data : []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (learning.length === 0 && recommended.length === 0) return null;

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

      {recommended.length > 0 && (
        <>
          <h2 style={heading}>Recommended for you</h2>
          <div style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 6 }}>
            {recommended.map((c) => (
              <div key={c.id} style={{ ...card, minWidth: 220, maxWidth: 240, flexShrink: 0 }} onClick={() => onOpen(c.id)}>
                {c.category && <span style={{ ...pill, background: t.statusNotStartedBg, color: t.textMuted, alignSelf: "flex-start" }}>{c.category}</span>}
                <h3 style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, margin: 0 }}>{c.title}</h3>
                {c.description && (
                  <span style={{ fontSize: 11, color: t.textMuted, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{c.description}</span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default MyLearningSection;
