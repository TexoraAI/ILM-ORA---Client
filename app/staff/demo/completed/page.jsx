export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import RealDemos from "@/staff/demo/RealDemos";
import CompletedDemos from "@/staff/demo/CompletedDemos";

export default function CompletedDemosPage() {
  return (
    <StaffGate permission="demos:view">
      <RealDemos mode="completed">
        <CompletedDemos />
      </RealDemos>
    </StaffGate>
  );
}
