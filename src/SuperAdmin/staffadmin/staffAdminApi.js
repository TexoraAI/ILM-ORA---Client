"use client";

// All calls for the staff and tenant admin pages. apiClient already has baseURL "/api",
// so paths here have no "/api" prefix. Errors are not caught here: the full axios error
// goes up to the caller (use getApiErrorMessage(error) to show it).
import apiClient from "@/services/apiClient";

// ── Staff (StaffController, SUPER_ADMIN only) ────────────────
// GET /auth/staff -> [{ id, name, email, blocked, roleCodes, products, maxWorkload, away }]
export const listStaff = async () => (await apiClient.get("/auth/staff")).data;

// GET /auth/staff/roles -> [{ code, name, description, builtIn, permissions: ["resource:action"] }]
export const listStaffRoles = async () =>
  (await apiClient.get("/auth/staff/roles")).data;

// Product codes a staff user can be tagged with (same list as a lead's interest).
export const STAFF_PRODUCTS = [
  { code: "LMS", label: "LMS" },
  { code: "REQUEST_FOR_TEACHING", label: "Request for teaching" },
  { code: "CUSTOMIZE_TRAINING", label: "Customize training" },
  { code: "CORPORATE_TRAINING", label: "Corporate training" },
  { code: "WORKSPACE", label: "Workspace" },
  { code: "CALENDRY", label: "Calendry" },
  { code: "WORKSHOP", label: "Workshop" },
  { code: "CUSTOM", label: "Custom" },
];
export const productLabel = (code) => STAFF_PRODUCTS.find((p) => p.code === code)?.label || String(code);

// These roles cannot be saved without at least one product (the server answers 400 otherwise).
export const PRODUCT_REQUIRED_ROLES = ["DEMO_PERSON", "ONBOARDING_AGENT", "SERVICE_AGENT"];
// SALES_EXECUTIVE: products are optional, but with product routing on an executive without one gets no leads.
export const PRODUCT_ROLES = ["SALES_EXECUTIVE", ...PRODUCT_REQUIRED_ROLES];

// POST /auth/staff { name, email, roleCodes, products?, maxWorkload? } -> StaffUserResponse (backend sends the set-password email)
// products and maxWorkload are sent only when filled.
export const createStaff = async ({ name, email, roleCodes, products, maxWorkload }) => {
  const body = { name, email, roleCodes };
  if (Array.isArray(products) && products.length > 0) body.products = products;
  if (Number.isInteger(maxWorkload)) body.maxWorkload = maxWorkload;
  return (await apiClient.post("/auth/staff", body)).data;
};

// PUT /auth/staff/{userId}/roles { roleCodes, products?, maxWorkload? } -> StaffUserResponse (replaces all roles).
// products is always sent when it is an array (an empty list clears them); maxWorkload only when it is a number.
export const changeStaffRoles = async (userId, roleCodes, { products, maxWorkload } = {}) => {
  const body = { roleCodes };
  if (Array.isArray(products)) body.products = products;
  if (Number.isInteger(maxWorkload)) body.maxWorkload = maxWorkload;
  return (await apiClient.put(`/auth/staff/${userId}/roles`, body)).data;
};

// PATCH /auth/users/{userId}/block { blocked: boolean } -> updated user (path from the task notes).
// NOT in backend_ref: the exact body and answer are unconfirmed. Change only this function if they differ.
export const setStaffBlocked = async (userId, blocked) =>
  (await apiClient.patch(`/auth/users/${encodeURIComponent(String(userId))}/block`, null, { params: { blocked } })).data;

// ── Staff lifecycle (StaffLifecycleController, SUPER_ADMIN) ──
// All five answer 404 while the setting staff_lifecycle_enabled is off: the screen then keeps the old behaviour.
// GET /auth/staff/status -> [{ id, blocked, removed, away, awayReason }]
export const getStaffStatus = async () => (await apiClient.get("/auth/staff/status")).data;

// Answer of the four calls below: { id, blocked, removed, away, awayReason, reassigned: [{ workType, moved, unassigned, skipped }] }
// PUT /auth/staff/{id}/away { away, reason } (reason up to 120 characters)
export const setStaffAway = async (userId, away, reason) =>
  (await apiClient.put(`/auth/staff/${encodeURIComponent(String(userId))}/away`, { away: !!away, reason: away ? reason || null : null })).data;

// POST /auth/staff/{id}/block | /unblock | /remove. 409 carries the guard message, which the screen shows as it is.
export const blockStaff = async (userId) => (await apiClient.post(`/auth/staff/${encodeURIComponent(String(userId))}/block`)).data;
export const unblockStaff = async (userId) => (await apiClient.post(`/auth/staff/${encodeURIComponent(String(userId))}/unblock`)).data;
export const removeStaff = async (userId) => (await apiClient.post(`/auth/staff/${encodeURIComponent(String(userId))}/remove`)).data;

export const AWAY_REASON_MAX = 120;

// "3 leads moved, 1 left unassigned, 2 skipped" from the reassigned list. Empty string when nothing moved.
export function summarizeReassigned(list) {
  if (!Array.isArray(list)) return "";
  const parts = [];
  list.forEach((r) => {
    const base = String(r?.workType || "item").toLowerCase().replace(/_/g, " ");
    const noun = (n) => (n === 1 || base.endsWith("s") ? base : `${base}s`);
    if (r?.moved > 0) parts.push(`${r.moved} ${noun(r.moved)} moved`);
    if (r?.unassigned > 0) parts.push(`${r.unassigned} ${noun(r.unassigned)} left unassigned`);
    if (r?.skipped > 0) parts.push(`${r.skipped} ${noun(r.skipped)} skipped`);
  });
  return parts.join(", ");
}

// ── Organizations and tenants (OrganizationController, SUPER_ADMIN) ──
// GET /organizations -> [OrganizationResponse] (plain array, no paging)
export const listOrganizations = async () =>
  (await apiClient.get("/organizations")).data;

// GET /organizations/{id}/tenant -> TenantResponse (creates the tenant row if missing)
export const getTenant = async (orgId) =>
  (await apiClient.get(`/organizations/${orgId}/tenant`)).data;

// PATCH /organizations/{id}/tenant: only the keys sent are changed.
// Keys read by the backend: slug, displayName, logoUrl, primaryColor, secondaryColor.
export const updateTenant = async (orgId, body) =>
  (await apiClient.patch(`/organizations/${orgId}/tenant`, body)).data;

// GET /organizations/slug-available?slug= -> { available: boolean, reason: string|null }
export const checkSlugAvailable = async (slug) =>
  (await apiClient.get("/organizations/slug-available", { params: { slug } })).data;
