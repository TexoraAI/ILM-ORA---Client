
export const dynamic = "force-dynamic"; // guards read localStorage — see ProtectedRoute.jsx / RoleGuard.jsx

import ProtectedRoute from "@/components/ProtectedRoute";
import RoleGuard from "@/components/RoleGuard";
import SuperAdminLayout from "@/SuperAdmin/components/layout/SuperAdminLayout";
import { AuthProvider } from "@/SuperAdmin/context/AuthContext";
import { PermissionProvider } from "@/SuperAdmin/context/PermissionContext";
import { UserManagementProvider } from "@/SuperAdmin/context/UserManagementContext";
import { SaasProvider } from "@/SuperAdmin/context/SaasContext";

export default function SuperAdminRootLayout({ children }) {
  return (
    <ProtectedRoute>
      <AuthProvider>
        <RoleGuard strict allowedRoles={["SUPER_ADMIN"]}>
          <SaasProvider>
            <UserManagementProvider>
              <PermissionProvider>
                <SuperAdminLayout>{children}</SuperAdminLayout>
              </PermissionProvider>
            </UserManagementProvider>
          </SaasProvider>
        </RoleGuard>
      </AuthProvider>
    </ProtectedRoute>
  );
}
