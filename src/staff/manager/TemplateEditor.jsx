"use client";

// Edit (or only view) one email template. Limits and rules come from TemplateRenderer / EmailTemplateService:
// name max 150, subject max 200, HTML body max 50,000, text body max 20,000 characters; the code cannot change;
// "<script", "<iframe" and "javascript:" are not allowed; only the variables in TEMPLATE_VARIABLES exist ({{name}}).
// Preview calls POST /templates/{code}/preview, which renders the SAVED template with sample values. The HTML is shown
// inside a sandboxed iframe (no scripts, no links out); the plain text version is shown as text.
import { useId, useRef, useState, useEffect } from "react";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { previewTemplate, updateTemplate } from "./managerApi";
import shared from "@/staff/leads/leads.module.css";
import { useCrmFlags } from "../data/crmFlags";
import TeamProductFields, { useTemplateTeams } from "./TeamProductFields";
import styles from "./manager.module.css";

export const TEMPLATE_LIMITS = Object.freeze({ name: 150, subject: 200, html: 50000, text: 20000 });
// TemplateRenderer.ALLOWED
export const TEMPLATE_VARIABLES = Object.freeze([
  "contact_name",
  "company_name",
  "owner_name",
  "plan_name",
  "seats",
  "amount",
  "valid_until",
  "quote_number",
  "note",
  "payment_link",
]);
const FORBIDDEN = ["<script", "<iframe", "javascript:"];
const VARIABLE = /\{\{([^{}]*)\}\}/g;

// Same two checks as TemplateRenderer.validate. Returns a message or "".
function checkContent(label, value) {
  const lower = value.toLowerCase();
  for (const bad of FORBIDDEN) {
    if (lower.includes(bad)) return `${label} contains content that is not allowed (${bad})`;
  }
  const unknown = [];
  let match;
  VARIABLE.lastIndex = 0;
  while ((match = VARIABLE.exec(value)) !== null) {
    const name = match[1].trim();
    if (!TEMPLATE_VARIABLES.includes(name) && !unknown.includes(name)) unknown.push(name.slice(0, 40));
  }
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

export default function TemplateEditor({ template, readOnly = false, onClose, onSaved }) {
  const uid = useId();
  const [name, setName] = useState(template.name || "");
  const [subject, setSubject] = useState(template.subject || "");
  const [bodyHtml, setBodyHtml] = useState(template.bodyHtml || "");
  const [bodyText, setBodyText] = useState(template.bodyText || "");
  const flags = useCrmFlags();
  const teams = useTemplateTeams();
  const teamMode = flags.templates && !template.builtIn && Boolean(template.team);
  const [team, setTeam] = useState(template.team || "SALES");
  const [product, setProduct] = useState(template.product || "");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  // which field the variable buttons write into
  const [target, setTarget] = useState("bodyText");
  const refs = useRef({ subject: null, bodyHtml: null, bodyText: null });

  // preview
  const [preview, setPreview] = useState(null);
  const [previewView, setPreviewView] = useState("text"); // text | html
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const previewReqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      previewReqRef.current += 1;
    };
  }, []);

  const dirty =
    !readOnly &&
    (name !== (template.name || "") ||
      subject !== (template.subject || "") ||
      bodyHtml !== (template.bodyHtml || "") ||
      bodyText !== (template.bodyText || "") ||
      (teamMode && (team !== (template.team || "SALES") || product !== (template.product || ""))));

  const setters = { subject: setSubject, bodyHtml: setBodyHtml, bodyText: setBodyText };
  const values = { subject, bodyHtml, bodyText };

  const insertVariable = (variable) => {
    const el = refs.current[target];
    const token = `{{${variable}}}`;
    const current = values[target];
    const max = target === "subject" ? TEMPLATE_LIMITS.subject : target === "bodyHtml" ? TEMPLATE_LIMITS.html : TEMPLATE_LIMITS.text;
    const start = el && typeof el.selectionStart === "number" ? el.selectionStart : current.length;
    const end = el && typeof el.selectionEnd === "number" ? el.selectionEnd : current.length;
    const next = current.slice(0, start) + token + current.slice(end);
    if (next.length > max) return;
    setters[target](next);
    setErrors({});
    const caret = start + token.length;
    setTimeout(() => {
      if (el && typeof el.setSelectionRange === "function") {
        el.focus();
        el.setSelectionRange(caret, caret);
      }
    }, 0);
  };

  const runPreview = async () => {
    if (previewBusy) return;
    const id = ++previewReqRef.current;
    setPreviewBusy(true);
    setPreviewError("");
    try {
      const raw = await previewTemplate(template.code);
      if (id !== previewReqRef.current || !mountedRef.current) return;
      setPreview({
        subject: typeof raw?.subject === "string" ? raw.subject : "",
        html: typeof raw?.html === "string" ? raw.html : "",
        text: typeof raw?.text === "string" ? raw.text : "",
      });
    } catch (err) {
      if (id !== previewReqRef.current || !mountedRef.current) return;
      setPreviewError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === previewReqRef.current && mountedRef.current) setPreviewBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (readOnly || sendingRef.current) return;
    const next = {};
    const cleanName = name.trim();
    const cleanSubject = subject.trim();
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
    try {
      const saved = await updateTemplate(template.code, {
        name: cleanName,
        subject: cleanSubject,
        bodyHtml,
        bodyText,
        // Built-in templates never send team or product. An empty product clears it.
        ...(teamMode ? { team, product } : {}),
      });
      if (!mountedRef.current) return;
      onSaved(saved);
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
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
      title={readOnly ? "Email template" : "Edit email template"}
      wide
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={readOnly ? undefined : submit}
      footer={
        readOnly ? (
          <button type="button" className={shared.btnGhost} onClick={onClose}>
            Close
          </button>
        ) : (
          <>
            <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
              Cancel
            </button>
            <button type="submit" className={shared.btnPrimary} disabled={sending}>
              {sending ? "Saving…" : "Save changes"}
            </button>
          </>
        )
      }
    >
      {message ? (
        <div className={styles.dialogErr} role="alert">
          {message}
        </div>
      ) : null}

      <p className={styles.dialogLead}>
        Code: <span className={styles.mono}>{template.code}</span>
        {template.builtIn ? " (built in, cannot be turned off)" : ""}. The code cannot be changed.
      </p>

      <div className={styles.formStack}>
        <div className={styles.field}>
          <label htmlFor={`${uid}-name`} className={styles.label}>
            Name {readOnly ? null : <span className={styles.req}>*</span>}
          </label>
          <input
            id={`${uid}-name`}
            className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
            value={name}
            readOnly={readOnly}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? "true" : undefined}
          />
          {errors.name ? <p className={styles.fieldError}>{errors.name}</p> : null}
        </div>

        {teamMode ? (
          <TeamProductFields uid={uid} team={team} product={product} onTeam={setTeam} onProduct={setProduct}
            teams={teams.includes(team) ? teams : [team, ...teams]} disabled={readOnly} />
        ) : null}

        <div className={styles.field}>
          <label htmlFor={`${uid}-subject`} className={styles.label}>
            Subject {readOnly ? null : <span className={styles.req}>*</span>}
          </label>
          <input
            id={`${uid}-subject`}
            className={`${styles.input} ${errors.subject ? styles.inputError : ""}`}
            value={subject}
            readOnly={readOnly}
            onChange={(e) => setSubject(e.target.value)}
            aria-invalid={errors.subject ? "true" : undefined}
            {...focusProps("subject")}
          />
          {errors.subject ? <p className={styles.fieldError}>{errors.subject}</p> : null}
          {readOnly ? null : <Counter value={subject} max={TEMPLATE_LIMITS.subject} />}
        </div>

        {readOnly ? null : (
          <div className={styles.field}>
            <span className={styles.label}>Variables</span>
            <p className={styles.hint}>
              Click a variable to put it into the field you were typing in. Values are filled in when the email is sent.
            </p>
            <div className={styles.varList}>
              {TEMPLATE_VARIABLES.map((v) => (
                <button key={v} type="button" className={styles.varChip} onClick={() => insertVariable(v)} title={`Insert {{${v}}}`}>
                  {`{{${v}}}`}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={styles.field}>
          <label htmlFor={`${uid}-text`} className={styles.label}>
            Plain text body {readOnly ? null : <span className={styles.req}>*</span>}
          </label>
          <textarea
            id={`${uid}-text`}
            className={`${styles.textarea} ${styles.textareaTall} ${errors.bodyText ? styles.inputError : ""}`}
            value={bodyText}
            readOnly={readOnly}
            onChange={(e) => setBodyText(e.target.value)}
            aria-invalid={errors.bodyText ? "true" : undefined}
            {...focusProps("bodyText")}
          />
          {errors.bodyText ? <p className={styles.fieldError}>{errors.bodyText}</p> : null}
          {readOnly ? null : <Counter value={bodyText} max={TEMPLATE_LIMITS.text} />}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${uid}-html`} className={styles.label}>
            HTML body {readOnly ? null : <span className={styles.req}>*</span>}
          </label>
          <textarea
            id={`${uid}-html`}
            className={`${styles.textarea} ${styles.textareaTall} ${styles.mono} ${errors.bodyHtml ? styles.inputError : ""}`}
            value={bodyHtml}
            readOnly={readOnly}
            onChange={(e) => setBodyHtml(e.target.value)}
            aria-invalid={errors.bodyHtml ? "true" : undefined}
            spellCheck={false}
            {...focusProps("bodyHtml")}
          />
          {errors.bodyHtml ? <p className={styles.fieldError}>{errors.bodyHtml}</p> : null}
          {readOnly ? null : <Counter value={bodyHtml} max={TEMPLATE_LIMITS.html} />}
        </div>

        {readOnly ? null : (
          <div className={styles.field}>
            <span className={styles.label}>Preview</span>
            <p className={styles.hint}>
              Shows the saved version with sample values (for example Asha Rao, Example Learning Pvt Ltd).
              {dirty ? " You have unsaved changes: save first to see them here." : ""}
            </p>
            <div className={styles.stepRow}>
              <button type="button" className={shared.btnGhost} onClick={runPreview} disabled={previewBusy || sending}>
                {previewBusy ? "Loading preview…" : preview ? "Refresh preview" : "Show preview"}
              </button>
            </div>
            {previewError ? (
              <p className={styles.fieldError} role="alert">
                {previewError}
              </p>
            ) : null}
            {preview ? (
              <div className={styles.previewBox}>
                <p className={styles.previewSubject}>{preview.subject || "(no subject)"}</p>
                <div className={styles.tabs} role="group" aria-label="Preview version">
                  <button
                    type="button"
                    className={`${styles.tab} ${previewView === "text" ? styles.tabActive : ""}`}
                    aria-pressed={previewView === "text"}
                    onClick={() => setPreviewView("text")}
                  >
                    Plain text
                  </button>
                  <button
                    type="button"
                    className={`${styles.tab} ${previewView === "html" ? styles.tabActive : ""}`}
                    aria-pressed={previewView === "html"}
                    onClick={() => setPreviewView("html")}
                  >
                    HTML
                  </button>
                </div>
                {previewView === "text" ? (
                  <pre className={styles.previewText}>{preview.text}</pre>
                ) : (
                  <iframe title="HTML preview" className={styles.previewFrame} sandbox="" srcDoc={preview.html} />
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </DialogShell>
  );
}
