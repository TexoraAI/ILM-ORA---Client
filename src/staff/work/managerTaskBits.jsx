"use client";
// Pieces shared by "Tasks I gave" and the assignee's "My tasks".
import { useEffect } from "react";
import s from "../leads/leads.module.css";
import w from "./work.module.css";

export const OFF_TEXT = "Manager tasks are switched off.";

// dueDate is a plain date (YYYY-MM-DD), so it is read as a local day, not as UTC.
export const dueDay = (d) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-";

export function Due({ task }) {
  return (
    <>
      <span className={task.late ? w.overdueText : ""}>{dueDay(task.dueDate)}</span>
      {task.late ? <span className={w.overdueTag}>Late</span> : null}
    </>
  );
}

export function TaskCell({ task }) {
  return (
    <td className={w.cellTask} data-label="Task">
      <span className={w.taskTitle}>{task.title}</span>
      {task.note ? <span className={w.cellDesc}>{task.note}</span> : null}
    </td>
  );
}

export function StatusBadge({ status }) {
  const done = status === "DONE";
  return <span className={`${s.badge} ${done ? s.tone_green : s.tone_blue}`}>{done ? "Done" : "Open"}</span>;
}

// The last row of a later page can leave it (marked done, filter changed): step back instead of showing nothing.
export function useStepBack(data, loading, setPage) {
  useEffect(() => {
    if (!loading && data && data.page > 0 && data.items.length === 0) setPage(Math.max(data.totalPages - 1, 0));
  }, [data, loading, setPage]);
}
