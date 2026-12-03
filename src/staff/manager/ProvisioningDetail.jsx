"use client";

// One provisioning job (read from GET /auth/sales/provisioning/{id}) shown in a dialog: status, steps and the problem.
// The only action the backend offers is POST .../retry (FAILED or NEEDS_REVIEW jobs only). It has one labeled button,
// "Retry setup", behind a confirm step. The confirm step may pick another admin contact of the same lead (optional
// adminContactId), which is the usual way out of "Admin email already has an account".
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getApiErrorMessage } from "@/services/apiClient";
import { getLead, getServerMessage } from "@/staff/leads/leadsApi";
import { formatWhen } from "@/staff/work/workConstants";
import { getProvisioningJob, retryProvisioning } from "./managerApi";
import shared from "@/staff/leads/leads.module.css";
import styles from "./manager.module.css";

export const JOB_STATUS = {
  PENDING: { label: "Waiting", tone: "gray" },
  RUNNING: { label: "Running", tone: "blue" },
  DONE: { label: "Done", tone: "green" },
  FAILED: { label: "Failed", tone: "red" },
  NEEDS_REVIEW: { label: "Needs review", tone: "amber" },
};
const STEP_STATUS = {
  PENDING: { label: "Waiting", tone: "gray" },
  DONE: { label: "Done", tone: "green" },
  FAILED: { label: "Failed", tone: "red" },
  SKIPPED: { label: "Skipped", tone: "gray" },
};
const STEP_LABELS = {
  PREPARE: "Prepare",
  ORG_AND_ADMIN: "Create organization and admin",
  VERIFY: "Verify",
  FINISH: "Finish",
};
const KIND_LABELS = { PAID: "Paid", TRIAL: "Trial" };
const ADMIN_HAS_ACCOUNT = "Admin email already has an account"; // ProvisioningService.ADMIN_HAS_ACCOUNT

export function jobBadge(map, value) {
  const entry = map[value] || { label: value ? String(value).replace(/_/g, " ").toLowerCase() : "-", tone: "gray" };
  return <span className={`${styles.badge} ${styles[`tone_${entry.tone}`] || ""}`}>{entry.label}</span>;
}

export function kindLabel(kind) {
  return KIND_LABELS[kind] || (kind ? String(kind) : "-");
}

export default function ProvisioningDetail({ jobId, canOpenLead, onClose, onChanged }) {
  const uid = useId();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    const id = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const raw = await getProvisioningJob(jobId);
      if (id !== requestRef.current) return;
      if (!raw || typeof raw !== "object") throw new Error("Unexpected provisioning response");
      setJob(raw);
    } catch (err) {
      if (id !== requestRef.current) return;
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, [load]);

  // ----- retry -----
  const [confirming, setConfirming] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [contactsState, setContactsState] = useState("idle"); // idle | loading | ready | failed
  const [contactId, setContactId] = useState("");
  const [retryBusy, setRetryBusy] = useState(false);
  const [retryError, setRetryError] = useState("");
  const [retried, setRetried] = useState(false);
  const retryRef = useRef(false);

  const canRetry = job && (job.status === "FAILED" || job.status === "NEEDS_REVIEW");

  const startConfirm = async () => {
    setConfirming(true);
    setRetryError("");
    setContactId("");
    if (!job?.leadId) return;
    setContactsState("loading");
    try {
      const lead = await getLead(job.leadId);
      if (!mountedRef.current) return;
      const list = Array.isArray(lead?.contacts) ? lead.contacts.filter((c) => c && c.id && c.email) : [];
      setContacts(list);
      setContactsState("ready");
    } catch (_) {
      if (mountedRef.current) setContactsState("failed");
    }
  };

  const doRetry = async () => {
    if (retryRef.current) return;
    retryRef.current = true;
    setRetryBusy(true);
    setRetryError("");
    try {
      const updated = await retryProvisioning(job.jobId, contactId ? { adminContactId: contactId } : {});
      if (!mountedRef.current) return;
      if (updated && typeof updated === "object") setJob(updated);
      setConfirming(false);
      setRetried(true);
      onChanged();
    } catch (err) {
      if (!mountedRef.current) return;
      setRetryError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      retryRef.current = false;
      if (mountedRef.current) setRetryBusy(false);
    }
  };

  const steps = Array.isArray(job?.steps) ? job.steps : [];
  const problemText = job?.lastError || steps.find((s) => s.status === "FAILED" && s.error)?.error || "";
  const needsReview = job?.status === "NEEDS_REVIEW";
  const showProblem = job && (needsReview || job.status === "FAILED" || (problemText && job.status !== "DONE"));

  return (
    <DialogShell
      title="Provisioning job"
      wide
      onClose={onClose}
      busy={retryBusy}
      footer={
        <>
          {confirming ? (
            <>
              <button type="button" className={shared.btnGhost} onClick={() => setConfirming(false)} disabled={retryBusy}>
                Back
              </button>
              <button type="button" className={shared.btnPrimary} onClick={doRetry} disabled={retryBusy || contactsState === "loading"}>
                {retryBusy ? "Retrying…" : "Yes, retry setup"}
              </button>
            </>
          ) : (
            <>
              <button type="button" className={shared.btnGhost} onClick={onClose}>
                Close
              </button>
              {canRetry ? (
                <button type="button" className={shared.btnPrimary} onClick={startConfirm}>
                  Retry setup
                </button>
              ) : null}
            </>
          )}
        </>
      }
    >
      {error ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={load}>
            Retry loading
          </button>
        </div>
      ) : !job ? (
        <div className={styles.skelWrap} aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={styles.skelRow}>
              <div className={styles.skelLine} style={{ width: "40%" }} />
              <div className={styles.skelLine} style={{ width: "20%" }} />
            </div>
          ))}
        </div>
      ) : (
        <div className={loading ? styles.refreshing : ""}>
          {retried ? (
            <div className={styles.notice} role="status" style={{ marginBottom: 14 }}>
              <span className={styles.noticeText}>Retry started. The job is queued and runs again within a minute.</span>
            </div>
          ) : null}

          {showProblem ? (
            <div className={styles.problemBox} role="alert">
              <p className={styles.problemTitle}>{needsReview ? "This job needs a person to look at it" : "This job failed"}</p>
              {problemText ? <p>{problemText}</p> : <p>No error text was saved.</p>}
              {needsReview ? <p>It does not retry on its own.</p> : null}
              {problemText === ADMIN_HAS_ACCOUNT ? (
                <p>
                  The email chosen for the new organization admin already has an account. Use Retry setup and pick another
                  contact of this lead, or ask the customer for a different admin email.
                </p>
              ) : null}
            </div>
          ) : null}

          <dl className={styles.detailGrid}>
            <dt>Status</dt>
            <dd>{jobBadge(JOB_STATUS, job.status)}</dd>
            <dt>Company</dt>
            <dd>
              {job.leadId && canOpenLead ? (
                <Link href={`/staff/leads/${encodeURIComponent(String(job.leadId))}`} className={styles.rowLink}>
                  {job.companyName || "Open lead"}
                </Link>
              ) : (
                job.companyName || "-"
              )}
            </dd>
            <dt>Type</dt>
            <dd>{kindLabel(job.kind)}</dd>
            <dt>Plan</dt>
            <dd>{job.planCode || "-"}</dd>
            <dt>Seats</dt>
            <dd>{job.seats ?? "-"}</dd>
            <dt>Attempts</dt>
            <dd>{job.attempts ?? 0}</dd>
            <dt>Created</dt>
            <dd>{formatWhen(job.createdAt)}</dd>
            <dt>Finished</dt>
            <dd>{job.finishedAt ? formatWhen(job.finishedAt) : "-"}</dd>
            {job.organizationId ? (
              <>
                <dt>Organization</dt>
                <dd className={styles.mono}>{job.organizationId}</dd>
              </>
            ) : null}
            <dt>Job id</dt>
            <dd className={styles.mono}>{job.jobId}</dd>
          </dl>

          <h3 className={styles.sectionTitle}>Steps</h3>
          {steps.length === 0 ? (
            <p className={styles.muted}>No steps have run yet.</p>
          ) : (
            <ul className={styles.stepList}>
              {steps.map((s) => (
                <li key={s.step} className={styles.stepItem}>
                  <div className={styles.stepHead}>
                    <span className={styles.stepName}>{STEP_LABELS[s.step] || s.step}</span>
                    {jobBadge(STEP_STATUS, s.status)}
                  </div>
                  {s.error ? <p className={styles.stepError}>{s.error}</p> : null}
                  <span className={styles.cellSub}>Updated {formatWhen(s.updatedAt)}</span>
                </li>
              ))}
            </ul>
          )}

          {confirming ? (
            <div className={styles.confirmBox} style={{ marginTop: 16 }}>
              <p className={styles.sectionTitle} style={{ margin: 0 }}>
                Retry this setup?
              </p>
              <p className={styles.muted} style={{ color: "#374151" }}>
                The attempt counter resets and the job goes back to the queue. Steps that already finished are safe to run again.
              </p>
              {retryError ? (
                <div className={styles.dialogErr} role="alert" style={{ marginBottom: 0 }}>
                  {retryError}
                </div>
              ) : null}
              <div className={styles.field}>
                <label htmlFor={`${uid}-contact`} className={styles.label}>
                  Admin contact (optional)
                </label>
                <select
                  id={`${uid}-contact`}
                  className={`${styles.select} ${styles.fieldSelect}`}
                  value={contactId}
                  onChange={(e) => setContactId(e.target.value)}
                  disabled={contactsState === "loading" || retryBusy}
                >
                  <option value="">Keep the current admin contact</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName ? `${c.fullName} (${c.email})` : c.email}
                    </option>
                  ))}
                </select>
                {contactsState === "loading" ? <p className={styles.hint}>Loading the contacts of this lead…</p> : null}
                {contactsState === "failed" ? <p className={styles.hint}>The contacts of this lead could not be loaded. You can still retry with the current admin contact.</p> : null}
                {contactsState === "ready" && contacts.length === 0 ? <p className={styles.hint}>This lead has no other contact with an email.</p> : null}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </DialogShell>
  );
}
