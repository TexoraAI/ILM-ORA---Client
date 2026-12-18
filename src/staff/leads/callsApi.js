import apiClient from "@/services/apiClient";

// POST /auth/sales/leads/{id}/calls { outcome, note? } -> { contactAttempts, stage, lossReason, nextFollowUpAt, emailStatus }
export async function logCall(leadId, body) {
  const res = await apiClient.post(`/auth/sales/leads/${encodeURIComponent(String(leadId))}/calls`, body);
  return res.data;
}
