"use client";

// One trainer application: applicant, skills, experience, links, history, and (for reviewers who may
// edit) the decision panel. Every text is shown as plain text with line breaks kept, never as HTML.
// External links are real links only when they start with http:// or https://.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ExternalLink } from "lucide-react";
import { useParams } from "@/lib/routerCompat";
import { useStaff } from "@/staff/StaffContext";
import { DialogShell } from "@/staff/leads/StageDialog";
import { isStaleConflict, isConflictError, getServerMessage } from "@/staff/leads/leadsApi";
import { getApiErrorMessage } from "@/services/apiClient";
import { getApplicationDetail, decide, statusLabel, statusTone, formatDate } from "./trainerReviewApi";
import AssignBatchPanel from "./AssignBatchPanel";
import styles from "./trainers.module.css";

const NOTE_MAX = 1000;

// decision -> wording. needsNote: the note is required.
const DECISIONS = {
  APPROVE: {
    button: "Approve",
    title: "Approve this application?",
    question: "The trainer will see that they are approved.",
    done: "Application approved.",
    needsNote: false,
    tone: "primary",
  },
  REQUEST_CHANGES: {
    button: "Request changes",
    title: "Request changes?",
    question: "The trainer can edit and submit again. They will see your note.",
    done: "Changes requested.",
    needsNote: true,
    tone: "ghost",
  },
  REJECT: {
    button: "Reject",
    title: "Reject this application?",
    question: "The trainer will see that the application was not approved. They will see your note.",
    done: "Application rejected.",
    needsNote: true,
    tone: "danger",
  },
  REOPEN: {
    button: "Reopen",
    title: "Reopen this application?",
    question: "The trainer can edit and submit again. They will see your note.",
    done: "Application reopened.",
    needsNote: true,
    tone: "primary",
  },
};

const ACTION_WORDS = {
  SUBMITTED: "Submitted",
  RESUBMITTED: "Submitted again",
  APPROVED: "Approved",
  APPROVE: "Approved",
  REJECTED: "Rejected",
  REJECT: "Rejected",
  CHANGES_REQUESTED: "Changes requested",
  REQUEST_CHANGES: "Changes requested",
  REOPENED: "Reopened",
  REOPEN: "Reopened",
  CREATED: "Started",
  ACKNOWLEDGED: "Approval seen by trainer",
  BATCH_ASSIGNED: "Batch assigned",
  BATCH_REMOVED: "Batch removed",
};

function actionText(action) {
  if (ACTION_WORDS[action]) return ACTION_WORDS[action];
  const t = String(action || "").replace(/_/g, " ").toLowerCase().trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Update";
}

// Newest first. Entries without a readable date keep their order and go last.
function sortBatches(list) {
  const time = (b) => {
    const t = b && b.assignedAt ? new Date(b.assignedAt).getTime() : NaN;
    return Number.isNaN(t) ? null : t;
  };
  return list
    .filter((b) => b && typeof b === "object")
    .map((b, i) => ({ b, i, t: time(b) }))
    .sort((x, y) => {
      if (x.t === null && y.t === null) return x.i - y.i;
      if (x.t === null) return 1;
      if (y.t === null) return -1;
      return y.t - x.t || x.i - y.i;
    })
    .map((x) => x.b);
}

function organizationText(value) {
  if (value === null || value === undefined) return "Platform";
  const text = String(value).trim();
  return text ? text : "Platform";
}

function isHttpUrl(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

function LinkRow({ label, value }) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return null;
  const safe = isHttpUrl(text);
  return (
    <div className={styles.infoRow}>
      <dt className={styles.infoLabel}>{label}</dt>
      <dd className={styles.infoValue}>
        {safe ? (
          <>
            <a href={text} target="_blank" rel="noopener noreferrer nofollow" className={styles.extLink}>
              {text}
            </a>
            <span className={styles.extNote}>
              <ExternalLink size={12} aria-hidden="true" /> opens an external site
            </span>
          </>
        ) : (
          <span className={styles.plain}>{text}</span>
        )}
      </dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className={styles.skelWrap} aria-hidden="true">
      <div className={styles.skelRow}>
        <div className={styles.skelLine} style={{ width: "30%" }} />
        <div className={styles.skelLine} style={{ width: "20%" }} />
      </div>
      <div className={styles.skelRow}>
        <div className={styles.skelLine} style={{ width: "60%" }} />
      </div>
      <div className={styles.skelRow}>
        <div className={styles.skelLine} style={{ width: "45%" }} />
      </div>
    </div>
  );
}

// embedded: shown inside the docked panel of the applications queue (no back link).
export default function ApplicationDetail({ id: idProp, embedded = false }) {
  const uid = useId();
  const params = useParams();
  const rawId = params && params.id;
  const id = idProp ?? (Array.isArray(rawId) ? rawId[0] : rawId);
  const { can } = useStaff();
  const canEdit = can("trainer_applications:edit");

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  // keepRecord: a reload after a decision keeps the old record on screen instead of the skeleton.
  const load = useCallback(
    async (keepRecord = false) => {
      if (!id) return;
      const seq = ++requestRef.current; // a slow old answer never overwrites a newer one
      if (!keepRecord) setLoading(true);
      setError("");
      try {
        const data = await getApplicationDetail(id);
        if (seq !== requestRef.current) return;
        if (!data || typeof data !== "object") throw new Error("Unexpected application response");
        setRecord(data);
      } catch (err) {
        if (seq !== requestRef.current) return;
        if (!keepRecord) setRecord(null);
        setError(getApiErrorMessage(err));
      } finally {
        if (seq === requestRef.current) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    load(false);
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  // ----- decision panel -----
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [pending, setPending] = useState(""); // the decision waiting in the confirm dialog
  const [sending, setSending] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const clearAnswers = () => {
    setConflict(false);
    setMessage("");
    setSuccess("");
  };

  const ask = (decision) => {
    if (sendingRef.current) return;
    const trimmed = note.trim();
    clearAnswers();
    if (DECISIONS[decision].needsNote && !trimmed) {
      setNoteError("A note is required for this action");
      return;
    }
    if (trimmed.length > NOTE_MAX) {
      setNoteError(`Note is too long (max ${NOTE_MAX} characters)`);
      return;
    }
    setNoteError("");
    setPending(decision);
  };

  const confirm = async () => {
    if (sendingRef.current || !pending || !record) return;
    const decision = pending;
    const body = { decision, version: record.version };
    const trimmed = note.trim();
    if (trimmed) body.note = trimmed;

    sendingRef.current = true;
    setSending(true);
    clearAnswers();
    try {
      await decide(record.id, body);
      if (!mountedRef.current) return;
      setPending("");
      setNote("");
      setSuccess(DECISIONS[decision].done);
      await load(true); // reload the record so status, history and version are fresh
    } catch (err) {
      if (!mountedRef.current) return;
      setPending("");
      if (isConflictError(err)) {
        setConflict(isStaleConflict(err));
        setMessage(getServerMessage(err) || getApiErrorMessage(err));
      } else {
        setMessage(getServerMessage(err) || getApiErrorMessage(err));
      }
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const reloadAfterConflict = () => {
    clearAnswers();
    load(true);
  };

  // ----- render -----
  const back = embedded ? null : (
    <Link href="/staff/trainer-applications" className={styles.backLink}>
      <ArrowLeft size={16} aria-hidden="true" />
      Back to applications
    </Link>
  );

  if (loading && !record) {
    return (
      <div className={styles.page} aria-busy="true">
        {back}
        <DetailSkeleton />
      </div>
    );
  }

  if (!record) {
    return (
      <div className={styles.page}>
        {back}
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error || "Application not found"}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load(false)}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const skills = Array.isArray(record.skills) ? record.skills : [];
  const history = Array.isArray(record.history) ? record.history : [];
  const experience = typeof record.experience === "string" ? record.experience : "";
  const reviewerNote = typeof record.reviewerNote === "string" ? record.reviewerNote.trim() : "";
  const assignedBatches = sortBatches(Array.isArray(record.assignedBatches) ? record.assignedBatches : []);
  const status = record.status;
  const actions = status === "PENDING" ? ["APPROVE", "REQUEST_CHANGES", "REJECT"] : status === "REJECTED" ? ["REOPEN"] : [];
  const pendingInfo = pending ? DECISIONS[pending] : null;

  return (
    <div className={styles.page}>
      {back}

      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{record.applicantName || "Unnamed applicant"}</h1>
          <p className={styles.subtitle}>{record.applicantEmail || ""}</p>
        </div>
        <div className={styles.headerBadges}>
          {record.grandfathered ? <span className={styles.existingTag}>Existing trainer</span> : null}
          <span className={`${styles.badge} ${styles[`tone_${statusTone(status)}`] || ""}`}>{statusLabel(status)}</span>
        </div>
      </div>

      {error ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load(true)}>
            Retry
          </button>
        </div>
      ) : null}

      {success ? (
        <div className={styles.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span>{success}</span>
        </div>
      ) : null}

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Application</h2>
        <dl className={styles.infoList}>
          <div className={styles.infoRow}>
            <dt className={styles.infoLabel}>Skills</dt>
            <dd className={styles.infoValue}>
              {skills.length === 0 ? (
                <span className={styles.muted}>None</span>
              ) : (
                <ul className={styles.chipList}>
                  {skills.map((s, i) => {
                    const code = s && typeof s === "object" ? s.code : s;
                    const name = s && typeof s === "object" ? s.name || s.code : s;
                    return (
                      <li key={`${code}-${i}`} className={styles.chip}>
                        {name}
                      </li>
                    );
                  })}
                </ul>
              )}
            </dd>
          </div>
          <div className={styles.infoRow}>
            <dt className={styles.infoLabel}>Experience</dt>
            <dd className={styles.infoValue}>
              {experience.trim() ? <p className={styles.textBlock}>{experience}</p> : <span className={styles.muted}>None</span>}
            </dd>
          </div>
          <LinkRow label="Resume" value={record.resumeUrl} />
          <LinkRow label="LinkedIn" value={record.linkedinUrl} />
          <LinkRow label="Demo" value={record.demoUrl} />
          <div className={styles.infoRow}>
            <dt className={styles.infoLabel}>Submitted</dt>
            <dd className={styles.infoValue}>{formatDate(record.submittedAt, true)}</dd>
          </div>
          {record.reviewedAt || record.reviewerName ? (
            <div className={styles.infoRow}>
              <dt className={styles.infoLabel}>Last review</dt>
              <dd className={styles.infoValue}>
                {record.reviewerName || "—"} · {formatDate(record.reviewedAt, true)}
              </dd>
            </div>
          ) : null}
          {reviewerNote ? (
            <div className={styles.infoRow}>
              <dt className={styles.infoLabel}>Reviewer note</dt>
              <dd className={styles.infoValue}>
                <p className={styles.textBlock}>{reviewerNote}</p>
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      {status === "APPROVED" ? (
        <section className={styles.card} aria-label="Assigned batches">
          <h2 className={styles.cardTitle}>Assigned batches</h2>
          {assignedBatches.length === 0 ? (
            <p className={styles.muted}>No batch assigned yet. Batches are assigned by an admin in the batch screens.</p>
          ) : (
            <ul className={styles.batchList}>
              {assignedBatches.map((b, i) => (
                <li key={`${b.batchId}-${i}`} className={styles.batchItem}>
                  <span className={styles.batchName}>Batch {String(b.batchId ?? "—")}</span>
                  <span className={styles.batchMeta}>
                    <span className={styles.plain}>{organizationText(b.organizationId)}</span> · {formatDate(b.assignedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {status === "APPROVED" ? (
        <AssignBatchPanel applicationId={record.id} canEdit={canEdit} onAssigned={() => load(true)} />
      ) : null}

      {canEdit ? (
        <section className={styles.card} aria-label="Decision">
          <h2 className={styles.cardTitle}>Decision</h2>

          {actions.length === 0 ? (
            <p className={styles.muted}>This application is {statusLabel(status).toLowerCase()}. No action is needed.</p>
          ) : (
            <>
              {conflict ? (
                <div className={styles.errorBox} role="alert">
                  <p className={styles.errorText}>{message}</p>
                  <button type="button" className={styles.btnGhost} onClick={reloadAfterConflict}>
                    Reload
                  </button>
                </div>
              ) : message ? (
                <div className={styles.errorBox} role="alert">
                  <p className={styles.errorText}>{message}</p>
                </div>
              ) : null}

              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${uid}-note`}>
                  Note{" "}
                  <span className={styles.labelHint}>
                    {status === "PENDING" ? "(required to request changes or reject, optional to approve)" : "(required)"}
                  </span>
                </label>
                <textarea
                  id={`${uid}-note`}
                  className={`${styles.input} ${styles.textarea} ${noteError ? styles.inputError : ""}`}
                  rows={4}
                  maxLength={NOTE_MAX}
                  value={note}
                  disabled={sending}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setNoteError("");
                  }}
                  aria-invalid={noteError ? "true" : undefined}
                />
                <div className={styles.counter}>
                  {note.length} / {NOTE_MAX}
                </div>
                {noteError ? (
                  <p className={styles.fieldError} role="alert">
                    {noteError}
                  </p>
                ) : null}
              </div>

              <div className={styles.buttonRow}>
                {actions.map((key) => {
                  const d = DECISIONS[key];
                  const cls =
                    d.tone === "primary" ? styles.btnPrimary : d.tone === "danger" ? styles.btnDanger : styles.btnGhost;
                  return (
                    <button key={key} type="button" className={cls} onClick={() => ask(key)} disabled={sending}>
                      {d.button}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      ) : null}

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>History</h2>
        {history.length === 0 ? (
          <p className={styles.muted}>No history yet.</p>
        ) : (
          <ol className={styles.timeline}>
            {history.map((h, i) => (
              <li key={`${i}-${h && h.at}`} className={styles.timelineItem}>
                <div className={styles.timelineHead}>
                  <span className={styles.timelineAction}>{actionText(h && h.action)}</span>
                  <span className={styles.timelineMeta}>
                    {h && h.actorName ? `${h.actorName} · ` : ""}
                    {formatDate(h && h.at, true)}
                  </span>
                </div>
                {h && typeof h.note === "string" && h.note.trim() ? <p className={styles.textBlock}>{h.note}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      {pendingInfo ? (
        <DialogShell
          title={pendingInfo.title}
          onClose={() => setPending("")}
          busy={sending}
          footer={
            <>
              <button type="button" className={styles.btnGhost} onClick={() => setPending("")} disabled={sending}>
                Cancel
              </button>
              <button
                type="button"
                className={pendingInfo.tone === "danger" ? styles.btnDanger : styles.btnPrimary}
                onClick={confirm}
                disabled={sending}
              >
                {sending ? "Saving…" : `Yes, ${pendingInfo.button.toLowerCase()}`}
              </button>
            </>
          }
        >
          <p className={styles.dialogText}>{pendingInfo.question}</p>
          {note.trim() ? <p className={`${styles.textBlock} ${styles.dialogNote}`}>{note.trim()}</p> : null}
        </DialogShell>
      ) : null}
    </div>
  );
}
