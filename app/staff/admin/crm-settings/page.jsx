// Super admin: CRM settings (routing by product and the other switches).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import CrmSettingsPage from "@/staff/admin/CrmSettingsPage";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>
        <CrmSettingsPage />
      </SuperOnly>
    </StaffGate>
  );
}
