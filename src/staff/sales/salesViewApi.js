// Step 11a read-only page data (sales today, pipeline, late, approvals, emails, dashboards).
// apiClient adds the "/api" base and the token, so paths start at "/auth/sales".
// Errors are NOT caught here: the screens read them through useLoad / LoadError.
import apiClient from "@/services/apiClient";

const SALES = "/auth/sales";

function clean(params) {
  const out = {};
  Object.keys(params || {}).forEach((k) => {
    const v = params[k];
    if (v === undefined || v === null || v === "" || (typeof v === "number" && Number.isNaN(v))) return;
    out[k] = v;
  });
  return out;
}
const get = (path, params) => apiClient.get(`${SALES}${path}`, { params: clean(params) }).then((r) => r.data);

// Today answers { items, total, page, size, totalPages }, the others a normal page { content, ... }.
// This makes both look the same: { content, page, totalPages, totalElements }.
export function asPaged(d, key = "content") {
  const list = (d && (d[key] || d.content || d.items)) || [];
  return { content: list, page: Number(d?.page) || 0, totalPages: Number(d?.totalPages) || 0, totalElements: Number(d?.totalElements ?? d?.total) || list.length };
}

// GET /today -> { generatedAt, total, page, size, totalPages, items: LeadRow[], demosTotal, demos: DemoRow[] }
export const getToday = (page = 0, size = 20) => get("/today", { page, size });
// GET /pipeline?product= -> { product, currency, stages: [{ stage, leads, amountPaise }], totalLeads, totalAmountPaise }
export const getPipeline = (product) => get("/pipeline", { product });
// GET /leads/late?product=&page=&size= -> page of LeadRow
export const listLateLeads = ({ product, page = 0, size = 20 } = {}) => get("/leads/late", { product, page, size });
// GET /approvals -> page of Approval (404: discount approval is off, 403: not for this role)
export const listApprovals = (page = 0, size = 20) => get("/approvals", { page, size });
// GET /emails?status= -> page of EmailRow
export const listSalesEmails = ({ status, page = 0, size = 20 } = {}) => get("/emails", { status, page, size });
// GET /dashboard/onboarding and /dashboard/service (no amounts)
export const getOnboardingDashboard = () => get("/dashboard/onboarding");
export const getServiceDashboard = () => get("/dashboard/service");
// GET /dashboard/me -> { openLeadsByStage, newUnworked, overdueLeads, followUpsDueToday, myOpenTasks, myOverdueTasks, unreadAlerts }
export const getMyDashboard = () => get("/dashboard/me");
