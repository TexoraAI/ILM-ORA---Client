// Sales manager: Reports. Real data from /auth/sales/reports/*; sample mode keeps the sample page.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Reports } from "@/staff/sales/SalesTables";
import RealReports from "@/staff/admin/RealReports";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate permission="leads:manage">
      {STAFF_MOCK ? (
        <ModeSwitch teams={["sm", "super"]}>
          <SalesShell>
            <Reports />
          </SalesShell>
        </ModeSwitch>
      ) : (
        <RealReports />
      )}
    </StaffGate>
  );
}
