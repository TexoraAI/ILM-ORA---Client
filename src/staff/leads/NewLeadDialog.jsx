"use client";

// "New lead" modal. Two views: the form, and "Possible duplicates" (shown after a duplicate 409).
// Rules: required fields first, the rest under "More details"; source limited to MANUAL and
// REFERRAL; no double submit; Escape / backdrop / X close it (with a confirm when something is
// typed); typed values are kept after any error and when going "Back to edit".
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, ExternalLink, X } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { createLead, getDuplicateMatches, assignLead, listOwners, getServerMessage } from "./leadsApi";
import { useStaff } from "@/staff/StaffContext";
import {
  MANUAL_SOURCES,
  PRIORITY_ORDER,
  priorityLabel,
  sourceLabel,
  stageLabel,
  stageTone,
} from "./leadConstants";
import styles from "./leads.module.css";
import { plainWords } from "../shared/plainWords";
import CrmLeadFields from "@/public/demo/CrmLeadFields";
import { buildCrmPayload, EMPTY_CRM, INTERESTS, TEACHING, validateCrm } from "@/public/demo/crmLeadConfig";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DISCARD_MESSAGE = "Close this form? What you typed will be lost.";

// Server limits (LeadDraftFactory). Used as maxLength and again in validate().
const LIMITS = {
  companyName: 200,
  contactName: 150,
  email: 255,
  website: 300,
  companySize: 20,
  timeline: 30,
  budgetRange: 60,
  phone: 20,
  contactRole: 100,
  industry: 100,
  country: 60,
  needSummary: 4000,
  currentTool: 150,
  campaign: 150,
  referrerName: 150,
};
// Staff cannot enter a teaching request.
const STAFF_INTERESTS = INTERESTS.filter((i) => i.code !== TEACHING);
// POST /leads has no field for this, so it is written as the first line of needSummary.
const CONTACT_WAYS = ["Phone call", "WhatsApp", "Email", "Walk-in", "Website form", "Referral", "Social media", "Other"];
const needText = (values, how) =>
  [how ? `How they contacted us: ${how}` : "", values.needSummary.trim()].filter(Boolean).join("\n");
// The public form's class names, mapped to this dialog's styles.
const CRM_STYLES = {
  field: styles.field, label: styles.label, required: styles.req, select: styles.input, input: styles.input,
  textarea: `${styles.input} ${styles.textarea}`, fieldError: styles.fieldError, inputError: styles.inputError,
  spanFull: styles.fieldFull, chipRow: styles.formGrid, chip: styles.toggle,
};
const COUNT_MAX = 1000000;
const FIELD_NAMES = {
  companyName: "Company name",
  contactName: "Contact name",
  email: "Email",
  website: "Website",
  companySize: "Company size",
  timeline: "Timeline",
  budgetRange: "Budget range",
  phone: "Phone",
  contactRole: "Contact role",
  industry: "Industry",
  country: "Country",
  needSummary: "Need summary",
  currentTool: "Current tool",
  campaign: "Campaign",
  referrerName: "Referrer name",
};

const INITIAL = {
  companyName: "",
  contactName: "",
  email: "",
  source: "MANUAL",
  priority: "MEDIUM",
  interest: "",
  referrerName: "",
  contactRole: "",
  phone: "",
  website: "",
  industry: "",
  companySize: "",
  country: "",
  needSummary: "",
  learnersCount: "",
  trainersCount: "",
  currentTool: "",
  timeline: "",
  budgetRange: "",
  campaign: "",
};

// Optional fields shown under "More details", in display order.
const MORE_FIELDS = [
  { key: "contactRole", label: "Contact role" },
  { key: "website", label: "Website", inputMode: "url" },
  { key: "companySize", label: "Company size" },
  { key: "country", label: "Country" },
  { key: "learnersCount", label: "Number of learners", type: "number" },
  { key: "trainersCount", label: "Number of trainers", type: "number" },
  { key: "currentTool", label: "Current tool" },
  { key: "timeline", label: "Timeline" },
  { key: "budgetRange", label: "Budget range" },
  { key: "campaign", label: "Campaign" },
  { key: "needSummary", label: "What do they need?", type: "textarea", full: true },
];

const MORE_KEYS = new Set(MORE_FIELDS.map((f) => f.key));
const FORM_KEYS = new Set(Object.keys(INITIAL));
const TEXT_KEYS = [
  "companyName",
  "contactName",
  "email",
  "contactRole",
  "phone",
  "website",
  "industry",
  "companySize",
  "country",
  "needSummary",
  "currentTool",
  "timeline",
  "budgetRange",
  "campaign",
];
const NUMBER_KEYS = ["learnersCount", "trainersCount"];
// Order used to decide which invalid field gets the focus.
const FOCUS_ORDER = [
  "companyName",
  "contactName",
  "email",
  "phone",
  "source",
  "priority",
  "interest",
  "referrerName",
  "industry",
  "industryOther",
  "customNeed",
  ...MORE_FIELDS.map((f) => f.key),
];

function validate(values) {
  const errors = {};
  if (!values.companyName.trim()) errors.companyName = "Company name is required";
  if (!values.contactName.trim()) errors.contactName = "Contact name is required";
  const email = values.email.trim();
  if (!email) errors.email = "Email is required";
  else if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email";

  // Length limits (the server counts the trimmed text).
  Object.keys(LIMITS).forEach((key) => {
    if (errors[key]) return;
    if (key === "referrerName" && values.source !== "REFERRAL") return; // only sent for referrals
    if (values[key].trim().length > LIMITS[key]) {
      errors[key] = `${FIELD_NAMES[key]} is too long (max ${LIMITS[key]} characters)`;
    }
  });

  if (values.source === "REFERRAL" && !values.referrerName.trim()) {
    errors.referrerName = "Referrer name is required for a referral";
  }

  const phone = values.phone.trim();
  if (phone && !errors.phone) {
    const digits = phone.replace(/\D/g, "");
    if (!/^\+?[0-9\s\-()]+$/.test(phone)) errors.phone = "Phone can only contain digits, spaces, + - ( )";
    else if (digits.length < 7 || digits.length > 15) errors.phone = "Phone must have 7 to 15 digits";
  }

  const website = values.website.trim();
  if (website && !errors.website && !/^https?:\/\//i.test(website)) {
    errors.website = "Website must start with http:// or https://";
  }

  NUMBER_KEYS.forEach((key) => {
    const text = values[key].trim();
    if (text && (!/^\d{1,9}$/.test(text) || Number(text) > COUNT_MAX)) {
      errors[key] = "Enter a whole number from 0 to 1,000,000";
    }
  });
  return errors;
}

// Only filled fields are sent. source and priority are always sent.
function buildBody(values) {
  const body = { source: values.source, priority: values.priority };
  TEXT_KEYS.forEach((key) => {
    const text = values[key].trim();
    if (text) body[key] = text;
  });
  NUMBER_KEYS.forEach((key) => {
    const text = values[key].trim();
    if (text) body[key] = Number(text);
  });
  if (values.source === "REFERRAL" && values.referrerName.trim()) {
    body.referrerName = values.referrerName.trim();
  }
  return body;
}

// The server error format for field problems is not in backend_ref, so several common shapes
// are accepted: { errors | fieldErrors: [{field, message}] } or { errors | fieldErrors: {field: msg} }.
// Anything that does not match a form field becomes the general message.
function readServerErrors(error) {
  const data = error?.response?.data;
  const fields = {};
  const add = (name, message) => {
    const last = String(name || "").split(".").pop();
    const key = last === "contactEmail" ? "email" : last;
    if (FORM_KEYS.has(key) && typeof message === "string" && message.trim() && !fields[key]) {
      fields[key] = /email/i.test(key) ? "Please enter a valid email" : plainWords(`${last} ${message.trim()}`);
    }
  };
  const raw = data?.errors ?? data?.fieldErrors;
  if (Array.isArray(raw)) {
    raw.forEach((item) => add(item?.field ?? item?.name, item?.message ?? item?.defaultMessage));
  } else if (raw && typeof raw === "object") {
    Object.keys(raw).forEach((key) => add(key, Array.isArray(raw[key]) ? raw[key][0] : raw[key]));
  }
  const hasFields = Object.keys(fields).length > 0;
  return {
    fields,
    message: hasFields ? "Please fix the highlighted fields." : plainWords(getApiErrorMessage(error)),
  };
}

function Field({ id, label, required, error, full, children }) {
  return (
    <div className={`${styles.field} ${full ? styles.fieldFull : ""}`}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required ? (
          <span className={styles.req} aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className={styles.fieldError} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export default function NewLeadDialog({ onClose, onCreated }) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const fieldId = (key) => `${uid}-${key}`;

  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [view, setView] = useState("form"); // form | duplicates
  const [matches, setMatches] = useState([]);
  const [sending, setSending] = useState(false);

  const [crm, setCrm] = useState(EMPTY_CRM);
  const [how, setHow] = useState("");

  // Managers may pick the owner. Empty means the server assigns as before.
  const { isManager } = useStaff();
  const [owners, setOwners] = useState([]);
  const [ownerId, setOwnerId] = useState("");
  useEffect(() => {
    if (!isManager) return undefined;
    let live = true;
    listOwners().then(
      (list) => live && setOwners(Array.isArray(list) ? list.filter((o) => o && o.id != null) : []),
      () => {}, // no list: the dropdown stays hidden
    );
    return () => {
      live = false;
    };
  }, [isManager]);

  const dialogRef = useRef(null);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const dirtyRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const downOnBackdropRef = useRef(false);

  onCloseRef.current = onClose;
  dirtyRef.current = Object.keys(INITIAL).some((key) => values[key] !== INITIAL[key]) || Boolean(how || crm.interest || crm.industry);

  const requestClose = useCallback(() => {
    if (sendingRef.current) return; // never close while the request is on its way
    if (dirtyRef.current && !window.confirm(DISCARD_MESSAGE)) return;
    onCloseRef.current();
  }, []);

  // Mount: remember the focused element, lock page scroll, focus the first field, listen for Escape.
  useEffect(() => {
    mountedRef.current = true;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const first = document.getElementById(`${uid}-companyName`);
    if (first) first.focus();

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      mountedRef.current = false;
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
    };
  }, [uid, requestClose]);

  // When the view switches, the focused button is gone: move focus to the dialog box itself so
  // Tab keeps working inside it.
  const firstViewRef = useRef(true);
  useEffect(() => {
    if (firstViewRef.current) {
      firstViewRef.current = false;
      return;
    }
    if (dialogRef.current) dialogRef.current.focus();
  }, [view]);

  // Keep Tab inside the dialog.
  const onDialogKeyDown = (e) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const nodes = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE)).filter(
      (el) => el.getClientRects().length > 0,
    );
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onBackdropMouseDown = (e) => {
    downOnBackdropRef.current = e.target === e.currentTarget;
  };
  const onBackdropClick = (e) => {
    if (downOnBackdropRef.current && e.target === e.currentTarget) requestClose();
    downOnBackdropRef.current = false;
  };

  const setValue = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const focusField = (key) => {
    if (MORE_KEYS.has(key)) setShowMore(true);
    setTimeout(() => {
      const el = document.getElementById(fieldId(key)) || document.getElementById(`demo-crm-${key}`);
      if (el) el.focus();
    }, 0);
  };

  const send = async (keepBoth) => {
    if (sendingRef.current) return;

    if (!keepBoth) {
      const found = { ...validate(values), ...validateCrm(crm, needText(values, how)) };
      if (Object.values(found).some(Boolean)) {
        setErrors(found);
        setFormError("");
        const firstKey = FOCUS_ORDER.find((key) => found[key]);
        if (firstKey) focusField(firstKey);
        return;
      }
    }

    sendingRef.current = true;
    setSending(true);
    setFormError("");
    try {
      const created = await createLead({ ...buildBody(values), ...buildCrmPayload(crm, needText(values, how)) }, { keepBoth });
      let result = created;
      if (ownerId && created?.id && String(created.ownerId) !== ownerId) {
        try {
          result = await assignLead(created.id, Number(ownerId));
        } catch (err) {
          // The lead exists already, so the form must not be sent again.
          window.alert(`The lead was created, but the owner could not be set: ${getServerMessage(err) || getApiErrorMessage(err)}`);
        }
      }
      if (!mountedRef.current) return;
      onCreated(result);
    } catch (err) {
      if (!mountedRef.current) return;
      const duplicates = getDuplicateMatches(err);
      if (duplicates) {
        setMatches(duplicates);
        setView("duplicates");
        return;
      }
      const { fields, message } = readServerErrors(err);
      setFormError(message);
      if (Object.keys(fields).length > 0) {
        setErrors(fields);
        setView("form");
        const firstKey = FOCUS_ORDER.find((key) => fields[key]);
        if (firstKey) focusField(firstKey);
      }
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    send(false);
  };

  const backToEdit = () => {
    if (sendingRef.current) return;
    setFormError("");
    setView("form");
  };

  const errorProps = (key) => ({
    "aria-invalid": errors[key] ? "true" : undefined,
    "aria-describedby": errors[key] ? `${fieldId(key)}-error` : undefined,
  });

  const isReferral = values.source === "REFERRAL";

  return (
    <div
      className={styles.backdrop}
      onMouseDown={onBackdropMouseDown}
      onClick={onBackdropClick}
    >
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
      >
        <div className={styles.dialogHead}>
          <h2 id={titleId} className={styles.dialogTitle}>
            {view === "duplicates" ? "Possible duplicates" : "New lead"}
          </h2>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={requestClose}
            aria-label="Close"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {view === "duplicates" ? (
          <>
            <div className={styles.dialogBody}>
              <p className={styles.dupIntro}>
                {matches.length === 1
                  ? "This lead looks like one that already exists (same email or company domain)."
                  : "This lead looks like leads that already exist (same email or company domain)."}{" "}
                Check before you create another one.
              </p>
              <ul className={styles.dupList}>
                {matches.map((m, index) => (
                  <li key={m.id || index} className={styles.dupItem}>
                    <div className={styles.dupMain}>
                      <span className={styles.dupName}>{m.companyName || "Untitled lead"}</span>
                      <span className={`${styles.badge} ${styles[`tone_${stageTone(m.stage)}`] || ""}`}>
                        {stageLabel(m.stage)}
                      </span>
                    </div>
                    <div className={styles.dupMeta}>
                      Owner:{" "}
                      {m.ownerName ? m.ownerName : <span className={styles.unassigned}>Unassigned</span>}
                    </div>
                    {m.id ? (
                      <Link
                        href={`/staff/leads/${encodeURIComponent(m.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.dupLink}
                      >
                        Open lead <ExternalLink size={13} aria-hidden="true" />
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
              {formError ? (
                <div className={styles.dialogError} role="alert">
                  {formError}
                </div>
              ) : null}
            </div>
            <div className={styles.dialogFoot}>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={backToEdit}
                disabled={sending}
              >
                Back to edit
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => send(true)}
                disabled={sending}
              >
                {sending ? "Creating…" : "Create anyway"}
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={onSubmit} noValidate className={styles.dialogForm}>
            <div className={styles.dialogBody}>
              {formError ? (
                <div className={styles.dialogError} role="alert">
                  {formError}
                </div>
              ) : null}

              <div className={styles.formGrid}>
                <Field id={fieldId("companyName")} label="Company name" required error={errors.companyName} full>
                  <input
                    id={fieldId("companyName")}
                    type="text"
                    className={`${styles.input} ${errors.companyName ? styles.inputError : ""}`}
                    value={values.companyName}
                    onChange={(e) => setValue("companyName", e.target.value)}
                    maxLength={LIMITS.companyName}
                    autoComplete="off"
                    aria-required="true"
                    {...errorProps("companyName")}
                  />
                </Field>

                <Field id={fieldId("contactName")} label="Contact name" required error={errors.contactName}>
                  <input
                    id={fieldId("contactName")}
                    type="text"
                    className={`${styles.input} ${errors.contactName ? styles.inputError : ""}`}
                    value={values.contactName}
                    onChange={(e) => setValue("contactName", e.target.value)}
                    maxLength={LIMITS.contactName}
                    autoComplete="off"
                    aria-required="true"
                    {...errorProps("contactName")}
                  />
                </Field>

                <Field id={fieldId("email")} label="Email" required error={errors.email}>
                  <input
                    id={fieldId("email")}
                    type="email"
                    className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
                    value={values.email}
                    onChange={(e) => setValue("email", e.target.value)}
                    maxLength={LIMITS.email}
                    autoComplete="off"
                    aria-required="true"
                    {...errorProps("email")}
                  />
                </Field>

                <Field id={fieldId("phone")} label="Phone" error={errors.phone}>
                  <input
                    id={fieldId("phone")}
                    type="tel"
                    className={`${styles.input} ${errors.phone ? styles.inputError : ""}`}
                    value={values.phone}
                    onChange={(e) => setValue("phone", e.target.value.replace(/[^0-9+\-()\s]/g, ""))}
                    maxLength={LIMITS.phone}
                    autoComplete="off"
                    {...errorProps("phone")}
                  />
                </Field>

                <Field id={fieldId("source")} label="Source" error={errors.source}>
                  <select
                    id={fieldId("source")}
                    className={styles.input}
                    value={values.source}
                    onChange={(e) => setValue("source", e.target.value)}
                    {...errorProps("source")}
                  >
                    {MANUAL_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {sourceLabel(s)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field id={fieldId("priority")} label="Priority" error={errors.priority}>
                  <select
                    id={fieldId("priority")}
                    className={styles.input}
                    value={values.priority}
                    onChange={(e) => setValue("priority", e.target.value)}
                    {...errorProps("priority")}
                  >
                    {PRIORITY_ORDER.map((p) => (
                      <option key={p} value={p}>
                        {priorityLabel(p)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field id={fieldId("how")} label="How did they contact you?">
                  <select id={fieldId("how")} className={styles.input} value={how} onChange={(e) => {
                    const next = e.target.value;
                    // "Referral" is also a lead source, so keep the two in step.
                    if (next === "Referral") setValue("source", "REFERRAL");
                    else if (how === "Referral") setValue("source", "MANUAL");
                    setHow(next);
                  }}>
                    <option value="">Select…</option>
                    {CONTACT_WAYS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </Field>

                {isManager && owners.length > 0 ? (
                  <Field id={fieldId("owner")} label="Assign to">
                    <select id={fieldId("owner")} className={styles.input} value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
                      <option value="">Automatic</option>
                      {owners.map((o) => (
                        <option key={String(o.id)} value={String(o.id)}>
                          {o.name || `User ${o.id}`}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}

                <CrmLeadFields
                  styles={CRM_STYLES}
                  crm={crm}
                  setCrm={setCrm}
                  errors={errors}
                  interests={STAFF_INTERESTS}
                  clearError={(key) => setErrors((current) => ({ ...current, [key]: undefined }))}
                />
                {errors.needSummary && !showMore ? (
                  <p className={`${styles.fieldError} ${styles.fieldFull}`} role="alert">
                    {errors.needSummary}
                  </p>
                ) : null}

                {isReferral ? (
                  <Field id={fieldId("referrerName")} label="Referrer name" required error={errors.referrerName} full>
                    <input
                      id={fieldId("referrerName")}
                      type="text"
                      className={`${styles.input} ${errors.referrerName ? styles.inputError : ""}`}
                      value={values.referrerName}
                      onChange={(e) => setValue("referrerName", e.target.value)}
                      maxLength={LIMITS.referrerName}
                      autoComplete="off"
                      {...errorProps("referrerName")}
                    />
                  </Field>
                ) : null}
              </div>

              <button
                type="button"
                className={styles.moreToggle}
                onClick={() => setShowMore((open) => !open)}
                aria-expanded={showMore}
                aria-controls={`${uid}-more`}
              >
                {showMore ? (
                  <ChevronDown size={16} aria-hidden="true" />
                ) : (
                  <ChevronRight size={16} aria-hidden="true" />
                )}
                More details
              </button>

              <div id={`${uid}-more`} className={styles.moreGrid} hidden={!showMore}>
                {MORE_FIELDS.map((f) => (
                  <Field key={f.key} id={fieldId(f.key)} label={f.label} error={errors[f.key]} full={f.full}>
                    {f.type === "textarea" ? (
                      <textarea
                        id={fieldId(f.key)}
                        className={`${styles.input} ${styles.textarea} ${errors[f.key] ? styles.inputError : ""}`}
                        value={values[f.key]}
                        onChange={(e) => setValue(f.key, e.target.value)}
                        rows={3}
                        maxLength={LIMITS[f.key]}
                        {...errorProps(f.key)}
                      />
                    ) : (
                      <input
                        id={fieldId(f.key)}
                        type={f.type || "text"}
                        inputMode={f.type === "number" ? "numeric" : f.inputMode}
                        min={f.type === "number" ? 0 : undefined}
                        max={f.type === "number" ? COUNT_MAX : undefined}
                        maxLength={LIMITS[f.key]}
                        className={`${styles.input} ${errors[f.key] ? styles.inputError : ""}`}
                        value={values[f.key]}
                        onChange={(e) => setValue(f.key, e.target.value)}
                        autoComplete="off"
                        {...errorProps(f.key)}
                      />
                    )}
                  </Field>
                ))}
              </div>
            </div>

            <div className={styles.dialogFoot}>
              <button type="button" className={styles.btnGhost} onClick={requestClose} disabled={sending}>
                Cancel
              </button>
              <button type="submit" className={styles.btnPrimary} disabled={sending}>
                {sending ? "Creating…" : "Create lead"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
