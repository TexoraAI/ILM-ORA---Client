"use client";

// Setup form for a practice attempt. Opens as a ResponsiveModal (dialog on
// desktop, bottom sheet on phones). Validates before sending, shows
// "Preparing your questions…" while the AI generates, and offers Retry on failure.
import React, { useEffect, useId, useMemo, useState } from "react";
import { Loader2, Minus, Plus, Sparkles } from "lucide-react";
import { Button, FONT_FAMILY, FONT_SIZE, FONT_WEIGHT, RADIUS, CLAUDE_ACCENT, CLAUDE_ACCENT_SOFT } from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import { parsePlanError } from "@/services/planErrorHandler";
import { startPractice } from "@/services/practiceService";
import {
  MODES,
  MODE_LABEL,
  EXAM_TYPES,
  DIFFICULTIES,
  COUNT_MIN,
  COUNT_MAX,
  TOPIC_MAX,
  TIMER_MIN,
  TIMER_MAX,
  Chip,
  apiErrorMessage,
  inputStyle,
  labelStyle,
  modalVars,
} from "./practiceShared";

const DEFAULTS = {
  examType: "GENERAL",
  subject: "",
  topic: "",
  difficulty: "MEDIUM",
  count: "10",
  timerEnabled: false,
  timerMinutes: "15",
};

const toInt = (v) => {
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
};

export function validateSetup(form) {
  const errors = {};
  if (!form.subject.trim()) errors.subject = "Enter a subject, for example Physics.";
  else if (form.subject.trim().length > TOPIC_MAX) errors.subject = `Keep the subject under ${TOPIC_MAX} characters.`;
  if (!form.topic.trim()) errors.topic = "Enter a topic, for example Newton's laws.";
  else if (form.topic.trim().length > TOPIC_MAX) errors.topic = `Keep the topic under ${TOPIC_MAX} characters.`;
  const count = toInt(form.count);
  if (!(count >= COUNT_MIN && count <= COUNT_MAX)) errors.count = `Choose between ${COUNT_MIN} and ${COUNT_MAX} questions.`;
  if (form.timerEnabled) {
    const m = toInt(form.timerMinutes);
    if (!(m >= TIMER_MIN && m <= TIMER_MAX)) errors.timerMinutes = `Choose between ${TIMER_MIN} and ${TIMER_MAX} minutes.`;
  }
  return errors;
}

/**
 * @param {{open:boolean, mode:string, t:object, initial?:object, onClose:()=>void,
 *   onStarted:(attemptId:string|number)=>void, onPlanError:(planError:object)=>void}} props
 */
export default function PracticeSetupForm({ open, mode, t, initial, onClose, onStarted, onPlanError }) {
  const [form, setForm] = useState(DEFAULTS);
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState("form"); // "form" | "loading" | "error"
  const [serverError, setServerError] = useState("");
  const baseId = useId();

  // Reset every time the modal opens (prefill from `initial` for "Fresh questions").
  useEffect(() => {
    if (!open) return;
    setForm({ ...DEFAULTS, ...(initial || {}) });
    setTouched(false);
    setPhase("form");
    setServerError("");
  }, [open, mode, initial]);

  const errors = useMemo(() => validateSetup(form), [form]);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const bump = (key, delta, min, max) =>
    setForm((f) => {
      const cur = toInt(f[key]);
      const base = Number.isNaN(cur) ? min : cur;
      return { ...f, [key]: String(Math.min(max, Math.max(min, base + delta))) };
    });

  const submit = async () => {
    setTouched(true);
    if (Object.keys(errors).length > 0) return;
    setPhase("loading");
    setServerError("");
    try {
      const { attemptId } = await startPractice({
        mode,
        examType: form.examType,
        subject: form.subject.trim(),
        topic: form.topic.trim(),
        difficulty: form.difficulty,
        questionCount: toInt(form.count),
        timerEnabled: form.timerEnabled,
        timerMinutes: form.timerEnabled ? toInt(form.timerMinutes) : null,
      });
      if (!attemptId) throw new Error("missing attempt id");
      onStarted(attemptId);
    } catch (err) {
      const planError = parsePlanError(err);
      if (planError) {
        onPlanError(planError);
        return;
      }
      setServerError(apiErrorMessage(err, "We couldn't prepare your questions. Try again in a moment."));
      setPhase("error");
    }
  };

  const showErr = (key) => (touched && errors[key] ? errors[key] : null);
  const loading = phase === "loading";

  const footer =
    phase === "form" ? (
      <>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" icon={Sparkles} onClick={submit}>
          Start quiz
        </Button>
      </>
    ) : phase === "error" ? (
      <>
        <Button variant="secondary" onClick={() => setPhase("form")}>
          Edit settings
        </Button>
        <Button variant="primary" onClick={submit}>
          Try again
        </Button>
      </>
    ) : null;

  return (
    <ResponsiveModal
      open={open}
      onClose={loading ? undefined : onClose}
      title={MODE_LABEL[mode] || "Practice quiz"}
      footer={footer}
      maxWidth={560}
      closeOnBackdrop={!loading}
      hideClose={loading}
      panelStyle={modalVars(t)}
    >
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "36px 0", fontFamily: FONT_FAMILY }}
        >
          <Loader2 size={26} className="pq-spin" color={CLAUDE_ACCENT} aria-hidden="true" />
          <p style={{ margin: 0, fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>Preparing your questions…</p>
          <p style={{ margin: 0, fontSize: FONT_SIZE.bodySmall, color: t.textSub, textAlign: "center" }}>
            This can take up to a minute. Keep this window open.
          </p>
        </div>
      ) : phase === "error" ? (
        <div role="alert" style={{ padding: "20px 0", fontFamily: FONT_FAMILY }}>
          <p style={{ margin: "0 0 6px", fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold, color: t.overdueText }}>
            We couldn't prepare your questions
          </p>
          <p style={{ margin: 0, fontSize: FONT_SIZE.body, color: t.textSub }}>{serverError}</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18, fontFamily: FONT_FAMILY }}>
          {mode === MODES.EXAM ? (
            <div>
              <Chip t={t} tone="accent" icon={Sparkles}>
                Exam-style (AI generated)
              </Chip>
            </div>
          ) : null}

          <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
            <legend style={{ ...labelStyle(t), marginBottom: 8, padding: 0 }}>Exam type</legend>
            <ChipGroup t={t} options={EXAM_TYPES} value={form.examType} onChange={set("examType")} label="Exam type" />
          </fieldset>

          <Field t={t} id={`${baseId}-subject`} label="Subject" error={showErr("subject")}>
            <input
              id={`${baseId}-subject`}
              type="text"
              value={form.subject}
              maxLength={TOPIC_MAX + 20}
              placeholder="Physics"
              aria-invalid={!!showErr("subject")}
              aria-describedby={showErr("subject") ? `${baseId}-subject-err` : undefined}
              onChange={(e) => set("subject")(e.target.value)}
              style={inputStyle(t, !!showErr("subject"))}
            />
          </Field>

          <Field t={t} id={`${baseId}-topic`} label="Topic" error={showErr("topic")}>
            <input
              id={`${baseId}-topic`}
              type="text"
              value={form.topic}
              maxLength={TOPIC_MAX + 20}
              placeholder="Newton's laws of motion"
              aria-invalid={!!showErr("topic")}
              aria-describedby={showErr("topic") ? `${baseId}-topic-err` : undefined}
              onChange={(e) => set("topic")(e.target.value)}
              style={inputStyle(t, !!showErr("topic"))}
            />
          </Field>

          <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
            <legend style={{ ...labelStyle(t), marginBottom: 8, padding: 0 }}>Difficulty</legend>
            <ChipGroup t={t} options={DIFFICULTIES} value={form.difficulty} onChange={set("difficulty")} label="Difficulty" />
          </fieldset>

          <Field t={t} id={`${baseId}-count`} label={`Number of questions (${COUNT_MIN}–${COUNT_MAX})`} error={showErr("count")}>
            <Stepper
              t={t}
              id={`${baseId}-count`}
              value={form.count}
              min={COUNT_MIN}
              max={COUNT_MAX}
              invalid={!!showErr("count")}
              describedBy={showErr("count") ? `${baseId}-count-err` : undefined}
              onChange={set("count")}
              onBump={(d) => bump("count", d, COUNT_MIN, COUNT_MAX)}
              unitLabel="questions"
            />
          </Field>

          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <span id={`${baseId}-timer-label`} style={labelStyle(t)}>
                Timer
              </span>
              <Switch t={t} checked={form.timerEnabled} onChange={set("timerEnabled")} labelledBy={`${baseId}-timer-label`} />
            </div>
            {form.timerEnabled ? (
              <div style={{ marginTop: 10 }}>
                <Field t={t} id={`${baseId}-minutes`} label={`Minutes (${TIMER_MIN}–${TIMER_MAX})`} error={showErr("timerMinutes")}>
                  <Stepper
                    t={t}
                    id={`${baseId}-minutes`}
                    value={form.timerMinutes}
                    min={TIMER_MIN}
                    max={TIMER_MAX}
                    invalid={!!showErr("timerMinutes")}
                    describedBy={showErr("timerMinutes") ? `${baseId}-minutes-err` : undefined}
                    onChange={set("timerMinutes")}
                    onBump={(d) => bump("timerMinutes", d, TIMER_MIN, TIMER_MAX)}
                    unitLabel="minutes"
                  />
                </Field>
                <p style={{ margin: "6px 0 0", fontSize: FONT_SIZE.caption, color: t.textMuted }}>
                  The quiz submits by itself when the timer reaches zero.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </ResponsiveModal>
  );
}

/* ================= pieces ================= */

function Field({ t, id, label, error, children }) {
  return (
    <div>
      <label htmlFor={id} style={{ ...labelStyle(t), display: "block", marginBottom: 6 }}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" style={{ margin: "6px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.overdueText, fontFamily: FONT_FAMILY }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Single-select chips (radio group). Arrow keys move the selection. */
export function ChipGroup({ t, options, value, onChange, label }) {
  const onKey = (e, idx) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowDown" && e.key !== "ArrowLeft" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const next = options[(idx + dir + options.length) % options.length];
    onChange(next.value);
    e.currentTarget.parentElement?.querySelector(`[data-value="${next.value}"]`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {options.map((o, idx) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            data-value={o.value}
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, idx)}
            style={{
              height: 34,
              padding: "0 14px",
              borderRadius: RADIUS.pill,
              fontFamily: FONT_FAMILY,
              fontSize: FONT_SIZE.bodySmall,
              fontWeight: FONT_WEIGHT.semibold,
              cursor: "pointer",
              color: selected ? CLAUDE_ACCENT : t.textSub,
              background: selected ? CLAUDE_ACCENT_SOFT : t.pillBg,
              border: `1px solid ${selected ? CLAUDE_ACCENT : t.pillBorder}`,
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Stepper({ t, id, value, min, max, invalid, describedBy, onChange, onBump, unitLabel }) {
  const btn = {
    width: 40,
    height: 40,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS.button,
    border: `1px solid ${t.border}`,
    background: t.inputBg,
    color: t.text,
    cursor: "pointer",
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <button type="button" style={btn} onClick={() => onBump(-1)} aria-label={`Fewer ${unitLabel}`}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        style={{ ...inputStyle(t, invalid), width: 96, textAlign: "center" }}
      />
      <button type="button" style={btn} onClick={() => onBump(1)} aria-label={`More ${unitLabel}`}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function Switch({ t, checked, onChange, labelledBy }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      style={{
        width: 44,
        height: 26,
        padding: 2,
        borderRadius: RADIUS.pill,
        border: `1px solid ${checked ? CLAUDE_ACCENT : t.border}`,
        background: checked ? CLAUDE_ACCENT : t.pillBg,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: checked ? "flex-end" : "flex-start",
      }}
    >
      <span style={{ width: 20, height: 20, borderRadius: "50%", background: checked ? t.cardBg : t.textMuted, display: "block" }} />
    </button>
  );
}
