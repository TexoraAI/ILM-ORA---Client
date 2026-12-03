"use client";

// Shared pieces for the trainer Quiz Templates pages: constants, route helpers,
// validation, a small request hook and the usage counter chips.
// Theme, states and style helpers come from the practice pages (same look).
import { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams, useLocation } from "@/lib/routerCompat";
import { apiErrorMessage, routeTo } from "@/Student/practice/practiceShared";

/* ================= CONSTANTS (same lists as Trainer/CreateQuiz.jsx) ================= */

export const QUIZ_TYPES = ["Multiple Choice", "True / False", "Fill in the Blank", "Short Answer"];
export const DIFFICULTIES = ["Easy", "Medium", "Hard", "Expert"];
export const CATEGORIES = ["General", "Mathematics", "Science", "Programming", "Language", "Aptitude", "Domain Specific"];

export const AI_COUNT_MIN = 5; // [confirm] same range as the practice quiz constants
export const AI_COUNT_MAX = 30;
export const TOPIC_MAX = 100;
export const OPTIONS_MIN = 2;
export const OPTIONS_MAX = 6;
export const UPLOAD_ACCEPT = ".pdf,.doc,.docx,.txt";

export const SOURCE_LABEL = { MANUAL: "Manual", UPLOAD: "Upload", AI: "AI" };

/* ================= ROUTES ================= */

export const TEMPLATE_PATH = {
  list: "/trainer/templates",
  create: "/trainer/templates/new",
  edit: (id) => `/trainer/templates/${id}`,
};

export { routeTo };

const ID_IN_PATH = /\/trainer\/templates\/([^/?#]+)/;

/** Finds the template id wherever the shell put it. Returns null on the "new" route. */
export function useTemplateId(propId) {
  const params = useParams();
  const [sp] = useSearchParams();
  const loc = useLocation();
  let id = null;
  if (propId) id = String(propId);
  else if (params?.id) id = String(params.id);
  else {
    const m = ID_IN_PATH.exec(sp?.get("section") || "") || ID_IN_PATH.exec(loc?.pathname || "");
    if (m) id = decodeURIComponent(m[1]);
  }
  return id && id !== "new" ? id : null;
}

/* ================= REQUEST HOOK ================= */

/**
 * Runs `fn` whenever `key` (or reload) changes. `fn` must be stable (useCallback).
 * Loading is derived from the key, so no setState runs in the effect body.
 */
export function useRequest(fn, key) {
  const [reloadN, setReloadN] = useState(0);
  const [res, setRes] = useState({ key: null, data: null, error: "" });
  const requestKey = `${key}|${reloadN}`;

  useEffect(() => {
    let cancelled = false;
    fn()
      .then((data) => {
        if (!cancelled) setRes({ key: requestKey, data, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setRes({ key: requestKey, data: null, error: apiErrorMessage(err, "Could not load this page.") });
      });
    return () => {
      cancelled = true;
    };
  }, [fn, requestKey]);

  const settled = res.key === requestKey;
  const reload = useCallback(() => setReloadN((n) => n + 1), []);
  return { status: !settled ? "loading" : res.error ? "error" : "ready", data: res.data, error: res.error, reload };
}

/* ================= LIMITS ================= */

/** True when a counter exists, is not unlimited and has nothing left. */
export const limitBlocked = (lim) => Boolean(lim) && !lim.unlimited && lim.remaining === 0;

export function counterText(label, lim) {
  if (!lim) return label;
  if (lim.unlimited) return `${label}: ${lim.used} used (unlimited)`;
  return `${label}: ${lim.used}/${lim.limit}`;
}

export function leftText(label, lim) {
  if (!lim) return label;
  return lim.unlimited ? `${label}: unlimited` : `${label}: ${lim.remaining}`;
}

/* ================= QUESTIONS ================= */

export function blankQuestion(type) {
  if (type === "True / False") {
    return { type, text: "", options: ["True", "False"], correctIndex: null, correctAnswerText: "", explanation: "" };
  }
  if (type === "Fill in the Blank" || type === "Short Answer") {
    return { type, text: "", options: [], correctIndex: null, correctAnswerText: "", explanation: "" };
  }
  return { type: "Multiple Choice", text: "", options: ["", "", "", ""], correctIndex: null, correctAnswerText: "", explanation: "" };
}

export const hasContent = (questions) => questions.some((q) => q.text.trim() || q.correctAnswerText.trim());

/**
 * Returns { title, quizType, timeLimit, totalMarks, questions: {index: message}, general } — empty object means valid.
 */
export function validateTemplate(t) {
  const errors = {};
  if (!t.title.trim()) errors.title = "Enter a title.";
  if (!t.quizType) errors.quizType = "Choose a quiz type.";
  const posInt = (v) => v === "" || v === null || (Number.isInteger(Number(v)) && Number(v) > 0);
  if (!posInt(t.timeLimit)) errors.timeLimit = "Use a whole number above 0.";
  if (!posInt(t.totalMarks)) errors.totalMarks = "Use a whole number above 0.";

  const qErrors = {};
  t.questions.forEach((q, i) => {
    if (!q.text.trim()) {
      qErrors[i] = "Write the question text.";
    } else if (q.type === "Multiple Choice") {
      const filled = q.options.filter((o) => o.trim()).length;
      if (filled < OPTIONS_MIN || q.options.some((o) => !o.trim())) qErrors[i] = "Fill every option (at least 2).";
      else if (q.correctIndex === null) qErrors[i] = "Mark the correct option.";
    } else if (q.type === "True / False") {
      if (q.correctIndex === null) qErrors[i] = "Mark True or False as correct.";
    } else if (!q.correctAnswerText.trim()) {
      qErrors[i] = q.type === "Fill in the Blank" ? "Enter the correct answer." : "Enter the model answer.";
    }
  });
  if (Object.keys(qErrors).length) errors.questions = qErrors;
  if (t.questions.length === 0) errors.general = "Add at least one question.";
  return errors;
}
