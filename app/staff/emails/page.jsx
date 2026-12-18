export const dynamic = "force-dynamic";

// Sample mode shows the sample mail list. Otherwise the real list (GET /emails) for sales roles;
// onboarding and service get a notice, because the backend has no email list for them yet.
import StaffGate from "@/staff/StaffGate";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import EmailsPage from "@/staff/shared/EmailsPage";
import RealEmails from "@/staff/shared/RealEmails";

export default function Page() {
  return (
    <StaffGate permission="messages:view">
      <ModeSwitch teams={["sales", "sm", "om", "onb", "svm", "svc", "super"]} otherwise={<RealEmails />}>
        <SalesShell>
          <EmailsPage />
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
