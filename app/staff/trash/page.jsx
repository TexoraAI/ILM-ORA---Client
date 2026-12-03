// Staff trash route. Managers only (SALES_MANAGER and SUPER_ADMIN), same rule as the Manager menu group.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import StaffTrash from "@/staff/trash/StaffTrash";

export default function StaffTrashPage() {
  return (
    <StaffGate managerOnly>
      <StaffTrash />
    </StaffGate>
  );
}
