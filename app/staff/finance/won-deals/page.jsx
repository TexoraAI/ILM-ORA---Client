export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { WonDeals } from "@/staff/finance/FinancePages";
import { RealWonDeals } from "@/staff/finance/RealFinance";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function FinanceWonDealsPage() {
  return (
    <StaffGate permission="finance:view">
      {STAFF_MOCK ? <WonDeals /> : <RealWonDeals />}
    </StaffGate>
  );
}
