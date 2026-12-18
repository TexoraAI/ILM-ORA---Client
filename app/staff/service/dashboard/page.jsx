export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Dashboard } from "@/staff/service/ManagerPages";

export default function ServiceDashboardPage() {
  return (
    <StaffGate permission="issues:manage">
      <Dashboard />
    </StaffGate>
  );
}
