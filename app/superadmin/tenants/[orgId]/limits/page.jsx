export const dynamic = "force-dynamic"; // superadmin dashboard pages are client-rendered (localStorage/auth) throughout

import OrgLimitOverridesPage from "@/SuperAdmin/planadmin/OrgLimitOverridesPage";

export default function Page() {
  return <OrgLimitOverridesPage />;
}
