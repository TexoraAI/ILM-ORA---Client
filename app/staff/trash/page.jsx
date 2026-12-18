// Staff trash route. Managers only (SALES_MANAGER and SUPER_ADMIN), same rule as the Manager menu group.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import StaffTrash from "@/staff/trash/StaffTrash";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import LostLeads from "@/staff/sales/LostLeads";

export default function StaffTrashPage() {
  return (
    <StaffGate managerOnly>
      <ModeSwitch
        teams={["sm", "super"]}
        otherwise={
          <StaffTrash />
        }
      >
        <SalesShell>
          <LostLeads />
          <StaffTrash />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
