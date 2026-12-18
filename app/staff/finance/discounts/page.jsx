export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Discounts } from "@/staff/finance/FinancePages";
import { RealDiscounts } from "@/staff/finance/RealFinance";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function FinanceDiscountsPage() {
  return (
    <StaffGate permission="finance:view">
      {STAFF_MOCK ? <Discounts /> : <RealDiscounts />}
    </StaffGate>
  );
}
