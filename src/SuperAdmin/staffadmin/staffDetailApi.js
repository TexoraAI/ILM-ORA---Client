"use client";
// Super admin staff pages (STEP 5 backend). GET only.
import apiClient from "@/services/apiClient";

const get = (path, params) => apiClient.get(path, { params }).then((r) => r.data);
const base = (id) => `/auth/staff/${encodeURIComponent(String(id))}`;

// Sales team (STEP 7 backend): the whole CRM team. A blank filter is not sent.
export const getSalesTeam = ({ q, role, product, status, page = 0 } = {}) =>
  get("/auth/staff/sales-team", { q: q || undefined, role: role || undefined, product: product || undefined, status: status || undefined, page, size: 20 });
export const getStaffDetail = (id) => get(`${base(id)}/detail`);
export const getStaffWork = (id) => get(`${base(id)}/work`);
export const getStaffWorkList = (id, list, page) => get(`${base(id)}/work/${list}`, { page, size: 20 });
