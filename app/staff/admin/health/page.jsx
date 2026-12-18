// Super admin: Health checks. Real checks from /auth/sales/health-checks; sample mode keeps the sample page.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import HealthPage from "@/staff/admin/HealthPage";
import RealHealth from "@/staff/admin/RealHealth";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>{STAFF_MOCK ? <HealthPage /> : <RealHealth />}</SuperOnly>
    </StaffGate>
  );
}
