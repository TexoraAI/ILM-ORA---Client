export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import RealDemos from "@/staff/demo/RealDemos";
import MyDemos from "@/staff/demo/MyDemos";

export default function MyDemosPage() {
  return (
    <StaffGate permission="demos:view">
      <RealDemos mode="mine">
        <MyDemos />
      </RealDemos>
    </StaffGate>
  );
}
