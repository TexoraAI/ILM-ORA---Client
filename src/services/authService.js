"use client";

import axios from "axios";
import { blockForGroupAdmin } from "@/utils/groupAdmin";
import { sanitizePublicRole } from "../utils/signupErrors";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

const api = axios.create({ baseURL: API_BASE_URL });
api.interceptors.request.use(blockForGroupAdmin);

// ✅ REQUEST INTERCEPTOR
// api.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem("lms_token");
//     if (token) config.headers.Authorization = `Bearer ${token}`;
//     return config;
//   },
//   (error) => Promise.reject(error),
// );
// ✅ REQUEST INTERCEPTOR
api.interceptors.request.use(
  (config) => {
    // BUG FIX (Bug 2, root cause A): config.noAuth lets a call opt OUT of the
    // auto-attached Bearer token — used by register() so a stale lms_token
    // can never leak into the public signup call.
    if (config.noAuth) {
      if (config.headers) delete config.headers.Authorization;
      return config;
    }
    const token = localStorage.getItem("lms_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error),
);

// ✅ RESPONSE INTERCEPTOR
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMsg = String(error?.response?.data?.message || "");
    const isInfraError = /redis/i.test(serverMsg);
    if (
      error?.response?.status === 401 &&
      !error?.config?.skipAuthRedirect &&
      !isInfraError
    ) {
      console.warn("[401 redirect]", error?.config?.method, error?.config?.url);
      // DEBUG: redirect ke baad console saaf ho jata hai, isliye culprit yahan save hota hai
      try {
        sessionStorage.setItem(
          "lms_last_401",
          JSON.stringify({
            method: error?.config?.method,
            url: `${error?.config?.baseURL || ""}${error?.config?.url || ""}`,
            hadToken: !!error?.config?.headers?.Authorization,
            serverMessage: error?.response?.data?.message || null,
            at: new Date().toISOString(),
          }),
        );
      } catch {}
      localStorage.removeItem("lms_token");
      const publicPaths = [
        "/",
        "/login",
        "/register",
        "/forgot-password",
        "/workspace",
        "/calendry",
      ];
      if (!publicPaths.includes(window.location.pathname)) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

function organizationIdFromToken(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(part));
    return claims.organizationId ?? claims.orgId ?? null;
  } catch {
    return null;
  }
}

/**
 * Stores (or clears) localStorage.organizationId from a login response that has
 * a token. Falls back to the token's claim when the body has no organizationId.
 * Returns the id, or null. A response without a token changes nothing.
 */
export function syncOrganizationId(data) {
  if (!data?.token) return null;
  const id =
    data.organizationId ??
    data.user?.organizationId ??
    organizationIdFromToken(data.token);
  if (id) localStorage.setItem("organizationId", id);
  else localStorage.removeItem("organizationId");
  return id || null;
}

const authService = {
  // ✅ EMAIL LOGIN
  login({ email, password }) {
    return api.post("/auth/login", { email, password }).then((res) => res.data);
  },

  // ✅ CHECK GOOGLE USER (before complete-profile)
  // Returns: { isNewUser, profileCompleted, role, name, email }
  checkGoogleUser({ idToken }) {
    console.log("📡 POST /auth/check-google");
    return api
      .post("/auth/check-google", { idToken })
      .then((res) => {
        console.log("✅ checkGoogleUser response:", res.data);
        return res.data; // Already the response body
      })
      .catch((err) => {
        console.error("❌ checkGoogleUser error:", err);
        throw err;
      });
  },

  // ✅ CHECK GITHUB USER (before complete-profile)
  checkGithubUser({ code }) {
    return api
      .post("/auth/check-github", { code })
      .then((res) => res.data)
      .catch((err) => {
        console.error("❌ checkGithubUser error:", err);
        throw err;
      });
  },

  // ✅ GITHUB LOGIN (after complete-profile with onboarding answers)
  githubLogin({ code, role, onboardingAnswers }) {
    return api
      .post("/auth/github", {
        code,
        role: sanitizePublicRole(role),
        onboardingAnswers: onboardingAnswers || {},
      })
      .then((res) => {
        syncOrganizationId(res.data);
        return res.data;
      })
      .catch((err) => {
        console.error("❌ githubLogin error:", err);
        throw err;
      });
  },

  // ✅ CHECK LINKEDIN USER (before complete-profile)
  checkLinkedinUser({ code }) {
    return api
      .post("/auth/check-linkedin", { code })
      .then((res) => res.data)
      .catch((err) => {
        console.error("❌ checkLinkedinUser error:", err);
        throw err;
      });
  },

  // ✅ LINKEDIN LOGIN (after complete-profile with onboarding answers)
  linkedinLogin({ code, role, onboardingAnswers }) {
    return api
      .post("/auth/linkedin", {
        code,
        role: sanitizePublicRole(role),
        onboardingAnswers: onboardingAnswers || {},
      })
      .then((res) => {
        syncOrganizationId(res.data);
        return res.data;
      })
      .catch((err) => {
        console.error("❌ linkedinLogin error:", err);
        throw err;
      });
  },

  // ✅ GOOGLE LOGIN (after complete-profile with onboarding answers)
  // Input: { idToken, role, onboardingAnswers }
  // Returns: { token, email, role, name, profileCompleted, newUser }
  googleLogin({ idToken, role, onboardingAnswers }) {
    console.log("📡 POST /auth/google", {
      role,
      onboardingAnswersCount: onboardingAnswers
        ? Object.keys(onboardingAnswers).length
        : 0,
    });
    return api
      .post(
        "/auth/google",
        {
          idToken,
          role: sanitizePublicRole(role),
          onboardingAnswers: onboardingAnswers || {}, // Send even if empty
        },
        { headers: { "Content-Type": "application/json" } },
      )
      .then((res) => {
        console.log("✅ googleLogin full response:", res.data);
        syncOrganizationId(res.data);
        return res.data; // Return the data directly
      })
      .catch((err) => {
        console.error("❌ googleLogin error:", err);
        throw err;
      });
  },

  // Mark profile as completed
  markProfileCompleted() {
    return api.patch("/auth/me/profile-completed").then((res) => res.data);
  },

  // ================= SUPERADMIN: DELETE USER =================
  deleteUser(userId) {
    return api.delete(`/auth/users/${userId}`).then((res) => res.data);
  },

  // ================= ORGANIZATIONS =================

  // GET all orgs (super admin)
  getAllOrganizations() {
    return api.get("/organizations").then((res) => res.data);
  },

  // POST create org (super admin)
  createOrganization(payload) {
    return api.post("/organizations", payload).then((res) => res.data);
  },

  // POST create org + its admin (super admin). The admin receives a
  // set-password email. Returns { organization, inviteEmailSent }.
  createOrganizationWithAdmin(payload) {
    return api
      .post("/organizations/with-admin", payload)
      .then((res) => res.data);
  },

  // GET single org
  getOrganizationById(id) {
    return api.get(`/organizations/${id}`).then((res) => res.data);
  },

  // GET capacity + full profile (admin profile tab uses this)
  getOrgCapacity(orgId) {
    return api
      .get(`/organizations/${orgId}/capacity`, { skipAuthRedirect: true })
      .then((res) => res.data);
  },

  // Organisation logo, readable by every role of that organisation.
  // A refused call must not log the user out.
  getOrgBranding(orgId) {
    return api
      .get(`/organizations/${orgId}/branding`, { skipAuthRedirect: true })
      .then((res) => res.data?.brandLogoUrl || "");
  },

  // Organisation name for view-only members. Returns "" if the server sends none.
  async getOrgName(orgId) {
    for (const path of [`/organizations/${orgId}/branding`, `/organizations/${orgId}`]) {
      try {
        const { data } = await api.get(path, { skipAuthRedirect: true });
        const name = data?.organizationName || data?.name;
        if (name) return name;
      } catch {
        // Try the next source.
      }
    }
    return "";
  },

  // PUT full update (super admin edit org)
  updateOrganization(id, payload) {
    return api.put(`/organizations/${id}`, payload).then((res) => res.data);
  },

  // PATCH status only (super admin suspend/activate)
  updateOrganizationStatus(id, status) {
    return api
      .patch(`/organizations/${id}/status?status=${status}`)
      .then((res) => res.data);
  },

  // PATCH admin self-update (only editable fields, locked fields untouched)
  updateAdminOrgProfile(orgId, payload) {
    return api
      .patch(`/organizations/${orgId}/profile`, payload, {
        skipAuthRedirect: true,
      })
      .then((res) => res.data);
  },

  // GET public list (student signup dropdown, no auth)
  getPublicOrganizations() {
    return api.get("/organizations/public").then((res) => res.data);
  },

  //super admin sees admin onboadring responses this endpoint is used for that

  getAdminOnboardingByEmail(email) {
    return api
      .get(`/auth/admin/onboarding-by-email?email=${encodeURIComponent(email)}`)
      .then((res) => res.data);
  },

  // DELETE org (super admin). Backend now CLOSES the organization (status
  // "deleted"): members keep their accounts, admins are blocked, nothing is deleted.
  deleteOrganizationById(id) {
    return api.delete(`/organizations/${id}`).then((res) => res.data);
  },

  // POST restore a closed org (super admin only). Members are not re-added.
  restoreOrganization(id) {
    return api.post(`/organizations/${id}/restore`).then((res) => res.data);
  },

  // GET what a permanent delete would do + cleanup status (super admin only).
  // skipAuthRedirect: an error here must stay inside the dialog, not log the user out.
  getOrganizationPurgePreview(id) {
    return api
      .get(`/organizations/${id}/purge-preview`, { skipAuthRedirect: true })
      .then((res) => res.data);
  },

  // POST permanent delete of a closed org (super admin only).
  // body: { confirmName, password } (the super admin's OWN password).
  // The password is only passed through here: never stored, never logged.
  purgeOrganization(id, { confirmName, password }) {
    return api
      .post(
        `/organizations/${id}/purge`,
        { confirmName, password },
        { skipAuthRedirect: true },
      )
      .then((res) => res.data);
  },

  // Block/unblock individual user (onboarding page)
  toggleUserBlock(userId, blocked) {
    return api
      .patch(`/auth/users/${userId}/block?blocked=${blocked}`)
      .then((res) => res.data);
  },

  // register({ name, email, password, role }) {
  //   return api.post("/auth/register", { name, email, password, role });
  // },
  register({ name, email, password, role, product }) {
    // noAuth:true guarantees this public signup call never carries a token,
    // no matter what's cached in localStorage.
    // product (optional): "workspace" | "calendar". Sent only when provided,
    // so existing LMS registration requests stay unchanged.
    return api.post(
      "/auth/register",
      {
        name,
        email,
        password,
        role: sanitizePublicRole(role),
        ...(product ? { product } : {}),
      },
      { noAuth: true },
    );
  },

  forgotPassword(email) {
    return api.post("/auth/forgot-password", { email });
  },

  resetPassword(token, newPassword) {
    return api.post("/auth/reset-password", { token, newPassword });
  },

  verifyEmail(token, email) {
    return api.post("/auth/verify-email", { token, email });
  },

  resendVerification(email) {
    return api.post("/auth/resend-verification", { email });
  },

  changePassword(newPassword, confirmPassword) {
    return api.post("/auth/change-password", {
      newPassword,
      confirmPassword,
    });
  },

  // ================= ADMIN: LIST USERS (own org, or all if SUPER_ADMIN) =================
  getOrgUsersForAdmin() {
    return api.get("/auth/admin/org-users").then((res) => res.data);
  },

  // ================= ADMIN: UPDATE USER (name / email / role) =================
  adminUpdateUser(userId, payload) {
    return api
      .patch(`/auth/admin/users/${userId}`, payload)
      .then((res) => res.data);
  },

  // ================= ADMIN: RESEND SET-PASSWORD EMAIL =================
  adminResendSetPasswordEmail(userId) {
    return api
      .post(`/auth/admin/users/${userId}/resend-set-password`)
      .then((res) => res.data);
  },

  // ================= ADMIN: UPDATE USER BY EMAIL (for Tenant Admin / user-service IDs) ===
  adminUpdateUserByEmail(email, payload) {
    return api
      .patch(
        `/auth/admin/users/by-email?email=${encodeURIComponent(email)}`,
        payload,
      )
      .then((res) => res.data);
  },

  // ================= ADMIN: RESEND SET-PASSWORD EMAIL BY EMAIL =================
  adminResendSetPasswordEmailByEmail(email) {
    return api
      .post(
        `/auth/admin/users/by-email/resend-set-password?email=${encodeURIComponent(email)}`,
      )
      .then((res) => res.data);
  },
  // ================= SUPERADMIN: GET ONBOARDING RESPONSES =================
  getOnboardingResponses() {
    return api.get("/auth/admin/onboarding-responses").then((res) => res.data);
  },
  saveToken(token) {
    localStorage.setItem("lms_token", token);
  },

  getToken() {
    return localStorage.getItem("lms_token");
  },

  isLoggedIn() {
    return !!localStorage.getItem("lms_token");
  },

  logout() {
    localStorage.removeItem("lms_token");
    localStorage.removeItem("organizationId"); // ✅ ADD THIS
    localStorage.removeItem("role"); // ✅ ADD THIS too
    localStorage.removeItem("lms_user");
  },

  getCurrentRole() {
    return localStorage.getItem("role");
  },

  saveOnboarding({ role, onboardingAnswers }) {
    return api.patch("/auth/me/onboarding", {
      role: role == null ? role : sanitizePublicRole(role),
      onboardingAnswers,
    });
  },

  // Product (workspace | calendar) — backend se
  getMyProduct() {
    return api.get("/auth/me/product").then((res) => res.data);
  },
  setMyProduct(product) {
    return api.patch("/auth/me/product", { product }).then((res) => {
      // Backend returns a fresh JWT carrying the "product" claim (only when a
      // product was actually set). Persist it so later calls send the new token.
      if (res.data?.token) {
        authService.saveToken(res.data.token);
      }
      return res.data;
    });
  },
  // ================= ADMIN ORG PROFILE BY EMAIL =================
  // Used by the onboarding dashboard's ProfileDetailsCard for admin/business
  // roleKey. Resolves the admin's org via their email, then returns the same
  // shape as getOrgCapacity(). NOT unwrapped (.data) — component reads res.data.
  getAdminProfileByEmail(email) {
    return api.get(`/organizations/by-admin-email`, {
      params: { email },
      skipAuthRedirect: true,
    });
  },

  // PATCH admin org profile by email (editable fields only, locked fields untouched)
  updateAdminProfileByEmail(email, payload) {
    return api.patch(`/organizations/by-admin-email/profile`, payload, {
      params: { email },
      skipAuthRedirect: true,
    });
  },

  // ================= PLAN UPGRADE PREVIEW =================
  // Part A — org-level plan upgrade preview (ADMIN/TENANT_ADMIN of that org,
  // or SUPER_ADMIN). Returns pricing info the frontend feeds into
  // /api/payments/initiate.
  previewOrgUpgrade(orgId, targetPlan, durationMonths) {
    return api
      .get(`/organizations/${orgId}/upgrade/preview`, {
        params: { targetPlan, durationMonths },
      })
      .then((res) => res.data);
  },

  // Part B — individual (standalone) plan upgrade preview. Caller can only
  // preview their OWN price unless they're TENANT_ADMIN/SUPER_ADMIN.
  previewIndividualUpgrade(userId, targetPlan, durationMonths) {
    return api
      .get(`/users/${userId}/upgrade/preview`, {
        params: { targetPlan, durationMonths },
      })
      .then((res) => res.data);
  },

  // Part D — resume-plan purchase preview. Allowed even for org-bound users.
  previewResumeUpgrade(userId, targetPlan, durationMonths) {
    return api
      .get(`/users/${userId}/resume-plan/upgrade/preview`, {
        params: { targetPlan, durationMonths },
      })
      .then((res) => res.data);
  },
};

export default authService;
