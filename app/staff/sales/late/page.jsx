export const dynamic = "force-dynamic";

// Sample mode shows the sample list. Otherwise the real list (GET /leads/late).
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Late } from "@/staff/sales/SalesLists";
import RealLateLeads from "@/staff/sales/RealLateLeads";

export default function Page() {
  return (
    <StaffGate permission="leads:manage">
      <ModeSwitch teams={["sm", "super"]} otherwise={<RealLateLeads />}>
        <SalesShell>
          <Late />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
