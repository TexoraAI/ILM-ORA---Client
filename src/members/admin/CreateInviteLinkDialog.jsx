"use client";

// Create invite link dialog. The joinUrl lives ONLY in this component's state: it is cleared when
// the dialog closes and is never put in a list, the address bar, storage or the console.
import { useEffect, useRef, useState } from "react";
import { createInviteLink } from "@/members/membersApi";
import { ModalShell, RoleChip, describeError, formatDate } from "./ConfirmDialog";
import styles from "./members.module.css";
import BatchSelect from "./BatchSelect";
import useBatchOptions from "./useBatchOptions";

// Batch code rules (the server checks them again).
const BATCH_CODE_PATTERN = /^[A-Za-z0-9_-]+$/;
const BATCH_SERVER_TEXTS = ["This batch was not found", "Batch reference is not valid"];

// The two batch messages of the server are shown exactly as they are (400 only).
function batchServerText(error) {
  const res = error && error.response;
  if (!res || res.status !== 400) return "";
  const d = res.data;
  const raw = d && typeof d === "object" && typeof d.message === "string" ? d.message.trim() : "";
  return BATCH_SERVER_TEXTS.indexOf(raw) !== -1 ? raw : "";
}

function parseIntStrict(text, min, max) {
  const t = String(text).trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= min && n <= max ? n : null;
}

export default function CreateInviteLinkDialog({ onClose, onCreated }) {
  const [role, setRole] = useState("STUDENT");
  const [days, setDays] = useState("7");
  const [maxUses, setMaxUses] = useState("50");
  const [label, setLabel] = useState("");
  const [batch, setBatch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { joinUrl, role, expiresAt, maxUses }
  const [copyNote, setCopyNote] = useState("");
  const batchOpts = useBatchOptions();
  const busyRef = useRef(false);
  const mounted = useRef(true);
  const boxRef = useRef(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Move focus to the new content when the view switches.
  useEffect(() => {
    const el = document.getElementById(result ? "members-link-done" : "members-link-role");
    if (el) el.focus();
  }, [result]);

  const touched = days !== "7" || maxUses !== "50" || label.trim() !== "" || batch.trim() !== "" || role !== "STUDENT";
  const outsideOk = !result && !touched && !busy;

  function close() {
    if (busyRef.current) return;
    setResult(null); // clear the link before the dialog goes away
    setCopyNote("");
    onClose();
  }

  async function submit(e) {
    e.preventDefault();
    if (busyRef.current) return;
    const d = parseIntStrict(days, 1, 30);
    const m = parseIntStrict(maxUses, 1, 1000);
    if (d === null) {
      setError("Expiry must be a whole number of days from 1 to 30.");
      return;
    }
    if (m === null) {
      setError("Maximum uses must be a whole number from 1 to 1000.");
      return;
    }
    const cleanLabel = label.trim();
    if (cleanLabel.length > 100) {
      setError("The label can have at most 100 characters.");
      return;
    }
    const cleanBatch = batch.trim();
    if (cleanBatch.length > 60) {
      setError("Batch code can have at most 60 characters.");
      return;
    }
    if (cleanBatch && !BATCH_CODE_PATTERN.test(cleanBatch)) {
      setError("Batch code can only use letters, digits, - and _");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const body = { role, expiresInDays: d, maxUses: m };
      if (cleanLabel) body.label = cleanLabel;
      if (cleanBatch) body.batchRef = cleanBatch;
      const res = await createInviteLink(body);
      if (!mounted.current) return;
      const joinUrl = res && typeof res.joinUrl === "string" ? res.joinUrl : "";
      setResult({
        joinUrl,
        role: res && res.role ? res.role : role,
        expiresAt: res ? res.expiresAt : null,
        maxUses: res && res.maxUses !== undefined && res.maxUses !== null ? res.maxUses : m,
        batch: res && typeof res.batchRef === "string" && res.batchRef ? res.batchRef : cleanBatch,
      });
      setCopyNote("");
      if (onCreated) onCreated(); // list and seats reload behind the dialog (no link goes into them)
    } catch (err) {
      if (!mounted.current) return;
      setError(batchServerText(err) || describeError(err, "link").message); // typed values stay
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  async function copy() {
    if (!result || !result.joinUrl) return;
    const box = boxRef.current;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(result.joinUrl);
        if (mounted.current) setCopyNote("Copied.");
        return;
      }
    } catch (_) {
      /* fall through to the selection fallback */
    }
    // Fallback: select the text so the person can copy it.
    let copied = false;
    if (box) {
      box.focus();
      box.select();
      try {
        copied = typeof document.execCommand === "function" && document.execCommand("copy");
      } catch (_) {
        copied = false;
      }
    }
    if (mounted.current) {
      setCopyNote(copied ? "Copied." : "The link is selected. Press Ctrl+C (or Cmd+C) to copy it.");
    }
  }

  return (
    <ModalShell
      labelledBy="members-link-title"
      wide
      onEscape={outsideOk ? close : undefined}
      onBackdrop={outsideOk ? close : undefined}
    >
      {result ? (
        <>
          <h2 id="members-link-title" className={styles.dialogTitle}>
            Invite link created
          </h2>
          {result.joinUrl ? (
            <>
              <div className={styles.linkRow}>
                <input
                  ref={boxRef}
                  type="text"
                  readOnly
                  className={styles.linkBox}
                  value={result.joinUrl}
                  aria-label="Invite link"
                  onFocus={(e) => e.target.select()}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={copy}>
                  Copy
                </button>
              </div>
              {copyNote ? (
                <p className={styles.copyNote} role="status">
                  {copyNote}
                </p>
              ) : null}
              <p className={styles.onceWarn}>This link is shown only once. Copy it now.</p>
            </>
          ) : (
            <p className={styles.inlineErr} role="alert">
              The link was created, but its address was not returned. Revoke it from the list and create a new one.
            </p>
          )}
          <div className={styles.summaryLine}>
            <RoleChip role={result.role} />
            <span>Expires {formatDate(result.expiresAt)}</span>
            <span>Up to {String(result.maxUses)} uses</span>
            {result.batch ? <span>Batch {result.batch}</span> : null}
          </div>
          <div className={styles.dialogActions}>
            <button type="button" id="members-link-done" data-autofocus className={`${styles.btn} ${styles.btnPrimary}`} onClick={close}>
              Done
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 id="members-link-title" className={styles.dialogTitle}>
            Create invite link
          </h2>
          <form onSubmit={submit} noValidate>
            {error ? (
              <p className={styles.inlineErr} role="alert">
                {error}
              </p>
            ) : null}
            <div className={styles.field}>
              <label className={styles.label} htmlFor="members-link-role">
                Role
              </label>
              <select
                id="members-link-role"
                data-autofocus
                className={`${styles.select} ${styles.selectFull}`}
                value={role}
                disabled={busy}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="STUDENT">Employee</option>
                <option value="TRAINER">Trainer</option>
              </select>
            </div>
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="members-link-days">
                  Expires after (days)
                </label>
                <input
                  id="members-link-days"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  step={1}
                  className={styles.input}
                  value={days}
                  disabled={busy}
                  onChange={(e) => setDays(e.target.value)}
                />
                <p className={styles.help}>1 to 30 days</p>
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="members-link-uses">
                  Maximum uses
                </label>
                <input
                  id="members-link-uses"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000}
                  step={1}
                  className={styles.input}
                  value={maxUses}
                  disabled={busy}
                  onChange={(e) => setMaxUses(e.target.value)}
                />
                <p className={styles.help}>1 to 1000 people</p>
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="members-link-label">
                Label (optional)
              </label>
              <input
                id="members-link-label"
                type="text"
                className={styles.input}
                value={label}
                maxLength={100}
                autoComplete="off"
                disabled={busy}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <BatchSelect
              id="members-link-batch"
              value={batch}
              onChange={setBatch}
              disabled={busy}
              options={batchOpts.options}
              loading={batchOpts.loading}
              failed={batchOpts.failed}
            />
            <div className={styles.dialogActions}>
              <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={close} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`} disabled={busy}>
                {busy ? "Creating…" : "Create link"}
              </button>
            </div>
          </form>
        </>
      )}
    </ModalShell>
  );
}
