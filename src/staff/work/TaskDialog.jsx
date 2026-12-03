"use client";

// Create or edit one task. Create: kind, title, description, due time, assignee (managers only).
// Edit: the kind cannot change (PATCH /tasks/{id} has no kind), and only the fields that changed are sent.
// Client checks: title required, due time in the future and at most 365 days ahead (an unchanged due time of
// an existing task is not checked, because the server accepts it so an overdue task can still be edited).
// Server errors stay inside the dialog; a second click while sending is ignored.
import { useEffect, useId, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getServerMessage, isStaleConflict, listOwners } from "@/staff/leads/leadsApi";
import { createTask, updateTask } from "./tasksApi";
import {
  TASK_DESCRIPTION_MAX,
  TASK_KINDS,
  TASK_MAX_DAYS_AHEAD,
  TASK_TITLE_MAX,
  taskKindLabel,
  toApiDateTime,
  toInputValue,
} from "./workConstants";
import shared from "@/staff/leads/leads.module.css";
import styles from "./work.module.css";

const DAY_MS = 24 * 60 * 60 * 1000;

// mode: "create" (needs leadId) or "edit" (needs task). onDone(task): saved, the caller reloads its list.
// onReload(): the "Reload" button of a stale-record answer.
export default function TaskDialog({ mode, leadId, task, isManager, onClose, onDone, onReload }) {
  const uid = useId();
  const editing = mode === "edit" && Boolean(task);

  const [initial] = useState(() => ({
    kind: editing && TASK_KINDS.includes(task.kind) ? task.kind : "TODO",
    title: editing ? task.title || "" : "",
    description: editing ? task.description || "" : "",
    due: editing ? toInputValue(task.dueAt) : "",
    assigneeId: editing && task.assigneeId !== null && task.assigneeId !== undefined ? String(task.assigneeId) : "",
  }));
  const [nowInput] = useState(() => toInputValue(new Date()));

  const [kind, setKind] = useState(initial.kind);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [due, setDue] = useState(initial.due);
  const [assigneeId, setAssigneeId] = useState(initial.assigneeId);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  const [owners, setOwners] = useState([]);
  const [ownersState, setOwnersState] = useState("idle"); // idle | loading | ready | failed

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // The assignee list is for managers only (GET /owners is a managers endpoint).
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

  const dirty =
    kind !== initial.kind ||
    title !== initial.title ||
    description !== initial.description ||
    due !== initial.due ||
    assigneeId !== initial.assigneeId;

  const dueChanged = !editing || due !== initial.due;

  const validate = () => {
    const errors = {};
    const t = title.trim();
    if (!t) errors.title = "Enter a title";
    else if (t.length > TASK_TITLE_MAX) errors.title = `The title is too long (max ${TASK_TITLE_MAX} characters)`;
    if (description.trim().length > TASK_DESCRIPTION_MAX) {
      errors.description = `The description is too long (max ${TASK_DESCRIPTION_MAX} characters)`;
    }
    if (!due) {
      errors.due = "Pick a due date and time";
    } else {
      const dueMs = new Date(due).getTime();
      if (Number.isNaN(dueMs) || !toApiDateTime(due)) {
        errors.due = "The due date and time is not valid";
      } else if (dueChanged) {
        const now = Date.now();
        if (dueMs <= now) errors.due = "The due time must be in the future";
        else if (dueMs > now + TASK_MAX_DAYS_AHEAD * DAY_MS) {
          errors.due = `The due time can be at most ${TASK_MAX_DAYS_AHEAD} days ahead`;
        }
      }
    }
    return errors;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const errors = validate();
    setFieldErrors(errors);
    setMessage("");
    setConflict(false);
    if (Object.keys(errors).length > 0) return;

    const t = title.trim();
    const d = description.trim();
    let body;
    if (editing) {
      body = {};
      if (t !== (task.title || "").trim()) body.title = t;
      if (d !== (task.description || "").trim()) body.description = d || null;
      if (dueChanged) body.dueAt = toApiDateTime(due);
      if (isManager && assigneeId && assigneeId !== initial.assigneeId) body.assigneeId = Number(assigneeId);
      if (Object.keys(body).length === 0) {
        onClose(); // nothing changed, nothing to send
        return;
      }
    } else {
      body = { kind, title: t, dueAt: toApiDateTime(due) };
      if (d) body.description = d;
      if (isManager && assigneeId) body.assigneeId = Number(assigneeId);
    }

    sendingRef.current = true;
    setSending(true);
    try {
      const saved = editing ? await updateTask(task.id, body) : await createTask(leadId, body);
      if (!mountedRef.current) return;
      onDone(saved);
    } catch (err) {
      if (!mountedRef.current) return;
      setConflict(isStaleConflict(err));
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  // Assignee choices. In edit mode the current assignee stays selectable even when GET /owners does not list him.
  const ownerOptions = owners.map((o) => ({ value: String(o.id), label: o.name || `User ${o.id}` }));
  if (editing && initial.assigneeId && !ownerOptions.some((o) => o.value === initial.assigneeId)) {
    ownerOptions.unshift({ value: initial.assigneeId, label: task.assigneeName || `User ${initial.assigneeId}` });
  }

  const ids = {
    kind: `${uid}-kind`,
    title: `${uid}-title`,
    description: `${uid}-description`,
    due: `${uid}-due`,
    assignee: `${uid}-assignee`,
  };

  const footer = (
    <>
      <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
        Cancel
      </button>
      <button type="submit" className={shared.btnPrimary} disabled={sending}>
        {sending ? "Saving…" : editing ? "Save changes" : "Add task"}
      </button>
    </>
  );

  return (
    <DialogShell
      title={editing ? "Edit task" : "Add task"}
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={footer}
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          <span>{message}</span>
          {conflict && onReload ? (
            <button type="button" className={`${shared.btnGhost} ${styles.dialogErrorBtn}`} onClick={onReload}>
              Reload
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={styles.formStack}>
        <div className={shared.field}>
          <label htmlFor={ids.kind} className={shared.label}>
            Type
          </label>
          <select
            id={ids.kind}
            className={shared.select}
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            disabled={editing || sending}
          >
            {TASK_KINDS.map((k) => (
              <option key={k} value={k}>
                {taskKindLabel(k)}
              </option>
            ))}
          </select>
          <p className={styles.hint}>
            {editing
              ? "The type of an existing task cannot be changed."
              : "A follow-up also sets the next follow-up date of the lead."}
          </p>
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.title} className={shared.label}>
            Title <span className={shared.req}>*</span>
          </label>
          <input
            id={ids.title}
            type="text"
            className={`${shared.input} ${fieldErrors.title ? shared.inputError : ""}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={TASK_TITLE_MAX + 50}
            aria-invalid={fieldErrors.title ? "true" : undefined}
            aria-describedby={fieldErrors.title ? `${ids.title}-err` : undefined}
            disabled={sending}
          />
          {fieldErrors.title ? (
            <p id={`${ids.title}-err`} className={shared.fieldError}>
              {fieldErrors.title}
            </p>
          ) : null}
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.description} className={shared.label}>
            Description <span className={styles.optional}>(optional)</span>
          </label>
          <textarea
            id={ids.description}
            className={`${shared.input} ${shared.textarea} ${fieldErrors.description ? shared.inputError : ""}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            aria-invalid={fieldErrors.description ? "true" : undefined}
            aria-describedby={fieldErrors.description ? `${ids.description}-err` : undefined}
            disabled={sending}
          />
          {fieldErrors.description ? (
            <p id={`${ids.description}-err`} className={shared.fieldError}>
              {fieldErrors.description}
            </p>
          ) : null}
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.due} className={shared.label}>
            Due date and time <span className={shared.req}>*</span>
          </label>
          <input
            id={ids.due}
            type="datetime-local"
            className={`${shared.input} ${fieldErrors.due ? shared.inputError : ""}`}
            value={due}
            onChange={(e) => setDue(e.target.value)}
            min={editing ? undefined : nowInput}
            aria-invalid={fieldErrors.due ? "true" : undefined}
            aria-describedby={fieldErrors.due ? `${ids.due}-err` : undefined}
            disabled={sending}
          />
          {fieldErrors.due ? (
            <p id={`${ids.due}-err`} className={shared.fieldError}>
              {fieldErrors.due}
            </p>
          ) : (
            <p className={styles.hint}>India time. It must be in the future and at most {TASK_MAX_DAYS_AHEAD} days ahead.</p>
          )}
        </div>

        {isManager ? (
          <div className={shared.field}>
            <label htmlFor={ids.assignee} className={shared.label}>
              Assignee <span className={styles.optional}>(optional)</span>
            </label>
            <select
              id={ids.assignee}
              className={shared.select}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              disabled={sending || ownersState === "loading"}
            >
              <option value="">{editing ? "Keep the current assignee" : "Lead owner (default)"}</option>
              {ownerOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {ownersState === "failed" ? (
              <p className={styles.hint}>The staff list could not be loaded. The default assignee is used.</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </DialogShell>
  );
}
