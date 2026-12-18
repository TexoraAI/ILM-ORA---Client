export const dynamic = "force-dynamic";

// Sample mode shows the sample form. Otherwise the real New lead dialog (POST /leads).
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import NewLeadPage from "@/staff/sales/NewLeadPage";
import RealNewLead from "@/staff/sales/RealNewLead";

export default function Page() {
  return (
    <StaffGate permission="leads:create">
      <ModeSwitch teams={["sales", "sm", "super"]} otherwise={<RealNewLead />}>
        <SalesShell>
          <NewLeadPage />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
