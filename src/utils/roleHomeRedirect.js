// Role -> real dashboard URL (IlmDemoSidebar ke ROLE_HOME_PATH ke same)
const STAFF_ROLE_CODES = [
  "SALES_MANAGER", "SALES_EXECUTIVE", "DEMO_PERSON", "ONBOARDING_MANAGER", "ONBOARDING_AGENT",
  "SERVICE_MANAGER", "SERVICE_AGENT", "FINANCE", "TRAINER_REVIEWER", "CONTENT_MANAGER",
];

const upper = (value) => (value || "").toString().trim().toUpperCase();

// A staff account: role STAFF, a staff role code sent as the role, or any staff role code in roleCodes.
export function isStaffAccount(role, roleCodes) {
  const r = upper(role);
  if (r === "SUPER_ADMIN") return false; // has its own area
  if (r === "STAFF" || STAFF_ROLE_CODES.includes(r)) return true;
  return Array.isArray(roleCodes) && roleCodes.some((code) => STAFF_ROLE_CODES.includes(upper(code)));
}

export function getRoleHomeRoute(role, roleCodes) {
  const r = (role || "").toString().trim().toUpperCase();
  if (r === "SUPER_ADMIN") return "/superadmin";
  if (isStaffAccount(r, roleCodes)) return "/staff";
  if (r === "BUSINESS") return "/business";
  if (["ADMIN", "TENANT_ADMIN", "MANAGER", "PARTNERSHIP"].includes(r))
    return "/admin";
  if (r === "TRAINER") return "/trainer";
  if (r === "STUDENT") return "/student";
  return "/onboarding"; // role unknown (onboarding pending)
}