export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Customers } from "@/staff/service/ManagerPages";

export default function ServiceCustomersPage() {
  return (
    <StaffGate permission="issues:manage">
      <Customers />
    </StaffGate>
  );
}
