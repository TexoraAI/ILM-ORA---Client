"use client";

// All calls for the staff and tenant admin pages. apiClient already has baseURL "/api",
// so paths here have no "/api" prefix. Errors are not caught here: the full axios error
// goes up to the caller (use getApiErrorMessage(error) to show it).
import apiClient from "@/services/apiClient";

// ── Staff (StaffController, SUPER_ADMIN only) ────────────────
// GET /auth/staff -> [{ id, name, email, blocked, roleCodes }]
export const listStaff = async () => (await apiClient.get("/auth/staff")).data;

// GET /auth/staff/roles -> [{ code, name, description, builtIn, permissions: ["resource:action"] }]
export const listStaffRoles = async () =>
  (await apiClient.get("/auth/staff/roles")).data;

// POST /auth/staff { name, email, roleCodes } -> StaffUserResponse (backend sends the set-password email)
export const createStaff = async ({ name, email, roleCodes }) =>
  (await apiClient.post("/auth/staff", { name, email, roleCodes })).data;

// PUT /auth/staff/{userId}/roles { roleCodes } -> StaffUserResponse (replaces all roles)
export const changeStaffRoles = async (userId, roleCodes) =>
  (await apiClient.put(`/auth/staff/${userId}/roles`, { roleCodes })).data;

// PATCH /auth/users/{userId}/block { blocked: boolean } -> updated user (path from the task notes).
// NOT in backend_ref: the exact body and answer are unconfirmed. Change only this function if they differ.
export const setStaffBlocked = async (userId, blocked) =>
  (await apiClient.patch(`/auth/users/${encodeURIComponent(String(userId))}/block`, null, { params: { blocked } })).data;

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
