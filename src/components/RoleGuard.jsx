"use client";

// Next.js port of components/RoleGuard.jsx. Same logic, same role checks,
// same redirect targets — only the timing changed (deferred to client-only,
// same reason as ProtectedRoute.jsx: localStorage isn't readable during
// Next's server render, so the check now runs in an effect after mount
// instead of synchronously during render).
//
// Note: the original passed `state={{ from: location }}` to the /login
// redirect. Next.js's router has no equivalent concept of route state, and
// nothing on the /login side currently reads it anyway (confirmed against
// the real Login.jsx) — so this is dropped as truly inert, not a
// functional loss.
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "@/lib/routerCompat";
import auth from "@/auth";
import { getStoredRole, internHomeFor } from "@/interns/roles";

// Where a rejected role is sent. Roles not listed fall back to "/".
const ROLE_HOME = {
  GROUP_ADMIN: "/group-manager",
  STAFF: "/staff",
  SUPER_ADMIN: "/superadmin",
  ADMIN: "/admin",
  STUDENT: "/student",
  TRAINER: "/trainer",
  BUSINESS: "/business",
  INTERN_MANAGER: "/interns/manager",
  OBSERVER: "/interns/observer",
  INTERN: "/interns/intern",
};

// strict (default false): when true, the "ADMIN passes every guard" rule is
// skipped, so a tenant admin only gets in if "ADMIN" is in allowedRoles.
export default function RoleGuard({
  children,
  allowedRoles = [],
  strict = false,
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [status, setStatus] = useState("checking"); // "checking" | "ok" | "redirecting"

  useEffect(() => {
    // 1) Token check
    if (!auth.isAuthenticated()) {
      setStatus("redirecting");
      navigate("/login", { replace: true });
      return;
    }

    // Intern Management roles never open old role pages, even with no allowedRoles.
    const internHome = internHomeFor(getStoredRole());
    if (internHome) {
      setStatus("redirecting");
      window.location.replace(internHome);
      return;
    }

    // 2) Role from localStorage — identical logic to the original
    const lmsUser = localStorage.getItem("lms_user");
    const role = lmsUser
      ? JSON.parse(lmsUser).role?.toUpperCase() || localStorage.getItem("role")
      : null;

    if (!role) {
      setStatus("redirecting");
      navigate("/login", { replace: true });
      return;
    }

    // 3) ADMIN can access everything (no restriction) — unless strict
    if (!strict && role === "ADMIN") {
      setStatus("ok");
      return;
    }

    // 4) If allowedRoles provided, check role
    if ((allowedRoles.length > 0 || role === "GROUP_ADMIN") && !allowedRoles.includes(role)) {
      setStatus("redirecting");
      let target = ROLE_HOME[role] || "/";
      // Never redirect to the area the user is already in (avoids a loop).
      const here = pathname || "";
      if (target !== "/" && (here === target || here.startsWith(target + "/"))) {
        target = "/";
      }
      return navigate(target, { replace: true });
    }

    // allowed
    setStatus("ok");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status !== "ok") return null;
  return children;
}
