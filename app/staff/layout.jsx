// Staff area shell. Same pattern as app/superadmin/layout.jsx.
// strict: a tenant admin ("ADMIN") does NOT pass here; only STAFF and SUPER_ADMIN do.
// Inside the guard: StaffProvider loads /auth/staff/me, StaffShell draws sidebar and top bar.
export const dynamic = "force-dynamic"; // guards read localStorage — see ProtectedRoute.jsx / RoleGuard.jsx

import ProtectedRoute from "@/components/ProtectedRoute";
import RoleGuard from "@/components/RoleGuard";
import { StaffProvider } from "@/staff/StaffContext";
import StaffShell from "@/staff/StaffShell";

export default function StaffLayout({ children }) {
  return (
    <ProtectedRoute>
      <RoleGuard strict allowedRoles={["STAFF", "SUPER_ADMIN"]}>
        <StaffProvider>
          <StaffShell>{children}</StaffShell>
        </StaffProvider>
      </RoleGuard>
    </ProtectedRoute>
  );
}
