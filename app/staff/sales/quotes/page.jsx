// Sample mode only: there is no backend for this page yet.
import { notFound } from "next/navigation";
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Quotes } from "@/staff/sales/SalesLists";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  if (!STAFF_MOCK) notFound();
  return (
    <StaffGate permission="quotes:create">
      <ModeSwitch teams={["sales", "super"]}>
        <SalesShell>
          <Quotes />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
