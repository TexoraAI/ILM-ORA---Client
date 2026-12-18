export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Team } from "@/staff/onboarding/ManagerPages";

export default function OnboardingTeamPage() {
  return (
    <StaffGate permission="onboarding:manage">
      <Team />
    </StaffGate>
  );
}
