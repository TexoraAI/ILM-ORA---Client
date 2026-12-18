"use client";

// Create or edit one group task, inline. mode "create": target ONE / ALL_TRAINERS / ALL_EMPLOYEES.
// mode "edit": title, description, priority, due date, and the assignee (reassign). Only changed fields are sent.
// Props: mode, task (edit), groups ({ trainers, employees, managers } already limited to what the caller may pick),
//   names (email -> name), busy, error, onSubmit(body), onCancel
import { useState } from "react";
import { PRIORITIES, PRIORITY_LABELS, TARGET_LABELS, TYPE_LABELS, personLabel, pickValue, splitPick } from "./taskView";

const field = "block w-full rounded border border-gray-300 px-3 py-2";

export default function TaskForm({ mode, task, groups, names, busy, error, onSubmit, onCancel }) {
  const editing = mode === "edit";
  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [priority, setPriority] = useState(PRIORITIES.includes(task?.priority) ? task.priority : "MEDIUM");
  const [dueDate, setDueDate] = useState(typeof task?.dueDate === "string" ? task.dueDate.slice(0, 10) : "");
  const [target, setTarget] = useState("ONE");
  const currentPick = editing && task?.assigneeEmail ? pickValue(task.assigneeType, task.assigneeEmail) : "";
  const [pick, setPick] = useState(currentPick);
  const [problem, setProblem] = useState("");

  const options = [];
  [["TRAINER", groups.trainers], ["EMPLOYEE", groups.employees], ["GROUP_MANAGER", groups.managers]].forEach(([type, list]) =>
    (list || []).forEach((p) => options.push({ value: pickValue(type, p.email), label: `${personLabel(p.email, names)} (${TYPE_LABELS[type]})` })),
  );
  // The present assignee stays choosable, even if they are no longer in the list.
  if (currentPick && !options.some((o) => o.value === currentPick)) {
    options.unshift({ value: currentPick, label: `${personLabel(task.assigneeEmail, names)} (${TYPE_LABELS[task.assigneeType] || task.assigneeType}) - current` });
  }

  const submit = (e) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return setProblem("Enter a title.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return setProblem("Choose a due date.");
    const body = {};
    if (!editing || t !== (task.title || "")) body.title = t;
    if (!editing || description.trim() !== (task.description || "").trim()) body.description = description.trim();
    if (!editing || priority !== task.priority) body.priority = priority;
    if (!editing || dueDate !== String(task.dueDate || "").slice(0, 10)) body.dueDate = dueDate;
    if (editing) {
      if (pick && pick !== currentPick) Object.assign(body, splitPick(pick));
      if (Object.keys(body).length === 0) return setProblem("Nothing was changed.");
    } else {
      body.target = target;
      if (target === "ONE") {
        const who = splitPick(pick);
        if (!who) return setProblem("Choose who gets the task.");
        Object.assign(body, who);
      }
    }
    setProblem("");
    onSubmit(body);
  };

  return (
    <form onSubmit={submit} className="mb-4 space-y-3 rounded border border-gray-200 p-4">
      <h3 className="font-semibold">{editing ? "Edit task" : "New task"}</h3>
      <label className="block">Title
        <input className={field} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} disabled={busy} />
      </label>
      <label className="block">Description
        <textarea className={field} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} disabled={busy} />
      </label>
      <div className="flex flex-wrap gap-4">
        <label className="block">Priority
          <select className={field} value={priority} onChange={(e) => setPriority(e.target.value)} disabled={busy}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
          </select>
        </label>
        <label className="block">Due date
          <input type="date" className={field} value={dueDate} onChange={(e) => setDueDate(e.target.value)} disabled={busy} />
        </label>
      </div>
      {!editing && (
        <label className="block">Give the task to
          <select className={field} value={target} onChange={(e) => setTarget(e.target.value)} disabled={busy}>
            {Object.keys(TARGET_LABELS).map((k) => <option key={k} value={k}>{TARGET_LABELS[k]}</option>)}
          </select>
        </label>
      )}
      {(editing || target === "ONE") && (
        <label className="block">{editing ? "Assigned to" : "Person"}
          <select className={field} value={pick} onChange={(e) => setPick(e.target.value)} disabled={busy}>
            {!editing && <option value="">Choose a person</option>}
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      )}
      {(problem || error) && <p role="alert" className="text-red-700">{problem || error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className="rounded bg-gray-900 px-4 py-2 text-white disabled:opacity-50">
          {busy ? "Saving…" : editing ? "Save changes" : "Create task"}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="underline">Cancel</button>
      </div>
    </form>
  );
}
