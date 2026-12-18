// Tasks a manager gave to you. Off (or sample mode): a short message.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import ManagerTasksMine from "@/staff/work/ManagerTasksMine";
import { Gate } from "@/staff/shared/apiUi";
import s from "@/staff/leads/leads.module.css";

export default function Page() {
  return (
    <StaffGate permission="tasks:view">
      <Gate flag="managerTasks" real={<ManagerTasksMine />}>
        <div className={s.emptyBox} role="status"><p className={s.emptyTitle}>Manager tasks are switched off.</p></div>
      </Gate>
    </StaffGate>
  );
}
