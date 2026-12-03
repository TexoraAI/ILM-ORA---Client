"use client";

// Contract B: access errors on student quiz / assignment / coding-problem paths are
// HTTP 403 {"message":"...","code":"NOT_ENROLLED" | "MODULE_LOCKED" | "COURSE_INACTIVE"}.
// They only occur when access enforcement is ENFORCE; in OFF/SHADOW everything opens.
// Other 403s (plan limits, "join a batch", ...) are NOT access errors and return null here.
export const ACCESS_CODES = ["NOT_ENROLLED", "MODULE_LOCKED", "COURSE_INACTIVE"];

// -> { code, message } | null
export const parseAccessError = (err) => {
  const res = err?.response;
  if (!res || res.status !== 403) return null;
  const code = res.data?.code;
  if (!ACCESS_CODES.includes(code)) return null;
  const message = typeof res.data?.message === "string" ? res.data.message : "";
  return { code, message };
};

// Fixed user-facing text for the three access codes (C-4). The server-sent message is ignored for these.
export const LOCK_MESSAGES = {
  MODULE_LOCKED: "This is part of a Pro module. Request access to open it.",
  NOT_ENROLLED: "Enroll in this course to open this item.",
  COURSE_INACTIVE: "This course isn't available right now.",
};

// Message for a reason code. For MODULE_LOCKED / NOT_ENROLLED / COURSE_INACTIVE the fixed text above
// always wins; for any other code the given fallback is returned unchanged.
export const lockMessage = (code, fallback = "") =>
  ACCESS_CODES.includes(code) ? LOCK_MESSAGES[code] : fallback;

// Short friendly sentence for inline use (e.g. a failed submit while the editor stays on screen).
export const accessMessage = (code) =>
  lockMessage(code, "You do not have access to this item.");
