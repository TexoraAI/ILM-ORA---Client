// Super admin: Reports. Real figures from /auth/sales/reports/*; sample mode keeps the sample page.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import ReportsPage from "@/staff/admin/ReportsPage";
import RealReports from "@/staff/admin/RealReports";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>{STAFF_MOCK ? <ReportsPage /> : <RealReports />}</SuperOnly>
    </StaffGate>
  );
}
