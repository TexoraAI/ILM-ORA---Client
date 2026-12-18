"use client";
// Super admin read-only views (Step 11b). Every call is a GET, super admin only (403 otherwise).
// apiClient adds the "/api" base and the token, so paths start at "/auth".
import apiClient from "@/services/apiClient";

const get = (path, params) => apiClient.get(path, { params }).then((r) => r.data);

// GET /auth/staff/directory?q=&page=&size= -> { content: StaffRow[], page, size, totalElements, totalPages }
// StaffRow: id, name, email, roleCodes[], products[], maxWorkload (null = not set), effectiveMaxWorkload,
// openLeads, openTasks, openOnboardings, openIssues, openWork, away, awayReason, blocked, removed.
export const getStaffDirectory = ({ q, page = 0, size = 20 } = {}) =>
  get("/auth/staff/directory", { q: q && q.trim() ? q.trim().slice(0, 100) : undefined, page, size });

// GET /auth/staff/roles/summary -> [{ code, name, description, builtIn, permissions[], staffCount, activeStaffCount }]
export const getRolesSummary = () => get("/auth/staff/roles/summary");

// GET /auth/staff/products -> 8 rows { product, coverCount, activeCount, uncovered, staff: [{ id, name, roleCodes, away, blocked, removed }] }
export const getProductCover = () => get("/auth/staff/products");

// GET /auth/sales/routing/rules -> { routingEnabled, defaultWorkload, products: [{ product, nextUserId, eligibleCount, nobodyAvailable, staff[] }] }
// 404 while routing_by_product_enabled is off.
export const getRoutingRules = () => get("/auth/sales/routing/rules");

// GET /auth/sales/approvals/overview?page=&size=&decisions= -> { limits, pending (paged), recentDecisions[] }
// 404 while discount_approval_enabled is off. Money is in paise.
export const getApprovalsOverview = ({ page = 0, size = 20, decisions = 20 } = {}) =>
  get("/auth/sales/approvals/overview", { page, size, decisions });

// Link to a person's edit panel on the Staff page (it searches by name so the person is on the first page).
export const staffEditHref = (person) =>
  `/staff/admin/staff?edit=${encodeURIComponent(String(person.id))}&q=${encodeURIComponent(String(person.name || "").slice(0, 100))}`;
