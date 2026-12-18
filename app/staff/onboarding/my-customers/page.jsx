export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { MyCustomers } from "@/staff/onboarding/AgentPages";

export default function OnboardingMyCustomersPage() {
  return (
    <StaffGate permission="onboarding:view">
      <MyCustomers />
    </StaffGate>
  );
}
