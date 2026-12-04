"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@/lib/routerCompat";
import {
  X, Check, Code2, Database, Layers, Smartphone, Cpu, Share2, Search, Binary, FlaskConical, Link2, Braces,
  Coffee, Terminal, Briefcase, TrendingUp, Rocket, Compass, Sprout, Hammer, Flame,
} from "lucide-react";
import {
  studentOnboardingService,
  getStoredRole,
  hasToken,
} from "@/services/studentOnboardingService";
import {
  consumePendingLandingIntent,
  shouldSuppressWizardForLanding,
} from "@/services/landingIntent";

// Window events shared with the dashboard (MyLearningSection):
//   ilm:open-onboarding   -> open the wizard now ("Complete your interests" card, "Edit interests")
//   ilm:onboarding-saved  -> the wizard saved, the recommended row reloads
export const OPEN_ONBOARDING_EVENT = "ilm:open-onboarding";
export const ONBOARDING_SAVED_EVENT = "ilm:onboarding-saved";

// Only one gate instance may own the wizard at a time (DashboardLayout and the demo shell can both
// mount it). The instance that OPENS the wizard owns it; it lets go when the wizard closes or unmounts.
let activeGateOwner = null;

const LEVELS = [
  { v: "BEGINNER", l: "Beginner", d: "I am new to this and want to start from the basics", Icon: Sprout },
  { v: "INTERMEDIATE", l: "Intermediate", d: "I know the basics and want to build real projects", Icon: Hammer },
  { v: "ADVANCED", l: "Advanced", d: "I work with this already and want more depth", Icon: Flame },
];

// The goal is saved as plain text (max 200 characters), so these labels need no backend change.
const GOALS = [
  { l: "Get a job", d: "Become job ready and start applying", Icon: Briefcase },
  { l: "Grow in my current job", d: "Learn new skills for my role", Icon: TrendingUp },
  { l: "Switch my career", d: "Move into a new field", Icon: Compass },
  { l: "Build projects or start a business", d: "Create products, freelance or launch something", Icon: Rocket },
];

// Chip icons by topic label. Anything not listed gets a default icon.
const TOPIC_ICONS = {
  "Java": Coffee,
  "Python": Terminal,
  "JavaScript & Node": Braces,
  "Full Stack Development": Layers,
  "C & C++": Code2,
  ".NET & C#": Code2,
  "Mobile Development": Smartphone,
  "Go, Rust, Scala & Ruby": Code2,
  "SQL & Relational Databases": Database,
  "NoSQL Databases": Database,
  "Graph Databases": Share2,
  "Search Engines": Search,
  "Data Structures & Algorithms": Binary,
  "Data Science": FlaskConical,
  "Blockchain": Link2,
  "Object-Oriented Programming": Cpu,
};

// Mounted for students only. The SERVER decides when the wizard shows (shouldPrompt on
// GET /courses/onboarding). Skip is saved on the server and snoozes the pop-up; the browser keeps no skip flag.
const StudentOnboardingGate = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState([]);
  const [topics, setTopics] = useState([]);
  const [draft, setDraft] = useState("");
  const [goal, setGoal] = useState("");
  const [level, setLevel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const ownerRef = useRef({});

  // Claim the wizard. Returns false when the other mount already owns it.
  const claim = () => {
    const owner = ownerRef.current;
    if (activeGateOwner && activeGateOwner !== owner) return false;
    activeGateOwner = owner;
    return true;
  };
  const release = () => {
    if (activeGateOwner === ownerRef.current) activeGateOwner = null;
  };

  // 1) Ask the server whether to prompt.
  useEffect(() => {
    if (getStoredRole() !== "STUDENT" || !hasToken()) return;
    // A landing "Start" is pending or was just enrolled in: do not open over it.
    if (shouldSuppressWizardForLanding()) return;
    let alive = true;
    let retryTimer = null;
    const load = (attempt) => {
      studentOnboardingService
        .getOnboarding()
        .then((res) => {
          if (!alive) return;
          const d = res?.data;
          // Old backend (no shouldPrompt yet): fall back to completed === false.
          const should = typeof d?.shouldPrompt === "boolean" ? d.shouldPrompt : d?.completed === false;
          if (!should) return;
          if (!claim()) return;
          setStep(0);
          setOpen(true);
        })
        .catch((err) => {
          console.error("[onboarding] status failed", err?.response?.status || err?.message);
          if (alive && attempt < 1) retryTimer = setTimeout(() => load(attempt + 1), 3000);
        });
    };
    load(0);
    return () => {
      alive = false;
      if (retryTimer) clearTimeout(retryTimer);
      release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Open on request (dashboard card / "Edit interests"). Prefills the saved answers.
  useEffect(() => {
    if (getStoredRole() !== "STUDENT") return;
    const onOpen = () => {
      if (!claim()) return;
      setStep(0);
      setError("");
      setOpen(true);
      studentOnboardingService
        .getOnboarding()
        .then((res) => {
          const d = res?.data;
          if (Array.isArray(d?.interests)) setInterests(d.interests);
          if (typeof d?.goal === "string") setGoal(d.goal);
          if (d?.level) setLevel(d.level);
        })
        .catch((err) => console.error("[onboarding] prefill failed", err?.response?.status || err?.message));
    };
    window.addEventListener(OPEN_ONBOARDING_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ONBOARDING_EVENT, onOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 3) Interest chips come from the real programs.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    studentOnboardingService
      .getOnboardingTopics()
      .then((res) => alive && setTopics(Array.isArray(res?.data) ? res.data : []))
      .catch((err) => console.error("[onboarding] topics failed", err?.response?.status || err?.message));
    return () => {
      alive = false;
    };
  }, [open]);

  // The ONE place that finishes a landing "Start" after login / sign-up
  // (email, Google, GitHub, LinkedIn). Students only; runs once per mount.
  useEffect(() => {
    if (getStoredRole() !== "STUDENT" || !hasToken()) return;
    consumePendingLandingIntent({ navigate });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!open) return null;

  const has = (label) => interests.some((i) => i.toLowerCase() === label.toLowerCase());

  const toggle = (label) => {
    if (has(label)) {
      setInterests(interests.filter((i) => i.toLowerCase() !== label.toLowerCase()));
    } else if (interests.length < 10) {
      setInterests([...interests, label]);
    }
  };

  const addTag = () => {
    const v = draft.trim();
    setDraft("");
    if (!v || interests.length >= 10 || has(v)) return;
    setInterests([...interests, v]);
  };

  const skip = () => {
    setOpen(false);
    release();
    studentOnboardingService
      .skipOnboarding()
      .catch((err) => console.error("[onboarding] skip not saved", err?.response?.status || err?.message));
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await studentOnboardingService.saveOnboarding({ interests, goal: goal.slice(0, 200), level });
      setOpen(false);
      release();
      window.dispatchEvent(new Event(ONBOARDING_SAVED_EVENT));
      navigate("/student/courses");
    } catch {
      setError("Could not save, please try again");
    } finally {
      setSaving(false);
    }
  };

  const btn = { padding: "10px 18px", borderRadius: 10, border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer" };
  const primary = { ...btn, background: "linear-gradient(135deg,#7c3aed,#a855f7)", color: "#fff" };
  const accent = "#7c3aed";
  const card = (on) => ({
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: 10,
    textAlign: "left",
    padding: "12px 12px",
    borderRadius: 14,
    cursor: "pointer",
    border: on ? `1.5px solid ${accent}` : "1px solid #e5e7eb",
    background: on ? "#faf5ff" : "#fff",
    color: on ? "#6d28d9" : "#374151",
    fontSize: 13,
    fontWeight: 600,
  });
  const tick = (
    <span style={{ position: "absolute", top: 8, right: 8, width: 18, height: 18, borderRadius: 999, background: accent, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Check size={12} />
    </span>
  );
  const custom = interests.filter((i) => !topics.some((t) => t.label.toLowerCase() === i.toLowerCase()));
  const goalIsPreset = GOALS.some((g) => g.l === goal);
  const titles = ["What do you want to learn?", "What is your goal?", "What is your current level?"];
  const hints = [
    "Pick up to 10. We use this to choose programs for you.",
    "This helps us show programs that fit what you want to do.",
    "We use this to start you at the right place.",
  ];

  const overlay = (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,10,30,0.55)", zIndex: 10050, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div role="dialog" aria-modal="true" aria-label="Personalise your learning" style={{ background: "#fff", color: "#1f1e1b", borderRadius: 20, padding: 28, maxWidth: 600, width: "100%", maxHeight: "92vh", overflowY: "auto", position: "relative", boxShadow: "0 24px 60px rgba(0,0,0,0.25)" }}>
        <button onClick={skip} aria-label="Skip" style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}>
          <X size={18} />
        </button>

        <div style={{ display: "flex", gap: 6, marginBottom: 14, paddingRight: 28 }} aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <span key={n} style={{ flex: 1, height: 4, borderRadius: 999, background: n <= step ? accent : "#e5e7eb" }} />
          ))}
        </div>
        <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 700, color: accent }}>{step + 1}/3</p>
        <h3 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 800 }}>{titles[step]}</h3>
        <p style={{ margin: "0 0 18px", fontSize: 13, color: "#6b7280" }}>{hints[step]}</p>

        {step === 0 && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(165px, 1fr))", gap: 10, marginBottom: 14 }}>
              {topics.map((t) => {
                const on = has(t.label);
                const Icon = TOPIC_ICONS[t.label] || Code2;
                return (
                  <button key={t.label} type="button" onClick={() => toggle(t.label)} aria-pressed={on} style={card(on)}>
                    <Icon size={18} />
                    <span>
                      {t.label}
                      <span style={{ display: "block", fontSize: 11, fontWeight: 500, color: "#9ca3af" }}>
                        {t.programCount} {t.programCount === 1 ? "program" : "programs"}
                      </span>
                    </span>
                    {on && tick}
                  </button>
                );
              })}
              {custom.map((i) => (
                <button key={i} type="button" onClick={() => toggle(i)} aria-pressed style={card(true)}>
                  <Code2 size={18} />
                  <span>{i}</span>
                  {tick}
                </button>
              ))}
            </div>
            {topics.length === 0 && (
              <p style={{ margin: "0 0 12px", fontSize: 12, color: "#6b7280" }}>Type the topics you want to learn below.</p>
            )}
            <input
              value={draft}
              maxLength={40}
              disabled={interests.length >= 10}
              placeholder={interests.length >= 10 ? "Maximum 10 interests" : "Not listed? Type it and press Enter"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }}
              onBlur={addTag}
              style={{ width: "100%", padding: 11, borderRadius: 12, border: "1px solid #d1d5db", boxSizing: "border-box", fontSize: 13 }}
            />
            <p style={{ margin: "8px 0 0", fontSize: 12, color: interests.length ? accent : "#9ca3af" }}>
              {interests.length ? `${interests.length} selected` : "Nothing selected yet. You can skip, but we cannot personalise without it."}
            </p>
          </>
        )}

        {step === 1 && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 10, marginBottom: 14 }}>
              {GOALS.map(({ l, d, Icon }) => {
                const on = goal === l;
                return (
                  <button key={l} type="button" onClick={() => setGoal(on ? "" : l)} aria-pressed={on} style={card(on)}>
                    <Icon size={20} />
                    <span>
                      {l}
                      <span style={{ display: "block", fontSize: 11.5, fontWeight: 500, color: "#6b7280" }}>{d}</span>
                    </span>
                    {on && tick}
                  </button>
                );
              })}
            </div>
            <input
              value={goalIsPreset ? "" : goal}
              maxLength={200}
              placeholder="Something else? Write your goal (optional)"
              onChange={(e) => setGoal(e.target.value)}
              style={{ width: "100%", padding: 11, borderRadius: 12, border: "1px solid #d1d5db", boxSizing: "border-box", fontSize: 13 }}
            />
          </>
        )}

        {step === 2 && (
          <div style={{ display: "grid", gap: 10 }}>
            {LEVELS.map(({ v, l, d, Icon }) => {
              const on = level === v;
              return (
                <button key={v} type="button" onClick={() => setLevel(on ? null : v)} aria-pressed={on} style={{ ...card(on), padding: "14px 14px" }}>
                  <Icon size={22} />
                  <span>
                    {l}
                    <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#6b7280" }}>{d}</span>
                  </span>
                  {on && tick}
                </button>
              );
            })}
          </div>
        )}

        {error && <p style={{ color: "#dc2626", fontSize: 12, margin: "12px 0 0" }}>{error}</p>}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24 }}>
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