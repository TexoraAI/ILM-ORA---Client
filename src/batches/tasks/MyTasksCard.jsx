"use client";

// "My tasks": the signed-in person's own tasks (Trainer, Employee, Group Manager).
// Change the status and add or edit one note per task. Cancelled tasks are hidden.
// Props:
//   t   optional design-system colors of the page (cardBg, border, text, textSub, actBg, actBorder, shadow).
//       Without it the card uses the plain light styling of the Group Manager pages.
// Calls: one list call on open, one PATCH per change (only the changed field), one list reload after every try.
// No name calls: the creator is shown by email.
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { formatDate } from "@/batches/list/batchView";
import { listMyTasks, updateMyTask } from "./tasksApi";
import { PRIORITY_LABELS, STATUS_LABELS, isCancelled } from "./taskView";

const EDITABLE_STATUSES = ["PENDING", "IN_PROGRESS", "DONE"];
const NOT_AVAILABLE = "This task is no longer available to you. It may have been removed, or you may have left the group.";

const chipBase = "rounded-full border px-2 py-0.5 text-xs";
const field = "block w-full rounded border px-3 py-2";

function errorText(err) {
  if (err?.response?.status === 404) return NOT_AVAILABLE;
  return getApiErrorMessage(err);
}

function TaskRow({ task, c, busy, onChange }) {
  const serverNote = typeof task.note === "string" ? task.note : "";
  const [draft, setDraft] = useState(serverNote);
  const lastServerNote = useRef(serverNote);

  // A reload brings the saved note; keep what the person is typing unless they had not changed it.
  useEffect(() => {
    setDraft((d) => (d === lastServerNote.current ? serverNote : d));
    lastServerNote.current = serverNote;
  }, [serverNote]);

  const status = String(task.status || "").toUpperCase();
  const dirty = draft.trim() !== serverNote.trim();

  return (
    <li className="break-words py-3" style={{ borderTop: `1px solid ${c.border}` }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{task.title}</span>
        <span className={chipBase} style={{ borderColor: c.border }}>{STATUS_LABELS[status] || task.status}</span>
        <span className={chipBase} style={{ borderColor: c.border }}>{PRIORITY_LABELS[task.priority] || task.priority}</span>
        {task.overdue && status !== "DONE" && (
          <span className={chipBase} style={{ borderColor: "#f87171", color: "#b91c1c" }}>Overdue</span>
        )}
        {task.inGroup === false && (
          <span className={chipBase} style={{ borderColor: "#fbbf24", color: "#92400e" }}>Not in group</span>
        )}
      </div>
      {task.description && <p className="mt-1 whitespace-pre-line">{task.description}</p>}
      <p className="mt-1 text-sm" style={{ color: c.sub }}>
        Due {formatDate(String(task.dueDate || "").slice(0, 10)) || "no date"}
        {task.creatorEmail ? ` · By ${task.creatorEmail}` : ""}
      </p>

      <div className="mt-2 flex flex-wrap items-end gap-4">
        <label className="block text-sm">Status
          <select
            className={`${field} mt-1`}
            style={{ borderColor: c.border, background: c.input, color: c.text }}
            value={EDITABLE_STATUSES.includes(status) ? status : ""}
            disabled={busy}
            aria-label={`Status of task ${task.title}`}
            onChange={(e) => e.target.value !== status && onChange(task.id, { status: e.target.value })}
          >
            {!EDITABLE_STATUSES.includes(status) && <option value="" disabled>{STATUS_LABELS[status] || "Choose a status"}</option>}
            {EDITABLE_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </label>
      </div>

      <label className="mt-2 block text-sm">My note
        <textarea
          className={`${field} mt-1`}
          style={{ borderColor: c.border, background: c.input, color: c.text }}
          rows={2}
          value={draft}
          disabled={busy}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <div className="mt-2 flex gap-3 text-sm">
        <button
          type="button"
          disabled={busy || !dirty}
          aria-label={`Save note for task ${task.title}`}
          onClick={() => onChange(task.id, { note: draft.trim() })}
          className="rounded px-3 py-1 disabled:opacity-50"
          style={{ background: c.button, color: c.buttonText }}
        >
          Save note
        </button>
        {dirty && !busy && (
          <button type="button" className="underline" onClick={() => setDraft(serverNote)}>Undo</button>
        )}
      </div>
    </li>
  );
}

export default function MyTasksCard({ t }) {
  const c = {
    card: t?.cardBg || "#ffffff",
    border: t?.border || "#e5e7eb",
    text: t?.text || "#111827",
    sub: t?.textSub || t?.textMuted || "#4b5563",
    input: t?.actBg || "#ffffff",
    button: t?.text || "#111827",
    buttonText: t?.cardBg || "#ffffff",
    shadow: t?.shadow || "none",
  };
  const [state, setState] = useState({ loading: true, failed: false, message: "", list: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const reqRef = useRef(0);
  const busyRef = useRef(false);

  const load = useCallback(() => {
    const id = ++reqRef.current;
    setState((s) => ({ ...s, loading: true, failed: false, message: "" }));
    return listMyTasks().then(
      (list) => id === reqRef.current && setState({ loading: false, failed: false, message: "", list }),
      (err) => id === reqRef.current && setState({ loading: false, failed: true, message: getApiErrorMessage(err), list: [] }),
    );
  }, []);

  useEffect(() => {
    load();
    return () => { reqRef.current += 1; };
  }, [load]);

  async function change(taskId, body) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateMyTask(taskId, body);
      setNotice(body.note !== undefined ? "Note saved." : "Status saved.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      busyRef.current = false;
      setBusy(false);
      load(); // reload after every try (also after a 404), so the list is never stale
    }
  }

  const visible = state.list.filter((x) => !isCancelled(x));

  return (
    <section
      aria-labelledby="my-tasks-title"
      className="mb-6 rounded-lg border p-4"
      style={{ background: c.card, borderColor: c.border, color: c.text, boxShadow: c.shadow }}
    >
      <h2 id="my-tasks-title" className="text-lg font-semibold">My tasks</h2>
      {notice && <p role="status" className="my-2 text-green-700">{notice}</p>}
      {error && <p role="alert" className="my-2 text-red-700">{error}</p>}

      {state.loading && state.list.length === 0 && !state.failed && <p role="status">Loading tasks…</p>}
      {state.failed && (
        <div role="alert" className="text-red-700">
          <p>Tasks could not be loaded. {state.message}</p>
          <button type="button" onClick={load} className="underline">Try again</button>
        </div>
      )}
      {!state.loading && !state.failed && visible.length === 0 && <p className="mt-2">No tasks yet.</p>}

      {visible.length > 0 && (
        <ul className="mt-3">
          {visible.map((x) => <TaskRow key={x.id} task={x} c={c} busy={busy} onChange={change} />)}
        </ul>
      )}
    </section>
  );
}
