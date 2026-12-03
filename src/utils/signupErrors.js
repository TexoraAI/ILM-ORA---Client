// Small shared helpers for public signup, onboarding and social login (G1a).
// - Only the roles the backend accepts for public signup may ever be sent.
// - Readable messages for 403, 429 and network errors (including 411/413,
//   which reach the browser as a plain network error).

export const PUBLIC_SIGNUP_ROLES = [
  "STUDENT",
  "TRAINER",
  "BUSINESS",
  "WORKSPACE",
  "CALENDAR",
];

// Returns the role (upper-case) when it is one of the five allowed values,
// otherwise the fallback (the screen's normal default, STUDENT).
export function sanitizePublicRole(role, fallback = "STUDENT") {
  const r = (role == null ? "" : String(role)).trim().toUpperCase();
  return PUBLIC_SIGNUP_ROLES.includes(r) ? r : fallback;
}

const GENERIC_MESSAGE = "Something went wrong, please try again";
const TOO_MANY_MESSAGE =
  "Too many requests, please wait a moment and try again";
const FORBIDDEN_FALLBACK =
  "This account type is not available for public signup.";
const MAX_SERVER_MESSAGE = 160;

function readableServerMessage(err) {
  const m = err?.response?.data?.message;
  if (typeof m !== "string") return null;
  const t = m.trim();
  if (!t || t.length > MAX_SERVER_MESSAGE || /[<>]/.test(t)) return null;
  return t;
}

// Returns a message for 403, 429 and network errors; returns null for every
// other result so the caller keeps its existing wording (ordinary 400/401).
export function getSpecialErrorMessage(err) {
  const res = err?.response;
  if (!res) return GENERIC_MESSAGE; // network error, also 411/413 from gateway
  const status = res.status;
  if (status === 411 || status === 413) return GENERIC_MESSAGE;
  if (status === 429) return TOO_MANY_MESSAGE;
  if (status === 403) return readableServerMessage(err) || FORBIDDEN_FALLBACK;
  return null;
}
