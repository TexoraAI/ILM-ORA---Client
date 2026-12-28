// The only place where intern roles are defined.
// Names from API-CONTRACT.md section 2 (marked [P] there: owner must approve).
export const NEW_ROLES = { manager: "INTERN_MANAGER", observer: "OBSERVER", intern: "INTERN" };
export const ADMIN_ROLE = "TENANT_ADMIN";

// The REAL role is localStorage "role". "lms_user".role is converted ("admin"), so it is never used.
// ASSUMPTION: the value has no "ROLE_" prefix.
export function getStoredRole() {
  try {
    if (!localStorage.getItem("lms_token")) return "";
    return (localStorage.getItem("role") || "").trim().toUpperCase();
  } catch {
    return "";
  }
}

// area: "admin" | "manager" | "observer" | "intern". Fails closed.
export function canAccess(area, role) {
  if (!role) return false;
  if (area === "admin") return role === ADMIN_ROLE;
  return Object.hasOwn(NEW_ROLES, area) && NEW_ROLES[area] === role;
}

export const areaForRole = (role) => Object.keys(NEW_ROLES).find((a) => NEW_ROLES[a] === role) || null;

export function internHomeFor(role) {
  const area = areaForRole(String(role || "").trim().toUpperCase());
  return area ? `/interns/${area}` : null;
}
