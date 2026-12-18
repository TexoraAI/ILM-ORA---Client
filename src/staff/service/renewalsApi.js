// Renewals list (CRM Step 10d). Needs issues:manage; 404 means renewal reminders are switched off.
import apiClient from "@/services/apiClient";

// [{ organizationId, company, planEndsOn (date), daysLeft, serviceAgents[] }], soonest first. No price field.
export const listRenewals = (page, size) => apiClient.get("/auth/sales/renewals", { params: { page, size } }).then((r) => r.data);
