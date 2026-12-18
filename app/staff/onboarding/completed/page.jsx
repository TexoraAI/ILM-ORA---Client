export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Completed } from "@/staff/onboarding/AgentPages";

export default function OnboardingCompletedPage() {
  return (
    <StaffGate permission="onboarding:view">
      <Completed />
    </StaffGate>
  );
}
