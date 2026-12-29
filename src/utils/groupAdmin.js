// GROUP_ADMIN ("Group Manager") rules in one place.
import { useEffect } from "react";

export const GROUP_ADMIN = "GROUP_ADMIN";
export const GROUP_HOME = "/group-manager";

export function isGroupAdmin() {
  try {
    const user = JSON.parse(localStorage.getItem("lms_user") || "null");
    return String(user?.role || "").toUpperCase() === GROUP_ADMIN;
  } catch {
    return false;
  }
}

// Sends a signed-in Group Manager away from pages that are not theirs.
export function useGroupAdminRedirect() {
  useEffect(() => {
    // A token is required: after a 401 only lms_user is left, and /login must stay open.
    if (isGroupAdmin() && localStorage.getItem("lms_token")) window.location.replace(GROUP_HOME);
  }, []);
}

const ALLOWED = [
  ["get", /^\/batch\/admin\/batches$/],
  ["get", /^\/batch\/admin\/batches\/[^/]+\/trainer-students$/],
  ["post", /^\/auth\/change-password$/],
  // Group tasks (all under /api/batch/tasks; apiClient adds /api).
  ["get", /^\/batch\/tasks\/groups\/[^/]+$/],
  ["post", /^\/batch\/tasks\/groups\/[^/]+$/],
  ["get", /^\/batch\/tasks\/groups\/[^/]+\/assignees$/],
  ["put", /^\/batch\/tasks\/[^/]+$/],
  ["post", /^\/batch\/tasks\/[^/]+\/cancel$/],
  ["get", /^\/batch\/tasks\/my$/],
  ["patch", /^\/batch\/tasks\/my\/[^/]+$/],
];
const NEVER = /^\/(users|organizations|notifications?|auth\/me\/product)(\/|\?|$)/;

// The header logo: GET of the signed-in user's own organisation only. The server
// still decides whether to answer.
function isOwnOrgRead(method, url) {
  const id = localStorage.getItem("organizationId");
  if (method !== "get" || !id) return false;
  return url === `/organizations/${id}` || url === `/organizations/${id}/capacity`;
}

// Axios request interceptor. Does nothing for every other role.
export function blockForGroupAdmin(config) {
  if (typeof window === "undefined" || !isGroupAdmin()) return config;
  const url = String(config.url || "");
  const method = String(config.method || "get").toLowerCase();
  const path = window.location.pathname;
  const onGroupPages = path === GROUP_HOME || path.startsWith(GROUP_HOME + "/");
  if (isOwnOrgRead(method, url)) return config;
  const blocked = onGroupPages
    ? !ALLOWED.some(([m, re]) => m === method && re.test(url))
    : NEVER.test(url);
  if (blocked) throw new Error("Call not available for Group Manager");
  return config;
}
