export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { HandedOver } from "@/staff/onboarding/ManagerPages";

export default function OnboardingHandedOverPage() {
  return (
    <StaffGate permission="onboarding:manage">
      <HandedOver />
    </StaffGate>
  );
}
