import apiClient from "@/services/apiClient";

const BASE = "/auth/sales";
const enc = (id) => encodeURIComponent(String(id));
const data = (p) => p.then((r) => r.data);

export const listLeadDemos = (leadId) => data(apiClient.get(`${BASE}/leads/${enc(leadId)}/demos`));
export const bookDemo = (leadId, body) => data(apiClient.post(`${BASE}/leads/${enc(leadId)}/demos`, body));
export const cancelDemo = (id) => data(apiClient.post(`${BASE}/demos/${enc(id)}/cancel`));
export const listMyDemos = (params) => data(apiClient.get(`${BASE}/demos`, { params }));
export const markDone = (id, body) => data(apiClient.post(`${BASE}/demos/${enc(id)}/done`, body));
export const sendDemoReminder = (id) => data(apiClient.post(`${BASE}/demos/${enc(id)}/remind`));
export const markNoShow = (id) => data(apiClient.post(`${BASE}/demos/${enc(id)}/no-show`));
export const listTeam = () => data(apiClient.get(`${BASE}/team`, { params: { page: 0, size: 100 } }));

export const DEMO_STATUS_LABELS = { SCHEDULED: "Scheduled", NO_SHOW: "No show", DONE: "Done", CANCELLED: "Cancelled" };

// GET /auth/sales/demos/available-people?startsAt=ISO (managers; 10C). Returns [{ id, name }]. "+" is sent as %2B.
export const listAvailablePeople = (startsAt) =>
  data(apiClient.get(`${BASE}/demos/available-people?startsAt=${encodeURIComponent(startsAt)}`));

// Step 10d. POST /demos/{id}/move: no body for the other products (the server picks someone free);
// CUSTOM needs { demoUserId } and a manager. Time and meeting link stay, so the customer gets no new email.
export const moveDemo = (id, body) => data(apiClient.post(`${BASE}/demos/${enc(id)}/move`, body || {}));
// GET /demos/booked: plain array of { id, leadId, company, interest, startsAt, endsAt, status, demoUserId, demoUserName, leadStage }.
export const listBookedDemos = (page, size, status) => data(apiClient.get(`${BASE}/demos/booked`, { params: { page, size, ...(status ? { status } : {}) } }));
