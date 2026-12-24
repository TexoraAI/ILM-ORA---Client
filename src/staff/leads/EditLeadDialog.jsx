"use client";

// Edit lead details (PATCH). Only fields that changed are sent; a cleared field is sent as null.
// Limits are the confirmed server limits (planned plan max 30, planned seats 0 to 1000000).
import { useEffect, useId, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { updateLead, isStaleConflict, getServerMessage } from "./leadsApi";
import { PRIORITY_ORDER, priorityLabel } from "./leadConstants";
import { DialogShell } from "./StageDialog";
import shared from "./leads.module.css";
import styles from "./leadDetail.module.css";

const COUNT_MAX = 1000000;

const TEXT_FIELDS = [
  { key: "companyName", label: "Company name", max: 200, required: true, full: true },
  { key: "website", label: "Website", max: 300, inputMode: "url" },
  { key: "industry", label: "Industry", max: 100 },
  { key: "companySize", label: "Company size", max: 20 },
  { key: "country", label: "Country", max: 60 },
  { key: "currentTool", label: "Current tool", max: 150 },
  { key: "timeline", label: "Timeline", max: 30 },
  { key: "budgetRange", label: "Budget range", max: 60 },
  { key: "campaign", label: "Campaign", max: 150 },
  { key: "plannedPlan", label: "Planned plan", max: 30 },
  { key: "needSummary", label: "Need summary", max: 4000, textarea: true, full: true },
];
const NUMBER_FIELDS = [
  { key: "learnersCount", label: "Number of learners" },
  { key: "trainersCount", label: "Number of trainers" },
  { key: "plannedSeats", label: "Planned seats" },
];

// Line endings are normalised: a textarea always reports "\n", so a saved "\r\n" would look edited.
const text = (v) =>
  (typeof v === "string" ? v : v === null || v === undefined ? "" : String(v)).replace(/\r\n?/g, "\n");
const num = (v) => (v === null || v === undefined || v === "" ? "" : String(v));

// "2026-12-01T10:30:00.123" -> "2026-12-01T10:30" (value of a datetime-local input). Anything else -> "".
export function toInputDateTime(value) {
  if (typeof value !== "string") return "";
  const m = value.trim().match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  return m ? `${m[1]}T${m[2]}` : "";
}

function startValues(lead) {
  const v = {
    priority: lead.priority || "MEDIUM",
    nextFollowUpAt: toInputDateTime(lead.nextFollowUpAt),
    referrerName: text(lead.referrerName),
  };
  TEXT_FIELDS.forEach((f) => {
    v[f.key] = text(lead[f.key]);
  });
  NUMBER_FIELDS.forEach((f) => {
    v[f.key] = num(lead[f.key]);
  });
  return v;
}

function validate(values, showReferrer) {
  const errors = {};
  TEXT_FIELDS.forEach((f) => {
    const value = values[f.key].trim();
    if (f.required && !value) errors[f.key] = `${f.label} is required`;
    else if (value.length > f.max) errors[f.key] = `${f.label} is too long (max ${f.max} characters)`;
  });
  const website = values.website.trim();
  if (website && !/^https?:\/\//i.test(website) && !errors.website) {
    errors.website = "Website must start with http:// or https://";
  }
  if (showReferrer && values.referrerName.trim().length > 150) {
    errors.referrerName = "Referrer name is too long (max 150 characters)";
  }
  NUMBER_FIELDS.forEach((f) => {
    const value = values[f.key].trim();
    if (!value) return;
    if (!/^\d{1,9}$/.test(value) || Number(value) > COUNT_MAX) {
      errors[f.key] = `${f.label} must be a whole number from 0 to ${COUNT_MAX.toLocaleString("en-IN")}`;
    }
  });
  if (values.nextFollowUpAt && !toInputDateTime(values.nextFollowUpAt)) {
    errors.nextFollowUpAt = "Enter a valid date and time";
  }
  return errors;
}

// Only the fields that differ from the lead as loaded.
function buildPatch(values, original, showReferrer) {
  const patch = {};
  TEXT_FIELDS.forEach((f) => {
    const now = values[f.key].trim();
    if (now !== original[f.key].trim()) patch[f.key] = now === "" ? null : now;
  });
  if (showReferrer) {
    const now = values.referrerName.trim();
    if (now !== original.referrerName.trim()) patch.referrerName = now === "" ? null : now;
  }
  NUMBER_FIELDS.forEach((f) => {
    const now = values[f.key].trim();
    if (now !== original[f.key].trim()) patch[f.key] = now === "" ? null : Number(now);
  });
  if (values.priority !== original.priority) patch.priority = values.priority;
  if (values.nextFollowUpAt !== original.nextFollowUpAt) {
    // ISO local date-time without zone, as LocalDateTime.parse reads it on the server.
    patch.nextFollowUpAt = values.nextFollowUpAt === "" ? null : `${values.nextFollowUpAt}:00`;
  }
  return patch;
}

export default function EditLeadDialog({ lead, onClose, onDone, onReload }) {
  const uid = useId();
  const originalRef = useRef(null);
  if (originalRef.current === null) originalRef.current = startValues(lead);
  const [values, setValues] = useState(originalRef.current);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const showReferrer = lead.source === "REFERRAL";
  const dirty = Object.keys(buildPatch(values, originalRef.current, showReferrer)).length > 0;
  const fieldId = (key) => `${uid}-${key}`;

  const setValue = (key, value) => {
    setValues((c) => ({ ...c, [key]: value }));
    setErrors((c) => {
      if (!c[key]) return c;
      const next = { ...c };
      delete next[key];
      return next;
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const found = validate(values, showReferrer);
    setErrors(found);
    setMessage("");
    setConflict(false);
    if (Object.keys(found).length > 0) {
      const firstKey = Object.keys(found)[0];
      const el = document.getElementById(fieldId(firstKey));
      if (el) el.focus();
      return;
    }
    const patch = buildPatch(values, originalRef.current, showReferrer);
    if (Object.keys(patch).length === 0) {
      setMessage("Nothing was changed");
      return;
    }
    sendingRef.current = true;
    setSending(true);
    try {
      await updateLead(lead.id, patch);
      if (!mountedRef.current) return;
      onDone();
    } catch (err) {
      if (!mountedRef.current) return;
      setConflict(isStaleConflict(err));
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const errorProps = (key) => ({
    "aria-invalid": errors[key] ? "true" : undefined,
    "aria-describedby": errors[key] ? `${fieldId(key)}-error` : undefined,
  });

  const renderError = (key) =>
    errors[key] ? (
      <p id={`${fieldId(key)}-error`} className={shared.fieldError} role="alert">
        {errors[key]}
      </p>
    ) : null;

  return (
    <DialogShell
      title="Edit details"
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      wide
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button
            type="submit"
            className={shared.btnPrimary}
            disabled={sending || !dirty}
            title={!dirty ? "Change something to enable" : undefined}
          >
            {sending ? "Saving…" : "Save changes"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          <p className={styles.alertText}>{message}</p>
          {conflict ? (
            <button type="button" className={shared.btnGhost} onClick={onReload}>
              Reload
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={shared.formGrid}>
        {TEXT_FIELDS.map((f) => (
          <div key={f.key} className={`${shared.field} ${f.full ? shared.fieldFull : ""}`}>
            <label htmlFor={fieldId(f.key)} className={shared.label}>
              {f.label}
              {f.required ? <span className={shared.req}> *</span> : null}
            </label>
            {f.textarea ? (
              <textarea
                id={fieldId(f.key)}
                className={`${shared.input} ${shared.textarea} ${errors[f.key] ? shared.inputError : ""}`}
                value={values[f.key]}
                onChange={(e) => setValue(f.key, e.target.value)}
                rows={4}
                maxLength={f.max}
                {...errorProps(f.key)}
              />
            ) : (
              <input
                id={fieldId(f.key)}
                type="text"
                inputMode={f.inputMode}
                className={`${shared.input} ${errors[f.key] ? shared.inputError : ""}`}
                value={values[f.key]}
                onChange={(e) => setValue(f.key, e.target.value)}
                maxLength={f.max}
                autoComplete="off"
                {...errorProps(f.key)}
              />
            )}
            {renderError(f.key)}
          </div>
        ))}

        {NUMBER_FIELDS.map((f) => (
          <div key={f.key} className={shared.field}>
            <label htmlFor={fieldId(f.key)} className={shared.label}>
              {f.label}
            </label>
            <input
              id={fieldId(f.key)}
              type="number"
              inputMode="numeric"
              min={0}
              max={COUNT_MAX}
              className={`${shared.input} ${errors[f.key] ? shared.inputError : ""}`}
              value={values[f.key]}
              onChange={(e) => setValue(f.key, e.target.value)}
              {...errorProps(f.key)}
            />
            {renderError(f.key)}
          </div>
        ))}

        <div className={shared.field}>
          <label htmlFor={fieldId("priority")} className={shared.label}>
            Priority
          </label>
          <select
            id={fieldId("priority")}
            className={shared.input}
            value={values.priority}
            onChange={(e) => setValue("priority", e.target.value)}
          >
            {PRIORITY_ORDER.map((p) => (
              <option key={p} value={p}>
                {priorityLabel(p)}
              </option>
            ))}
          </select>
        </div>

        <div className={shared.field}>
          <label htmlFor={fieldId("nextFollowUpAt")} className={shared.label}>
            Next follow-up
          </label>
          <input
            id={fieldId("nextFollowUpAt")}
            type="datetime-local"
            className={`${shared.input} ${errors.nextFollowUpAt ? shared.inputError : ""}`}
            value={values.nextFollowUpAt}
            onChange={(e) => setValue("nextFollowUpAt", e.target.value)}
            {...errorProps("nextFollowUpAt")}
          />
          {renderError("nextFollowUpAt")}
        </div>

        {showReferrer ? (
          <div className={`${shared.field} ${shared.fieldFull}`}>
            <label htmlFor={fieldId("referrerName")} className={shared.label}>
              Referrer name
            </label>
            <input
              id={fieldId("referrerName")}
              type="text"
              className={`${shared.input} ${errors.referrerName ? shared.inputError : ""}`}
              value={values.referrerName}
              onChange={(e) => setValue("referrerName", e.target.value)}
              maxLength={150}
              autoComplete="off"
              {...errorProps("referrerName")}
            />
            {renderError("referrerName")}
          </div>
        ) : null}
      </div>
    </DialogShell>
  );
}
