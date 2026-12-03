// Trainer application review API for the staff area. apiClient already adds the "/api" base and the
// token, so paths here start at "/auth/sales". Errors are NOT caught here: the screens turn them into
// messages (getApiErrorMessage, isStaleConflict from ../leads/leadsApi).
import apiClient from "@/services/apiClient";

const SALES_PATH = "/auth/sales";
const detailPath = (id) => `${SALES_PATH}/trainer-applications/${encodeURIComponent(String(id))}`;

// Drop undefined, null, NaN and blank strings. 0 and false are real values and are kept.
function cleanParams(params) {
  const out = {};
  if (!params || typeof params !== "object") return out;
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value === undefined || value === null) return;
    if (typeof value === "number" && Number.isNaN(value)) return;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return;
      out[key] = trimmed;
      return;
    }
    out[key] = value;
  });
  return out;
}

// GET /auth/sales/trainer-applications?status=&q=&page=0&size=20 -> { content, page, size, totalElements, totalPages }
export async function listApplications(params) {
  const res = await apiClient.get(`${SALES_PATH}/trainer-applications`, { params: cleanParams(params) });
  return res.data;
}

// GET /auth/sales/trainer-applications/{id} -> the detail
export async function getApplicationDetail(id) {
  const res = await apiClient.get(detailPath(id));
  return res.data;
}

// POST /auth/sales/trainer-applications/{id}/decision { decision, note, version } -> the detail
export async function decide(id, body) {
  const res = await apiClient.post(`${detailPath(id)}/decision`, body);
  return res.data;
}

// GET /auth/sales/trainer-application-counts -> { PENDING, CHANGES_REQUESTED, APPROVED, REJECTED, oldestPendingAt }
export async function getCounts() {
  const res = await apiClient.get(`${SALES_PATH}/trainer-application-counts`);
  return res.data;
}

// GET /auth/skills -> [{ code, name }]. Only used to show skill names in the queue (best effort).
export async function listSkillNames() {
  const res = await apiClient.get("/auth/skills");
  return res.data;
}

// ---------------------------------------------------------------------------------------------
// Small shared helpers for the three screens
// ---------------------------------------------------------------------------------------------

export const STATUS_ORDER = ["PENDING", "CHANGES_REQUESTED", "APPROVED", "REJECTED"];

const STATUS_META = {
  PENDING: { label: "Pending", tone: "amber" },
  CHANGES_REQUESTED: { label: "Changes requested", tone: "orange" },
  APPROVED: { label: "Approved", tone: "green" },
  REJECTED: { label: "Rejected", tone: "red" },
};

export function statusLabel(status) {
  if (STATUS_META[status]) return STATUS_META[status].label;
  const t = String(status || "").replace(/_/g, " ").toLowerCase().trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Unknown";
}

export function statusTone(status) {
  return STATUS_META[status] ? STATUS_META[status].tone : "gray";
}

const DATE_OPTIONS = { day: "2-digit", month: "short", year: "numeric" };
const DATE_TIME_OPTIONS = { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };

// The server sends LocalDateTime without a zone ("2026-11-20T10:30:00"): shown as it is.
export function formatDate(value, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", withTime ? DATE_TIME_OPTIONS : DATE_OPTIONS);
}
