"use client";

// Result page — /student/practice/result/[id]
// Score cards, pass/fail badge (>= 50 %), per-question review with
// "Report this question", and two ways to go again.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Flag, RotateCcw, Shuffle, SkipForward, Target, Trophy, XCircle } from "lucide-react";
import {
  Badge,
  Button,
  PageContainer,
  StatCard,
  FONT_FAMILY,
  FONT_SIZE,
  FONT_WEIGHT,
  LINE_HEIGHT,
} from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import { useNavigate } from "@/lib/routerCompat";
import { parsePlanError } from "@/services/planErrorHandler";
import { getPracticeAttempt, reportPracticeQuestion, startPractice } from "@/services/practiceService";
import {
  DIFFICULTIES,
  MODE_LABEL,
  PASS_PERCENT,
  PRACTICE_PATH,
  Chip,
  ErrorState,
  LoadingState,
  PageHero,
  PracticeStyles,
  PracticeUpgradeModal,
  apiErrorMessage,
  cardStyle,
  inputStyle,
  isPassed,
  labelStyle,
  modalVars,
  routeTo,
  useAttemptId,
  usePracticeTheme,
} from "./practiceShared";

const norm = (s) => String(s ?? "").trim().toLowerCase();

/** "correct" | "wrong" | "skipped" for one reviewed question. */
function outcome(q) {
  if (q.yourAnswer === null || q.yourAnswer === "") return "skipped";
  if (q.isCorrect === true) return "correct";
  if (q.isCorrect === false) return "wrong";
  return norm(q.yourAnswer) === norm(q.correctAnswer) ? "correct" : "wrong";
}

export default function PracticeResult({ attemptId: attemptIdProp }) {
  const { t, mode: themeMode } = usePracticeTheme();
  const navigate = useNavigate();
  const attemptId = useAttemptId(attemptIdProp);

  const [state, setState] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(null);
  const [reported, setReported] = useState({}); // questionId -> true
  const [reportFor, setReportFor] = useState(null); // question being reported
  const [reportText, setReportText] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState("");
  const [planError, setPlanError] = useState(null);

  const load = useCallback(async () => {
    if (!attemptId) {
      setLoadError("We couldn't find which result to open.");
      setState("error");
      return;
    }
    setState("loading");
    try {
      const a = await getPracticeAttempt(attemptId);
      if (a.status !== "SUBMITTED") {
        navigate(routeTo(PRACTICE_PATH.attempt(attemptId)), { replace: true });
        return;
      }
      setAttempt(a);
      setReported(Object.fromEntries(a.questions.filter((q) => q.reported).map((q) => [q.id, true])));
      setState("ready");
    } catch (err) {
      setLoadError(apiErrorMessage(err, "We couldn't load this result. Try again."));
      setState("error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { correct: 0, wrong: 0, skipped: 0 };
    (attempt?.questions || []).forEach((q) => {
      c[outcome(q)] += 1;
    });
    return c;
  }, [attempt]);

  const shell = (children) => (
    <PageContainer mode={themeMode} pageBg={t.pageBg} textColor={t.text}>
      <PracticeStyles />
      <div className="pq-root">{children}</div>
    </PageContainer>
  );

  if (state === "loading") return shell(<LoadingState t={t} label="Loading your result…" />);
  if (state === "error") {
    return shell(<ErrorState t={t} title="We couldn't load this result" message={loadError} onRetry={load} retryLabel="Try again" />);
  }

  const total = attempt.total || attempt.questions.length;
  const score = attempt.score ?? counts.correct;
  const percentage = attempt.percentage ?? (total ? Math.round((score / total) * 1000) / 10 : 0);
  const passed = isPassed(percentage);
  const diffLabel = DIFFICULTIES.find((d) => d.value === attempt.difficulty)?.label || attempt.difficulty;

  /* ---------- actions ---------- */
  const tryAgain = async () => {
    setRetrying(true);
    setRetryError("");
    try {
      const { attemptId: newId } = await startPractice({
        mode: attempt.mode,
        examType: attempt.examType,
        subject: attempt.subject,
        topic: attempt.topic,
        difficulty: attempt.difficulty,
        questionCount: attempt.questionCount || total,
        timerEnabled: !!attempt.timerEnabled,
        timerMinutes: attempt.timerEnabled ? attempt.timerMinutes : null,
      });
      if (!newId) throw new Error("missing attempt id");
      navigate(routeTo(PRACTICE_PATH.attempt(newId)));
    } catch (err) {
      const pe = parsePlanError(err);
      if (pe) setPlanError(pe);
      else setRetryError(apiErrorMessage(err, "We couldn't prepare new questions. Try again in a moment."));
      setRetrying(false);
    }
  };

  const freshQuestions = () =>
    navigate(
      routeTo(PRACTICE_PATH.hub, {
        mode: attempt.mode,
        examType: attempt.examType,
        subject: attempt.subject,
        topic: attempt.topic,
        difficulty: attempt.difficulty,
        count: String(attempt.questionCount || total),
        timer: attempt.timerEnabled ? "1" : "0",
        minutes: String(attempt.timerMinutes || 15),
      })
    );

  const openReport = (q) => {
    setReportFor(q);
    setReportText("");
    setReportError("");
  };

  const sendReport = async () => {
    if (!reportFor) return;
    setReportBusy(true);
    setReportError("");
    try {
      await reportPracticeQuestion(reportFor.id, reportText.trim());
      setReported((r) => ({ ...r, [reportFor.id]: true }));
      setReportFor(null);
    } catch (err) {
      if (err?.response?.status === 409) {
        setReported((r) => ({ ...r, [reportFor.id]: true }));
        setReportFor(null);
      } else {
        setReportError(apiErrorMessage(err, "We couldn't send your report. Try again."));
      }
    } finally {
      setReportBusy(false);
    }
  };

  const stats = [
    { label: "Score", numericValue: score, change: `out of ${total}`, icon: Trophy, colorKey: "blue" },
    { label: "Accuracy", numericValue: percentage, isPercent: true, change: passed ? "Passed" : `Pass mark is ${PASS_PERCENT}%`, icon: Target, colorKey: "green" },
    { label: "Wrong", numericValue: counts.wrong, change: counts.wrong === 1 ? "question" : "questions", icon: XCircle, colorKey: "red" },
    { label: "Skipped", numericValue: counts.skipped, change: counts.skipped === 1 ? "question" : "questions", icon: SkipForward, colorKey: "amber" },
  ];

  return shell(
    <>
      <PageHero
        t={t}
        title="Your result"
        subtitle={[attempt.topic, attempt.subject, MODE_LABEL[attempt.mode], diffLabel].filter(Boolean).join(", ")}
        right={<Badge tone={passed ? "success" : "danger"}>{passed ? "Passed" : "Not passed"}</Badge>}
      />

      <div className="stat-grid" style={{ marginBottom: 20 }}>
        {stats.map((s) => (
          <StatCard key={s.label} stat={s} index={0} loading={false} />
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: retryError ? 10 : 20 }}>
        <Button variant="primary" icon={RotateCcw} disabled={retrying} onClick={tryAgain}>
          {retrying ? "Preparing new questions…" : "Try again (new questions)"}
        </Button>
        <Button variant="secondary" icon={Shuffle} disabled={retrying} onClick={freshQuestions}>
          Fresh questions
        </Button>
        <Button variant="ghost" icon={ArrowLeft} onClick={() => navigate(routeTo(PRACTICE_PATH.hub))}>
          Back to practice
        </Button>
      </div>
      {retryError ? (
        <p role="alert" style={{ margin: "0 0 20px", fontSize: FONT_SIZE.body, color: t.overdueText, fontFamily: FONT_FAMILY }}>
          {retryError}
        </p>
      ) : null}

      <h2 style={{ margin: "0 0 12px", fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold, fontFamily: FONT_FAMILY, color: t.text }}>
        Review your answers
      </h2>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        {attempt.questions.map((q, i) => {
          const o = outcome(q);
          const isReported = !!reported[q.id];
          return (
            <li key={q.id} style={{ ...cardStyle(t), padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                <span style={{ ...labelStyle(t) }}>Question {i + 1}</span>
                <Chip t={t} tone={o === "correct" ? "success" : o === "wrong" ? "danger" : "neutral"}>
                  {o === "correct" ? "Correct" : o === "wrong" ? "Incorrect" : "Skipped"}
                </Chip>
              </div>
              <p
                style={{
                  margin: "0 0 14px",
                  fontSize: FONT_SIZE.body,
                  fontWeight: FONT_WEIGHT.semibold,
                  lineHeight: LINE_HEIGHT.body,
                  color: t.text,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  fontFamily: FONT_FAMILY,
                }}
              >
                {q.text}
              </p>
              <dl style={{ margin: 0, display: "grid", gap: 10, fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.body }}>
                <AnswerRow t={t} term="Your answer" tone={o === "correct" ? "good" : o === "wrong" ? "bad" : "none"}>
                  {q.yourAnswer || "No answer"}
                </AnswerRow>
                {o !== "correct" && q.correctAnswer ? (
                  <AnswerRow t={t} term="Correct answer" tone="good">
                    {q.correctAnswer}
                  </AnswerRow>
                ) : null}
                {q.explanation ? (
                  <AnswerRow t={t} term="Explanation" tone="none">
                    {q.explanation}
                  </AnswerRow>
                ) : null}
              </dl>
              <div style={{ marginTop: 12 }}>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Flag}
                  disabled={isReported}
                  onClick={() => openReport(q)}
                  aria-label={isReported ? `Question ${i + 1} reported` : `Report question ${i + 1}`}
                >
                  {isReported ? "Reported" : "Report this question"}
                </Button>
              </div>
            </li>
          );
        })}
      </ol>

      <ResponsiveModal
        open={!!reportFor}
        onClose={reportBusy ? undefined : () => setReportFor(null)}
        title="Report this question"
        maxWidth={480}
        panelStyle={modalVars(t)}
        footer={
          <>
            <Button variant="secondary" disabled={reportBusy} onClick={() => setReportFor(null)}>
              Cancel
            </Button>
            <Button variant="primary" icon={Flag} disabled={reportBusy} onClick={sendReport}>
              {reportBusy ? "Sending…" : "Send report"}
            </Button>
          </>
        }
      >
        <div style={{ fontFamily: FONT_FAMILY }}>
          <label htmlFor="pq-report-text" style={{ ...labelStyle(t), display: "block", marginBottom: 6 }}>
            What is wrong with it? (optional)
          </label>
          <textarea
            id="pq-report-text"
            rows={4}
            maxLength={500}
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="For example: the correct answer is wrong, or the question is unclear."
            style={{ ...inputStyle(t), height: "auto", padding: 12, resize: "vertical", lineHeight: LINE_HEIGHT.body }}
          />
          {reportError ? (
            <p role="alert" style={{ margin: "8px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
              {reportError}
            </p>
          ) : null}
        </div>
      </ResponsiveModal>

      <PracticeUpgradeModal config={planError} onClose={() => setPlanError(null)} />
    </>
  );
}

function AnswerRow({ t, term, tone, children }) {
  const color = tone === "good" ? t.statusCompletedText : tone === "bad" ? t.overdueText : t.text;
  return (
    <div>
      <dt style={{ fontSize: FONT_SIZE.caption, fontWeight: FONT_WEIGHT.semibold, color: t.textMuted, marginBottom: 2 }}>{term}</dt>
      <dd style={{ margin: 0, color, lineHeight: LINE_HEIGHT.body, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{children}</dd>
    </div>
  );
}
