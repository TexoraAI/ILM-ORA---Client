export const dynamic = "force-dynamic"; // guards read localStorage — see ProtectedRoute.jsx / RoleGuard.jsx

import ProtectedRoute from "@/components/ProtectedRoute";
import RoleGuard from "@/components/RoleGuard";
import { StaffProvider } from "@/staff/StaffContext";
import StaffFrame from "@/staff/StaffFrame";

export default function StaffLayout({ children }) {
  return (
    <ProtectedRoute>
      <RoleGuard strict allowedRoles={["STAFF", "SUPER_ADMIN"]}>
        <StaffProvider>
          <StaffFrame>{children}</StaffFrame>
        </StaffProvider>
      </RoleGuard>
    </ProtectedRoute>
  );
}