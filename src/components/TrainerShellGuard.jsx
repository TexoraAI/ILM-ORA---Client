"use client";

// The /trainer rewrites render app/onboarding/page.jsx, so app/trainer/layout.jsx
// does not run there. This applies the same guards inside the shell, without
// TrainerPanel (the navbar layout). Students, admins and business are passed through.
// Must stay inside <ProtectedRoute>, which renders its children in the browser only.
import { usePathname, useSearchParams } from "next/navigation";
import RoleGuard from "@/components/RoleGuard";
import TrainerApplicationGate from "@/trainer-application/TrainerApplicationGate";

const isTrainerPath = (p) => p === "/trainer" || p.startsWith("/trainer/");

function storedRole() {
  try {
    return String(JSON.parse(localStorage.getItem("lms_user") || "null")?.role || "").toLowerCase();
  } catch {
    return "";
  }
}

export default function TrainerShellGuard({ children }) {
  const pathname = usePathname() || "";
  const section = useSearchParams()?.get("section") || "";

  let guarded = isTrainerPath(pathname);
  // A trainer can also reach the shell at /onboarding. The token check leaves
  // a half-finished signup (lms_user without lms_token) alone.
  if (!guarded && pathname === "/onboarding" && localStorage.getItem("lms_token")) {
    const role = storedRole();
    guarded = role === "trainer" || (isTrainerPath(section) && role !== "admin");
  }

  if (!guarded) return children;

  return (
    <RoleGuard allowedRoles={["TRAINER", "ADMIN"]}>
      <TrainerApplicationGate>{children}</TrainerApplicationGate>
    </RoleGuard>
  );
}
