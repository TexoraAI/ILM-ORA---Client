export const dynamic = "force-dynamic";

// Sample mode shows the sample list. Otherwise this opens the real Leads list filtered to leads with no owner
// (GET /leads?unassigned=true, managers only). The Leads screen already lists, assigns and pages them.
import { redirect } from "next/navigation";
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Unassigned } from "@/staff/sales/SalesLists";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  if (!STAFF_MOCK) redirect("/staff/leads?unassigned=true");
  return (
    <StaffGate permission="leads:manage">
      <ModeSwitch teams={["sm", "super"]}>
        <SalesShell>
          <Unassigned />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
