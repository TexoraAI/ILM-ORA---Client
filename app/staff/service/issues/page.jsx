export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Issues } from "@/staff/service/ManagerPages";

export default function ServiceIssuesPage() {
  return (
    <StaffGate permission="issues:manage">
      <Issues />
    </StaffGate>
  );
}
