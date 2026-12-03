// Sales alert API calls. Alerts are always the caller's own. Errors propagate with the full error object.
import apiClient from "@/services/apiClient";

const ALERTS_PATH = "/auth/sales/alerts";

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

// GET /auth/sales/alerts -> { content, page, size, totalElements, totalPages }; params: unread, page, size
export async function listAlerts(params) {
  const res = await apiClient.get(ALERTS_PATH, { params: cleanParams(params) });
  return res.data;
}

// POST /auth/sales/alerts/{id}/read -> the alert (reading twice keeps the first read time)
export async function markAlertRead(id) {
  const res = await apiClient.post(`${ALERTS_PATH}/${encodeURIComponent(String(id))}/read`);
  return res.data;
}

// POST /auth/sales/alerts/read-all -> { updated }
export async function markAllAlertsRead() {
  const res = await apiClient.post(`${ALERTS_PATH}/read-all`);
  return res.data;
}
