import apiClient from "@/services/apiClient";

const BASE = "/auth/org-members/admins";

export const listAdmins = () => apiClient.get(BASE).then((r) => r.data);
export const inviteAdmin = (body) => apiClient.post(BASE, body).then((r) => r.data);
export const setAdminBlocked = (id, blocked) =>
  apiClient.post(`${BASE}/${encodeURIComponent(id)}/${blocked ? "block" : "unblock"}`);
export const deleteAdmin = (id) => apiClient.delete(`${BASE}/${encodeURIComponent(id)}`);
export const transferPrimary = (id, password) =>
  apiClient.post(`${BASE}/${encodeURIComponent(id)}/transfer-primary`, { password });
