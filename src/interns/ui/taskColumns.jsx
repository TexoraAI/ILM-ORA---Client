"use client";
import { Badge } from "@/design-system";
import { orgDay } from "../names";

export const TASK_TABS = [{ id: "active", label: "Active" }, { id: "suggested", label: "Suggested" }, { id: "completed", label: "Completed" }];
const NAMES = { SUGGESTED: "Suggested", TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done", CANCELLED: "Cancelled", REJECTED: "Rejected" };
const late = (t) => ["TODO", "IN_PROGRESS", "DONE"].includes(t.status) && (t.doneDate || orgDay()) > t.dueDate;

// Used by the Manager and Admin task pages.
export const taskColumns = (people, tab) => [
  { key: "title", label: "Task", render: (t) => <span className="min-w-0 break-words">{t.title}<span className="block text-xs font-normal">{t.details}</span></span> },
  { key: "intern", label: "Intern", render: (t) => people.find((p) => String(p.userId) === String(t.internUserId))?.name || "Intern" },
  { key: "givenByName", label: tab === "suggested" ? "Suggested by" : "Given by" },
  { key: "dueDate", label: "Due", render: (t) => <span>{t.dueDate} {late(t) && <Badge tone="danger">Late</Badge>}</span> },
  { key: "status", label: "Status", render: (t) => NAMES[t.status] || t.status },
  { key: "note", label: "Intern’s note", render: (t) => t.note || "None" },
  { key: "doneDate", label: "Done on", render: (t) => t.doneDate || "Not done" },
];
