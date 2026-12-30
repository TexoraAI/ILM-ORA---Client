// Organisation members who are not admins get a view-only profile.
// Independent users (no organizationId) are never restricted.
const VIEW_ONLY_ROLES = ["TRAINER", "STUDENT", "EMPLOYEE"];

// The token role is checked first: "Swap Role" rewrites lms_user, not the token.
function signedInRole() {
  try {
    const part = localStorage.getItem("lms_token").split(".")[1];
    const claims = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    const role = claims.role ?? claims.roles;
    if (role) return String(role);
  } catch {
    // Fall back to the cached user.
  }
  try {
    return String(JSON.parse(localStorage.getItem("lms_user") || "{}").role || "");
  } catch {
    return "";
  }
}

export function isOrgViewOnly() {
  if (typeof window === "undefined" || !localStorage.getItem("organizationId")) return false;
  const role = signedInRole().split(",")[0].trim().toUpperCase().replace(/^ROLE_/, "");
  return VIEW_ONLY_ROLES.includes(role);
}
