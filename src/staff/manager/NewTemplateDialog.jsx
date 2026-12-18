"use client";

// "New template" dialog (managers with leads:edit). Calls POST /auth/sales/templates (EmailTemplateService.create).
// Rules come from backend_ref: code ^[A-Z0-9_]{3,60}$ (capital letters only, case sensitive, unique), name max 150,
// subject max 200, HTML body max 50,000, text body max 20,000; "<script", "<iframe", "javascript:" are not allowed;
// only the ten known {{variables}} exist. Every new template is a MANUAL template, so only four variables are
// offered as buttons; typing a quote variable by hand shows a warning but is still allowed.
// The create endpoint does not read an "active" field (it always creates the template ON). If the switch is off,
// the dialog creates the template and then turns it off with the existing deactivate call (two requests).
import { useId, useRef, useState, useEffect } from "react";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage, isStaleConflict } from "@/staff/leads/leadsApi";
import { createTemplate, setTemplateActive } from "./managerApi";
import { TEMPLATE_LIMITS } from "./TemplateEditor";
import shared from "@/staff/leads/leads.module.css";
import { useCrmFlags } from "../data/crmFlags";
import TeamProductFields, { useTemplateTeams } from "./TeamProductFields";
import styles from "./manager.module.css";

const CODE_PATTERN = /^[A-Z0-9_]{3,60}$/; // TemplateRenderer.CODE
const CODE_MAX = 60;
// the four values a manual email has (no quote needed)
const MANUAL_VARIABLES = Object.freeze(["contact_name", "company_name", "owner_name", "note"]);
// every name TemplateRenderer.ALLOWED knows; the server rejects any other name
const KNOWN_VARIABLES = Object.freeze([
  ...MANUAL_VARIABLES,
  "plan_name",
  "seats",
  "amount",
  "valid_until",
  "quote_number",
  "payment_link",
]);
const QUOTE_VARIABLES = Object.freeze(["quote_number", "amount", "plan_name", "seats", "valid_until", "payment_link"]);
// the quote screens send these two codes, so a manual template must not take them
const RESERVED_CODES = Object.freeze(["QUOTE_SENT", "PAYMENT_LINK_SENT"]);
const FORBIDDEN = ["<script", "<iframe", "javascript:"];
const VARIABLE = /\{\{([^{}]*)\}\}/g;

function variableNames(value) {
  const found = [];
  let match;
  VARIABLE.lastIndex = 0;
  while ((match = VARIABLE.exec(value)) !== null) found.push(match[1].trim());
  return found;
}

// Same checks as TemplateRenderer.validate. Returns a message or "".
function checkContent(label, value) {
  const lower = value.toLowerCase();
  for (const bad of FORBIDDEN) {
    if (lower.includes(bad)) return `${label} contains content that is not allowed (${bad}). Remove it.`;
  }
  const unknown = [];
  variableNames(value).forEach((n) => {
    const shown = n.slice(0, 40);
    if (!KNOWN_VARIABLES.includes(n) && !unknown.includes(shown)) unknown.push(shown);
  });
  if (unknown.length > 0) return `${label} uses unknown variables: ${unknown.slice(0, 20).join(", ")}`;
  return "";
}

function Counter({ value, max }) {
  const over = value.length > max;
  return (
    <p className={`${styles.counter} ${over ? styles.counterOver : ""}`}>
      {value.length.toLocaleString("en-IN")} / {max.toLocaleString("en-IN")}
    </p>
  );
}

export default function NewTemplateDialog({ existingCodes = [], onClose, onCreated }) {
  const uid = useId();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [active, setActive] = useState(true);
  const flags = useCrmFlags();
  const teams = useTemplateTeams();
  const [team, setTeam] = useState(teams[0] || "SALES");
  const [product, setProduct] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  // which field the variable buttons write into (the one last focused)
  const [target, setTarget] = useState("bodyText");
  const refs = useRef({ subject: null, bodyHtml: null, bodyText: null });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dirty = code !== "" || name !== "" || subject !== "" || bodyHtml !== "" || bodyText !== "" || !active;

  const setters = { subject: setSubject, bodyHtml: setBodyHtml, bodyText: setBodyText };
  const values = { subject, bodyHtml, bodyText };
  const maxes = { subject: TEMPLATE_LIMITS.subject, bodyHtml: TEMPLATE_LIMITS.html, bodyText: TEMPLATE_LIMITS.text };

  // quote variables typed by hand (warning only)
  const quoteUsed = QUOTE_VARIABLES.filter((q) => [subject, bodyHtml, bodyText].some((part) => variableNames(part).includes(q)));

  const insertVariable = (variable) => {
    const el = refs.current[target];
    const token = `{{${variable}}}`;
    const current = values[target];
    const start = el && typeof el.selectionStart === "number" ? el.selectionStart : current.length;
    const end = el && typeof el.selectionEnd === "number" ? el.selectionEnd : current.length;
    const next = current.slice(0, start) + token + current.slice(end);
    if (next.length > maxes[target]) {
      setErrors((prev) => ({ ...prev, [target]: "There is no room left for this variable (character limit reached)" }));
      return;
    }
    setters[target](next);
    setErrors((prev) => ({ ...prev, [target]: undefined }));
    const caret = start + token.length;
    setTimeout(() => {
      if (el && typeof el.setSelectionRange === "function") {
        el.focus();
        el.setSelectionRange(caret, caret);
      }
    }, 0);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const next = {};
    const cleanCode = code.trim();
    const cleanName = name.trim();
    const cleanSubject = subject.trim();

    if (!cleanCode) next.code = "Enter a code";
    else if (!CODE_PATTERN.test(cleanCode)) next.code = "The code must have 3 to 60 characters: capital letters A-Z, digits 0-9 and _ (no spaces)";
    else if (RESERVED_CODES.includes(cleanCode)) next.code = "This code is used by the quote screens. Choose another code.";
    else if (existingCodes.includes(cleanCode)) next.code = "A template with this code already exists";

    if (!cleanName) next.name = "Enter a name";
    else if (cleanName.length > TEMPLATE_LIMITS.name) next.name = `Name is too long (max ${TEMPLATE_LIMITS.name} characters)`;
    if (!cleanSubject) next.subject = "Enter a subject";
    else if (cleanSubject.length > TEMPLATE_LIMITS.subject) next.subject = `Subject is too long (max ${TEMPLATE_LIMITS.subject} characters)`;
    if (!bodyHtml.trim()) next.bodyHtml = "Enter the HTML body";
    else if (bodyHtml.length > TEMPLATE_LIMITS.html) next.bodyHtml = `HTML body is too long (max ${TEMPLATE_LIMITS.html.toLocaleString("en-IN")} characters)`;
    if (!bodyText.trim()) next.bodyText = "Enter the plain text body";
    else if (bodyText.length > TEMPLATE_LIMITS.text) next.bodyText = `Text body is too long (max ${TEMPLATE_LIMITS.text.toLocaleString("en-IN")} characters)`;

    next.subject = next.subject || checkContent("Subject", subject);
    next.bodyHtml = next.bodyHtml || checkContent("HTML body", bodyHtml);
    next.bodyText = next.bodyText || checkContent("Text body", bodyText);
    Object.keys(next).forEach((k) => {
      if (!next[k]) delete next[k];
    });
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    sendingRef.current = true;
    setSending(true);
    setMessage("");
    let created = null;
    try {
      created = await createTemplate({ code: cleanCode, name: cleanName, subject: cleanSubject, bodyHtml, bodyText, ...(flags.templates ? { team, ...(product ? { product } : {}) } : {}) });
    } catch (err) {
      if (mountedRef.current) {
        // 409: duplicate code (or a lost race). The typed values stay in the form.
        if (isStaleConflict(err)) setMessage("The server could not save this right now. Check the list, then try again.");
        else setMessage(getServerMessage(err) || getApiErrorMessage(err));
      }
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
      return;
    }

    // Created. The server always makes it ON; turn it off when the switch is off.
    let turnOffError = "";
    if (!active) {
      try {
        await setTemplateActive(cleanCode, false);
      } catch (err) {
        turnOffError = getServerMessage(err) || getApiErrorMessage(err);
      }
    }
    sendingRef.current = false;
    if (mountedRef.current) {
      setSending(false);
      onCreated({ template: created, turnedOff: !active && !turnOffError, turnOffError });
    }
  };

  const focusProps = (field) => ({
    ref: (el) => {
      refs.current[field] = el;
    },
    onFocus: () => setTarget(field),
  });

  return (
    <DialogShell
      title="New email template"
      wide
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
            {sending ? "Creating…" : "Create template"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={styles.dialogErr} role="alert">
          {message}
        </div>
      ) : null}

      <div className={styles.formStack}>
        <div className={styles.field}>
          <label htmlFor={`${uid}-code`} className={styles.label}>
            Code <span className={styles.req}>*</span>
          </label>
          <input
            id={`${uid}-code`}
            className={`${styles.input} ${styles.codeInput} ${errors.code ? styles.inputError : ""}`}
            value={code}
            maxLength={CODE_MAX}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, "_"))}
            aria-invalid={errors.code ? "true" : undefined}
            aria-describedby={`${uid}-code-help`}
          />
          <p id={`${uid}-code-help`} className={styles.hint}>
            3 to 60 characters: capital letters A-Z, digits 0-9 and underscore (_). Example: FOLLOW_UP_WEBINAR. The code cannot be changed after the template is created.
          </p>
          {errors.code ? <p className={styles.fieldError}>{errors.code}</p> : null}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${uid}-name`} className={styles.label}>
            Name <span className={styles.req}>*</span>
          </label>
          <input
            id={`${uid}-name`}
            className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? "true" : undefined}
          />
          {errors.name ? <p className={styles.fieldError}>{errors.name}</p> : null}
          <Counter value={name} max={TEMPLATE_LIMITS.name} />
        </div>

        {flags.templates && teams.length ? (
          <TeamProductFields uid={uid} team={team} product={product} onTeam={setTeam} onProduct={setProduct} teams={teams} />
        ) : null}

        <div className={styles.field}>
          <label htmlFor={`${uid}-subject`} className={styles.label}>
            Subject <span className={styles.req}>*</span>
          </label>
          <input
            id={`${uid}-subject`}
            className={`${styles.input} ${errors.subject ? styles.inputError : ""}`}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-invalid={errors.subject ? "true" : undefined}
            {...focusProps("subject")}
          />
          {errors.subject ? <p className={styles.fieldError}>{errors.subject}</p> : null}
          <Counter value={subject} max={TEMPLATE_LIMITS.subject} />
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Placeholders</span>
          <p className={styles.hint}>
            Click one to put it into the field you were typing in. These values are always available when staff send an email from a lead.
          </p>
          <div className={styles.varList}>
            {MANUAL_VARIABLES.map((v) => (
              <button key={v} type="button" className={`${styles.varChip} ${styles.varChipBtn}`} onClick={() => insertVariable(v)} title={`Insert {{${v}}}`}>
                {`{{${v}}}`}
              </button>
            ))}
          </div>
        </div>

        {quoteUsed.length > 0 ? (
          <div className={styles.warnBox} role="status">
            <p>These values need a quote and will be empty in a manual email.</p>
            <p className={styles.mono}>{quoteUsed.map((q) => `{{${q}}}`).join(" ")}</p>
          </div>
        ) : null}

        <div className={styles.field}>
          <label htmlFor={`${uid}-text`} className={styles.label}>
            Plain text body <span className={styles.req}>*</span>
          </label>
          <textarea
            id={`${uid}-text`}
            className={`${styles.textarea} ${styles.textareaTall} ${errors.bodyText ? styles.inputError : ""}`}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            aria-invalid={errors.bodyText ? "true" : undefined}
            {...focusProps("bodyText")}
          />
          {errors.bodyText ? <p className={styles.fieldError}>{errors.bodyText}</p> : null}
          <Counter value={bodyText} max={TEMPLATE_LIMITS.text} />
        </div>

        <div className={styles.field}>
          <label htmlFor={`${uid}-html`} className={styles.label}>
            HTML body <span className={styles.req}>*</span>
          </label>
          <textarea
            id={`${uid}-html`}
            className={`${styles.textarea} ${styles.textareaTall} ${styles.mono} ${errors.bodyHtml ? styles.inputError : ""}`}
            value={bodyHtml}
            onChange={(e) => setBodyHtml(e.target.value)}
            aria-invalid={errors.bodyHtml ? "true" : undefined}
            spellCheck={false}
            {...focusProps("bodyHtml")}
          />
          {errors.bodyHtml ? <p className={styles.fieldError}>{errors.bodyHtml}</p> : null}
          <Counter value={bodyHtml} max={TEMPLATE_LIMITS.html} />
        </div>

        <div className={styles.field}>
          <div className={styles.switchRow}>
            <button
              type="button"
              role="switch"
              aria-checked={active}
              aria-labelledby={`${uid}-active-label`}
              className={`${styles.switch} ${active ? styles.switchOn : ""}`}
              disabled={sending}
              onClick={() => setActive((v) => !v)}
            />
            <span id={`${uid}-active-label`} className={styles.label}>
              Active ({active ? "on" : "off"})
            </span>
          </div>
          <p className={styles.hint}>
            {active
              ? "Staff can pick this template in the Send email dialog on a lead."
              : "Staff cannot use this template until you turn it on in the list."}
          </p>
        </div>
      </div>
    </DialogShell>
  );
}
