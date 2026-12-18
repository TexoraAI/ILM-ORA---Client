"use client";

// Create a batch from one template (POST /batch/admin/batches/from-template). Only a start date is required
// (today or later); the batch name is optional. No branch and no trainer are sent: the server puts the batch
// under the caller's Main branch. Server refusals (inactive template, plan limit, feature flag) are shown as
// they are inside the dialog. A second click while sending is ignored.
import { useEffect, useId, useRef, useState } from "react";
import { Check } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getServerMessage } from "@/staff/leads/leadsApi";
import RequiredSkillsField from "@/batches/skills/RequiredSkillsField";
import { createBatchFromTemplate } from "./templatesApi";
import shared from "@/staff/leads/leads.module.css";
import styles from "./templates.module.css";

// Local calendar date as yyyy-MM-dd (what <input type="date"> uses).
function todayText() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function plainWords(value) {
  const t = String(value || "").replace(/_/g, " ").toLowerCase().trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

export default function CreateBatchDialog({ template, onClose }) {
  const uid = useId();
  const [today] = useState(todayText);
  const [startDate, setStartDate] = useState("");
  const [batchName, setBatchName] = useState("");
  const [skillKeys, setSkillKeys] = useState([]);
  const [fieldError, setFieldError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [created, setCreated] = useState(null);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const templateName = typeof template.name === "string" ? template.name : "";
  const dirty = !created && (startDate !== "" || batchName !== "" || skillKeys.length > 0);

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || created) return;
    setMessage("");
    if (!startDate) {
      setFieldError("Pick a start date");
      return;
    }
    if (!isRealDate(startDate)) {
      setFieldError("The start date is not valid");
      return;
    }
    if (startDate < today) {
      setFieldError("The start date cannot be in the past");
      return;
    }
    setFieldError("");

    const body = { templateId: template.id, startDate };
    const name = batchName.trim();
    if (name) body.batchName = name;
    if (skillKeys.length) body.groupSkills = skillKeys;

    sendingRef.current = true;
    setSending(true);
    try {
      const batch = await createBatchFromTemplate(body);
      if (!mountedRef.current) return;
      setCreated(batch && typeof batch === "object" ? batch : {});
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const startId = `${uid}-start`;
  const nameId = `${uid}-name`;

  if (created) {
    const code = typeof created.batchCode === "string" ? created.batchCode : "";
    const status = plainWords(created.status);
    return (
      <DialogShell
        title="Create batch"
        onClose={onClose}
        footer={
          <button type="button" className={shared.btnPrimary} onClick={onClose}>
            Close
          </button>
        }
      >
        <p className={styles.successLine} role="status">
          <Check size={16} aria-hidden="true" />
          <span>
            Batch created{code ? <> with code <strong>{code}</strong></> : null}
            {status ? <>. Status: {status}</> : null}.
          </span>
        </p>
      </DialogShell>
    );
  }

  return (
    <DialogShell
      title="Create batch"
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending}>
            {sending ? "Creating…" : "Create batch"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          <span>{message}</span>
        </div>
      ) : null}

      <div className={styles.formStack}>
        <p className={styles.dialogLead}>
          From template: <strong className={styles.plainText}>{templateName || "Unnamed template"}</strong>
        </p>

        <div className={shared.field}>
          <label htmlFor={startId} className={shared.label}>
            Start date <span className={shared.req}>*</span>
          </label>
          <input
            id={startId}
            type="date"
            className={`${shared.input} ${fieldError ? shared.inputError : ""}`}
            value={startDate}
            min={today}
            onChange={(e) => {
              setStartDate(e.target.value);
              setFieldError("");
            }}
            disabled={sending}
            aria-invalid={fieldError ? "true" : undefined}
            aria-describedby={fieldError ? `${startId}-err` : undefined}
          />
          {fieldError ? (
            <p id={`${startId}-err`} className={shared.fieldError}>
              {fieldError}
            </p>
          ) : null}
        </div>

        <div className={shared.field}>
          <label htmlFor={nameId} className={shared.label}>
            Batch name <span className={styles.optional}>(optional)</span>
          </label>
          <input
            id={nameId}
            type="text"
            className={shared.input}
            value={batchName}
            onChange={(e) => setBatchName(e.target.value)}
            placeholder={`${templateName || "Template name"} ${startDate || "start date"}`}
            disabled={sending}
            autoComplete="off"
          />
        </div>

        <div className={shared.field}>
          <label htmlFor={`${uid}-skills`} className={shared.label}>
            Required skills <span className={styles.optional}>(optional)</span>
          </label>
          <RequiredSkillsField id={`${uid}-skills`} value={skillKeys} onChange={setSkillKeys} disabled={sending} />
          <p className={styles.hint}>Leave empty to copy the template's skills.</p>
        </div>

        <p className={styles.hint}>The batch is created under your Main branch unless you choose another.</p>
      </div>
    </DialogShell>
  );
}
