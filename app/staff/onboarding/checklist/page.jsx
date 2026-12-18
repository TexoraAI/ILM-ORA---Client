export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Checklist } from "@/staff/onboarding/AgentPages";

export default function OnboardingChecklistPage() {
  return (
    <StaffGate permission="onboarding:view">
      <Checklist />
    </StaffGate>
  );
}
