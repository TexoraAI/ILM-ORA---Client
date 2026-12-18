// Team messages. With the switch on (and not in sample mode) this is the real inbox; in sample mode the sample page.
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import TeamMessagesPage from "@/staff/shared/TeamMessagesPage";
import RealMessages from "@/staff/shared/RealMessages";
import { Gate } from "@/staff/shared/apiUi";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

function Off() {
  return (
    <div style={{ padding: 24 }} role="status">
      <h1>Team messages</h1>
      <p>Team messages are switched off. A super admin can turn them on in CRM settings.</p>
    </div>
  );
}

export default function Page() {
  return (
    <StaffGate permission="messages:view">
      {STAFF_MOCK ? (
        <ModeSwitch teams={["sales", "sm", "demo", "om", "onb", "svm", "svc", "super"]}>
          <SalesShell>
            <TeamMessagesPage />
          </SalesShell>
        </ModeSwitch>
      ) : (
        <Gate flag="messages" real={<RealMessages />}>
          <Off />
        </Gate>
      )}
    </StaffGate>
  );
}
export const dynamic = "force-dynamic";
