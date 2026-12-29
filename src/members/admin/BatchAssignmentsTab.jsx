"use client";

// Batch assignments tab: status filter, paged table (20 per page), Retry (with a confirm step) on
// TIMED_OUT, FAILED and REJECTED rows. Emails are shown in the table only; nothing is logged.
import { useCallback, useEffect, useRef, useState } from "react";
import { listBatchAssignments, retryBatchAssignment } from "@/members/membersApi";
import ConfirmDialog, { Pager, RoleChip, describeError } from "./ConfirmDialog";
import styles from "./members.module.css";

const PAGE_SIZE = 20;
const FILTERS = [
  { value: "", label: "All" },
  { value: "REQUESTED", label: "Requested" },
  { value: "PENDING", label: "Pending" },
  { value: "SUCCEEDED", label: "Succeeded" },
  { value: "REJECTED", label: "Rejected" },
  { value: "FAILED", label: "Failed" },
  { value: "TIMED_OUT", label: "Timed out" },
];

const RETRYABLE = ["TIMED_OUT", "FAILED", "REJECTED"];
const CANNOT_RETRY_MESSAGE = "This assignment cannot be retried";
const NOT_FOUND_MESSAGE = "This assignment was not found";

const SOURCE_LABELS = {
  INVITE_LINK: "Invite link",
  INVITATION: "Invitation",
  ADD_MEMBER: "Added by an admin",
  CSV: "CSV import",
};

const STATUS_TONE = {
  REQUESTED: ["Requested", "chipWarn"],
  PENDING: ["Pending", "chipWarn"],
  SUCCEEDED: ["Succeeded", "chipOk"],
  REJECTED: ["Rejected", "chipBad"],
  FAILED: ["Failed", "chipBad"],
  TIMED_OUT: ["Timed out", "chipBad"],
};

const CODE_TEXT = {
  OK: "Added to the batch",
  ALREADY_ASSIGNED: "Already in the batch",
  BATCH_NOT_FOUND: "The batch was not found",
  BATCH_AMBIGUOUS: "Two batches share this code",
  BATCH_NOT_ALLOWED: "This batch cannot be used for this person",
  BATCH_INACTIVE: "The batch is not active",
  BATCH_ENDED: "The batch has ended",
  BATCH_FULL: "The batch is full",
  USER_NOT_FOUND: "The person's account was not found",
  TRAINER_NOT_FOUND: "The trainer was not found",
  WAITING_FOR_TRAINER: "Waiting until the batch has a trainer",
  UNKNOWN_COMMAND: "The request was not understood",
  INTERNAL_ERROR: "Something went wrong on our side",
};

const STATUS_TEXT = {
  REQUESTED: "The request was sent",
  PENDING: "Waiting for the result",
  SUCCEEDED: "Added to the batch",
  TIMED_OUT: "No answer arrived in time",
};

function upper(v) {
  return String(v == null ? "" : v).trim().toUpperCase();
}

function readable(code) {
  const t = String(code == null ? "" : code).trim().slice(0, 40);
  if (!t) return "";
  const w = t.toLowerCase().replace(/[_\s]+/g, " ");
  return w.charAt(0).toUpperCase() + w.slice(1);
}

// Plain-English line from the result code (and the message when the code is not known).
export function resultText(row) {
  const code = upper(row.code);
  if (code && CODE_TEXT[code]) return CODE_TEXT[code];
  const msg = typeof row.message === "string" ? row.message.trim().slice(0, 120) : "";
  if (code) return msg ? `${readable(code)}: ${msg}` : readable(code);
  if (msg) return msg;
  return STATUS_TEXT[upper(row.status)] || "—";
}

function sourceText(source) {
  const k = upper(source);
  if (SOURCE_LABELS[k]) return SOURCE_LABELS[k];
  return readable(source) || "—";
}

function formatUpdated(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function BatchStatusChip({ status }) {
  const key = upper(status);
  const known = STATUS_TONE[key];
  const label = known ? known[0] : readable(status) || "—";
  return <span className={`${styles.chip} ${known ? styles[known[1]] : ""}`}>{label}</span>;
}

function readPage(data) {
  const items = Array.isArray(data) ? data : data && Array.isArray(data.content) ? data.content : [];
  const clean = items.filter((x) => x && typeof x === "object" && x.id !== undefined && x.id !== null);
  const totalPages = data && Number.isFinite(Number(data.totalPages)) ? Number(data.totalPages) : 1;
  const totalElements =
    data && Number.isFinite(Number(data.totalElements)) ? Number(data.totalElements) : clean.length;
  return { items: clean, totalPages, totalElements };
}

// The two texts of the retry call are shown as they are; other errors use the shared mapper.
function retryErrorText(err) {
  const res = err && err.response;
  if (res && res.status === 409) return CANNOT_RETRY_MESSAGE;
  if (res && res.status === 404) return NOT_FOUND_MESSAGE;
  return describeError(err, "list").message;
}

export default function BatchAssignmentsTab({ onChanged }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [load, setLoad] = useState({ status: "loading", items: [], totalPages: 1, totalElements: 0, message: "" });
  const [notice, setNotice] = useState("");
  const [retrying, setRetrying] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const reqId = useRef(0);
  const busyRef = useRef(false);
  const mounted = useRef(true);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((s) => ({ ...s, status: "loading", message: "" }));
    listBatchAssignments({ status: status || undefined, page, size: PAGE_SIZE })
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        const p = readPage(data);
        if (p.items.length === 0 && page > 0 && page >= p.totalPages) {
          setPage(Math.max(0, p.totalPages - 1));
          return;
        }
        setLoad({ status: "ready", ...p, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setLoad({ status: "error", items: [], totalPages: 1, totalElements: 0, message: describeError(err, "list").message });
      });
  }, [status, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      reqId.current += 1;
    };
  }, []);

  async function confirmRetry() {
    if (!retrying || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setDialogError("");
    try {
      await retryBatchAssignment(retrying.id);
      if (!mounted.current) return;
      setRetrying(null);
      setNotice("The assignment was sent again. The new result will show here.");
      fetchList();
      if (onChanged) onChanged();
    } catch (err) {
      if (!mounted.current) return;
      setDialogError(retryErrorText(err));
      const code = err && err.response ? err.response.status : 0;
      if (code === 409 || code === 404) fetchList(); // the row changed or is gone: show the current list
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function closeDialog() {
    if (busyRef.current) return;
    setRetrying(null);
    setDialogError("");
  }

  return (
    <div>
      {notice ? (
        <div className={styles.notice} role="status">
          <p className={styles.noticeText}>{notice}</p>
          <button type="button" className={styles.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      ) : null}

      <div className={styles.toolbar}>
        <div className={styles.statusFilter} role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={status === f.value}
              className={`${styles.filterBtn} ${status === f.value ? styles.filterBtnActive : ""}`}
              onClick={() => {
                if (status === f.value) return;
                setStatus(f.value);
                setPage(0);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <p className={styles.help} style={{ margin: "0 0 14px" }}>
        An employee waits in the batch until a trainer is assigned.
      </p>

      {load.status === "loading" ? (
        <div className={styles.card} aria-busy="true" aria-label="Loading batch assignments">
          <div className={styles.skel} />
          <div className={styles.skel} />
          <div className={`${styles.skel} ${styles.skelShort}`} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{load.message}</p>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`} onClick={fetchList}>
            Retry
          </button>
        </div>
      ) : null}

      {load.status === "ready" && load.items.length === 0 ? (
        <div className={styles.empty}>No batch assignments yet</div>
      ) : null}

      {load.status === "ready" && load.items.length > 0 ? (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Batch</th>
                  <th scope="col">Source</th>
                  <th scope="col">Status</th>
                  <th scope="col">Result</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {load.items.map((row) => (
                  <tr key={String(row.id)}>
                    <td data-label="Email">{typeof row.email === "string" && row.email ? row.email : "—"}</td>
                    <td data-label="Role">
                      <RoleChip role={row.role} />
                    </td>
                    <td data-label="Batch">{typeof row.batchRef === "string" && row.batchRef ? row.batchRef : "—"}</td>
                    <td data-label="Source">{sourceText(row.source)}</td>
                    <td data-label="Status">
                      <BatchStatusChip status={row.status} />
                    </td>
                    <td data-label="Result">{resultText(row)}</td>
                    <td data-label="Updated">{formatUpdated(row.updatedAt || row.createdAt)}</td>
                    <td data-label="Actions" className={styles.cellActions}>
                      {RETRYABLE.indexOf(upper(row.status)) !== -1 ? (
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
                          onClick={() => {
                            setNotice("");
                            setDialogError("");
                            setRetrying(row);
                          }}
                        >
                          Retry
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager
            page={page}
            totalPages={load.totalPages}
            totalElements={load.totalElements}
            disabled={false}
            onPage={(p) => setPage(Math.max(0, p))}
          />
        </>
      ) : null}

      {retrying ? (
        <ConfirmDialog
          title="Try this batch assignment again?"
          text="The request to add this person to the batch will be sent again. The old row stays in the list."
          confirmLabel="Retry"
          cancelLabel="Cancel"
          busy={busy}
          error={dialogError}
          onConfirm={confirmRetry}
          onCancel={closeDialog}
        />
      ) : null}
    </div>
  );
}
