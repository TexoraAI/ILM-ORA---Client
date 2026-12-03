"use client";

// Tasks card for the lead detail page. Open tasks come first, then done and cancelled ones (hidden behind a
// toggle). The card loads its own list (GET /leads/{id}/tasks) and loads it again after every change; a request
// counter makes sure a slow old answer never replaces a newer one.
// Props: leadId, canWrite (edit and mark done), canAdd (add task; defaults to canWrite), onChanged (optional:
// called after a change so the page can reload the lead, whose "Next follow-up" may have moved).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Pencil, Plus } from "lucide-react";
import { useStaff } from "@/staff/StaffContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { listLeadTasks, updateTask } from "./tasksApi";
import { formatWhen, isOverdue, taskKindLabel, taskStatusLabel, taskStatusTone } from "./workConstants";
import TaskDialog from "./TaskDialog";
import shared from "@/staff/leads/leads.module.css";
import styles from "./work.module.css";

function Badge({ tone, children }) {
  return <span className={`${shared.badge} ${shared[`tone_${tone}`] || ""}`}>{children}</span>;
}

// Open tasks first (the server already sorts each group by due time), then done, then cancelled.
function sortTasks(tasks) {
  const rank = { OPEN: 0, DONE: 1, CANCELLED: 2 };
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const ra = rank[a.task.status] ?? 3;
      const rb = rank[b.task.status] ?? 3;
      return ra !== rb ? ra - rb : a.index - b.index;
    })
    .map((entry) => entry.task);
}

export default function LeadTasksPanel({ leadId, canWrite = false, canAdd, onChanged }) {
  const { can, isManager } = useStaff();
  const mayView = can("tasks:view");
  const mayAdd = (canAdd === undefined ? canWrite : canAdd) && can("tasks:create");
  const mayEdit = canWrite && can("tasks:edit");

  const [tasks, setTasks] = useState(null); // null until the first answer
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); // the list could not be loaded
  const [actionError, setActionError] = useState(""); // a quick action failed
  const [busyId, setBusyId] = useState(null);
  const [dialog, setDialog] = useState(null); // null | { mode: "create" } | { mode: "edit", task }
  const [showClosed, setShowClosed] = useState(false);
  const requestRef = useRef(0);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (!leadId) return;
    const id = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const raw = await listLeadTasks(leadId);
      if (id !== requestRef.current) return;
      if (!Array.isArray(raw)) throw new Error("Unexpected tasks response");
      setTasks(raw);
    } catch (err) {
      if (id !== requestRef.current) return;
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    if (!mayView) return undefined;
    setTasks(null);
    setActionError("");
    setDialog(null);
    load();
    return () => {
      requestRef.current += 1; // leaving: any answer still on the way is ignored
    };
  }, [load, mayView]);

  const afterChange = useCallback(() => {
    setDialog(null);
    load();
    if (typeof onChangedRef.current === "function") onChangedRef.current();
  }, [load]);

  const markDone = async (task) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(task.id);
    setActionError("");
    try {
      await updateTask(task.id, { status: "DONE" });
      if (!mountedRef.current) return;
      afterChange();
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyId(null);
    }
  };

  const sorted = useMemo(() => (tasks ? sortTasks(tasks) : []), [tasks]);
  const openTasks = sorted.filter((t) => t.status === "OPEN");
  const closedTasks = sorted.filter((t) => t.status !== "OPEN");
  const visible = showClosed ? sorted : openTasks;

  if (!mayView) return null;

  return (
    <section className={styles.card} aria-labelledby="lead-tasks-title">
      <div className={styles.cardHead}>
        <h2 id="lead-tasks-title" className={styles.cardTitle}>
          Tasks
        </h2>
        {mayAdd ? (
          <button type="button" className={shared.btnGhost} onClick={() => setDialog({ mode: "create" })}>
            <Plus size={16} aria-hidden="true" />
            Add task
          </button>
        ) : null}
      </div>

      {actionError ? (
        <div className={styles.inlineError} role="alert">
          <span>{actionError}</span>
        </div>
      ) : null}

      {loading && tasks === null ? (
        <div className={styles.skeleton} aria-busy="true" aria-label="Loading tasks">
          <div className={shared.skelLine} style={{ width: "70%" }} />
          <div className={shared.skelLine} style={{ width: "45%" }} />
        </div>
      ) : error && tasks === null ? (
        <div className={styles.inlineError} role="alert">
          <span>{error}</span>
          <button type="button" className={shared.btnGhost} onClick={load}>
            Retry
          </button>
        </div>
      ) : (
        <>
          {error ? (
            <div className={styles.inlineError} role="alert">
              <span>{error}</span>
              <button type="button" className={shared.btnGhost} onClick={load}>
                Retry
              </button>
            </div>
          ) : null}
          {visible.length === 0 ? (
            <p className={styles.emptyText}>{openTasks.length === 0 && closedTasks.length > 0 ? "No open tasks" : "No tasks yet"}</p>
          ) : (
            <ul className={styles.taskList}>
              {visible.map((task) => {
                const open = task.status === "OPEN";
                const overdue = isOverdue(task);
                return (
                  <li key={task.id} className={`${styles.taskItem} ${open ? "" : styles.taskItemClosed}`}>
                    <div className={styles.taskMain}>
                      <div className={styles.taskTop}>
                        <span className={`${styles.taskTitle} ${task.status === "DONE" ? styles.taskTitleDone : ""}`}>
                          {task.title}
                        </span>
                        <Badge tone="indigo">{taskKindLabel(task.kind)}</Badge>
                        {!open ? <Badge tone={taskStatusTone(task.status)}>{taskStatusLabel(task.status)}</Badge> : null}
                      </div>
                      <p className={styles.taskMeta}>
                        <span className={overdue ? styles.overdueText : ""}>
                          Due {formatWhen(task.dueAt)}
                          {overdue ? " (overdue)" : ""}
                        </span>
                        {task.assigneeName ? <span>{task.assigneeName}</span> : null}
                      </p>
                      {task.description ? <p className={styles.taskDesc}>{task.description}</p> : null}
                    </div>
                    {mayEdit && open ? (
                      <div className={styles.taskActions}>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => markDone(task)}
                          disabled={busyId !== null}
                        >
                          <Check size={14} aria-hidden="true" />
                          {busyId === task.id ? "Saving…" : "Mark done"}
                        </button>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => setDialog({ mode: "edit", task })}
                          disabled={busyId !== null}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          {closedTasks.length > 0 ? (
            <button type="button" className={styles.linkBtn} onClick={() => setShowClosed((v) => !v)}>
              {showClosed ? "Hide done and cancelled" : `Show done and cancelled (${closedTasks.length})`}
            </button>
          ) : null}
        </>
      )}

      {dialog && ((dialog.mode === "create" && mayAdd) || (dialog.mode === "edit" && mayEdit)) ? (
        <TaskDialog
          mode={dialog.mode}
          leadId={leadId}
          task={dialog.task}
          isManager={isManager}
          onClose={() => setDialog(null)}
          onDone={afterChange}
          onReload={afterChange}
        />
      ) : null}
    </section>
  );
}
