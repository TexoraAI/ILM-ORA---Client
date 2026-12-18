export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { Dashboard } from "@/staff/onboarding/ManagerPages";

export default function OnboardingDashboardPage() {
  return (
    <StaffGate permission="onboarding:manage">
      <Dashboard />
    </StaffGate>
  );
}
