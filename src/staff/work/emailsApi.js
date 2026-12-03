// Sales email API calls (templates, send, history). Errors propagate with the full error object.
import apiClient from "@/services/apiClient";

const SALES_PATH = "/auth/sales";

const leadPath = (leadId) => `${SALES_PATH}/leads/${encodeURIComponent(String(leadId))}`;

// GET /auth/sales/templates -> [{ code, name, subject, active, builtIn }] (bodies only for managers)
export async function listTemplates() {
  const res = await apiClient.get(`${SALES_PATH}/templates`);
  return res.data;
}

// GET /auth/sales/leads/{id}/emails -> [{ id, templateCode, subject, status, sentAt, sentByName }] newest first, max 200
export async function listLeadEmails(leadId) {
  const res = await apiClient.get(`${leadPath(leadId)}/emails`);
  return res.data;
}

// POST /auth/sales/leads/{id}/emails { contactId, templateCode, note } -> { id, status, sentAt }
// status is SENT or DRY_RUN. 409 = contact unsubscribed, 429 = daily limit, 502 = the provider failed (a FAILED row is stored).
export async function sendLeadEmail(leadId, body) {
  const res = await apiClient.post(`${leadPath(leadId)}/emails`, body);
  return res.data;
}
