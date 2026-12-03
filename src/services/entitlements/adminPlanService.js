"use client";

// adminPlanService.js  (Phase 8, UI-8E)
//
// Wraps the SUPER_ADMIN endpoints of auth-service (all paths are relative to the apiClient base "/api"):
//   GET    /auth/admin/plan-catalog
//   PUT    /auth/admin/plan-catalog/{planCode}/limits/{limitKey}                 body { value, unlimited }
//   GET    /auth/admin/organizations/{organizationId}/limit-overrides
//   PUT    /auth/admin/organizations/{organizationId}/limit-overrides/{limitKey}  body { value, unlimited, reason }
//   DELETE /auth/admin/organizations/{organizationId}/limit-overrides/{limitKey}  (204)
//   GET    /organizations/{id}   (organization record, same call as authService.getOrganizationById, but through apiClient)
//
// RULES THIS FILE FOLLOWS
// - Every call uses apiClient (Bearer token, 401 -> login are handled there).
// - The functions THROW the normal axios error. The screens turn it into text with adminErrorMessage(err).
// - Lists are accepted as a plain array or as the { value: [...] } wrapper (PowerShell captures use the wrapper).
// - After a successful save or delete, invalidateEntitlements() is called so other screens refresh.
// - Nothing here logs a token or a response body.

import apiClient from "../apiClient";
import { invalidateEntitlements } from "./entitlementService";

export const GENERIC_MESSAGE = "Something went wrong, please try again";
export const NOT_FOUND_MESSAGE = "That limit or plan no longer exists";
const MAX_SERVER_MESSAGE = 160; // same ceiling apiClient.getApiErrorMessage uses

/** Plain array -> itself. { value: [...] } -> the inner array. Anything else -> null. */
export function unwrapList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.value)) return data.value;
  return null;
}

function listOrThrow(data) {
  const list = unwrapList(data);
  if (!list) {
    const e = new Error("Unexpected response shape");
    e.code = "BAD_SHAPE"; // no err.response, so adminErrorMessage shows the generic text
    throw e;
  }
  return list;
}

const enc = (s) => encodeURIComponent(String(s));

// ---------- plan catalog ----------

/** -> [{ planCode, name, audience, memberTier, limits: [{ key, value, unlimited, valueType, unit, period, sourceRef }] }] */
export async function getPlanCatalog() {
  const res = await apiClient.get("/auth/admin/plan-catalog");
  return listOrThrow(res?.data);
}

/**
 * Body for a plan limit edit.
 * unlimited=true  -> { unlimited: true }   (no value: the server keeps the stored number; a stored -1 would be refused)
 * unlimited=false -> { value, unlimited: false }
 */
export function buildLimitBody({ value, unlimited }) {
  if (unlimited === true) return { unlimited: true };
  return { value, unlimited: false };
}

/** Returns the updated limit { key, value, unlimited, valueType, unit, period, sourceRef }. */
export async function updatePlanLimit(planCode, key, { value, unlimited }) {
  const res = await apiClient.put(
    `/auth/admin/plan-catalog/${enc(planCode)}/limits/${enc(key)}`,
    buildLimitBody({ value, unlimited }),
  );
  invalidateEntitlements();
  return res?.data;
}

// ---------- organization overrides ----------

/** -> [{ limitKey, value, unlimited, reason, createdBy, createdAt, updatedAt }] (value can be null when unlimited) */
export async function getOrgOverrides(orgId) {
  const res = await apiClient.get(`/auth/admin/organizations/${enc(orgId)}/limit-overrides`);
  return listOrThrow(res?.data);
}

/** Body for an override. The reason is sent only when it has text (an empty reason clears the stored one). */
export function buildOverrideBody({ value, unlimited, reason }) {
  const body = unlimited === true ? { unlimited: true } : { value, unlimited: false };
  const text = typeof reason === "string" ? reason.trim() : "";
  if (text) body.reason = text;
  return body;
}

/** Returns the saved override { limitKey, value, unlimited, reason, ... }. */
export async function setOrgOverride(orgId, key, { value, unlimited, reason }) {
  const res = await apiClient.put(
    `/auth/admin/organizations/${enc(orgId)}/limit-overrides/${enc(key)}`,
    buildOverrideBody({ value, unlimited, reason }),
  );
  invalidateEntitlements();
  return res?.data;
}

/** 204 also when the override did not exist. */
export async function deleteOrgOverride(orgId, key) {
  await apiClient.delete(`/auth/admin/organizations/${enc(orgId)}/limit-overrides/${enc(key)}`);
  invalidateEntitlements();
}

/** The organization record (GET /organizations/{id}) as a plain object, or throws. */
export async function getOrganizationRecord(orgId) {
  const res = await apiClient.get(`/organizations/${enc(orgId)}`);
  return res?.data && typeof res.data === "object" ? res.data : null;
}

// ---------- error text ----------

/**
 * Text for a failed admin call.
 *  - 400 with a short server message  -> that message ("Unknown limit" and the validation texts)
 *  - 404                              -> "That limit or plan no longer exists" (options.notFoundText replaces it, e.g. for an organization)
 *  - everything else (401, 403, 409, 500, no response, odd shapes) -> "Something went wrong, please try again"
 * 401 is handled by apiClient itself (token cleared, redirect to login).
 */
export function adminErrorMessage(err, options) {
  const res = err?.response;
  if (!res) return GENERIC_MESSAGE;
  if (res.status === 400) {
    const m = res.data?.message;
    if (typeof m === "string" && m.trim() && m.length <= MAX_SERVER_MESSAGE) return m.trim();
    return GENERIC_MESSAGE;
  }
  if (res.status === 404) return options?.notFoundText || NOT_FOUND_MESSAGE;
  return GENERIC_MESSAGE;
}
