export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { MyCustomers } from "@/staff/service/AgentPages";

export default function ServiceMyCustomersPage() {
  return (
    <StaffGate permission="issues:view">
      <MyCustomers />
    </StaffGate>
  );
}
