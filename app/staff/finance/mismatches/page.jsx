export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Mismatches } from "@/staff/finance/FinancePages";
import { RealMismatches } from "@/staff/finance/RealFinance";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function FinanceMismatchesPage() {
  return (
    <StaffGate permission="finance:view">
      {STAFF_MOCK ? <Mismatches /> : <RealMismatches />}
    </StaffGate>
  );
}
