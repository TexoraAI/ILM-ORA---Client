// Super admin: Staff (Phase F). Sample mode shows the sample table; with the flag off it is the existing staff screen.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import StaffScreen from "@/staff/admin/StaffScreen";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>
        <StaffScreen />
      </SuperOnly>
    </StaffGate>
  );
}
