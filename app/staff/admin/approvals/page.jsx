// Super admin: Discount approvals. Sample mode keeps the sample page; otherwise the real overview (GET /auth/sales/approvals/overview).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import ApprovalsPage from "@/staff/admin/ApprovalsPage";
import RealApprovalsOverview from "@/staff/admin/RealApprovalsOverview";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>
        {STAFF_MOCK ? <ApprovalsPage /> : <RealApprovalsOverview />}
      </SuperOnly>
    </StaffGate>
  );
}
