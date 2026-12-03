"use client";

import apiClient from "./apiClient";

// ToRA CX notetaker integration (organization admins only).
// The Bearer token is attached by apiClient. Never log these responses:
// createApiKey() returns the plain key.
const BASE = "/integrations/toracx";

export const getToracxStatus = () => apiClient.get(`${BASE}/status`);
export const createToracxApiKey = () => apiClient.post(`${BASE}/api-key`);
export const revokeToracxApiKey = () => apiClient.delete(`${BASE}/api-key`);

// Same role source as RoleGuard.jsx (localStorage "lms_user"). The backend
// is the real gate (SUPER_ADMIN / TENANT_ADMIN / ADMIN); this only hides the entry.
export function canManageToracx() {
  try {
    const raw = localStorage.getItem("lms_user");
    const role = raw
      ? (JSON.parse(raw).role || localStorage.getItem("role") || "").toUpperCase()
      : "";
    return role === "ADMIN" || role === "TENANT_ADMIN" || role === "SUPER_ADMIN";
  } catch {
    return false;
  }
}

// Friendly message for the page. Uses the server "message" when present.
export function toracxErrorInfo(error) {
  const res = error?.response;
  const code = res?.data?.errorCode;
  const serverMessage =
    typeof res?.data?.message === "string" && res.data.message.trim()
      ? res.data.message.trim().slice(0, 200)
      : "";
  if (res?.status === 403 || code === "FORBIDDEN") {
    return {
      blocked: true,
      message:
        serverMessage ||
        "Only organization admins can manage the ToRA CX integration.",
    };
  }
  if (code === "NO_ORGANIZATION") {
    return {
      blocked: true,
      message:
        serverMessage ||
        "Your account is not linked to an organization yet, so a key cannot be created.",
    };
  }
  if (res?.status === 401) {
    return { blocked: false, message: "Please sign in again." };
  }
  return {
    blocked: false,
    message: serverMessage || "Something went wrong, please try again.",
  };
}
