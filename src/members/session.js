// Session helpers for the invitation flows. Does NOT edit src/auth.js; it writes
// the same localStorage keys that auth.login writes (lms_token, organizationId,
// lms_user, lms_staff, tenantUrl) and clears what auth.logout clears.
import { getRoleHomeRoute } from "@/utils/roleHomeRedirect";

function ls() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch (_) {
    return null;
  }
}

function readUser(store) {
  try {
    const raw = store.getItem("lms_user");
    const u = raw ? JSON.parse(raw) : null;
    return u && typeof u === "object" ? u : null;
  } catch (_) {
    return null;
  }
}

// True when a login token is stored.
export function hasSession() {
  const store = ls();
  return !!(store && store.getItem("lms_token"));
}

// STUDENT or TRAINER with a token and no organization.
export function isEligibleInvitee() {
  const store = ls();
  if (!store) return false;
  try {
    if (!store.getItem("lms_token")) return false;
    const user = readUser(store);
    if (!user) return false;
    const role = String(user.role || "").toLowerCase();
    if (role !== "student" && role !== "trainer") return false;
    if (user.organizationId) return false;
    if (store.getItem("organizationId")) return false;
    return true;
  } catch (_) {
    return false;
  }
}

// Stores a login-style response exactly like auth.login does. Returns true when stored.
export function storeLoginResponse(data) {
  const store = ls();
  if (!store || !data || typeof data !== "object") return false;
  const { token, organizationId, roleCodes, permissions, tenantUrl } = data;
  if (typeof token !== "string" || !token) return false;
  try {
    const prev = readUser(store) || {};
    const userEmail = typeof data.email === "string" && data.email ? data.email : prev.email || "";
    const roleText = String(data.role || prev.role || "");
    const name =
      (typeof data.name === "string" && data.name) ||
      (userEmail ? userEmail.split("@")[0] : "");

    store.setItem("lms_token", token);
    if (organizationId) {
      store.setItem("organizationId", organizationId);
    } else {
      store.removeItem("organizationId");
    }
    // Same as Login.jsx after a normal email login: upper-case "role" key, and
    // lms_user with the admin-style roles shown as "admin".
    const roleUpper = roleText.toUpperCase() || "STUDENT";
    store.setItem("role", roleUpper);
    store.setItem(
      "lms_user",
      JSON.stringify({
        email: userEmail,
        role: ["TENANT_ADMIN", "ADMIN", "BUSINESS"].includes(roleUpper)
          ? "admin"
          : roleUpper.toLowerCase(),
        name,
        profileCompleted: false,
        organizationId: organizationId || null,
      }),
    );
    if (roleText.toUpperCase() === "STAFF") {
      store.setItem(
        "lms_staff",
        JSON.stringify({
          roleCodes: Array.isArray(roleCodes) ? roleCodes : [],
          permissions: Array.isArray(permissions) ? permissions : [],
        }),
      );
    } else {
      store.removeItem("lms_staff");
    }
    if (typeof tenantUrl === "string" && tenantUrl.trim()) {
      store.setItem("tenantUrl", tenantUrl.trim());
    } else {
      store.removeItem("tenantUrl");
    }
    return true;
  } catch (_) {
    return false;
  }
}

// Same keys as auth.logout, without any redirect.
export function clearSession() {
  const store = ls();
  if (!store) return;
  ["lms_token", "lms_user", "organizationId", "role", "lms_staff", "tenantUrl"].forEach(
    (k) => {
      try {
        store.removeItem(k);
      } catch (_) {
        /* ignore */
      }
    },
  );
}

export function getMainSiteUrl() {
  return String(process.env.NEXT_PUBLIC_MAIN_SITE_URL || "").trim();
}

// True when no main-site address is set, or its origin is this origin.
export function isOnMainSite() {
  const main = getMainSiteUrl();
  if (!main) return true;
  if (typeof window === "undefined") return true;
  try {
    return new URL(main).origin === window.location.origin;
  } catch (_) {
    return true; // unreadable setting: behave as "this is the main site"
  }
}

// Where to send the person after joining.
export function getJoinedTarget(data) {
  const raw = data && typeof data.tenantUrl === "string" ? data.tenantUrl.trim() : "";
  if (raw && typeof window !== "undefined") {
    try {
      const u = new URL(raw);
      if ((u.protocol === "https:" || u.protocol === "http:") && u.origin !== window.location.origin) {
        return { mode: "tenant", url: u.origin + "/login" };
      }
    } catch (_) {
      /* not a valid address: ignore it */
    }
  }
  return { mode: "dashboard", path: getRoleHomeRoute(data && data.role) };
}
