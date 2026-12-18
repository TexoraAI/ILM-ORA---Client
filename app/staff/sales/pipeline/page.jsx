export const dynamic = "force-dynamic";

// Sample mode shows the sample pipeline. Otherwise the real one (GET /pipeline).
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Pipeline } from "@/staff/sales/SalesLists";
import RealPipeline from "@/staff/sales/RealPipeline";

export default function Page() {
  return (
    <StaffGate permission="leads:manage">
      <ModeSwitch teams={["sm", "super"]} otherwise={<RealPipeline />}>
        <SalesShell>
          <Pipeline />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
