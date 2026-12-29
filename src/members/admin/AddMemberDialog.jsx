"use client";

// Add member dialog: email, name (optional in the form), role. Can add another person.
import { useEffect, useRef, useState } from "react";
import { addMember } from "@/members/membersApi";
import { ModalShell, describeError } from "./ConfirmDialog";
import styles from "./members.module.css";
import BatchSelect from "./BatchSelect";
import useBatchOptions from "./useBatchOptions";
import SkillsField from "./SkillsField";
import useSkillCatalog from "./useSkillCatalog";
import { skillServerMessage } from "@/members/skillsApi";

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

function outcomeText(res, withBatch) {
  const outcome = res && typeof res === "object" ? String(res.outcome || "").toUpperCase() : "";
  if (outcome === "CREATED") {
    return res.emailSent === true
      ? "Account created. A set-password email was sent."
      : "Account created, but the email could not be sent. Ask the person to use Forgot password on the login page.";
  }
  if (outcome === "INVITED_EXISTING") {
    return withBatch
      ? "This person already has an account. An invitation was sent. Nothing changes until they accept. The batch is assigned after they accept."
      : "This person already has an account. An invitation was sent. Nothing changes until they accept.";
  }
  return "The request was accepted.";
}

export default function AddMemberDialog({ onClose, onAdded }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("STUDENT");
  const [batch, setBatch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(""); // outcome text, no personal data
  const batchOpts = useBatchOptions();
  const [skills, setSkills] = useState([]);
  const isTrainer = role === "TRAINER";
  const catalog = useSkillCatalog(isTrainer);
  const busyRef = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Move focus to the new content when the view switches.
  useEffect(() => {
    const el = document.getElementById(result ? "members-add-done" : "members-add-email");
    if (el) el.focus();
  }, [result]);

  const hasData = email.trim() !== "" || name.trim() !== "" || batch.trim() !== "" || (isTrainer && skills.length > 0);
  const chosenBatch = batchOpts.options.find((o) => o.code === batch.trim());
  const noTrainerNote = role === "STUDENT" && !!chosenBatch && !chosenBatch.hasTrainer;
  const canDismissByOutside = !hasData && !busy;

  async function submit(e) {
    e.preventDefault();
    if (busyRef.current) return;
    const cleanEmail = email.trim();
    const cleanName = name.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 255) {
      setError("Please enter a valid email address.");
      return;
    }
    if (cleanName.length > 150) {
      setError("The name can have at most 150 characters.");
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
    const sendSkills = isTrainer && skills.length > 0;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const body = { email: cleanEmail, role };
      if (cleanName) body.name = cleanName;
      if (cleanBatch) body.batchRef = cleanBatch;
      if (sendSkills) body.skills = skills;
      const res = await addMember(body);
      if (!mounted.current) return;
      setResult(outcomeText(res, cleanBatch !== ""));
      setEmail("");
      setName("");
      setBatch("");
      setSkills([]);
      if (onAdded) onAdded();
    } catch (err) {
      if (!mounted.current) return;
      const skillText = sendSkills ? skillServerMessage(err) : "";
      setError(batchServerText(err) || skillText || describeError(err, "add").message); // typed values stay
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function addAnother() {
    setResult("");
    setError("");
  }

  return (
    <ModalShell
      labelledBy="members-add-title"
      onEscape={canDismissByOutside ? onClose : undefined}
      onBackdrop={canDismissByOutside ? onClose : undefined}
    >
      <h2 id="members-add-title" className={styles.dialogTitle}>
        Add member
      </h2>

      {result ? (
        <>
          <p className={styles.resultOk} role="status">
            {result}
          </p>
          <div className={styles.dialogActions}>
            <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={addAnother}>
              Add another person
            </button>
            <button type="button" id="members-add-done" data-autofocus className={`${styles.btn} ${styles.btnPrimary}`} onClick={onClose}>
              Done
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          {error ? (
            <p className={styles.inlineErr} role="alert">
              {error}
            </p>
          ) : null}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="members-add-email">
              Email
            </label>
            <input
              id="members-add-email"
              data-autofocus
              type="email"
              className={styles.input}
              value={email}
              maxLength={255}
              autoComplete="off"
              disabled={busy}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="members-add-name">
              Name (optional)
            </label>
            <input
              id="members-add-name"
              type="text"
              className={styles.input}
              value={name}
              maxLength={150}
              autoComplete="off"
              disabled={busy}
              aria-describedby="members-add-name-help"
              onChange={(e) => setName(e.target.value)}
            />
            <p id="members-add-name-help" className={styles.help}>
              Required for a person who does not have an account yet
            </p>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="members-add-role">
              Role
            </label>
            <select
              id="members-add-role"
              className={`${styles.select} ${styles.selectFull}`}
              value={role}
              disabled={busy}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="STUDENT">Employee</option>
              <option value="TRAINER">Trainer</option>
            </select>
          </div>
          {isTrainer ? (
            <SkillsField
              id="members-add-skills"
              label="Skills (optional)"
              catalog={catalog}
              value={skills}
              onChange={setSkills}
              disabled={busy}
            />
          ) : null}
          <BatchSelect
            id="members-add-batch"
            value={batch}
            onChange={setBatch}
            disabled={busy}
            options={batchOpts.options}
            loading={batchOpts.loading}
            failed={batchOpts.failed}
          />
          {noTrainerNote ? (
            <p className={styles.batchNote} role="status">
              This batch has no trainer yet. The employee waits until a trainer is added.
            </p>
          ) : null}
          <div className={styles.dialogActions}>
            <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`} disabled={busy}>
              {busy ? "Adding…" : "Add member"}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
