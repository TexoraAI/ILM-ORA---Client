// Tasks a manager gave to the team. Off (or sample mode): a short message.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import GivenTasks from "@/staff/work/GivenTasks";
import { Gate } from "@/staff/shared/apiUi";
import s from "@/staff/leads/leads.module.css";

export default function Page() {
  return (
    <StaffGate permission="team_tasks:manage">
      <Gate flag="managerTasks" real={<GivenTasks />}>
        <div className={s.emptyBox} role="status"><p className={s.emptyTitle}>Manager tasks are switched off.</p></div>
      </Gate>
    </StaffGate>
  );
}
