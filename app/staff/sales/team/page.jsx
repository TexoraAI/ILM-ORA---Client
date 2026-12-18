// Sales manager: Team. Real data from /auth/sales/team; sample mode keeps the sample page.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Team } from "@/staff/sales/SalesTables";
import RealTeam from "@/staff/shared/RealTeam";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate permission="leads:manage">
      {STAFF_MOCK ? (
        <ModeSwitch teams={["sm", "super"]}>
          <SalesShell>
            <Team />
          </SalesShell>
        </ModeSwitch>
      ) : (
        <RealTeam roles={["SALES_EXECUTIVE", "DEMO_PERSON"]} text="Your sales executives and demo people, and their workload." />
      )}
    </StaffGate>
  );
}
