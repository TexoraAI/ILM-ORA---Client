export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { MyIssues } from "@/staff/service/AgentPages";

export default function ServiceMyIssuesPage() {
  return (
    <StaffGate permission="issues:view">
      <MyIssues />
    </StaffGate>
  );
}
