// Teaching requests list for the trainer reviewer (read only).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import TeachingRequests from "@/staff/teaching/TeachingRequests";

export default function Page() {
  return (
    <StaffGate permission="trainer_applications:view">
      <TeachingRequests />
    </StaffGate>
  );
}
