"use client";

// entitlementService.js  (Phase 8, step A)
//
// Reads the plan catalog from the backend:
//   GET /api/auth/entitlements/me  -> this user's limits
//   GET /api/auth/plans            -> all active plans and their limits
//
// RULES THIS FILE FOLLOWS
// - It NEVER throws. On any problem it returns { status: "unknown", reason }.
//   The screen then keeps using the old values (planFeatures.js).
// - It keeps the answer in memory for 60 seconds (10 seconds after a failure).
// - It never logs the token or a response body.
// - It makes no call for roles that have no plan (STAFF; also SUPER_ADMIN for
//   entitlements) so the gateway 403 for STAFF never appears.
// - To skip the browser cache it adds a query parameter (_=time) instead of a
//   Cache-Control header, so no extra CORS preflight is needed.

import apiClient from "../apiClient";

const TTL_OK_MS = 60 * 1000;
const TTL_FAIL_MS = 10 * 1000;
const PLAN_CHANGED_EVENT = "ilmora:plan-changed";

// ---------- small helpers ----------

function readToken() {
  try {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("lms_token");
  } catch {
    return null;
  }
}

function roleFromToken(token) {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const role = JSON.parse(json).role;
    return typeof role === "string"
      ? role.toUpperCase().replace(/^ROLE_/, "")
      : null;
  } catch {
    return null;
  }
}

function unknown(reason) {
  return { status: "unknown", reason, data: null };
}

const listeners = new Set();
function notify() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* a bad listener must never break the others */
    }
  });
}

// ---------- one cached fetcher per endpoint ----------

function makeFetcher(path, validate, skipRoles) {
  let cache = null; // { token, at, ttl, result }
  let inflight = null; // { token, promise }

  async function get({ force = false } = {}) {
    const token = readToken();
    if (!token) return unknown("NO_TOKEN");

    const role = roleFromToken(token);
    if (role && skipRoles.includes(role)) return unknown("NO_PLAN");

    const now = Date.now();
    if (
      !force &&
      cache &&
      cache.token === token &&
      now - cache.at < cache.ttl
    ) {
      return cache.result;
    }
    if (!force && inflight && inflight.token === token) {
      return inflight.promise;
    }

    const promise = (async () => {
      let result;
      try {
        const res = await apiClient.get(
          path,
          force ? { params: { _: now } } : undefined,
        );
        const data = validate(res?.data);
        result = data
          ? { status: "ok", reason: null, data, fetchedAt: Date.now() }
          : unknown("BAD_SHAPE");
      } catch (err) {
        const status = err?.response?.status;
        if (status === 403) {
          result = unknown("FORBIDDEN"); // silent by design
        } else if (status === 401) {
          result = unknown("UNAUTHORIZED"); // apiClient already handles login redirect
        } else {
          console.warn("[entitlements] request failed", path, status || "no response");
          result = unknown("REQUEST_FAILED");
        }
      }
      cache = {
        token,
        at: Date.now(),
        ttl: result.status === "ok" ? TTL_OK_MS : TTL_FAIL_MS,
        result,
      };
      return result;
    })();

    inflight = { token, promise };
    try {
      return await promise;
    } finally {
      if (inflight && inflight.promise === promise) inflight = null;
    }
  }

  function clear() {
    cache = null;
    inflight = null;
  }

  return { get, clear };
}

// ---------- shape checks (confirmed with real responses on 26 Nov 2026) ----------

function validateEntitlements(d) {
  if (!d || typeof d !== "object") return null;
  if (typeof d.applies !== "boolean") return null;
  if (!d.limits || typeof d.limits !== "object") return null;
  return d;
}

function validatePlans(d) {
  // The API returns an array. A wrapper { value: [...] } is also accepted.
  const arr = Array.isArray(d) ? d : Array.isArray(d?.value) ? d.value : null;
  if (!arr) return null;
  return arr.every((p) => p && typeof p.planCode === "string" && Array.isArray(p.limits))
    ? arr
    : null;
}

const entitlementsFetcher = makeFetcher(
  "/auth/entitlements/me",
  validateEntitlements,
  ["STAFF", "SUPER_ADMIN"],
);
const plansFetcher = makeFetcher("/auth/plans", validatePlans, ["STAFF"]);

// ---------- public API ----------

/** Returns { status: "ok", data } or { status: "unknown", reason }. Never throws. */
export function getEntitlements(opts) {
  return entitlementsFetcher.get(opts);
}

/** Returns { status: "ok", data: [plans] } or { status: "unknown", reason }. Never throws. */
export function getPlans(opts) {
  return plansFetcher.get(opts);
}

/** Call after login, upgrade, accepting or leaving an organization. */
export function invalidateEntitlements() {
  entitlementsFetcher.clear();
  plansFetcher.clear();
  notify();
}

export function subscribeEntitlements(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

if (typeof window !== "undefined") {
  window.addEventListener(PLAN_CHANGED_EVENT, invalidateEntitlements);
}

/** True only when the answer can be trusted for display. */
export function isUsable(entResult) {
  return (
    entResult?.status === "ok" &&
    entResult.data.applies === true &&
    !entResult.data.reason
  );
}

/** One limit of this user: { value, unlimited, isBoolean, origin } or null. */
export function getLimit(entData, key) {
  const l = entData?.limits?.[key];
  if (!l) return null;
  return {
    value: l.value,
    unlimited: l.unlimited === true,
    isBoolean: l.valueType === "BOOLEAN",
    origin: l.origin ?? null,
  };
}

export function findPlan(plansData, planCode) {
  if (!Array.isArray(plansData) || !planCode) return null;
  const code = String(planCode).toLowerCase();
  return plansData.find((p) => String(p.planCode).toLowerCase() === code) || null;
}

/** One limit of one plan from /plans: { value, unlimited, isBoolean, unit, period } or null. */
export function getPlanLimit(plansData, planCode, key) {
  const plan = findPlan(plansData, planCode);
  const l = plan?.limits?.find((x) => x.key === key);
  if (!l) return null;
  return {
    value: l.value,
    unlimited: l.unlimited === true,
    isBoolean: l.valueType === "BOOLEAN",
    unit: l.unit ?? null,
    period: l.period ?? null,
  };
}

/**
 * Converts a limit to the old planFeatures.js convention:
 * unlimited -> -1, boolean -> true/false, otherwise the number.
 */
export function toLegacyValue(limit) {
  if (!limit) return undefined;
  if (limit.isBoolean) return limit.value === 1;
  if (limit.unlimited) return -1;
  return limit.value;
}

/** Plan codes are lower case today (free, pro, premium, trial, starter, growth). Compare without case. */
export function samePlanCode(a, b) {
  return String(a ?? "").toLowerCase() === String(b ?? "").toLowerCase();
}

export const PLAN_CHANGED = PLAN_CHANGED_EVENT;
