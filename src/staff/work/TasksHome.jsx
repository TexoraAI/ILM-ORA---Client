"use client";
// /staff/tasks outside the sample sales page. While manager_tasks_enabled is off this is just MyTasks, as before.
// Sales manager: lead tasks and "Tasks I gave" as tabs (?tab=given). Sales executive: manager tasks in a second section.
// Roles without leads see only their manager tasks.
import { useStaff } from "@/staff/StaffContext";
import { useCrmFlags } from "@/staff/data/crmFlags";
import { STAFF_MOCK } from "@/staff/data/mockFlag";
import { Skel, Tabs } from "@/staff/shared/apiUi";
import { OFF_TEXT } from "./managerTaskBits";
import s from "@/staff/leads/leads.module.css";
import { useNavigate, useSearchParams } from "@/lib/routerCompat";
import MyTasks from "./MyTasks";
import GivenTasks from "./GivenTasks";
import ManagerTasksMine from "./ManagerTasksMine";

export default function TasksHome() {
  const { can, roleCodes } = useStaff();
  const flags = useCrmFlags();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Onboarding, service and demo roles hold tasks:view but have no lead tasks.
  if (!STAFF_MOCK && !can("leads:view")) {
    if (!flags.loaded) return <Skel />;
    return flags.managerTasks ? <ManagerTasksMine /> : <div className={s.emptyBox} role="status"><p className={s.emptyTitle}>{OFF_TEXT}</p></div>;
  }
  if (STAFF_MOCK || !flags.managerTasks) return <MyTasks />;

  const mine = roleCodes.includes("SALES_EXECUTIVE") ? <ManagerTasksMine section /> : null;
  if (!can("team_tasks:manage")) return <><MyTasks />{mine}</>;

  const tab = searchParams?.get("tab") === "given" ? "given" : "leads";
  return (
    <>
      <Tabs tabs={[["leads", "Lead tasks"], ["given", "Tasks I gave"]]} value={tab}
        onChange={(v) => navigate(v === "given" ? "/staff/tasks?tab=given" : "/staff/tasks?all=1")} />
      {tab === "given" ? <GivenTasks /> : <><MyTasks />{mine}</>}
    </>
  );
}
