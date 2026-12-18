"use client";

// "My tasks" screen. Filters live in the URL: status, overdue, due (a date), all and assignee (managers only),
// page. The server decides which tasks a person may see; managers get "All staff" and an assignee select.
// A request counter makes sure a slow old answer never replaces a newer one; quick actions reload the list
// without blanking it.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Pencil, RotateCcw, X } from "lucide-react";
import { useSearchParams } from "@/lib/routerCompat";
import { useStaff } from "@/staff/StaffContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage, listOwners } from "@/staff/leads/leadsApi";
import { listTasks, updateTask } from "./tasksApi";
import {
  TASK_STATUSES,
  endOfDayApi,
  formatWhen,
  isOverdue,
  normalizePage,
  taskKindLabel,
  taskStatusLabel,
  taskStatusTone,
} from "./workConstants";
import TaskDialog from "./TaskDialog";
import { STAFF_MOCK } from "@/staff/data/mockFlag";
import shared from "@/staff/leads/leads.module.css";
import styles from "./work.module.css";

const PAGE_SIZE = 20;
const SKELETON_ROWS = 6;
const NOTICE_MS = 6000;

// URL -> filters. Anything unknown falls back to the default (open tasks, own tasks, first page).
function readFilters(params, isManager, teamDefault) {
  const statusRaw = (params.get("status") || "").toUpperCase();
  const status = TASK_STATUSES.includes(statusRaw) ? statusRaw : "OPEN";
  const dueRaw = params.get("due") || "";
  const assigneeRaw = params.get("assignee") || "";
  const assignee = isManager && /^\d+$/.test(assigneeRaw) ? assigneeRaw : "";
  const pageNumber = Number.parseInt(params.get("page") || "0", 10);
  return {
    status,
    overdue: status === "OPEN" && params.get("overdue") === "1",
    due: /^\d{4}-\d{2}-\d{2}$/.test(dueRaw) ? dueRaw : "",
    all: isManager && !assignee && (params.get("all") === "1" || (teamDefault && params.get("all") !== "0")),
    assignee,
    page: Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 0,
  };
}

function Badge({ tone, children }) {
  return <span className={`${shared.badge} ${shared[`tone_${tone}`] || ""}`}>{children}</span>;
}

function TasksSkeleton() {
  return (
    <div className={shared.skelWrap} aria-hidden="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <div key={i} className={shared.skelRow}>
          <div className={shared.skelLine} style={{ width: "28%" }} />
          <div className={shared.skelLine} style={{ width: "18%" }} />
          <div className={shared.skelLine} style={{ width: "12%" }} />
          <div className={shared.skelLine} style={{ width: "14%" }} />
        </div>
      ))}
    </div>
  );
}

export default function MyTasks() {
  const { can, isManager, roleCodes } = useStaff();
  // Live mode: the sales manager starts on "All staff" (team tasks); ?all=0 turns it off.
  const teamDefault = !STAFF_MOCK && Boolean(roleCodes?.includes("SALES_MANAGER"));
  const mayEdit = can("tasks:edit");
  const mayOpenLeads = can("leads:view");
  const [searchParams, setSearchParams] = useSearchParams();

  const spKey = searchParams ? searchParams.toString() : "";
  const filters = useMemo(() => readFilters(new URLSearchParams(spKey), isManager, teamDefault), [spKey, isManager, teamDefault]);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  // ----- URL writing (the shim creates a new setter every render, so it is kept in a ref) -----
  const spKeyRef = useRef(spKey);
  spKeyRef.current = spKey;
  const setParamsRef = useRef(setSearchParams);
  setParamsRef.current = setSearchParams;

  const apply = useCallback((changes) => {
    const next = new URLSearchParams(spKeyRef.current);
    Object.keys(changes).forEach((key) => {
      const value = changes[key];
      const empty = value === undefined || value === null || value === "" || value === false;
      if (empty || (key === "page" && !(Number(value) > 0))) next.delete(key);
      else next.set(key, String(value));
    });
    if (!Object.prototype.hasOwnProperty.call(changes, "page")) next.delete("page");
    if (next.toString() === spKeyRef.current) return;
    setParamsRef.current(next);
  }, []);

  // ----- owners (managers only) -----
  const [owners, setOwners] = useState([]);
  const [ownersState, setOwnersState] = useState("idle"); // idle | loading | ready | failed
  useEffect(() => {
    if (!isManager) return undefined;
    let cancelled = false;
    setOwnersState("loading");
    listOwners()
      .then((data) => {
        if (cancelled) return;
        setOwners(Array.isArray(data) ? data.filter((o) => o && o.id !== null && o.id !== undefined) : []);
        setOwnersState("ready");
      })
      .catch(() => {
        if (!cancelled) setOwnersState("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [isManager]);

  // ----- list loading -----
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async (f, { silent = false } = {}) => {
    const id = ++requestRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const raw = await listTasks({
        status: f.status,
        overdue: f.overdue ? true : undefined,
        dueBefore: endOfDayApi(f.due),
        all: f.all ? true : undefined,
        assigneeId: f.assignee,
        page: f.page,
        size: PAGE_SIZE,
      });
      if (id !== requestRef.current) return;
      setData(normalizePage(raw, "tasks"));
    } catch (err) {
      if (id !== requestRef.current) return;
      setData(null);
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filters);
    return () => {
      requestRef.current += 1; // filters changed or the screen closed: an answer still on the way is ignored
    };
  }, [load, filters]);

  const reload = useCallback(() => load(filtersRef.current, { silent: true }), [load]);

  // The last task of a page was closed: step back to the last page that still exists.
  useEffect(() => {
    if (!data || loading) return;
    if (data.content.length === 0 && data.page > 0) apply({ page: Math.max(data.totalPages - 1, 0) });
  }, [data, loading, apply]);

  // ----- actions -----
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [editTask, setEditTask] = useState(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const changeStatus = async (task, status, doneText) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(task.id);
    setActionError("");
    try {
      await updateTask(task.id, { status });
      if (!mountedRef.current) return;
      setNotice(doneText);
      reload();
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyId(null);
    }
  };

  const afterEdit = () => {
    setEditTask(null);
    setNotice("Task saved.");
    reload();
  };

  // ----- derived values -----
  const ownerOptions = useMemo(() => {
    const list = owners.map((o) => ({ value: String(o.id), label: o.name || `User ${o.id}` }));
    if (filters.assignee && !list.some((o) => o.value === filters.assignee)) {
      list.unshift({ value: filters.assignee, label: `User #${filters.assignee}` });
    }
    return list;
  }, [owners, filters.assignee]);

  const rows = data ? data.content : [];
  const currentPage = data ? data.page : filters.page;
  const totalPages = data ? Math.max(data.totalPages, 1) : 1;
  const hasPrev = currentPage > 0;
  const hasNext = data ? currentPage + 1 < data.totalPages : false;
  const countText =
    data && !loading && !error ? `${data.totalElements} ${data.totalElements === 1 ? "task" : "tasks"}` : "";
  const teamView = filters.all || Boolean(filters.assignee);
  const filtersActive =
    filters.status !== "OPEN" || filters.overdue || Boolean(filters.due) || filters.all || Boolean(filters.assignee);
  const showAssigneeColumn = isManager;

  return (
    <div className={shared.page}>
      <div className={shared.header}>
        <div className={shared.headerText}>
          <h1 className={shared.title}>{teamView ? "Team tasks" : "My tasks"}</h1>
          {countText ? <p className={shared.subtitle}>{countText}</p> : null}
        </div>
      </div>

      {notice ? (
        <div className={shared.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={shared.noticeText}>{notice}</span>
          <button type="button" className={shared.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {actionError ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{actionError}</p>
          <button type="button" className={shared.btnGhost} onClick={() => setActionError("")}>
            Dismiss
          </button>
        </div>
      ) : null}

      <div className={shared.tabs} role="group" aria-label="Task status">
        {TASK_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            className={`${shared.tab} ${filters.status === status ? shared.tabActive : ""}`}
            aria-pressed={filters.status === status}
            onClick={() => apply(status === "OPEN" ? { status: "" } : { status: status.toLowerCase(), overdue: "" })}
          >
            {taskStatusLabel(status)}
          </button>
        ))}
      </div>

      <div className={shared.filters}>
        <label className={`${shared.toggle} ${filters.status !== "OPEN" ? styles.toggleOff : ""}`}>
          <input
            type="checkbox"
            checked={filters.overdue}
            disabled={filters.status !== "OPEN"}
            onChange={(e) => apply({ overdue: e.target.checked ? "1" : "" })}
          />
          <span>Overdue only</span>
        </label>

        <div className={styles.dateField}>
          <label htmlFor="tasks-due-filter" className={styles.dateLabel}>
            Due on or before
          </label>
          <input
            id="tasks-due-filter"
            type="date"
            className={shared.input}
            value={filters.due}
            onChange={(e) => apply({ due: e.target.value })}
          />
        </div>

        {isManager ? (
          <>
            <label className={shared.toggle}>
              <input
                type="checkbox"
                checked={filters.all}
                onChange={(e) => apply({ all: e.target.checked ? "1" : teamDefault ? "0" : "", assignee: "" })}
              />
              <span>All staff</span>
            </label>
            <div>
              <label htmlFor="tasks-assignee-filter" className={shared.srOnly}>
                Assignee
              </label>
              <select
                id="tasks-assignee-filter"
                className={shared.select}
                value={filters.assignee}
                disabled={ownersState === "loading" || ownersState === "failed"}
                onChange={(e) => apply({ assignee: e.target.value, all: "" })}
              >
                <option value="">{filters.all ? "Any assignee" : "Assignee: me"}</option>
                {ownerOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : null}
      </div>

      {error ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{error}</p>
          <button type="button" className={shared.btnGhost} onClick={() => load(filters)}>
            Retry
          </button>
        </div>
      ) : loading && !data ? (
        <TasksSkeleton />
      ) : rows.length === 0 ? (
        <div className={shared.emptyBox}>
          <p className={shared.emptyTitle}>No tasks</p>
          {filtersActive ? (
            <button type="button" className={shared.btnGhost} onClick={() => apply({ status: "", overdue: "", due: "", all: "", assignee: "" })}>
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <section className={`${shared.tableWrap} ${loading ? styles.refreshing : ""}`} aria-busy={loading}>
          <table className={shared.table}>
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Lead</th>
                <th scope="col">Type</th>
                <th scope="col">Due</th>
                {showAssigneeColumn ? <th scope="col">Assignee</th> : null}
                <th scope="col">Status</th>
                {mayEdit ? <th scope="col">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((task) => {
                const open = task.status === "OPEN";
                const overdue = isOverdue(task);
                const busy = busyId === task.id;
                return (
                  <tr key={task.id}>
                    <td className={styles.cellTask}>
                      <span className={styles.taskTitle}>{task.title}</span>
                      {task.description ? <span className={styles.cellDesc}>{task.description}</span> : null}
                    </td>
                    <td className={shared.cellCompany}>
                      {task.leadId && mayOpenLeads ? (
                        <Link href={`/staff/leads/${encodeURIComponent(String(task.leadId))}`} className={shared.companyLink}>
                          {task.companyName || "Open lead"}
                        </Link>
                      ) : (
                        task.companyName || "-"
                      )}
                    </td>
                    <td>
                      <Badge tone="indigo">{taskKindLabel(task.kind)}</Badge>
                    </td>
                    <td className={shared.cellDate}>
                      <span className={overdue ? styles.overdueText : ""}>{formatWhen(task.dueAt)}</span>
                      {overdue ? <span className={styles.overdueTag}>Overdue</span> : null}
                    </td>
                    {showAssigneeColumn ? <td>{task.assigneeName || <span className={shared.unassigned}>Unassigned</span>}</td> : null}
                    <td>
                      <Badge tone={taskStatusTone(task.status)}>{taskStatusLabel(task.status)}</Badge>
                    </td>
                    {mayEdit ? (
                      <td>
                        <div className={styles.rowActions}>
                          {open ? (
                            <>
                              <button type="button" className={styles.linkBtn} disabled={busyId !== null} onClick={() => changeStatus(task, "DONE", "Task marked as done.")}>
                                <Check size={14} aria-hidden="true" />
                                {busy ? "Saving…" : "Mark done"}
                              </button>
                              <button type="button" className={styles.linkBtn} disabled={busyId !== null} onClick={() => setEditTask(task)}>
                                <Pencil size={14} aria-hidden="true" />
                                Edit
                              </button>
                              <button type="button" className={`${styles.linkBtn} ${styles.linkBtnDanger}`} disabled={busyId !== null} onClick={() => changeStatus(task, "CANCELLED", "Task cancelled.")}>
                                <X size={14} aria-hidden="true" />
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button type="button" className={styles.linkBtn} disabled={busyId !== null} onClick={() => changeStatus(task, "OPEN", "Task reopened.")}>
                              <RotateCcw size={14} aria-hidden="true" />
                              {busy ? "Saving…" : "Reopen"}
                            </button>
                          )}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {!loading && !error && data && (rows.length > 0 || currentPage > 0) ? (
        <div className={shared.pager}>
          <button type="button" className={shared.btnGhost} onClick={() => apply({ page: currentPage - 1 })} disabled={!hasPrev}>
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span className={shared.pagerText}>
            Page {currentPage + 1} of {totalPages}
          </span>
          <button type="button" className={shared.btnGhost} onClick={() => apply({ page: currentPage + 1 })} disabled={!hasNext}>
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {editTask && mayEdit ? (
        <TaskDialog
          mode="edit"
          task={editTask}
          isManager={isManager}
          onClose={() => setEditTask(null)}
          onDone={afterEdit}
          onReload={() => {
            setEditTask(null);
            reload();
          }}
        />
      ) : null}
    </div>
  );
}
