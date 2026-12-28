"use client";
import { useSearchParams } from "next/navigation";
import { getTasks } from "../api/internApi";
import { adminHref } from "../routes";
import { Loaded, Table } from "../ui/data";
import { PageHeader, Tabs } from "../ui/parts";
import { TASK_TABS, taskColumns } from "../ui/taskColumns";

// Read only.
export default function Tasks({ go }) {
  const wanted = useSearchParams().get("tab");
  const tab = TASK_TABS.some((t) => t.id === wanted) ? wanted : "active";
  return (
    <>
      <PageHeader title="Tasks" subtitle="All tasks. Read only." />
      <Tabs label="Tasks" tabs={TASK_TABS} value={tab} onChange={(id) => go(`${adminHref("tasks")}?tab=${id}`)} />
      <Loaded k={`admin-tasks-${tab}`} load={() => getTasks(tab.toUpperCase())}>
        {({ tasks, people }) => <Table rows={tasks} emptyTitle="No tasks here" columns={taskColumns(people, tab)} />}
      </Loaded>
    </>
  );
}
