"use client";

// Attempt page — /student/practice/attempt/[id]
// One question per screen, question palette, timer with auto-submit at 0,
// confirm dialog before submit. Answers live in React state only.
// The correct answer is never shown here (the backend hides it until submit).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Send } from "lucide-react";
import {
  T,
  Button,
  PageContainer,
  FONT_FAMILY,
  FONT_SIZE,
  FONT_WEIGHT,
  LINE_HEIGHT,
  RADIUS,
  CLAUDE_ACCENT,
  CLAUDE_ACCENT_SOFT,
} from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import { useNavigate } from "@/lib/routerCompat";
import { getPracticeAttempt, submitPracticeAttempt } from "@/services/practiceService";
import {
  DIFFICULTIES,
  MODE_LABEL,
  PRACTICE_PATH,
  Chip,
  ErrorState,
  LoadingState,
  PageHero,
  PracticeStyles,
  apiErrorMessage,
  cardStyle,
  formatClock,
  inputStyle,
  modalVars,
  routeTo,
  useAttemptId,
  usePracticeTheme,
} from "./practiceShared";

const isAnswered = (a) => !!a && (a.optionId != null || (typeof a.text === "string" && a.text.trim() !== ""));

export default function PracticeAttempt({ attemptId: attemptIdProp }) {
  const { t, mode: themeMode } = usePracticeTheme();
  const navigate = useNavigate();
  const attemptId = useAttemptId(attemptIdProp);

  const [state, setState] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [remaining, setRemaining] = useState(null);

  const headingRef = useRef(null);
  const movedRef = useRef(false);
  const deadlineRef = useRef(null);
  const autoSubmitRef = useRef(false);
  const submittedRef = useRef(false);

  /* ---------- load ---------- */
  const load = useCallback(async () => {
    if (!attemptId) {
      setLoadError("We couldn't find which quiz to open.");
      setState("error");
      return;
    }
    setState("loading");
    try {
      const a = await getPracticeAttempt(attemptId);
      if (a.status === "SUBMITTED") {
        submittedRef.current = true;
        navigate(routeTo(PRACTICE_PATH.result(attemptId)), { replace: true });
        return;
      }
      if (a.questions.length === 0) {
        setLoadError("This quiz has no questions.");
        setState("error");
        return;
      }
      setAttempt(a);
      if (a.timerEnabled && a.timerMinutes) {
        const secs = a.remainingSeconds ?? a.timerMinutes * 60;
        deadlineRef.current = Date.now() + secs * 1000;
        setRemaining(Math.max(0, Math.ceil(secs)));
      }
      setState("ready");
    } catch (err) {
      setLoadError(apiErrorMessage(err, "We couldn't open this quiz. Try again."));
      setState("error");
    }
    // navigate from routerCompat is a new function each render; only reload when the id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  useEffect(() => {
    load();
  }, [load]);

  /* ---------- submit ---------- */
  const questions = useMemo(() => attempt?.questions || [], [attempt]);
  const answeredCount = useMemo(() => questions.filter((q) => isAnswered(answers[q.id])).length, [questions, answers]);

  const doSubmit = useCallback(async () => {
    if (!attempt || submittedRef.current) return;
    setSubmitting(true);
    setSubmitError("");
    const payload = attempt.questions
      .filter((q) => isAnswered(answers[q.id]))
      .map((q) => {
        const a = answers[q.id];
        return a.optionId != null ? { questionId: q.id, selectedOptionId: a.optionId } : { questionId: q.id, answerText: a.text.trim() };
      });
    try {
      await submitPracticeAttempt(attempt.id ?? attemptId, payload);
      submittedRef.current = true;
      navigate(routeTo(PRACTICE_PATH.result(attempt.id ?? attemptId)), { replace: true });
    } catch (err) {
      setSubmitError(apiErrorMessage(err, "We couldn't submit your answers. They are still here. Try again."));
      setSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, answers, attemptId]);

  // keep the latest doSubmit for the timer callback
  const doSubmitRef = useRef(doSubmit);
  useEffect(() => {
    doSubmitRef.current = doSubmit;
  }, [doSubmit]);

  /* ---------- timer ---------- */
  useEffect(() => {
    if (state !== "ready" || deadlineRef.current == null) return undefined;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0 && !autoSubmitRef.current) {
        autoSubmitRef.current = true;
        setTimeUp(true);
        setConfirmOpen(true);
        doSubmitRef.current();
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state]);

  /* ---------- warn before leaving with unsent answers ---------- */
  useEffect(() => {
    if (state !== "ready") return undefined;
    const onBeforeUnload = (e) => {
      if (submittedRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [state]);

  /* ---------- move focus to the question when it changes ---------- */
  useEffect(() => {
    if (!movedRef.current) return;
    headingRef.current?.focus();
  }, [idx]);

  const goTo = (i) => {
    movedRef.current = true;
    setIdx(Math.max(0, Math.min(questions.length - 1, i)));
  };

  const setOption = (q, opt) =>
    setAnswers((prev) => ({ ...prev, [q.id]: q.synthetic ? { text: String(opt.id) } : { optionId: opt.id } }));
  const setText = (q, text) => setAnswers((prev) => ({ ...prev, [q.id]: { text } }));

  /* ---------- render ---------- */
  const shell = (children) => (
    <PageContainer mode={themeMode} pageBg={t.pageBg} textColor={t.text}>
      <PracticeStyles />
      <div className="pq-root">{children}</div>
    </PageContainer>
  );

  if (state === "loading") return shell(<LoadingState t={t} label="Opening your quiz…" />);
  if (state === "error") {
    return shell(
      <ErrorState
        t={t}
        title="We couldn't open this quiz"
        message={loadError}
        onRetry={load}
        retryLabel="Try again"
      />
    );
  }

  const q = questions[idx];
  const current = answers[q.id];
  const diffLabel = DIFFICULTIES.find((d) => d.value === attempt.difficulty)?.label || attempt.difficulty;
  const lowTime = remaining !== null && remaining <= 60;
  const unanswered = questions.length - answeredCount;

  return shell(
    <>
      <PageHero
        t={t}
        title={attempt.topic || "Practice quiz"}
        subtitle={[attempt.subject, MODE_LABEL[attempt.mode], diffLabel].filter(Boolean).join(", ")}
        right={
          remaining !== null ? (
            <Chip t={t} tone={lowTime ? "danger" : "neutral"} icon={Clock}>
              <span role="timer" aria-label={`Time left ${formatClock(remaining)}`}>
                {formatClock(remaining)} left
              </span>
            </Chip>
          ) : null
        }
      />

      <div className="pq-attempt-grid">
        {/* ----- question ----- */}
        <section aria-labelledby="pq-q-heading" style={{ ...cardStyle(t), padding: 22, minWidth: 0 }}>
          <p style={{ margin: "0 0 8px", fontSize: FONT_SIZE.bodySmall, color: t.textSub, fontWeight: FONT_WEIGHT.semibold }}>
            Question {idx + 1} of {questions.length}
          </p>
          <h2
            id="pq-q-heading"
            ref={headingRef}
            tabIndex={-1}
            style={{
              margin: "0 0 18px",
              fontSize: FONT_SIZE.sectionTitle,
              fontWeight: FONT_WEIGHT.semibold,
              lineHeight: LINE_HEIGHT.body,
              color: t.text,
              outline: "none",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
            }}
          >
            {q.text}
          </h2>

          {q.options.length > 0 ? (
            <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              <legend style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                Choose one answer
              </legend>
              {q.options.map((opt) => {
                const checked = q.synthetic ? current?.text === String(opt.id) : current?.optionId === opt.id;
                return (
                  <label
                    key={opt.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: "12px 14px",
                      borderRadius: RADIUS.input,
                      cursor: "pointer",
                      background: checked ? CLAUDE_ACCENT_SOFT : t.inputBg,
                      border: `1px solid ${checked ? CLAUDE_ACCENT : t.border}`,
                      color: checked ? T.light.text : t.text,
                      fontSize: FONT_SIZE.body,
                      fontFamily: FONT_FAMILY,
                    }}
                  >
                    <input
                      type="radio"
                      name={`pq-q-${q.id}`}
                      checked={!!checked}
                      onChange={() => setOption(q, opt)}
                      style={{ marginTop: 3, accentColor: CLAUDE_ACCENT }}
                    />
                    <span style={{ overflowWrap: "anywhere" }}>{opt.text}</span>
                  </label>
                );
              })}
            </fieldset>
          ) : q.type === "SHORT_ANSWER" ? (
            <textarea
              aria-label="Your answer"
              rows={4}
              value={current?.text || ""}
              onChange={(e) => setText(q, e.target.value)}
              placeholder="Type your answer"
              style={{ ...inputStyle(t), height: "auto", padding: 12, resize: "vertical", lineHeight: LINE_HEIGHT.body }}
            />
          ) : (
            <input
              type="text"
              aria-label="Your answer"
              value={current?.text || ""}
              onChange={(e) => setText(q, e.target.value)}
              placeholder="Type your answer"
              autoComplete="off"
              style={inputStyle(t)}
            />
          )}

          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 22, flexWrap: "wrap" }}>
            <Button variant="secondary" icon={ChevronLeft} disabled={idx === 0} onClick={() => goTo(idx - 1)}>
              Previous
            </Button>
            {idx < questions.length - 1 ? (
              <Button variant="primary" onClick={() => goTo(idx + 1)}>
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            ) : (
              <Button variant="primary" icon={Send} onClick={() => setConfirmOpen(true)}>
                Review and submit
              </Button>
            )}
          </div>
        </section>

        {/* ----- palette ----- */}
        <aside aria-label="Question palette" style={{ ...cardStyle(t), padding: 18 }}>
          <p style={{ margin: "0 0 4px", fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>Questions</p>
          <p style={{ margin: "0 0 12px", fontSize: FONT_SIZE.bodySmall, color: t.textSub }}>
            {answeredCount} answered, {unanswered} left
          </p>
          <div className="pq-palette">
            {questions.map((item, i) => {
              const done = isAnswered(answers[item.id]);
              const isCurrent = i === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Question ${i + 1}, ${done ? "answered" : "not answered"}`}
                  aria-current={isCurrent ? "step" : undefined}
                  style={{
                    height: 40,
                    borderRadius: RADIUS.button,
                    fontFamily: FONT_FAMILY,
                    fontSize: FONT_SIZE.bodySmall,
                    fontWeight: FONT_WEIGHT.semibold,
                    cursor: "pointer",
                    color: done ? T.light.text : t.textSub,
                    background: done ? CLAUDE_ACCENT_SOFT : t.pillBg,
                    border: `${isCurrent ? 2 : 1}px solid ${isCurrent ? CLAUDE_ACCENT : done ? CLAUDE_ACCENT : t.pillBorder}`,
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 14, margin: "14px 0 16px", fontSize: FONT_SIZE.caption, color: t.textMuted, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 4, background: CLAUDE_ACCENT_SOFT, border: `1px solid ${CLAUDE_ACCENT}` }} />
              Answered
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 4, background: t.pillBg, border: `1px solid ${t.pillBorder}` }} />
              Not answered
            </span>
          </div>
          <Button variant="dark" fullWidth icon={Send} onClick={() => setConfirmOpen(true)}>
            Submit quiz
          </Button>
        </aside>
      </div>

      {/* ----- confirm / time-up dialog ----- */}
      <ResponsiveModal
        open={confirmOpen}
        onClose={submitting || timeUp ? undefined : () => setConfirmOpen(false)}
        closeOnBackdrop={!submitting && !timeUp}
        hideClose={submitting || timeUp}
        title={timeUp ? "Time's up" : "Submit your answers?"}
        maxWidth={440}
        panelStyle={modalVars(t)}
        footer={
          <>
            {!timeUp ? (
              <Button variant="secondary" disabled={submitting} onClick={() => setConfirmOpen(false)}>
                Keep working
              </Button>
            ) : null}
            <Button variant="primary" icon={Send} disabled={submitting} onClick={doSubmit}>
              {submitting ? "Submitting…" : submitError ? "Try again" : timeUp ? "Submit now" : "Submit answers"}
            </Button>
          </>
        }
      >
        <div style={{ fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.body, color: t.text, lineHeight: LINE_HEIGHT.body }}>
          {timeUp ? <p style={{ margin: "0 0 8px" }}>Your time is over. We are submitting what you answered.</p> : null}
          <p style={{ margin: 0 }}>
            You answered {answeredCount} of {questions.length} questions.
            {unanswered > 0 ? ` The ${unanswered} you left blank will count as wrong.` : ""}
          </p>
          {submitError ? (
            <p role="alert" style={{ margin: "12px 0 0", color: t.overdueText }}>
              {submitError}
            </p>
          ) : null}
        </div>
      </ResponsiveModal>
    </>
  );
}
