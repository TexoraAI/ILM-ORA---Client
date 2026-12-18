// Sales manager: Health checks. Real data from /auth/sales/health-checks; sample mode keeps the sample page.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Health } from "@/staff/sales/SalesTables";
import RealHealth from "@/staff/admin/RealHealth";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate permission="leads:manage">
      {STAFF_MOCK ? (
        <ModeSwitch teams={["sm", "super"]}>
          <SalesShell>
            <Health />
          </SalesShell>
        </ModeSwitch>
      ) : (
        <RealHealth />
      )}
    </StaffGate>
  );
}
