export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Renewals } from "@/staff/service/ManagerPages";

export default function ServiceRenewalsPage() {
  return (
    <StaffGate permission="issues:manage">
      <Renewals />
    </StaffGate>
  );
}
