// Service issue and customer enquiry calls (CRM Steps 8a to 8c).
import apiClient from "@/services/apiClient";

const BASE = "/auth/sales";
const enc = (id) => encodeURIComponent(String(id));
const data = (p) => p.then((r) => r.data);

export const listMine = (view, page, size) => data(apiClient.get(`${BASE}/issues`, { params: { view, page, size } }));
// params: status, agentId, unassigned, page, size (manager)
export const listAll = (params) => data(apiClient.get(`${BASE}/issues/all`, { params }));
export const listLate = (page, size) => data(apiClient.get(`${BASE}/issues/late`, { params: { page, size } }));
export const listCustomers = (page, size) => data(apiClient.get(`${BASE}/issues/customers`, { params: { page, size } }));
export const getIssue = (id) => data(apiClient.get(`${BASE}/issues/${enc(id)}`));
export const resolveIssue = (id) => data(apiClient.post(`${BASE}/issues/${enc(id)}/resolve`));
export const reopenIssue = (id) => data(apiClient.post(`${BASE}/issues/${enc(id)}/reopen`));
export const reassignIssue = (id, agentId) => data(apiClient.post(`${BASE}/issues/${enc(id)}/reassign`, { agentId }));
export const listEnquiries = (view, page, size) => data(apiClient.get(`${BASE}/enquiries`, { params: { view, page, size } }));
export const closeEnquiry = (id) => data(apiClient.post(`${BASE}/enquiries/${enc(id)}/close`));
