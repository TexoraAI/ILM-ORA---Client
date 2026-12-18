export const dynamic = "force-dynamic";

// Sample mode shows the sample team tasks page. Otherwise this opens the real Tasks screen with "All staff" on
// (GET /tasks?all=true, managers only). New tasks are made on a lead, because the server needs a lead for every task.
import { redirect } from "next/navigation";
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import TeamTasksPage from "@/staff/sales/TeamTasksPage";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  if (!STAFF_MOCK) redirect("/staff/tasks?all=1");
  return (
    <StaffGate permission="leads:manage">
      <ModeSwitch teams={["sm", "super"]}>
        <SalesShell>
          <TeamTasksPage />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
