// Pure helpers for the Batches screen. They never throw, never log and never store anything.

export const MODES = ["ONLINE", "OFFLINE", "HYBRID"];
export const MODE_LABELS = { ONLINE: "Online", OFFLINE: "Offline", HYBRID: "Hybrid" };

export const STATUS_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "RUNNING", label: "Running" },
  { id: "UPCOMING", label: "Upcoming" },
  { id: "UNSCHEDULED", label: "Unscheduled" },
  { id: "ENDED", label: "Ended" },
  { id: "INACTIVE", label: "Inactive" },
];

export const STATUS_LABELS = {
  RUNNING: "Running",
  UPCOMING: "Upcoming",
  UNSCHEDULED: "Unscheduled",
  ENDED: "Ended",
  INACTIVE: "Inactive",
};

// The fields PUT .../details can change; a saved answer is laid over a (possibly cached) list row with these.
const DETAIL_KEYS = [
  "batchName",
  "landingCourseId",
  "courseId",
  "startDate",
  "endDate",
  "capacity",
  "mode",
  "description",
  "status",
  "updatedAt",
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function str(value) {
  return typeof value === "string" ? value.trim() : "";
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

// yyyy-MM-dd from the server value. A string is expected; [year, month, day] is accepted as well.
export function dateText(value) {
  if (typeof value === "string") {
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
    return m ? m[1] : "";
  }
  if (Array.isArray(value) && value.length >= 3 && value.slice(0, 3).every((n) => Number.isInteger(n))) {
    return `${String(value[0]).padStart(4, "0")}-${pad2(value[1])}-${pad2(value[2])}`;
  }
  return "";
}

// "2026-12-02" -> "2 Dec 2026". Anything that is not yyyy-MM-dd is returned unchanged.
export function formatDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || "");
  if (!m) return text || "";
  const month = Number(m[2]) - 1;
  if (month < 0 || month > 11) return text;
  return `${Number(m[3])} ${MONTHS[month]} ${m[1]}`;
}

export function formatDates(b) {
  if (b.start && b.end) return `${formatDate(b.start)} - ${formatDate(b.end)}`;
  if (b.start) return `From ${formatDate(b.start)}`;
  if (b.end) return `Until ${formatDate(b.end)}`;
  return "";
}

export function formatDateTime(value) {
  const text = str(value);
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(text);
  return m ? `${formatDate(m[1])} (UTC)` : "";
}

export function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function parseWhole(text) {
  const t = String(text).trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) ? n : null;
}

// One list row from the server (BatchResponseDTO) to what the screen shows.
export function normalizeBatch(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.id === undefined || raw.id === null || raw.id === "") return null;
  const capacity = typeof raw.capacity === "number" && Number.isFinite(raw.capacity) ? raw.capacity : null;
  return {
    id: raw.id,
    code: str(raw.batchCode),
    name: str(raw.batchName),
    course: str(raw.landingCourseId),
    start: dateText(raw.startDate),
    end: dateText(raw.endDate),
    mode: str(raw.mode).toUpperCase(),
    capacity,
    description: typeof raw.description === "string" ? raw.description : "",
    trainerEmail: str(raw.trainerEmail),
    status: str(raw.status).toUpperCase(),
    active: raw.active !== false,
    branchId: raw.branchId === undefined || raw.branchId === null ? "" : String(raw.branchId),
    departmentId: raw.departmentId === undefined || raw.departmentId === null ? "" : String(raw.departmentId),
    templateId: raw.templateId === undefined || raw.templateId === null ? "" : String(raw.templateId),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
  };
}

// A batch made with the old form has no course, dates or mode.
export function needsDetails(b) {
  return !b.course || !b.start || !b.end || !b.mode;
}

// Newest first. The id grows with every new batch, so it is the creation order.
export function sortNewestFirst(list) {
  return list.slice().sort((a, b) => {
    const x = Number(a.id);
    const y = Number(b.id);
    if (Number.isFinite(x) && Number.isFinite(y) && x !== y) return y - x;
    return String(b.code).localeCompare(String(a.code));
  });
}

// Lays the answer of PUT .../details over a raw list row (the detail fields only).
export function mergeSaved(raw, saved) {
  if (!raw || typeof raw !== "object" || !saved || typeof saved !== "object") return raw;
  const out = { ...raw };
  DETAIL_KEYS.forEach((key) => {
    if (saved[key] !== undefined) out[key] = saved[key];
  });
  return out;
}
