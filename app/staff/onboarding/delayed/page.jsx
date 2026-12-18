export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Delayed } from "@/staff/onboarding/ManagerPages";

export default function OnboardingDelayedPage() {
  return (
    <StaffGate permission="onboarding:manage">
      <Delayed />
    </StaffGate>
  );
}
