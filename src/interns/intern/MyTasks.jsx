"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { errorText, useAction } from "../hooks";
import { Box, Loaded, Table } from "../ui/data";
import { PageHeader, Tabs } from "../ui/parts";
import { TASK_TABS, taskColumns } from "../ui/taskColumns";
import { useToast } from "../ui/toast";

const TABS = TASK_TABS.filter((t) => t.id !== "suggested");

function TaskTable({ rows, tab, reload, edits, setEdits }) {
  const { busy, run } = useAction();
  const toast = useToast();
  const value = (t) => edits[t.id] || { status: t.status, note: t.note || "" };
  const set = (t, part) => setEdits((all) => ({ ...all, [t.id]: { ...value(t), ...part } }));
  const open = (t) => t.status === "TODO" || t.status === "IN_PROGRESS";
  const save = (t) => {
    const next = { status: value(t).status, note: value(t).note.trim() };
    if (next.status === "DONE" && next.note.length < 10) return toast("Write what you did (10+ letters) before marking Done.", "error");
    return run(async () => { await api.updateMyTask(t.id, next); toast("Task updated"); reload(); }, (e) => { toast(errorText(e), "error"); reload(); });
  };
  const field = "w-full min-w-0 rounded border bg-transparent p-2 sm:w-40";
  const columns = taskColumns([], tab).filter((c) => c.key !== "intern").map((c) => {
    if (tab !== "active" || (c.key !== "status" && c.key !== "note")) return c;
    return { ...c, render: (t) => !open(t) ? (c.render(t)) : c.key === "status" ? (
      <select aria-label={`Status of ${t.title}`} className={field} value={value(t).status} onChange={(e) => set(t, { status: e.target.value })}>
        <option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Done</option>
      </select>
    ) : <input aria-label={`Note for ${t.title}`} className={field} value={value(t).note} onChange={(e) => set(t, { note: e.target.value })} /> };
  });
  if (tab === "active") columns.push({ key: "save", label: "Action", render: (t) => open(t) && <Button size="sm" disabled={busy} onClick={() => save(t)}>Save</Button> });
  return <Table rows={rows} columns={columns} emptyTitle="No tasks" />;
}

export default function MyTasks() {
  const [tab, setTab] = useState("active");
  const [edits, setEdits] = useState({}); // kept when the tab changes
  return (
    <>
      <PageHeader title="My Tasks" />
      <Tabs label="Tasks" tabs={TABS} value={tab} onChange={setTab} />
      <Box>
        <Loaded key={tab} k={`my-tasks-${tab}`} load={() => api.getMyTasks(tab.toUpperCase())}>
          {(rows, reload) => <TaskTable rows={rows} tab={tab} reload={reload} edits={edits} setEdits={setEdits} />}
        </Loaded>
      </Box>
    </>
  );
}
