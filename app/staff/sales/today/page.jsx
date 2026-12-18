export const dynamic = "force-dynamic";

// Sample mode shows the sample list. Otherwise the real list (GET /today).
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Today } from "@/staff/sales/SalesLists";
import RealToday from "@/staff/sales/RealToday";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate permission={STAFF_MOCK ? "leads:edit" : "leads:view"}>
      <ModeSwitch teams={["sales", "super"]} otherwise={<RealToday />}>
        <SalesShell>
          <Today />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
