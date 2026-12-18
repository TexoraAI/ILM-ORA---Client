export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import Enquiries from "@/staff/service/Enquiries";

export default function ServiceEnquiriesPage() {
  return (
    <StaffGate permission="issues:view">
      <Enquiries />
    </StaffGate>
  );
}
