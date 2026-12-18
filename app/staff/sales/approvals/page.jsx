export const dynamic = "force-dynamic";

// Sample mode shows the sample list. Otherwise the real list (GET /approvals): managers; executives get 403.
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Approvals } from "@/staff/sales/SalesLists";
import RealApprovals from "@/staff/sales/RealApprovals";

export default function Page() {
  return (
    <StaffGate permission="leads:manage">
      <ModeSwitch teams={["sm", "super"]} otherwise={<RealApprovals />}>
        <SalesShell>
          <Approvals />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
