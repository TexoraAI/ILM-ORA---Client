"use client";

// Details of ONE batch in a dialog: every field, the batch code with a "Copy code" button, the section
// "People in this batch" (trainer and students, with add and remove), and the buttons "Edit details",
// "Add members to this batch" and "Close". The people come from ONE call (getBatchPeople) made when the dialog
// opens for this batch and ONE reload after every add or remove; the list never makes a call per row.
// "Edit details", the people pickers and the remove confirmations replace the dialog one at a time.
// Props:
//   batch              the batch row (see normalizeBatch in batchView.js)
//   initialMode        "view" (default) or "edit"
//   onClose            closes the dialog
//   onSaved(dto)       a save succeeded (the page refreshes its list)
//   onGoToMembers      opens /admin/members
//   onChanged()        optional; people were added or removed (the page refreshes its list)
// Never logs, never stores anything, adds no dependency.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import BatchDialog from "./BatchDialog";
import ConfirmRemove from "./ConfirmRemove";
import EditBatchDetailsForm from "./EditBatchDetailsForm";
import ManagedBy from "./ManagedBy";
import PeoplePicker from "./PeoplePicker";
import TasksSection from "@/batches/tasks/TasksSection";
import {
  addStudents,
  addTrainer,
  getBatchPeople,
  loadAvailableStudents,
  loadAvailableTrainers,
  removeStudent,
  removeTrainerFromThisBatch,
} from "./batchesApi";
import { MODE_LABELS, STATUS_LABELS, formatDate, formatDateTime, needsDetails } from "./batchView";
import styles from "./batches.module.css";

const STATUS_CLASS = {
  RUNNING: "chipRunning",
  UPCOMING: "chipUpcoming",
  UNSCHEDULED: "chipUnscheduled",
  INACTIVE: "chipInactive",
};

export function StatusChip({ status }) {
  const label = STATUS_LABELS[status] || "Unknown";
  const extra = STATUS_CLASS[status] ? styles[STATUS_CLASS[status]] : "";
  return <span className={`${styles.chip} ${extra}`}>{label}</span>;
}

function Row({ label, children }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

const MANY_STUDENTS = 8; // the student search box appears above this number

export default function BatchDetails({ batch, initialMode, onClose, onSaved, onGoToMembers, onChanged }) {
  const [mode, setMode] = useState(initialMode === "edit" ? "edit" : "view");
  const [saved, setSaved] = useState(false);
  const [copyText, setCopyText] = useState("");
  const [people, setPeople] = useState({
    loading: true,
    loaded: false,
    failed: false,
    message: "",
    trainers: [],
    students: [],
    rows: [],
  });
  const [dialog, setDialog] = useState(null); // { type: "trainer" | "students" | "removeStudent" | "removeTrainer", ... }
  const [notice, setNotice] = useState("");
  const [studentQuery, setStudentQuery] = useState("");

  const reqRef = useRef(0);
  const timerRef = useRef(null);
  const batchId = batch.id;

  const loadPeople = useCallback(() => {
    const id = ++reqRef.current;
    setPeople((p) => ({ ...p, loading: true, failed: false, message: "" }));
    getBatchPeople(batchId)
      .then((data) => {
        if (id !== reqRef.current) return;
        setPeople({
          loading: false,
          loaded: true,
          failed: false,
          message: "",
          trainers: data.trainers,
          students: data.students,
          rows: data.rows,
        });
      })
      .catch((err) => {
        if (id !== reqRef.current) return;
        setPeople({
          loading: false,
          loaded: false,
          failed: true,
          message: getApiErrorMessage(err),
          trainers: [],
          students: [],
          rows: [],
        });
      });
  }, [batchId]);

  // ONE call when the details open for this batch (a retry is a new, deliberate call).
  useEffect(() => {
    loadPeople();
    return () => {
      reqRef.current += 1; // ignore answers that arrive after the dialog closed
    };
  }, [loadPeople]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const copyCode = async () => {
    let text = "Could not copy. Select the code and copy it.";
    try {
      if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(batch.code);
        text = "Code copied.";
      }
    } catch (ignored) {
      // the text above is shown instead
    }
    setCopyText(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopyText(""), 3000);
  };

  const handleSaved = (dto) => {
    setSaved(true);
    setMode("view");
    if (typeof onSaved === "function") onSaved(dto);
  };

  const trainer = people.trainers.length ? people.trainers[0] : "";
  const batchLabel = batch.name || batch.code || "this batch";

  const shownStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return people.rows;
    return people.rows.filter((r) => r.student.toLowerCase().includes(q));
  }, [people.rows, studentQuery]);

  // After every successful add or remove: ONE reload of the people and the page refreshes its list.
  const changed = (message) => {
    setNotice(message);
    setSaved(false);
    loadPeople();
    if (typeof onChanged === "function") onChanged();
  };

  const loadTrainers = useCallback(() => loadAvailableTrainers(batchId), [batchId]);
  const loadStudents = useCallback(() => loadAvailableStudents(batchId, trainer), [batchId, trainer]);

  if (mode === "edit") {
    return (
      <BatchDialog title="Edit details" onClose={onClose}>
        <EditBatchDetailsForm batch={batch} onSaved={handleSaved} onCancel={() => setMode("view")} />
      </BatchDialog>
    );
  }

  if (dialog && dialog.type === "trainer") {
    return (
      <PeoplePicker
        title="Add trainer"
        mode="one"
        confirmLabel="Add trainer"
        hint="Trainers who are already in this batch are not listed."
        loader={loadTrainers}
        onConfirm={async (emails) => {
          await addTrainer(batchId, emails[0]);
          changed("Trainer added.");
        }}
        onClose={() => setDialog(null)}
        onGoToMembers={onGoToMembers}
      />
    );
  }

  if (dialog && dialog.type === "students") {
    return (
      <PeoplePicker
        title="Add employees"
        mode="many"
        confirmLabel="Add employees"
        hint="Only employees who are not in any batch are listed."
        loader={loadStudents}
        onConfirm={async (emails) => {
          await addStudents(batchId, trainer, emails);
          changed(emails.length === 1 ? "1 employee added." : `${emails.length} employees added.`);
        }}
        onClose={() => setDialog(null)}
        onGoToMembers={onGoToMembers}
      />
    );
  }

  if (dialog && dialog.type === "removeStudent") {
    return (
      <ConfirmRemove
        title="Remove this employee from the batch?"
        text={`${dialog.student} will be taken out of ${batchLabel}. They stay a member of your organization and keep their seat. You can add them again later.`}
        onConfirm={async () => {
          await removeStudent(batchId, dialog.trainer, dialog.student);
          changed("Employee removed.");
        }}
        onClose={() => setDialog(null)}
      />
    );
  }

  if (dialog && dialog.type === "removeTrainer") {
    const n = dialog.count;
    const text =
      n > 0
        ? `${dialog.trainer} will be taken out of ${batchLabel}. The ${n} ${n === 1 ? "employee" : "employees"} added under this trainer will be taken out of the batch too. Everyone stays a member of your organization and keeps their seat. You can add them again later.`
        : `${dialog.trainer} will be taken out of ${batchLabel}. They stay a member of your organization and keep their seat. You can add them again later.`;
    return (
      <ConfirmRemove
        title="Remove this trainer from the batch?"
        text={text}
        onConfirm={async () => {
          await removeTrainerFromThisBatch(batchId, dialog.trainer);
          changed(n > 0 ? `Trainer removed. ${n} ${n === 1 ? "employee was" : "employees were"} taken out too.` : "Trainer removed.");
        }}
        onClose={() => setDialog(null)}
      />
    );
  }

  const count = people.students.length;
  const full = batch.capacity !== null && count >= batch.capacity;
  const busyPeople = people.loading;

  return (
    <BatchDialog title={batch.name || batch.code || "Batch"} onClose={onClose}>
      {saved ? (
        <p className={styles.okBox} role="status">
          Details saved.
        </p>
      ) : null}

      <div className={styles.codeLine}>
        <span className={styles.codeValue}>{batch.code || "No code"}</span>
        {batch.code ? (
          <button type="button" className={`${styles.btnLink} ${styles.btnSmall}`} onClick={copyCode}>
            Copy code
          </button>
        ) : null}
        <StatusChip status={batch.status} />
        {needsDetails(batch) ? <span className={styles.badge}>Needs details</span> : null}
      </div>
      <p className={styles.copyStatus} role="status" aria-live="polite">
        {copyText}
      </p>

      <dl className={styles.detailGrid}>
        <Row label="Name">{batch.name || <span className={styles.muted}>No name</span>}</Row>
        <Row label="Course">{batch.course || <span className={styles.muted}>Not linked</span>}</Row>
        <Row label="Start date">
          {batch.start ? formatDate(batch.start) : <span className={styles.muted}>Not set</span>}
        </Row>
        <Row label="End date">{batch.end ? formatDate(batch.end) : <span className={styles.muted}>Not set</span>}</Row>
        <Row label="Mode">{MODE_LABELS[batch.mode] || <span className={styles.muted}>Not set</span>}</Row>
        <Row label="Capacity">
          {batch.capacity !== null ? batch.capacity : <span className={styles.muted}>Not set</span>}
        </Row>
        <Row label="Description">
          {batch.description.trim() ? batch.description : <span className={styles.muted}>No description</span>}
        </Row>
        {batch.branchId ? <Row label="Branch ID">{batch.branchId}</Row> : null}
        {batch.departmentId ? <Row label="Department ID">{batch.departmentId}</Row> : null}
        {batch.templateId ? <Row label="Template ID">{batch.templateId}</Row> : null}
        {formatDateTime(batch.updatedAt) ? <Row label="Last updated">{formatDateTime(batch.updatedAt)}</Row> : null}
      </dl>

      <section className={styles.peopleSection} aria-labelledby="batch-people-title">
        <h3 id="batch-people-title" className={styles.peopleTitle}>
          People in this batch
        </h3>
        <p className={styles.helpLine}>Add the trainer first. Then add the employees.</p>

        {notice ? (
          <p className={styles.okBox} role="status">
            {notice}
          </p>
        ) : null}

        {!people.loaded && people.loading ? (
          <p className={styles.mutedLine} role="status" aria-busy="true">
            Loading people...
          </p>
        ) : null}

        {people.failed ? (
          <div className={styles.errBox} role="alert">
            <p className={styles.errText}>
              People could not be loaded. {people.message}
            </p>
            <button type="button" className={styles.btnLink} onClick={loadPeople}>
              Retry
            </button>
          </div>
        ) : null}

        {people.loaded ? (
          <>
            <div className={styles.peopleCard}>
              <h4 className={styles.peopleCardTitle}>Trainer</h4>
              {people.trainers.length === 0 ? (
                <>
                  <p className={styles.mutedLine}>No trainer yet. Add the trainer first.</p>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => setDialog({ type: "trainer" })}
                    disabled={busyPeople}
                  >
                    Add trainer
                  </button>
                </>
              ) : (
                <ul className={styles.personList}>
                  {people.trainers.map((t) => (
                    <li key={t} className={styles.personRow}>
                      <span className={styles.personText}>
                        <span className={styles.personEmail}>{t}</span>
                      </span>
                      <button
                        type="button"
                        className={styles.btnText}
                        aria-label={`Remove trainer ${t}`}
                        disabled={busyPeople}
                        onClick={() =>
                          setDialog({
                            type: "removeTrainer",
                            trainer: t,
                            count: people.rows.filter((r) => r.trainer === t).length,
                          })
                        }
                      >
                        Remove trainer
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {people.trainers.length > 1 ? (
                <p className={styles.hint}>
                  This batch has more than one trainer. New employees are added under {trainer}.
                </p>
              ) : null}
            </div>

            <div className={styles.peopleCard}>
              <h4 className={styles.peopleCardTitle}>
                {batch.capacity !== null ? `Employees (${count} of ${batch.capacity})` : `Employees (${count})`}
              </h4>
              {count > MANY_STUDENTS ? (
                <input
                  type="search"
                  className={styles.input}
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Search employees"
                  aria-label="Search employees in this batch"
                  autoComplete="off"
                />
              ) : null}
              {count === 0 ? (
                <p className={styles.mutedLine}>No employees yet.</p>
              ) : shownStudents.length === 0 ? (
                <p className={styles.mutedLine}>Nobody matches your search.</p>
              ) : (
                <ul className={`${styles.personList} ${styles.personScroll}`}>
                  {shownStudents.map((r) => (
                    <li key={r.student} className={styles.personRow}>
                      <span className={styles.personText}>
                        <span className={styles.personEmail}>{r.student}</span>
                      </span>
                      <button
                        type="button"
                        className={styles.btnText}
                        aria-label={`Remove ${r.student}`}
                        disabled={busyPeople}
                        onClick={() => setDialog({ type: "removeStudent", student: r.student, trainer: r.trainer })}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => setDialog({ type: "students" })}
                disabled={!trainer || full || busyPeople}
              >
                Add employees
              </button>
              {!trainer ? <p className={styles.hint}>Add a trainer first.</p> : null}
              {trainer && full ? <p className={styles.hint}>This batch is full.</p> : null}
            </div>

            <p className={styles.hint}>
              People you remove stay members of your organization. You can add them to a batch again.
            </p>
          </>
        ) : null}
      </section>

      <ManagedBy groupId={batchId} />

      <TasksSection batchId={batchId} role="ADMIN" />

      <div className={styles.dialogActions}>
        <button type="button" className={styles.btnGhost} onClick={onClose}>
          Close
        </button>
        <button type="button" className={styles.btnGhost} onClick={onGoToMembers}>
          Add new members
        </button>
        <button type="button" className={styles.btnPrimary} onClick={() => setMode("edit")}>
          Edit details
        </button>
      </div>
    </BatchDialog>
  );
}
