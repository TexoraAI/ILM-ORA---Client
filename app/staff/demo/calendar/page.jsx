export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import RealDemos from "@/staff/demo/RealDemos";
import DemoCalendar from "@/staff/demo/DemoCalendar";

export default function DemoCalendarPage() {
  return (
    <StaffGate permission="demos:view">
      <RealDemos mode="calendar">
        <DemoCalendar />
      </RealDemos>
    </StaffGate>
  );
}
