export const dynamic = "force-dynamic"; // superadmin dashboard pages are client-rendered (localStorage/auth) throughout

import PlanCatalogPage from "@/SuperAdmin/planadmin/PlanCatalogPage";

export default function Page() {
  return <PlanCatalogPage />;
}
