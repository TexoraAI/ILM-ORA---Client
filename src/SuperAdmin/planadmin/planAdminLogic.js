// planAdminLogic.js  (Phase 8, UI-8E)
// Plain functions used by the two Super Admin plan screens. No React, no network, so they can be run in a script.

export const WARNING_TEXT =
  "A change here is stored at once. A service applies it only when that service runs in ENFORCE mode (not yet everywhere).";

export const MAX_LONG = 1_000_000_000_000;
export const MAX_REASON = 200;

// Labels come from limitKeyMap.md (UI-8B). A key that is not here is shown as the key itself.
const LABELS = {
  "course.max_courses": "Courses you can create",
  "course.max_modules_per_course": "Modules per course",
  "course.student_visible_count": "Courses visible to you",
  "video.storage_bytes": "Video library storage",
  "video.max_video_size_bytes": "Max video file size",
  "video.max_video_count": "Videos you can upload",
  "video.student_visible_count": "Videos visible to you",
  "video.course_content_storage_bytes": "Course video storage",
  "video.course_content_max_size_bytes": "Max course video size",
  "file.storage_bytes": "File storage",
  "file.max_file_size_bytes": "Max file size",
  "file.max_file_count": "Files you can upload",
  "file.student_visible_count": "Files visible to you",
  "file.course_content_storage_bytes": "Course material storage",
  "file.course_content_max_size_bytes": "Max course material size",
  "live_session.max_classes": "Live classes per month",
  "live_session.ai_companion_enabled": "AI Companion",
  "live_session.ai_companion_max_sessions": "AI Companion sessions per month",
  "live_session.storage_bytes": "Recording storage",
  "live_session.max_recording_minutes": "Max recording length",
  "live_session.whiteboard_enabled": "Whiteboard",
  "live_session.max_meetings": "Meetings per month",
  "live_session.calendar_sync_enabled": "Google Calendar sync",
  "live_session.calendar_resync_max": "Calendar resyncs per month",
  "live_session.max_emails": "Dashboard emails per month",
  "chat.monthly_limit": "AI Notebook generations",
  "progress.monthly_limit": "AI Roadmap generations",
  "user.monthly_limit": "AI resume generations",
  "user.template_count": "Resume templates",
  "assessment.quiz_create": "Quizzes you can create",
  "assessment.quiz_attempt": "Quiz attempts",
  "assessment.assignment_create": "Assignments you can create",
  "assessment.assignment_submit": "Assignment submissions",
  "assessment.coding_create": "Coding challenges you can create",
  "assessment.coding_solve": "Coding challenges you can solve",
  "assessment.study_plan_create": "Study plans you can create",
  "auth.max_students": "Students",
  "auth.max_trainers": "Trainers",
  "auth.max_departments": "Departments",
  "auth.max_branches_per_dept": "Branches per department",
  "auth.max_batches_per_branch": "Batches per branch",
};

export function labelFor(key) {
  return LABELS[key] || key;
}

const PERIOD_TEXT = {
  MONTH: "per month",
  PER_COURSE: "per course",
  PER_FILE: "per file",
  PER_VIDEO: "per video",
  PER_BRANCH: "per branch",
  PER_DEPT: "per department",
};
export const periodText = (p) => (p ? PERIOD_TEXT[p] || p : "");
export const unitText = (u) => (u ? u.toLowerCase() : "");

// ---------- role (same source RoleGuard.jsx reads: lms_user.role, then localStorage "role") ----------

export function readRole() {
  try {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem("lms_user");
    const fromUser = raw ? JSON.parse(raw)?.role : null;
    const role = fromUser || localStorage.getItem("role");
    return typeof role === "string" && role ? role.toUpperCase().replace(/^ROLE_/, "") : null;
  } catch {
    return null;
  }
}

export const isSuperAdminRole = (role) => role === "SUPER_ADMIN";

// ---------- sizes ----------

const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;
const TB = GB * 1024;

// Same style as formatBytes in planFeatures.js (that one is not exported, so this is a copy that also knows KB and TB).
export function formatBytes(bytes) {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) return "";
  const fmt = (n, unit) => `${Number.isInteger(n) ? n : n.toFixed(1)} ${unit}`;
  if (bytes >= TB) return fmt(bytes / TB, "TB");
  if (bytes >= GB) return fmt(bytes / GB, "GB");
  if (bytes >= MB) return fmt(bytes / MB, "MB");
  if (bytes >= KB) return fmt(bytes / KB, "KB");
  return `${bytes} B`;
}

// ---------- values ----------

export const isBoolean = (limit) => limit?.valueType === "BOOLEAN";

/** Short text for a limit value: "Unlimited", "On", "Off", "1 GB", "30 minutes", "50". */
export function formatLimitValue(limit) {
  if (!limit) return "";
  if (limit.unlimited === true) return "Unlimited";
  if (isBoolean(limit)) return limit.value === 1 ? "On" : "Off";
  if (limit.value === null || limit.value === undefined) return "Not set";
  if (limit.unit === "BYTES") return formatBytes(limit.value);
  if (limit.unit === "MINUTES") return `${limit.value} minutes`;
  return String(limit.value);
}

/**
 * Check one value BEFORE sending (the server still decides).
 *   LONG:    a whole number 0 to 1,000,000,000,000 (digits only: no sign, no decimals, no letters, not empty)
 *   BOOLEAN: 0 or 1
 * Returns { ok: true, value: <number> } or { ok: false, message }.
 */
export function validateLimitValue(raw, valueType) {
  const text = typeof raw === "number" ? String(raw) : typeof raw === "string" ? raw.trim() : "";
  if (valueType === "BOOLEAN") {
    if (text === "0") return { ok: true, value: 0 };
    if (text === "1") return { ok: true, value: 1 };
    return { ok: false, message: "Value must be 0 or 1" };
  }
  const bad = { ok: false, message: "Enter a whole number from 0 to 1,000,000,000,000" };
  if (!/^[0-9]+$/.test(text) || text.length > 13) return bad;
  const n = Number(text);
  if (!Number.isSafeInteger(n) || n > MAX_LONG) return bad;
  return { ok: true, value: n };
}

export function validateReason(text) {
  if (typeof text === "string" && text.length > MAX_REASON) {
    return { ok: false, message: `Reason can have at most ${MAX_REASON} characters` };
  }
  return { ok: true };
}

/** What the confirm step says, e.g. Change file.storage_bytes on free from 1 GB to 2 GB? */
export function describeChange(key, planCode, fromLimit, toLimit) {
  return `Change ${key} on ${planCode} from ${formatLimitValue(fromLimit)} to ${formatLimitValue(toLimit)}?`;
}

// ---------- organization seats (null means "not set") ----------

export const SEAT_FIELD = {
  "auth.max_students": "maxStudents",
  "auth.max_trainers": "maxTrainers",
  "auth.max_departments": "maxDepartments",
  "auth.max_branches_per_dept": "maxBranchesPerDept",
  "auth.max_batches_per_branch": "maxBatchesPerBranch",
};

export function seatText(org, key) {
  const field = SEAT_FIELD[key];
  if (!field || !org) return "";
  const n = org[field];
  return n === null || n === undefined ? "not set" : String(n);
}

/** Organization name: name, then organizationName (the list uses either). */
export const orgName = (org) => (org && (org.name || org.organizationName)) || "";
