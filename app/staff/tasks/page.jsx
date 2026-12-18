// Staff "My tasks" route. Server component: it only sets the route config and wraps the client screen.
// Next 14 needs <Suspense> around anything that calls useSearchParams (MyTasks does).
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import TasksHome from "@/staff/work/TasksHome";
import styles from "@/staff/leads/leads.module.css";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import MyTasksPage from "@/staff/sales/MyTasksPage";

function TasksFallback() {
  return (
    <div className={styles.pageWait} aria-busy="true">
      <div className={styles.skelWrap} aria-hidden="true">
        <div className={styles.skelRow}>
          <div className={styles.skelLine} style={{ width: "30%" }} />
          <div className={styles.skelLine} style={{ width: "20%" }} />
        </div>
      </div>
    </div>
  );
}

export default function StaffTasksPage() {
  return (
    <StaffGate permission="tasks:view">
      <ModeSwitch
        teams={["sales"]}
        otherwise={
          <Suspense fallback={<TasksFallback />}>
            <TasksHome />
          </Suspense>
        }
      >
        <SalesShell><MyTasksPage /></SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
