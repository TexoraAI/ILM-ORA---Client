// Constants and small helpers for the staff tasks, alerts and email screens. Plain data and functions, no JSX.
// Values come from backend_ref (TaskKind, TaskStatus, AlertKind, LeadEmail, LeadTaskService limits).

export const TASK_KINDS = ["TODO", "FOLLOW_UP"];
export const TASK_KIND_LABELS = { TODO: "To do", FOLLOW_UP: "Follow-up" };

export const TASK_STATUSES = ["OPEN", "DONE", "CANCELLED"];
export const TASK_STATUS_LABELS = { OPEN: "Open", DONE: "Done", CANCELLED: "Cancelled" };
const TASK_STATUS_TONES = { OPEN: "blue", DONE: "green", CANCELLED: "gray" };

// Limits of LeadTaskService (TITLE_MAX, DESCRIPTION_MAX, MAX_DAYS_AHEAD) and LeadEmailService (note).
export const TASK_TITLE_MAX = 200;
export const TASK_DESCRIPTION_MAX = 1000;
export const TASK_MAX_DAYS_AHEAD = 365;
export const EMAIL_NOTE_MAX = 1000;

export const ALERT_KIND_LABELS = {
  STAGE_OVERDUE: "Stage overdue",
  STAGE_OVERDUE_MANAGER: "Stage overdue (team)",
  TASK_DUE: "Task due",
  LEAD_UNASSIGNED: "Lead unassigned",
  FIRST_CONTACT_OVERDUE: "First contact overdue",
  DEMO_NO_PERSON: "Demo has no person",
  DEMO_DONE: "Demo done",
  DEMO_ASSIGNED: "Demo assigned to you",
  ONBOARDING_NO_AGENT: "Onboarding has no agent",
  ISSUE_NO_AGENT: "Issue has no agent",
  ISSUE_OVERDUE: "Issue overdue",
  CUSTOMER_ENQUIRY: "Customer enquiry",
  RENEWAL_DUE: "Renewal due",
  CUSTOMER_REPLY: "Customer replied",
  MANAGER_TASK_ASSIGNED: "New task from your manager",
  MANAGER_TASK_LATE: "Task is late",
};
const ALERT_KIND_TONES = { STAGE_OVERDUE: "orange", STAGE_OVERDUE_MANAGER: "violet", FIRST_CONTACT_OVERDUE: "orange", TASK_DUE: "amber", LEAD_UNASSIGNED: "red", DEMO_NO_PERSON: "red", DEMO_DONE: "green", DEMO_ASSIGNED: "blue", ONBOARDING_NO_AGENT: "red", ISSUE_NO_AGENT: "red", ISSUE_OVERDUE: "orange", CUSTOMER_ENQUIRY: "violet", RENEWAL_DUE: "amber", CUSTOMER_REPLY: "green", MANAGER_TASK_ASSIGNED: "blue", MANAGER_TASK_LATE: "orange" };

// Templates that the quote screens send. backend_ref has no usage flag on templates, so the composer hides these codes.
export const QUOTE_ONLY_TEMPLATE_CODES = ["QUOTE_SENT", "PAYMENT_LINK_SENT"];

export const EMAIL_STATUS_LABELS = { SENT: "Sent", DRY_RUN: "Test only", FAILED: "Failed" };
const EMAIL_STATUS_TONES = { SENT: "green", DRY_RUN: "amber", FAILED: "red" };

export function taskKindLabel(kind) {
  return TASK_KIND_LABELS[kind] || (kind ? String(kind) : "-");
}
export function taskStatusLabel(status) {
  return TASK_STATUS_LABELS[status] || (status ? String(status) : "-");
}
export function taskStatusTone(status) {
  return TASK_STATUS_TONES[status] || "gray";
}
export function alertKindLabel(kind) {
  return ALERT_KIND_LABELS[kind] || (kind ? String(kind) : "Alert");
}
export function alertKindTone(kind) {
  return ALERT_KIND_TONES[kind] || "gray";
}
export function emailStatusLabel(status) {
  return EMAIL_STATUS_LABELS[status] || (status ? String(status) : "-");
}
export function emailStatusTone(status) {
  return EMAIL_STATUS_TONES[status] || "gray";
}

// "Credit Note Follow Up" style label for a template code that has no name at hand.
export function templateCodeLabel(code) {
  if (!code) return "-";
  const words = String(code).toLowerCase().split("_").filter(Boolean);
  if (words.length === 0) return "-";
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// LocalDateTime strings ("2026-11-20T10:30:00") carry no zone. new Date() reads them as local time, which is
// India time for the staff, so they are shown as they are.
function toDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

const WHEN_FORMAT = { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };

export function formatWhen(dateTime) {
  const d = toDate(dateTime);
  return d ? d.toLocaleString("en-IN", WHEN_FORMAT) : "-";
}

// The server sets task.overdue (open and past due). The local check covers a screen that stayed open for hours.
export function isOverdue(task) {
  if (!task || task.status !== "OPEN") return false;
  if (task.overdue === true) return true;
  const d = toDate(task.dueAt);
  return d ? d.getTime() < Date.now() : false;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

// "2026-11-20T10:30:00" -> "2026-11-20T10:30" (the value of <input type="datetime-local">)
export function toInputValue(dateTime) {
  const d = toDate(dateTime);
  if (!d) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "2026-11-20T10:30" -> "2026-11-20T10:30:00" (what the server reads). Returns "" for anything that is not a date-time.
export function toApiDateTime(inputValue) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(String(inputValue || ""));
  return m ? `${m[1]}T${m[2]}:${m[3]}:00` : "";
}

// A date from <input type="date"> ("2026-11-20") -> start of the NEXT day ("2026-11-21T00:00:00"), so that
// "due on or before" the picked day includes the whole day (the server filter is "due before").
export function endOfDayApi(dateOnly) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateOnly || ""));
  if (!m) return "";
  const next = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1, 0, 0, 0);
  if (Number.isNaN(next.getTime())) return "";
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T00:00:00`;
}

// Reads a page answer ({ content, page, size, totalElements, totalPages }) and throws when it has another shape.
export function normalizePage(raw, what) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.content)) {
    throw new Error(`Unexpected ${what} response`);
  }
  const total = Number(raw.totalElements);
  return {
    content: raw.content,
    page: Number.isInteger(raw.page) && raw.page >= 0 ? raw.page : 0,
    totalElements: Number.isFinite(total) ? total : raw.content.length,
    totalPages:
      Number.isInteger(raw.totalPages) && raw.totalPages >= 0 ? raw.totalPages : raw.content.length > 0 ? 1 : 0,
  };
}
