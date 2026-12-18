export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Customers } from "@/staff/onboarding/ManagerPages";

export default function OnboardingCustomersPage() {
  return (
    <StaffGate permission="onboarding:manage">
      <Customers />
    </StaffGate>
  );
}
