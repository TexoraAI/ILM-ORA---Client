// Super admin only, view only.
export const dynamic = "force-dynamic";

import { SuperAdminOnly } from "@/staff/all-leads/common";
import SalesTeamPage from "@/SuperAdmin/staffadmin/SalesTeamPage";

export default function Page() {
  return (
    <SuperAdminOnly>
      <SalesTeamPage />
    </SuperAdminOnly>
  );
}
