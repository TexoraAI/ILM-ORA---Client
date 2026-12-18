export const dynamic = "force-dynamic";

// Sample mode shows the sample list. Otherwise the real list (GET /demos/booked).
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { DemosBooked } from "@/staff/sales/SalesLists";
import RealDemosBooked from "@/staff/sales/RealDemosBooked";

export default function Page() {
  return (
    <StaffGate permission="leads:edit">
      <ModeSwitch teams={["sales", "super"]} otherwise={<RealDemosBooked />}>
        <SalesShell>
          <DemosBooked />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
