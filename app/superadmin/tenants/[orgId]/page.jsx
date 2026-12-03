export const dynamic = "force-dynamic"; // superadmin dashboard pages are client-rendered (localStorage/auth) throughout

import TenantEditPage from "@/SuperAdmin/staffadmin/TenantEditPage";

export default function Page() {
  return <TenantEditPage />;
}
