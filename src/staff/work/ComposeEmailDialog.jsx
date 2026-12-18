"use client";

// Send one template email to one contact of the lead. Only contacts that have an email and have not
// unsubscribed can be chosen. The templates come from GET /templates (active ones only; QUOTE_SENT and
// PAYMENT_LINK_SENT are left out because the quote screens send them: the template list has no usage flag).
// The server alone knows whether it sends for real (DRY_RUN) or not, so the mode is shown AFTER sending, by the
// card. Readable messages for 409 (unsubscribed), 429 (daily limit) and 502 (provider failed); none of them
// offers a Reload button. No double submit.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getErrorStatus, getServerMessage } from "@/staff/leads/leadsApi";
import { listTemplates, sendLeadEmail } from "./emailsApi";
import { EMAIL_NOTE_MAX, QUOTE_ONLY_TEMPLATE_CODES, templateCodeLabel } from "./workConstants";
import shared from "@/staff/leads/leads.module.css";
import styles from "./work.module.css";

function hasEmail(contact) {
  return Boolean(contact) && typeof contact.email === "string" && contact.email.trim() !== "";
}

function contactLabel(contact) {
  const name = contact.fullName || "Contact";
  return `${name} (${contact.email.trim()})${contact.isPrimary ? " - primary" : ""}`;
}

const NOT_AVAILABLE = "Sending email from here is not available yet";

// Turns a failed send into one readable message.
function sendErrorMessage(err) {
  const status = getErrorStatus(err);
  const server = getServerMessage(err);
  // A 404 with a real server message (for example a missing contact) shows that message. A 404 without one
  // means the endpoint itself is missing.
  const noEndpoint = !server || /^not found$|no static resource/i.test(server);
  if (status === 405 || (status === 404 && noEndpoint)) return NOT_AVAILABLE;
  if (status === 409) {
    // "Contact has unsubscribed" is the send answer; any other 409 (a lost lock) keeps the server text.
    if (!server || /unsubscrib/i.test(server)) return "This person has unsubscribed";
    return server;
  }
  if (status === 429) return "Daily email limit reached";
  if (status === 502) return "The email could not be sent. Please try again later";
  return server || getApiErrorMessage(err);
}

// onSent(result): the server accepted the email (result.status is SENT or DRY_RUN).
// onFailed(): the send failed in a way that stored a row (502), so the card should reload its list.
export default function ComposeEmailDialog({ leadId, contacts, onClose, onSent, onFailed }) {
  const uid = useId();
  const eligible = contacts.filter((c) => hasEmail(c) && c.unsubscribed !== true && c.id !== null && c.id !== undefined);
  const skipped = contacts.length - eligible.length;
  // The "To" list is shown only when there is no primary contact who can receive the email.
  const primary = eligible.find((c) => c.isPrimary);
  const hasAnyPrimary = contacts.some((c) => c && c.isPrimary);

  const [contactId, setContactId] = useState(() => {
    const first = primary || eligible[0];
    return first ? String(first.id) : "";
  });
  const [templateCode, setTemplateCode] = useState("");
  const [note, setNote] = useState("");

  const [templates, setTemplates] = useState([]);
  const [templatesState, setTemplatesState] = useState("loading"); // loading | ready | failed
  const [templatesError, setTemplatesError] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const loadRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadTemplates = useCallback(async () => {
    const id = ++loadRef.current;
    setTemplatesState("loading");
    setTemplatesError("");
    try {
      const raw = await listTemplates();
      if (id !== loadRef.current) return;
      if (!Array.isArray(raw)) throw new Error("Unexpected templates response");
      const usable = raw.filter(
        (t) => t && typeof t.code === "string" && t.active !== false && !QUOTE_ONLY_TEMPLATE_CODES.includes(t.code.toUpperCase()),
      );
      setTemplates(usable);
      setTemplatesState("ready");
      setTemplateCode((current) => (usable.some((t) => t.code === current) ? current : usable.length === 1 ? usable[0].code : ""));
    } catch (err) {
      if (id !== loadRef.current) return;
      setTemplatesError(getServerMessage(err) || getApiErrorMessage(err));
      setTemplatesState("failed");
    }
  }, []);

  useEffect(() => {
    loadTemplates();
    return () => {
      loadRef.current += 1;
    };
  }, [loadTemplates]);

  const noContacts = eligible.length === 0;
  const noTemplates = templatesState === "ready" && templates.length === 0;
  const dirty = note !== "";

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const errors = {};
    if (!contactId) errors.contact = "Choose a contact";
    if (!templateCode) errors.template = "Choose a template";
    if (note.trim().length > EMAIL_NOTE_MAX) errors.note = `The note is too long (max ${EMAIL_NOTE_MAX} characters)`;
    setFieldErrors(errors);
    setMessage("");
    if (Object.keys(errors).length > 0) return;

    const body = { contactId, templateCode };
    const trimmedNote = note.trim();
    if (trimmedNote) body.note = trimmedNote;

    sendingRef.current = true;
    setSending(true);
    try {
      const result = await sendLeadEmail(leadId, body);
      if (!mountedRef.current) return;
      onSent(result);
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(sendErrorMessage(err));
      if (getErrorStatus(err) === 502 && typeof onFailed === "function") onFailed();
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const ids = { contact: `${uid}-contact`, template: `${uid}-template`, note: `${uid}-note` };
  const cannotSend = noContacts || noTemplates || templatesState !== "ready";

  const footer = (
    <>
      <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
        Cancel
      </button>
      <button type="submit" className={shared.btnPrimary} disabled={sending || cannotSend}>
        {sending ? "Sending…" : "Send email"}
      </button>
    </>
  );

  return (
    <DialogShell title="Send email" onClose={onClose} busy={sending} dirty={dirty} onSubmit={submit} footer={footer}>
      {message ? (
        <div className={shared.dialogError} role="alert">
          {message}
        </div>
      ) : null}

      <div className={styles.formStack}>
        {noContacts ? (
          <div className={styles.warnBox} role="status">
            <p className={styles.warnText}>
              No contact can receive this email. A contact needs an email address and must not have unsubscribed. Add or
              fix a contact first.
            </p>
          </div>
        ) : primary ? (
          <p className={styles.hint}>To: {contactLabel(primary)}</p>
        ) : (
          <div className={shared.field}>
            {hasAnyPrimary ? <p className={styles.hint}>The primary contact cannot receive email. Choose another contact.</p> : null}
            <label htmlFor={ids.contact} className={shared.label}>
              To <span className={shared.req}>*</span>
            </label>
            <select
              id={ids.contact}
              className={`${shared.select} ${styles.fullSelect} ${fieldErrors.contact ? shared.inputError : ""}`}
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              disabled={sending}
              aria-invalid={fieldErrors.contact ? "true" : undefined}
            >
              {eligible.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {contactLabel(c)}
                </option>
              ))}
            </select>
            {fieldErrors.contact ? <p className={shared.fieldError}>{fieldErrors.contact}</p> : null}
            {skipped > 0 ? (
              <p className={styles.hint}>
                {skipped} {skipped === 1 ? "contact is" : "contacts are"} not listed (no email address, or unsubscribed).
              </p>
            ) : null}
          </div>
        )}

        <div className={shared.field}>
          <label htmlFor={ids.template} className={shared.label}>
            Template <span className={shared.req}>*</span>
          </label>
          {templatesState === "loading" ? (
            <p className={styles.hint}>Loading templates…</p>
          ) : templatesState === "failed" ? (
            <div className={styles.inlineError} role="alert">
              <span>{templatesError}</span>
              <button type="button" className={shared.btnGhost} onClick={loadTemplates}>
                Retry
              </button>
            </div>
          ) : noTemplates ? (
            <p className={styles.hint}>No email templates are available for manual sending.</p>
          ) : (
            <>
              <select
                id={ids.template}
                className={`${shared.select} ${styles.fullSelect} ${fieldErrors.template ? shared.inputError : ""}`}
                value={templateCode}
                onChange={(e) => setTemplateCode(e.target.value)}
                disabled={sending}
                aria-invalid={fieldErrors.template ? "true" : undefined}
              >
                <option value="">Choose a template</option>
                {templates.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.name || templateCodeLabel(t.code)}
                  </option>
                ))}
              </select>
              {fieldErrors.template ? <p className={shared.fieldError}>{fieldErrors.template}</p> : null}
            </>
          )}
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.note} className={shared.label}>
            Note <span className={styles.optional}>(optional)</span>
          </label>
          <textarea
            id={ids.note}
            className={`${shared.input} ${shared.textarea} ${fieldErrors.note ? shared.inputError : ""}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            disabled={sending}
            aria-invalid={fieldErrors.note ? "true" : undefined}
          />
          {fieldErrors.note ? <p className={shared.fieldError}>{fieldErrors.note}</p> : null}
          <p className={styles.hint}>The note appears in the email only if the template uses it. Every email carries an unsubscribe link.</p>
        </div>
      </div>
    </DialogShell>
  );
}
