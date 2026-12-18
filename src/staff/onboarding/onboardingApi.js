// Onboarding, hand over and held login calls (CRM Steps 7a and 7b).
import apiClient from "@/services/apiClient";

const BASE = "/auth/sales";
const enc = (id) => encodeURIComponent(String(id));
const data = (p) => p.then((r) => r.data);

// view: "open" | "done" (own customers)
export const listMine = (view, page, size) => data(apiClient.get(`${BASE}/onboardings`, { params: { view, page, size } }));
export const listAll = (status, page, size) => data(apiClient.get(`${BASE}/onboardings/all`, { params: { status, page, size } }));
export const listDelayed = (page, size) => data(apiClient.get(`${BASE}/onboardings/delayed`, { params: { page, size } }));
export const getOne = (id) => data(apiClient.get(`${BASE}/onboardings/${enc(id)}`));
export const setStep = (id, stepId, done) => data(apiClient.post(`${BASE}/onboardings/${enc(id)}/steps/${enc(stepId)}`, { done }));
export const setFeatures = (id, features) => data(apiClient.put(`${BASE}/onboardings/${enc(id)}/features`, { features }));
export const reassign = (id, agentId) => data(apiClient.post(`${BASE}/onboardings/${enc(id)}/reassign`, { agentId }));
export const getHandover = (id) => data(apiClient.get(`${BASE}/onboardings/${enc(id)}/handover`));
export const handOver = (id) => data(apiClient.post(`${BASE}/onboardings/${enc(id)}/handover`));
export const listHolds = () => data(apiClient.get(`${BASE}/login-holds`));
export const releaseHold = (orgId) => data(apiClient.post(`${BASE}/login-holds/${enc(orgId)}/release`));

// Step 10d. GET /handed-over: [{ onboardingId, leadId (managers only), company, product, agentId, agentName, serviceAgents[], handedOverAt, termEndsOn }], latest first.
export const listHandedOver = (page, size) => data(apiClient.get(`${BASE}/handed-over`, { params: { page, size } }));
