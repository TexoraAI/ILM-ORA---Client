"use client";

// Practice hub — /student/practice
// Three cards (Topic, Exam, Important), a usage chip from /practice/meta, and
// the setup form. Course assessments are NOT touched; this is a separate area.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronRight, GraduationCap, History, Sparkles, Star } from "lucide-react";
import { Button, PageContainer, FONT_FAMILY, FONT_SIZE, FONT_WEIGHT, RADIUS } from "@/design-system";
import { useNavigate, useSearchParams } from "@/lib/routerCompat";
import { getPracticeMeta } from "@/services/practiceService";
import {
  MODES,
  PRACTICE_PATH,
  Chip,
  PageHero,
  PracticeStyles,
  PracticeUpgradeModal,
  cardStyle,
  routeTo,
  usePracticeTheme,
} from "./practiceShared";
import PracticeSetupForm from "./PracticeSetupForm";

const CARDS = [
  {
    mode: MODES.TOPIC,
    icon: BookOpen,
    title: "Topic quiz",
    text: "Pick a subject and topic. Get fresh questions at the difficulty you choose.",
  },
  {
    mode: MODES.EXAM,
    icon: GraduationCap,
    title: "Exam quiz",
    text: "Practice in the style of JEE, NEET, IAS or your own exam.",
    note: "Exam-style (AI generated)",
  },
  {
    mode: MODES.IMPORTANT,
    icon: Star,
    title: "Important questions",
    text: "Focus on the questions that matter most for a topic.",
  },
];

const LIMIT_REACHED = {
  code: "ASSESSMENT_USAGE_LIMIT_EXCEEDED",
  planType: "individual",
  message: "You've used all your practice quiz starts this month.",
};

export default function PracticeHub() {
  const { t, mode: themeMode } = usePracticeTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [meta, setMeta] = useState(null);
  const [metaState, setMetaState] = useState("loading"); // loading | ready | error
  const [formMode, setFormMode] = useState(null); // which card opened the form
  const [initial, setInitial] = useState(undefined); // stable object (form resets on change)
  const [planError, setPlanError] = useState(null);
  const prefilled = useRef(false);

  const loadMeta = useCallback(async () => {
    setMetaState("loading");
    try {
      setMeta(await getPracticeMeta());
      setMetaState("ready");
    } catch {
      setMetaState("error");
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  // "Fresh questions" on the result page sends the old settings here as query params.
  useEffect(() => {
    if (prefilled.current || !searchParams) return;
    const m = (searchParams.get("mode") || "").toUpperCase();
    if (!MODES[m]) return;
    prefilled.current = true;
    setInitial({
      examType: searchParams.get("examType") || "GENERAL",
      subject: searchParams.get("subject") || "",
      topic: searchParams.get("topic") || "",
      difficulty: searchParams.get("difficulty") || "MEDIUM",
      count: searchParams.get("count") || "10",
      timerEnabled: searchParams.get("timer") === "1",
      timerMinutes: searchParams.get("minutes") || "15",
    });
    setFormMode(m);
  }, [searchParams]);

  const limitReached = metaState === "ready" && !meta.unlimited && meta.remaining === 0;

  const openForm = (mode) => {
    if (limitReached) {
      setPlanError(LIMIT_REACHED);
      return;
    }
    setInitial(undefined);
    setFormMode(mode);
  };

  const usageChip = useMemo(() => {
    if (metaState === "loading") return <Chip t={t}>Checking usage…</Chip>;
    if (metaState === "error") return <Chip t={t}>Usage unavailable</Chip>;
    if (meta.unlimited) return <Chip t={t} tone="success">Unlimited starts</Chip>;
    return (
      <Chip t={t} tone={limitReached ? "danger" : "neutral"}>
        {meta.used} of {meta.limit} starts used this month
      </Chip>
    );
  }, [meta, metaState, limitReached, t]);

  return (
    <PageContainer mode={themeMode} pageBg={t.pageBg} textColor={t.text}>
      <PracticeStyles />
      <div className="pq-root">
        <PageHero
          t={t}
          title="Practice quiz"
          subtitle="Practice any topic on your own. These quizzes are separate from your course assessments."
          right={
            <>
              {usageChip}
              <Button variant="secondary" icon={History} onClick={() => navigate(routeTo(PRACTICE_PATH.history))}>
                Practice history
              </Button>
            </>
          }
        />

        {metaState === "error" ? (
          <p role="status" style={{ margin: "0 0 14px", fontSize: FONT_SIZE.bodySmall, color: t.textSub, fontFamily: FONT_FAMILY }}>
            We couldn't load your usage.{" "}
            <button
              type="button"
              onClick={loadMeta}
              style={{ background: "none", border: 0, padding: 0, cursor: "pointer", color: t.text, textDecoration: "underline", fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.bodySmall }}
            >
              Retry
            </button>
          </p>
        ) : null}

        <div className="pq-cards">
          {CARDS.map(({ mode, icon: Icon, title, text, note }) => (
            <button
              key={mode}
              type="button"
              onClick={() => openForm(mode)}
              style={{
                ...cardStyle(t),
                padding: 22,
                textAlign: "left",
                cursor: "pointer",
                color: t.text,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                minHeight: 190,
              }}
            >
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: RADIUS.chip,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: t.iconBg,
                  border: `1px solid ${t.iconBorder}`,
                }}
              >
                <Icon size={16} color={t.text} aria-hidden="true" />
              </span>
              <span style={{ fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>{title}</span>
              <span style={{ fontSize: FONT_SIZE.body, color: t.textSub, lineHeight: 1.5 }}>{text}</span>
              {note ? (
                <span>
                  <Chip t={t} tone="accent" icon={Sparkles}>
                    {note}
                  </Chip>
                </span>
              ) : null}
              <span
                style={{
                  marginTop: "auto",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: FONT_SIZE.bodySmall,
                  fontWeight: FONT_WEIGHT.semibold,
                  color: t.textSub,
                }}
              >
                {limitReached ? "Limit reached. See plans" : "Set up"}
                <ChevronRight size={14} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </div>

      <PracticeSetupForm
        open={formMode !== null}
        mode={formMode || MODES.TOPIC}
        t={t}
        initial={initial}
        onClose={() => setFormMode(null)}
        onStarted={(id) => {
          setFormMode(null);
          navigate(routeTo(PRACTICE_PATH.attempt(id)));
        }}
        onPlanError={(pe) => {
          setFormMode(null);
          setPlanError(pe);
        }}
      />

      <PracticeUpgradeModal config={planError} tier={meta?.tier} onClose={() => setPlanError(null)} onSuccess={loadMeta} />
    </PageContainer>
  );
}
