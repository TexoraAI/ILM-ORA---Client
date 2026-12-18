// Same account check the sidebar used for its "Admins" entry.
export default function isTenantAdminAccount() {
  try {
    const user = JSON.parse(localStorage.getItem("lms_user") || "null");
    const roles = [
      user?.role,
      ...[].concat(user?.roles || []),
      localStorage.getItem("role"),
    ].map((r) =>
      String(r?.name || r || "")
        .toUpperCase()
        .replace(/^ROLE_/, ""),
    );
    return (
      roles.includes("TENANT_ADMIN") &&
      !roles.some((r) => /^SUPER_?ADMIN$/.test(r))
    );
  } catch {
    return false;
  }
}
