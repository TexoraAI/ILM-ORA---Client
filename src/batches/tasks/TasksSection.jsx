"use client";

// Tasks of ONE group (a batch): list, create, edit, reassign, cancel (with confirm).
// Used on the Group Manager group page and on the organization admin's group details. Not for Super Admin.
// Props:
//   batchId       the group id
//   role          "ADMIN" (organization admin) or "GROUP_MANAGER"
//   names         optional { lowercase email: name } from the page; the email is shown when there is no name
//   viewerEmail   optional; defaults to the email in lms_user (used for the Group Manager "own tasks" rule)
// Calls: one list call and one assignees call on open, one list reload after every change. No name calls.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { formatDate } from "@/batches/list/batchView";
import { cancelTask, createGroupTask, getGroupAssignees, listGroupTasks, updateTask } from "./tasksApi";
import TaskForm from "./TaskForm";
import {
  PRIORITY_LABELS, STATUS_LABELS, TYPE_LABELS, canChange, isCancelled, personLabel, readViewerEmail,
} from "./taskView";

const chip = "rounded-full border px-2 py-0.5 text-xs";

function errorText(err) {
  if (err?.response?.status === 409) return "This task is already cancelled.";
  return getApiErrorMessage(err);
}

export default function TasksSection({ batchId, role = "ADMIN", names, viewerEmail }) {
  const isManager = role === "GROUP_MANAGER";
  const me = viewerEmail || readViewerEmail();
  const [tasks, setTasks] = useState({ loading: true, failed: false, message: "", list: [] });
  const [people, setPeople] = useState({ loaded: false, failed: false, trainers: [], employees: [], managers: [] });
  const [form, setForm] = useState(null); // { mode: "create" } | { mode: "edit", task }
  const [confirm, setConfirm] = useState(null); // task
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const reqRef = useRef(0);
  const busyRef = useRef(false);

  const loadTasks = useCallback(() => {
    const id = ++reqRef.current;
    setTasks((s) => ({ ...s, loading: true, failed: false, message: "" }));
    return listGroupTasks(batchId).then(
      (list) => id === reqRef.current && setTasks({ loading: false, failed: false, message: "", list }),
      (err) => id === reqRef.current && setTasks({ loading: false, failed: true, message: getApiErrorMessage(err), list: [] }),
    );
  }, [batchId]);

  const loadPeople = useCallback(() => {
    getGroupAssignees(batchId).then(
      (p) => setPeople({ loaded: true, failed: false, ...p }),
      () => setPeople((s) => ({ ...s, loaded: false, failed: true })),
    );
  }, [batchId]);

  useEffect(() => {
    loadTasks();
    loadPeople();
    return () => { reqRef.current += 1; };
  }, [loadTasks, loadPeople]);

  // Names the page gave, plus names that came with the assignees answer.
  const allNames = useMemo(() => {
    const map = { ...(names || {}) };
    [...people.trainers, ...people.employees, ...people.managers].forEach((p) => {
      if (p.name && !map[p.email.toLowerCase()]) map[p.email.toLowerCase()] = p.name;
    });
    return map;
  }, [names, people]);

  // A Group Manager may pick only trainers and employees.
  const pickable = { trainers: people.trainers, employees: people.employees, managers: isManager ? [] : people.managers };

  async function run(action, done) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
      setNotice(done);
      setForm(null);
      setConfirm(null);
    } catch (err) {
      setError(errorText(err));
      if ([404, 409].includes(err?.response?.status)) { setForm(null); setConfirm(null); }
    } finally {
      busyRef.current = false;
      setBusy(false);
      loadTasks(); // one reload after every try, so the list is never stale
    }
  }

  const openForm = (next) => { setNotice(""); setError(""); setConfirm(null); setForm(next); };
  const who = (email) => personLabel(email, allNames);
  const canAdd = people.loaded && !people.failed;

  return (
    <section aria-labelledby="group-tasks-title" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="group-tasks-title" className="text-lg font-semibold">Tasks</h2>
        {!form && (
          <button type="button" disabled={!canAdd} onClick={() => openForm({ mode: "create" })}
            className="rounded bg-gray-900 px-4 py-2 text-white disabled:opacity-50">New task</button>
        )}
      </div>
      {people.failed && (
        <p role="alert" className="text-red-700">
          The people for tasks could not be loaded. <button type="button" className="underline" onClick={loadPeople}>Try again</button>
        </p>
      )}
      {notice && <p role="status" className="my-2 text-green-700">{notice}</p>}
      {error && !form && <p role="alert" className="my-2 text-red-700">{error}</p>}

      {form && (
        <TaskForm key={form.task ? form.task.id : "new"} mode={form.mode} task={form.task} groups={pickable} names={allNames}
          busy={busy} error={error}
          onCancel={() => { setForm(null); setError(""); }}
          onSubmit={(body) => form.mode === "edit"
            ? run(() => updateTask(form.task.id, body), "Task saved.")
            : run(() => createGroupTask(batchId, body), "Task created.")} />
      )}

      {confirm && (
        <div role="alertdialog" aria-label="Cancel this task?" className="my-3 rounded border border-red-300 p-4">
          <p className="font-semibold">Cancel this task?</p>
          <p className="break-words">“{confirm.title}” will be cancelled. A cancelled task cannot be edited.</p>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <div className="mt-3 flex gap-3">
            <button type="button" disabled={busy} onClick={() => run(() => cancelTask(confirm.id), "Task cancelled.")}
              className="rounded bg-red-700 px-4 py-2 text-white disabled:opacity-50">{busy ? "Cancelling…" : "Cancel task"}</button>
            <button type="button" disabled={busy} className="underline" onClick={() => { setConfirm(null); setError(""); }}>Keep task</button>
          </div>
        </div>
      )}

      {tasks.loading && tasks.list.length === 0 && !tasks.failed && <p role="status">Loading tasks…</p>}
      {tasks.failed && (
        <div role="alert" className="text-red-700">
          <p>Tasks could not be loaded. {tasks.message}</p>
          <button type="button" onClick={loadTasks} className="underline">Try again</button>
        </div>
      )}
      {!tasks.loading && !tasks.failed && tasks.list.length === 0 && <p className="mt-2">No tasks yet.</p>}

      <ul className="mt-3 divide-y divide-gray-200">
        {tasks.list.map((t) => {
          const mine = canChange(t, role, me);
          return (
            <li key={t.id} className="break-words py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`font-semibold ${isCancelled(t) ? "text-gray-500 line-through" : ""}`}>{t.title}</span>
                <span className={`${chip} border-gray-300`}>{STATUS_LABELS[t.status] || t.status}</span>
                <span className={`${chip} border-gray-300`}>{PRIORITY_LABELS[t.priority] || t.priority}</span>
                {t.overdue && !isCancelled(t) && <span className={`${chip} border-red-400 text-red-700`}>Overdue</span>}
                {t.inGroup === false && <span className={`${chip} border-amber-400 text-amber-800`}>Not in group</span>}
              </div>
              {t.description && <p className="mt-1 whitespace-pre-line">{t.description}</p>}
              <p className="mt-1 text-sm text-gray-600">
                Due {formatDate(String(t.dueDate || "").slice(0, 10)) || "no date"}
                {" · "}For {who(t.assigneeEmail)}{t.assigneeType ? ` (${TYPE_LABELS[t.assigneeType] || t.assigneeType})` : ""}
                {" · "}By {who(t.creatorEmail)}
              </p>
              {t.note && <p className="mt-1 text-sm"><span className="text-gray-500">Note from {who(t.assigneeEmail)}:</span> {t.note}</p>}
              {mine && (
                <div className="mt-2 flex gap-4 text-sm">
                  <button type="button" className="underline" disabled={busy} aria-label={`Edit task ${t.title}`} onClick={() => openForm({ mode: "edit", task: t })}>Edit</button>
                  <button type="button" className="text-red-700 underline" disabled={busy} aria-label={`Cancel task ${t.title}`} onClick={() => { setNotice(""); setError(""); setForm(null); setConfirm(t); }}>Cancel task</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
