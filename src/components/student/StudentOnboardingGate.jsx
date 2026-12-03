"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@/lib/routerCompat";
import { X } from "lucide-react";
import {
  studentOnboardingService,
  getStoredRole,
  hasToken,
} from "@/services/studentOnboardingService";
import {
  consumePendingLandingIntent,
  shouldSuppressWizardForLanding,
} from "@/services/landingIntent";

const SKIP_KEY = "student_onboarding_skipped";

// Only one gate instance may own the wizard at a time (DashboardLayout and the
// demo shell could both mount it). The first mounted instance wins.
let activeGateOwner = null;
const LEVELS = [
  { v: "BEGINNER", l: "Beginner" },
  { v: "INTERMEDIATE", l: "Intermediate" },
  { v: "ADVANCED", l: "Advanced" },
];

// Mounted for students only (DashboardLayout and IlmOraDemoPage, which keys it by
// the logged-in identity so it re-evaluates after an in-page login). Shows a 3-step wizard once,
// when GET /courses/onboarding says completed:false. Skip lasts the session.
const StudentOnboardingGate = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState([]);
  const [draft, setDraft] = useState("");
  const [goal, setGoal] = useState("");
  const [level, setLevel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const ownerRef = useRef({});

  useEffect(() => {
    if (getStoredRole() !== "STUDENT" || !hasToken()) return;
    try {
      if (sessionStorage.getItem(SKIP_KEY)) return;
    } catch {}
    // A landing program (Start/Choose click before login) is pending or was just
    // enrolled in: do not open the wizard over it. Not marked completed — a later
    // login (new token) shows the wizard normally.
    if (shouldSuppressWizardForLanding()) return;
    const owner = ownerRef.current;
    if (activeGateOwner && activeGateOwner !== owner) return;
    activeGateOwner = owner;
    let alive = true;
    studentOnboardingService
      .getOnboarding()
      .then((res) => alive && res?.data?.completed === false && setOpen(true))
      .catch(() => {});
    return () => {
      alive = false;
      if (activeGateOwner === owner) activeGateOwner = null;
    };
  }, []);

  // The ONE place that finishes a landing "Start" after login / sign-up
  // (email, Google, GitHub, LinkedIn). Students only; runs once per mount and the
  // helper's module flag + stored-intent clearing stop any second run.
  useEffect(() => {
    if (getStoredRole() !== "STUDENT" || !hasToken()) return;
    consumePendingLandingIntent({ navigate });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!open) return null;

  const addTag = () => {
    const v = draft.trim();
    setDraft("");
    if (!v || interests.length >= 10) return;
    if (interests.some((i) => i.toLowerCase() === v.toLowerCase())) return;
    setInterests([...interests, v]);
  };

  const skip = () => {
    try {
      sessionStorage.setItem(SKIP_KEY, "1");
    } catch {}
    setOpen(false);
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await studentOnboardingService.saveOnboarding({ interests, goal: goal.slice(0, 200), level });
      setOpen(false);
      navigate("/student/courses");
    } catch {
      setError("Could not save, please try again");
    } finally {
      setSaving(false);
    }
  };

  const btn = { padding: "10px 18px", borderRadius: 10, border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer" };
  const primary = { ...btn, background: "linear-gradient(135deg,#7c3aed,#a855f7)", color: "#fff" };

  const overlay = (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 10050, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div role="dialog" aria-modal="true" style={{ background: "#fff", color: "#1f1e1b", borderRadius: 16, padding: 24, maxWidth: 460, width: "100%", position: "relative" }}>
        <button onClick={skip} aria-label="Skip" style={{ position: "absolute", top: 12, right: 12, background: "none", border: "none", cursor: "pointer" }}>
          <X size={16} />
        </button>
        <p style={{ margin: "0 0 4px", fontSize: 11, color: "#6b7280" }}>Step {step + 1} of 3</p>

        {step === 0 && (
          <>
            <h3 style={{ margin: "0 0 10px", fontSize: 17 }}>What do you want to learn?</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
              {interests.map((i) => (
                <span key={i} style={{ background: "#ede9fe", color: "#5b21b6", borderRadius: 999, padding: "4px 10px", fontSize: 12 }}>
                  {i}{" "}
                  <button onClick={() => setInterests(interests.filter((x) => x !== i))} aria-label={`Remove ${i}`} style={{ border: "none", background: "none", cursor: "pointer" }}>×</button>
                </span>
              ))}
            </div>
            <input
              value={draft}
              maxLength={40}
              disabled={interests.length >= 10}
              placeholder={interests.length >= 10 ? "Maximum 10 interests" : "Type an interest and press Enter"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }}
              onBlur={addTag}
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d5db", boxSizing: "border-box" }}
            />
          </>
        )}

        {step === 1 && (
          <>
            <h3 style={{ margin: "0 0 10px", fontSize: 17 }}>What is your goal?</h3>
            <textarea
              value={goal}
              maxLength={200}
              rows={3}
              placeholder="e.g. Get a junior developer job"
              onChange={(e) => setGoal(e.target.value)}
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d1d5db", boxSizing: "border-box", resize: "none" }}
            />
            <p style={{ margin: "4px 0 0", fontSize: 11, color: "#6b7280" }}>{goal.length}/200</p>
          </>
        )}

        {step === 2 && (
          <>
            <h3 style={{ margin: "0 0 10px", fontSize: 17 }}>Your current level</h3>
            <div style={{ display: "flex", gap: 8 }}>
              {LEVELS.map((o) => (
                <button
                  key={o.v}
                  onClick={() => setLevel(level === o.v ? null : o.v)}
                  style={{ ...btn, flex: 1, border: "1px solid #7c3aed", background: level === o.v ? "#7c3aed" : "#fff", color: level === o.v ? "#fff" : "#7c3aed" }}
                >
                  {o.l}
                </button>
              ))}
            </div>
          </>
        )}

        {error && <p style={{ color: "#dc2626", fontSize: 12, margin: "10px 0 0" }}>{error}</p>}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20 }}>
          <button onClick={skip} style={{ ...btn, background: "none", color: "#6b7280", padding: "10px 0" }}>Skip for now</button>
          <div style={{ display: "flex", gap: 8 }}>
            {step > 0 && <button onClick={() => setStep(step - 1)} style={{ ...btn, background: "#f3f4f6", color: "#1f1e1b" }}>Back</button>}
            {step < 2 ? (
              <button onClick={() => setStep(step + 1)} style={primary}>Next</button>
            ) : (
              <button onClick={save} disabled={saving} style={{ ...primary, opacity: saving ? 0.6 : 1 }}>{saving ? "Saving..." : "Finish"}</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // Portal to <body> so no shell stacking context can hide the wizard.
  return typeof document !== "undefined" ? createPortal(overlay, document.body) : overlay;
};

export default StudentOnboardingGate;
