// One teaching request (read only).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import TeachingDetail from "@/staff/teaching/TeachingDetail";

export default function Page() {
  return (
    <StaffGate permission="trainer_applications:view">
      <TeachingDetail />
    </StaffGate>
  );
}
