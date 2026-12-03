export const dynamic = "force-dynamic"; // superadmin dashboard pages are client-rendered (localStorage/auth) throughout

import TenantsPage from "@/SuperAdmin/staffadmin/TenantsPage";

export default function Page() {
  return <TenantsPage />;
}
