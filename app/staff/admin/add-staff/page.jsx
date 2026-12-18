// Super admin: Add staff (Phase F).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import AddStaffForm from "@/staff/admin/AddStaffForm";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>
        <AddStaffForm />
      </SuperOnly>
    </StaffGate>
  );
}
