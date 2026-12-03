"use client";

import { parseAccessError } from "../services/accessError";
import { getApiErrorMessage } from "../services/apiClient";

// Contract C helpers for the student quiz page / result page.
// There is NO client-side answer checking anywhere: option.correct is never read (the server no
// longer sends it to students). Correctness only comes from the submit response.

// POST /attempts/submit -> { score, percentage, totalQuestions, correctAnswers, perQuestionCorrectness }.
// perQuestionCorrectness MAY BE null (score-only mode): always go through this, never Object.entries(null).
export const getPerQuestionCorrectness = (result) => {
  const v = result?.perQuestionCorrectness ?? {};
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
};

export const hasPerQuestionDetail = (result) => Object.keys(getPerQuestionCorrectness(result)).length > 0;

// Entry value may be a boolean or { correct: boolean }; anything else = unknown (null).
export const entryIsCorrect = (value) => {
  if (typeof value === "boolean") return value;
  if (value && typeof value === "object" && typeof value.correct === "boolean") return value.correct;
  return null;
};

export const ATTEMPT_LIMIT_TEXT = "No attempts left";

// -> { kind: "ACCESS", code, message } | { kind: "ATTEMPT_LIMIT", message } | { kind: "ERROR", message }
// 409 {"message":"Attempt limit reached"} -> "No attempts left" (page disables the submit button).
export const describeSubmitError = (err) => {
  const access = parseAccessError(err);
  if (access) return { kind: "ACCESS", code: access.code, message: access.message };
  if (err?.response?.status === 409) return { kind: "ATTEMPT_LIMIT", message: ATTEMPT_LIMIT_TEXT };
  return { kind: "ERROR", message: getApiErrorMessage(err) };
};
