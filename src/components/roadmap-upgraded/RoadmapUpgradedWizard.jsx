"use client";

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@/lib/routerCompat";
import {
  Check,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Loader2,
  AlertCircle,
  PlayCircle,
  FileText,
  BookOpen,
  ListChecks,
  Wand2,
  PencilLine,
} from "lucide-react";
import roadmapService from "../../services/roadmapService";
import { DOMAINS, CONTENT_SOURCES, MANUAL_SOURCE, DURATION_UNITS, pathTypesForRole, getRoleConfig } from "./constants";
import { ruAccentStyle, useRuToast, useRuDarkRef } from "./RuToast";
// ADJUST PATH if needed (same place other gated features import them from).
import { parsePlanError } from "../../services/planErrorHandler";
import UpgradeModal from "../plan/UpgradeModal";
import "./roadmapUpgraded.css";

const BUILD_STAGES = ["Modules planned", "Sources ranked", "Quality check", "Finalizing"];
const TARGET_MAX = 200;
const BRIEF_MAX = 1000;
const POLL_MS = 3000;
const MAX_POLL_ATTEMPTS = 100; // ~5 minutes

const SOURCE_ICON = { VIDEO: PlayCircle, ARTICLE: FileText, PDF: BookOpen, QUIZ: ListChecks, MANUAL: PencilLine };

// Best-effort read of the current user id from the stored JWT, only as a
// default for <UpgradeModal userId={...}/>. Replace with your auth hook.
function getUserIdFromToken() {
  try {
    const token = localStorage.getItem("lms_token");
    if (!token) return null;
    const part = token.split(".")[1];
    if (!part) return null;
    // FIX: JWTs are base64url — atob() throws on "-" / "_" without this.
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const payload = JSON.parse(atob(b64));
    return payload.userId ?? payload.id ?? payload.sub ?? null;
  } catch {
    return null;
  }
}

/**
 * Generate flow: domain -> path type -> target + content sources, then
 * POST /generate. If the shell comes back GENERATING, polls GET /{id} until
 * READY / FAILED. The progress animation is cosmetic.
 *
 * Props:
 *   role   - "student" | "trainer" | "admin" | "superadmin"
 *   isDark - optional boolean from the app theme; omit to auto-detect
 */
export default function RoadmapUpgradedWizard({ role, isDark }) {
  const cfg = getRoleConfig(role);
  const scopeRef = useRuDarkRef(isDark);
  const pathTypes = pathTypesForRole(role);
    const navigate = useNavigate();
  const go = (path) =>
    role === "superadmin" ? navigate(path) : window.history.pushState(null, "", path);
  const { ToastEl } = useRuToast();

  const [step, setStep] = useState("form"); // "form" | "building"
  const [domain, setDomain] = useState(DOMAINS[0]);
  const [pathType, setPathType] = useState(pathTypes[0].value);
  const [targetRole, setTargetRole] = useState("");
  const [brief, setBrief] = useState("");
  const [durValue, setDurValue] = useState("");
  const [durUnit, setDurUnit] = useState("WEEKS");
  const [sources, setSources] = useState(() => CONTENT_SOURCES.map((s) => s.value));
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({}); // { target?, sources? }

  const [pct, setPct] = useState(0);
  const [stageIdx, setStageIdx] = useState(-1);
  const [resultId, setResultId] = useState(null);
  const [requestDone, setRequestDone] = useState(false);
  const timerRef = useRef(null);
  // FIX: poll timeout was never cleared — leaving the page mid-build kept
  // polling and calling setState on an unmounted component.
  const pollRef = useRef(null);
  const mountedRef = useRef(true);
  // FIX: guards against a double-click firing two /generate requests
  // (each one counts against the monthly quota).
  const submittingRef = useRef(false);
  const targetInputRef = useRef(null);

  const [usage, setUsage] = useState(null);
  const [upgradeModalConfig, setUpgradeModalConfig] = useState(null);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    roadmapService
      .getUsageStatus()
      .then((data) => !cancelled && setUsage(data))
      .catch(() => {});
    return () => {
      cancelled = true;
      mountedRef.current = false;
      clearInterval(timerRef.current);
      clearTimeout(pollRef.current);
    };
  }, []);

  const isManual = sources.length === 1 && sources[0] === "MANUAL";
  const ALL_AUTO = CONTENT_SOURCES.map((s) => s.value);

  // "Manual" is exclusive: it means no AI-generated content, the owner adds it later.
  function toggleSource(value) {
    setSources((prev) => {
      if (value === "MANUAL") return prev.includes("MANUAL") ? ALL_AUTO : ["MANUAL"];
      const without = prev.filter((s) => s !== "MANUAL");
      return without.includes(value) ? without.filter((s) => s !== value) : [...without, value];
    });
    setFieldErrors((fe) => ({ ...fe, sources: undefined }));
  }

  function choosePathType(value) {
    setPathType(value);
    if (value === "MANUAL") setSources(["MANUAL"]);
    else if (sources.length === 1 && sources[0] === "MANUAL") setSources(ALL_AUTO);
  }

  function stopAnimation() {
    clearInterval(timerRef.current);
    clearTimeout(pollRef.current);
  }

  function backToForm(message) {
    stopAnimation();
    submittingRef.current = false;
    if (!mountedRef.current) return;
    if (message) setError(message);
    setStep("form");
  }

  function validate() {
    const fe = {};
    const t = targetRole.trim();
    if (!t) fe.target = "Tell us your target role, skill, task or certification first.";
    else if (t.length < 2) fe.target = "Target is too short — use at least 2 characters.";
    else if (t.length > TARGET_MAX) fe.target = `Keep the target under ${TARGET_MAX} characters.`;
    if (brief.trim().length > BRIEF_MAX) fe.brief = `Keep the brief under ${BRIEF_MAX} characters.`;
    if (sources.length === 0) fe.sources = "Pick at least one content source.";
    if (durValue !== "") {
      const n = Number(durValue);
      const unit = DURATION_UNITS.find((u) => u.value === durUnit);
      if (!Number.isInteger(n) || n < 1) fe.duration = "Duration must be a whole number of at least 1.";
      else if (n > unit.max) fe.duration = `Maximum is ${unit.max} ${unit.label.toLowerCase()}.`;
    } else if (isManual) {
      fe.duration = "Enter the duration for a manual roadmap.";
    }
    setFieldErrors(fe);
    if (fe.target) targetInputRef.current?.focus();
    return Object.keys(fe).length === 0;
  }

  async function generate() {
    if (submittingRef.current) return;
    setError("");
    if (!validate()) return;
    submittingRef.current = true;

    setStep("building");
    setPct(0);
    setStageIdx(0);
    setRequestDone(false);
    setResultId(null);

    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setPct((p) => {
        const next = Math.min(p + 4, 90);
        setStageIdx(Math.min(BUILD_STAGES.length - 1, Math.floor((next / 100) * BUILD_STAGES.length)));
        return next;
      });
    }, 220);

    try {
      const shell = await roadmapService.generateRoadmap({
        domain,
        pathType,
        targetRole: targetRole.trim(),
        // Optional extra context (course/role details, goals, level…).
        ...(brief.trim() ? { brief: brief.trim() } : {}),
        language: "English",
        contentSources: sources,
        fromLibrary: false,
        ...(durValue !== "" ? { durationValue: Number(durValue), durationUnit: durUnit } : {}),
      });
      if (!mountedRef.current) return;
      if (!shell || shell.id == null) {
        backToForm("Couldn't generate that roadmap — try again.");
        return;
      }
      if (shell.status === "READY") {
        finishBuilding(shell.id);
        return;
      }
      if (shell.status === "FAILED") {
        backToForm("Something went wrong generating this roadmap — try again.");
        return;
      }
      pollUntilReady(shell.id);
    } catch (err) {
      backToForm();
      if (!mountedRef.current) return;
      const planError = parsePlanError(err);
      if (planError) setUpgradeModalConfig(planError);
      else setError(err?.message || "Couldn't generate that roadmap — try again.");
    }
  }

  function finishBuilding(id) {
    stopAnimation();
    submittingRef.current = false;
    if (!mountedRef.current) return;
    setPct(100);
    setStageIdx(BUILD_STAGES.length);
    setResultId(id);
    setRequestDone(true);
  }

  function pollUntilReady(id, attempt = 0) {
    if (attempt >= MAX_POLL_ATTEMPTS) {
      backToForm("This is taking longer than usual — check 'My roadmaps' shortly, it should be ready.");
      return;
    }
    clearTimeout(pollRef.current);
    pollRef.current = setTimeout(async () => {
      if (!mountedRef.current) return;
      try {
        const roadmap = await roadmapService.getRoadmapById(id);
        if (!mountedRef.current) return;
        if (roadmap?.status === "READY") finishBuilding(id);
        else if (roadmap?.status === "FAILED") backToForm("Something went wrong generating this roadmap — try again.");
        else pollUntilReady(id, attempt + 1);
      } catch (err) {
        backToForm(err?.message || "Couldn't check roadmap status — try again.");
      }
    }, POLL_MS);
  }

  if (step === "building") {
    return (
      <div className="ru-scope" ref={scopeRef} style={ruAccentStyle(cfg)}>
        <div className="ru-stage">
          <section className="ru-hero">
            <div className="ru-hero-main">
              <span className="ru-eyebrow"><Wand2 size={13} /> Generating</span>
              <h1>Building: {targetRole.trim() || "New roadmap"}</h1>
              <p className="ru-lede">
                Ranking sources, checking difficulty and duration, removing duplicates, sequencing prerequisites.
              </p>
            </div>
          </section>

          <div className="ru-panel" style={{ textAlign: "center", padding: "40px 20px" }} aria-live="polite">
            <span className="ru-tile ru-tone-purple" style={{ width: 52, height: 52, borderRadius: 14, marginBottom: 14 }}>
              {requestDone ? <Check size={24} /> : <Loader2 size={24} className="ru-spin" />}
            </span>
            <h3>{requestDone ? "Your roadmap is ready" : "Engine is assembling your path"}</h3>

            <div className="ru-rail">
              {BUILD_STAGES.map((label, i) => (
                <RailStep
                  key={label}
                  label={label}
                  state={i < stageIdx ? "done" : i === stageIdx ? "now" : ""}
                  last={i === BUILD_STAGES.length - 1}
                />
              ))}
            </div>

            <div
              className="ru-build-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label="Roadmap generation progress"
            >
              <div className="ru-build-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <p className="ru-build-pct">{pct < 100 ? `Processing… ${pct}%` : "Done"}</p>
          </div>

          <div className="ru-btn-row" style={{ justifyContent: "center" }}>
            <button
              type="button"
              className="ru-btn ru-btn-primary"
              disabled={!requestDone || resultId == null}
             onClick={() => go(`${cfg.basePath}/${resultId}`)}
            >
              {requestDone ? (
                <>
                  <Check size={16} /> View your roadmap <ArrowRight size={16} />
                </>
              ) : (
                <>
                  <Loader2 size={16} className="ru-spin" /> Generating…
                </>
              )}
            </button>
          </div>
        </div>
        {ToastEl}
      </div>
    );
  }

  const trimmedLen = targetRole.trim().length;

  return (
    <div className="ru-scope" ref={scopeRef} style={ruAccentStyle(cfg)}>
      <div className="ru-stage">
        <section className="ru-hero">
          <div className="ru-hero-main">
            <span className="ru-eyebrow"><Sparkles size={13} /> Step-by-step generator</span>
            <h1>Build your roadmap</h1>
            <p className="ru-lede">
              Three quick choices. The engine pulls from video, articles, PDFs and practice sets — not just one source.
            </p>
          </div>
        </section>

        <section className="ru-panel">
          <StepHead n={1} title="Pick a domain" sub="Which world should the roadmap draw from?" />
          <div className="ru-grid-cards" role="radiogroup" aria-label="Domain">
            {DOMAINS.map((d) => (
              <button
                type="button"
                key={d}
                role="radio"
                aria-checked={domain === d}
                className={`ru-opt-card${domain === d ? " selected" : ""}`}
                onClick={() => setDomain(d)}
              >
                <span className="ru-check"><Check size={12} /></span>
                <div className="ru-oc-title">{d}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="ru-panel">
          <StepHead
            n={2}
            title="Choose your path type"
            sub={
              role === "student"
                ? "Job Profile, Skill, Task or Certification — pick based on how deep you want to go."
                : "Same four types as everyone, plus Course/Batch for cohort-style teaching."
            }
          />
          <div className="ru-grid-cards" role="radiogroup" aria-label="Path type">
            {pathTypes.map((t) => (
              <button
                type="button"
                key={t.value}
                role="radio"
                aria-checked={pathType === t.value}
                className={`ru-opt-card${pathType === t.value ? " selected" : ""}`}
                onClick={() => choosePathType(t.value)}
              >
                <span className="ru-check"><Check size={12} /></span>
                <div className="ru-oc-title">
                  {t.label} <span className="ru-oc-tag">{t.tag}</span>
                </div>
                <div className="ru-oc-desc">{t.desc}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="ru-panel">
          <StepHead n={3} title="Tell us your target" sub="Type a role, skill, task or certification. Use the brief below for extra details." />
          <label className="ru-field-label" htmlFor="ru-target" style={{ marginTop: 0 }}>
            Target
          </label>
          <input
            id="ru-target"
            ref={targetInputRef}
            type="text"
            className={`ru-input${fieldErrors.target ? " invalid" : ""}`}
            placeholder="e.g. Full-stack Developer"
            value={targetRole}
            maxLength={TARGET_MAX + 20}
            autoComplete="off"
            enterKeyHint="go"
            aria-invalid={!!fieldErrors.target}
            aria-describedby="ru-target-meta"
            onChange={(e) => {
              setTargetRole(e.target.value);
              if (fieldErrors.target) setFieldErrors((fe) => ({ ...fe, target: undefined }));
              if (error) setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                generate();
              }
            }}
          />
          <div className="ru-field-meta" id="ru-target-meta">
            <span className="ru-field-error" style={{ marginTop: 0 }}>{fieldErrors.target || ""}</span>
            <span style={{ color: trimmedLen > TARGET_MAX ? "var(--ru-red)" : undefined }}>
              {trimmedLen}/{TARGET_MAX}
            </span>
          </div>

          <label className="ru-field-label" htmlFor="ru-brief">
            Brief / context <span style={{ fontWeight: 400, color: "var(--ru-muted)" }}>(optional)</span>
          </label>
          <textarea
            id="ru-brief"
            className={`ru-input ru-textarea${fieldErrors.brief ? " invalid" : ""}`}
            rows={4}
            placeholder="Add details that help us tailor the roadmap — current level, goals, tools to cover, course outline, etc."
            value={brief}
            maxLength={BRIEF_MAX + 50}
            onChange={(e) => {
              setBrief(e.target.value);
              if (fieldErrors.brief) setFieldErrors((fe) => ({ ...fe, brief: undefined }));
            }}
          />
          <div className="ru-field-meta">
            <span className="ru-field-error" style={{ marginTop: 0 }}>{fieldErrors.brief || ""}</span>
            <span style={{ color: brief.trim().length > BRIEF_MAX ? "var(--ru-red)" : undefined }}>
              {brief.trim().length}/{BRIEF_MAX}
            </span>
          </div>

          <label className="ru-field-label" htmlFor="ru-dur">
            Duration {isManual ? <span className="ru-req">*</span> : <span style={{ fontWeight: 400, color: "var(--ru-muted)" }}>(optional)</span>}
          </label>
          <div className="ru-dur-row">
            <input
              id="ru-dur"
              type="number"
              min="1"
              inputMode="numeric"
              className={`ru-input${fieldErrors.duration ? " invalid" : ""}`}
              placeholder="e.g. 6"
              value={durValue}
              onChange={(e) => {
                setDurValue(e.target.value);
                if (fieldErrors.duration) setFieldErrors((fe) => ({ ...fe, duration: undefined }));
              }}
            />
            <select className="ru-input ru-select" value={durUnit} aria-label="Duration unit" onChange={(e) => setDurUnit(e.target.value)}>
              {DURATION_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </div>
          {fieldErrors.duration && <div className="ru-field-error">{fieldErrors.duration}</div>}

          <span className="ru-field-label">Content sources</span>
          <div className="ru-card-sub">
            {isManual
              ? "Manual: we create the empty structure — you add modules, topics, videos, PDFs and links yourself."
              : "This is where we go further than a single-platform curator."}
          </div>
          <div className="ru-chip-row" role="group" aria-label="Content sources">
            {[...CONTENT_SOURCES, MANUAL_SOURCE].map((s) => {
              const on = sources.includes(s.value);
              const Icon = SOURCE_ICON[s.value];
              return (
                <button
                  type="button"
                  key={s.value}
                  aria-pressed={on}
                  className={`ru-chip${on ? " selected" : ""}`}
                  onClick={() => toggleSource(s.value)}
                >
                  {on ? <Check size={14} /> : Icon ? <Icon size={14} /> : s.icon} {s.label}
                </button>
              );
            })}
          </div>
          {fieldErrors.sources && <div className="ru-field-error">{fieldErrors.sources}</div>}
        </section>

        {error && (
          <div className="ru-error" role="alert">
            <AlertCircle size={18} /> <span>{error}</span>
          </div>
        )}

        <div className="ru-btn-row">
                    <button type="button" className="ru-btn ru-btn-ghost" onClick={() => go(cfg.basePath)}>
            <ArrowLeft size={16} /> Back
          </button>
          <button type="button" className="ru-btn ru-btn-primary" onClick={generate}>
            Generate roadmap <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {upgradeModalConfig && (
        <UpgradeModal
          isOpen={!!upgradeModalConfig}
          onClose={() => setUpgradeModalConfig(null)}
          planType={upgradeModalConfig.planType}
          userId={getUserIdFromToken()}
          currentPlan={usage?.tier || "free"}
          availableTargetPlans={["pro", "premium"].filter((p) => p !== usage?.tier)}
          featureLabel={upgradeModalConfig.message}
          onSuccess={() => {
            setUpgradeModalConfig(null);
            roadmapService
              .getUsageStatus()
              .then((d) => mountedRef.current && setUsage(d))
              .catch(() => {});
          }}
        />
      )}

      {ToastEl}
    </div>
  );
}

function StepHead({ n, title, sub }) {
  return (
    <div className="ru-step-head">
      <span className="ru-step-num">{n}</span>
      <div style={{ minWidth: 0 }}>
        <h3>{title}</h3>
        <div className="ru-sub">{sub}</div>
      </div>
    </div>
  );
}

function RailStep({ label, state, last }) {
  return (
    <>
      <div className="ru-rail-step">
        <div className={`ru-rail-node ${state}`}>{state === "done" ? <Check size={14} /> : ""}</div>
        <span className="ru-rail-label">{label}</span>
      </div>
      {!last && <div className={`ru-rail-track ${state === "done" ? "done" : ""}`} />}
    </>
  );
}
