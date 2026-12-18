export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Team } from "@/staff/service/ManagerPages";

export default function ServiceTeamPage() {
  return (
    <StaffGate permission="issues:manage">
      <Team />
    </StaffGate>
  );
}
