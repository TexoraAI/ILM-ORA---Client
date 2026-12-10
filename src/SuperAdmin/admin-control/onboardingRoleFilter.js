// Onboarding screen: org admins (backend role TENANT_ADMIN) are managed on the
// organization details page ("Admins" section), so they are never listed here.
// An old backend may still send them, so they are dropped client side.
// Pure helpers (no React). Role keys stay the same as in Onboardingdashboard.jsx.

export const HIDDEN_ONBOARDING_ROLE = "TENANT_ADMIN";

export const isOrgAdminRow = (user) =>
  String(user?.role ?? "").trim().toUpperCase() === HIDDEN_ONBOARDING_ROLE;

// Raw backend rows (data.users) in, raw rows out, without TENANT_ADMIN.
export const visibleOnboardingUsers = (users) =>
  Array.isArray(users) ? users.filter((u) => u && !isOrgAdminRow(u)) : [];
