"use client";

// Shared pieces for the Practice Quiz pages: constants, theme hook, route
// helpers, and small state components. Tokens come from @/design-system only.
import React, { useEffect, useState } from "react";
import { AlertTriangle, Inbox, Loader2, RotateCcw } from "lucide-react";
import {
  T,
  FONT_FAMILY,
  FONT_WEIGHT,
  FONT_SIZE,
  LINE_HEIGHT,
  LETTER_SPACING,
  RADIUS,
  CLAUDE_ACCENT,
  Button,
  Hero,
  useAutoDarkMode,
} from "@/design-system";
import { useLocation, useParams, useSearchParams } from "@/lib/routerCompat";
import UpgradeModal from "@/components/plan/UpgradeModal";

/* ================= CONSTANTS ================= */

export const MODES = {
  TOPIC: "TOPIC",
  EXAM: "EXAM",
  IMPORTANT: "IMPORTANT",
};

export const MODE_LABEL = {
  TOPIC: "Topic quiz",
  EXAM: "Exam quiz",
  IMPORTANT: "Important questions",
};

export const EXAM_TYPES = [
  { value: "GENERAL", label: "General" },
  { value: "JEE", label: "JEE" },
  { value: "NEET", label: "NEET" },
  { value: "IAS", label: "IAS" },
  { value: "CUSTOM", label: "Custom" },
];

// [confirm] difficulty values — PracticeConstants has a difficulty enum; EASY/MEDIUM/HARD assumed.
export const DIFFICULTIES = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];

// Fixed numbers from BACKEND_REPORT (count 5–30, topic 100 chars).
export const COUNT_MIN = 5;
export const COUNT_MAX = 30;
export const TOPIC_MAX = 100;
export const TIMER_MIN = 1;
export const TIMER_MAX = 180;
export const PASS_PERCENT = 50;

/* ================= THEME ================= */

/** Same dark-mode detection as the golden reference, through the design-system hook. */
export function usePracticeTheme() {
  const isDark = useAutoDarkMode();
  return { isDark, t: isDark ? T.dark : T.light, mode: isDark ? "dark" : "light" };
}

/* ================= ROUTES ================= */

// Student pages open inside the /onboarding shell (see Student/Assessments.jsx:
// navigate(`/onboarding?section=...`)). Flip this to false to use plain
// /student/... URLs instead. [confirm]
export const USE_SHELL_NAV = true;

export const PRACTICE_PATH = {
  hub: "/student/practice",
  attempt: (id) => `/student/practice/attempt/${id}`,
  result: (id) => `/student/practice/result/${id}`,
  history: "/student/my-quizzes",
};

/** Builds the URL to pass to navigate(). `extra` adds query params (e.g. setup prefill). */
export function routeTo(path, extra) {
  const qs = extra ? new URLSearchParams(extra).toString() : "";
  if (USE_SHELL_NAV) {
    return `/onboarding?section=${encodeURIComponent(path)}${qs ? `&${qs}` : ""}`;
  }
  return `${path}${qs ? `?${qs}` : ""}`;
}

const ID_IN_PATH = /\/student\/practice\/(?:attempt|result)\/([^/?#]+)/;

/**
 * Finds the attempt id wherever the shell put it: a prop, a [id] route
 * param, the ?section= value, or the pathname.
 */
export function useAttemptId(propId) {
  const params = useParams();
  const [sp] = useSearchParams();
  const loc = useLocation();
  if (propId) return String(propId);
  if (params?.id) return String(params.id);
  const fromSection = ID_IN_PATH.exec(sp?.get("section") || "");
  if (fromSection) return decodeURIComponent(fromSection[1]);
  const fromPath = ID_IN_PATH.exec(loc?.pathname || "");
  return fromPath ? decodeURIComponent(fromPath[1]) : null;
}

/* ================= HELPERS ================= */

export function getUserIdFromToken() {
  try {
    const token = localStorage.getItem("lms_token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1]))?.userId ?? null;
  } catch {
    return null;
  }
}

export function apiErrorMessage(err, fallback) {
  const d = err?.response?.data;
  if (typeof d?.message === "string" && d.message) return d.message;
  if (typeof d === "string" && d) return d;
  if (err?.response?.status === 401) return "Your session expired. Sign in again and retry.";
  if (!err?.response) return "We couldn't reach the server. Check your connection and retry.";
  return fallback;
}

export function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export const isPassed = (percentage) => (percentage ?? 0) >= PASS_PERCENT;

/* ================= STYLE HELPERS ================= */

export const labelStyle = (t) => ({
  fontFamily: FONT_FAMILY,
  fontSize: FONT_SIZE.bodySmall,
  fontWeight: FONT_WEIGHT.semibold,
  color: t.textSub,
  margin: 0,
});

export const inputStyle = (t, invalid = false) => ({
  width: "100%",
  boxSizing: "border-box",
  height: 40,
  padding: "0 12px",
  fontFamily: FONT_FAMILY,
  fontSize: FONT_SIZE.body,
  color: t.text,
  background: t.inputBg,
  border: `1px solid ${invalid ? t.overdueText : t.border}`,
  borderRadius: RADIUS.input,
  letterSpacing: LETTER_SPACING.base,
});

export const cardStyle = (t) => ({
  background: t.cardBg,
  border: `1px solid ${t.border}`,
  borderRadius: RADIUS.standardCard,
  boxShadow: t.shadow,
  fontFamily: FONT_FAMILY,
});

/** CSS variables that make ResponsiveModal / ResponsiveTable follow the page theme. */
export const modalVars = (t) => ({
  "--rs-sheet-bg": t.cardBg,
  "--rs-sheet-fg": t.text,
  "--rs-border": t.border,
});

export const tableVars = (t) => ({
  "--rs-border": t.border,
  "--rs-card-bg": t.cardBg,
  "--rs-row-hover": t.recentItemBgHov,
});

/* ================= SMALL COMPONENTS ================= */

/** Keyboard focus ring + reduced-motion rules for everything inside `.pq-root`. */
export function PracticeStyles() {
  return (
    <style>{`
      .pq-root button:focus-visible,
      .pq-root input:focus-visible,
      .pq-root select:focus-visible,
      .pq-root textarea:focus-visible,
      .pq-root [role="radio"]:focus-visible,
      .pq-root [role="switch"]:focus-visible,
      .pq-root label:focus-within { outline: 2px solid ${CLAUDE_ACCENT}; outline-offset: 2px; }
      .pq-root button:disabled { cursor: not-allowed; }
      .pq-spin { animation: pq-spin 0.9s linear infinite; }
      @keyframes pq-spin { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) {
        .pq-spin { animation-duration: 2.4s; }
        .pq-root .dfade { animation: none; }
      }
      .pq-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
      @media (max-width: 900px) { .pq-cards { grid-template-columns: 1fr; } }
      .pq-attempt-grid { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 14px; align-items: start; }
      @media (max-width: 900px) { .pq-attempt-grid { grid-template-columns: 1fr; } }
      .pq-palette { display: grid; grid-template-columns: repeat(auto-fill, minmax(40px, 1fr)); gap: 8px; }
    `}</style>
  );
}

/** Page title block using the shared Hero. */
export function PageHero({ t, title, subtitle, right }) {
  return (
    <Hero borderHero={t.borderHero}>
      <div>
        <h1
          style={{
            fontFamily: FONT_FAMILY,
            fontWeight: FONT_WEIGHT.heroTitle,
            fontSize: FONT_SIZE.heroTitle,
            color: t.text,
            margin: "0 0 6px",
            lineHeight: LINE_HEIGHT.heroTitle,
            letterSpacing: LETTER_SPACING.heroTitle,
          }}
        >
          {title}
        </h1>
        {subtitle ? (
          <p
            style={{
              fontSize: FONT_SIZE.bodySmall,
              color: t.textSub,
              margin: "7px 0 0",
              fontWeight: FONT_WEIGHT.medium,
              fontFamily: FONT_FAMILY,
            }}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
      {right ? <div className="hero-badges">{right}</div> : null}
    </Hero>
  );
}

/** Rounded status chip (usage counters, "Exam-style" label). Uses theme tokens, not Badge, so it works in dark mode. */
export function Chip({ t, tone = "neutral", icon: Icon, children }) {
  const tones = {
    neutral: { bg: t.pillBg, fg: t.pillText, bd: t.pillBorder },
    warning: { bg: t.newBadgeBg, fg: t.newBadgeText, bd: t.newBadgeBorder },
    danger: { bg: t.overdueBg, fg: t.overdueText, bd: t.overdueBorder },
    success: { bg: t.statusCompletedBg, fg: t.statusCompletedText, bd: t.statusCompletedBg },
    accent: { bg: t.statusProgressBg, fg: t.statusProgressText, bd: t.statusProgressBg },
  };
  const c = tones[tone] || tones.neutral;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "5px 12px",
        borderRadius: RADIUS.pill,
        background: c.bg,
        color: c.fg,
        border: `1px solid ${c.bd}`,
        fontFamily: FONT_FAMILY,
        fontSize: FONT_SIZE.caption,
        fontWeight: FONT_WEIGHT.semibold,
        whiteSpace: "nowrap",
      }}
    >
      {Icon ? <Icon size={12} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function LoadingState({ t, label = "Loading…" }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        ...cardStyle(t),
        padding: "56px 20px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        color: t.textSub,
        fontSize: FONT_SIZE.body,
      }}
    >
      <Loader2 size={22} className="pq-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ t, title = "Something went wrong", message, onRetry, retryLabel = "Retry" }) {
  return (
    <div
      role="alert"
      style={{
        ...cardStyle(t),
        padding: "40px 20px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        textAlign: "center",
      }}
    >
      <AlertTriangle size={24} color={t.overdueText} aria-hidden="true" />
      <p style={{ margin: 0, fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold, color: t.text }}>
        {title}
      </p>
      {message ? (
        <p style={{ margin: 0, fontSize: FONT_SIZE.body, color: t.textSub, maxWidth: 420 }}>{message}</p>
      ) : null}
      {onRetry ? (
        <div style={{ marginTop: 6 }}>
          <Button variant="secondary" icon={RotateCcw} onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({ t, title, message, action }) {
  return (
    <div
      style={{
        borderRadius: RADIUS.standardCard,
        border: `1.5px dashed ${t.emptyBorder}`,
        background: t.emptyBg,
        padding: "48px 20px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        textAlign: "center",
        fontFamily: FONT_FAMILY,
      }}
    >
      <Inbox size={26} color={t.emptyIcon} aria-hidden="true" />
      <p style={{ margin: 0, fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold, color: t.text }}>
        {title}
      </p>
      {message ? <p style={{ margin: 0, fontSize: FONT_SIZE.body, color: t.textSub }}>{message}</p> : null}
      {action ? <div style={{ marginTop: 6 }}>{action}</div> : null}
    </div>
  );
}

/**
 * Plan-limit modal. `config` is the object parsePlanError() returned (or null).
 * Reuses the existing UpgradeModal exactly as Trainer/CreateQuiz.jsx does.
 */
export function PracticeUpgradeModal({ config, onClose, tier, onSuccess, role = "STUDENT" }) {
  const [uid, setUid] = useState(null);
  useEffect(() => setUid(getUserIdFromToken()), []);
  if (!config) return null;
  return (
    <UpgradeModal
      isOpen
      onClose={onClose}
      planType={config.planType || "individual"}
      userId={uid}
      currentPlan={tier || "free"}
      availableTargetPlans={["pro", "premium"]}
      featureLabel={config.message}
      role={role}
      onSuccess={() => {
        onClose();
        onSuccess?.();
      }}
    />
  );
}
