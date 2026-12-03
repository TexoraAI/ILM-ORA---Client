"use client";

// Send a DRAFT quote by email. The contact must have an email and must not be unsubscribed; the primary contact
// is the default. The template is the server default (QUOTE_SENT): there is no template picker. The lead must be
// in PROPOSAL or NEGOTIATION (the panel only offers Send then). Sending makes the quote SENT and an earlier SENT
// quote of the lead SUPERSEDED (server side).
// onDone(result): { quote, emailId, emailStatus } came back; the panel reloads and shows a message.
// onStale(): a 404/409 answer means the quote or lead changed; the panel reloads in the background.
import { useEffect, useId, useRef, useState } from "react";
import { DialogShell } from "../leads/StageDialog";
import { sendQuote, dealErrorMessage, getErrorStatus } from "./quotesApi";
import { SEND_NOTE_MAX, contactLabel, defaultContactId, mailableContacts } from "./quoteConstants";
import shared from "../leads/leads.module.css";
import styles from "./deal.module.css";

export default function SendQuoteDialog({ quote, contacts, onClose, onDone, onStale }) {
  const uid = useId();
  const options = mailableContacts(contacts);
  const [contactId, setContactId] = useState(defaultContactId(options));
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const noContact = options.length === 0;
  const dirty = note.trim() !== "";

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || noContact) return;
    if (!contactId) {
      setFieldError("Choose who should receive the quote");
      return;
    }
    const text = note.trim();
    if (text.length > SEND_NOTE_MAX) {
      setFieldError(`The note is too long (max ${SEND_NOTE_MAX} characters)`);
      return;
    }
    const body = { contactId };
    if (text) body.note = text;

    sendingRef.current = true;
    setSending(true);
    setMessage("");
    setFieldError("");
    try {
      const result = await sendQuote(quote.id, body);
      if (!mountedRef.current) return;
      onDone(result);
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(dealErrorMessage(err));
      const status = getErrorStatus(err);
      if (status === 404 || status === 409) onStale();
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  return (
    <DialogShell
      title={`Send quote ${quote.quoteNumber || ""}`.trim()}
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending || noContact}>
            {sending ? "Sending…" : "Send quote"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          {message}
        </div>
      ) : null}

      <p className={styles.dialogLead}>
        The customer receives the quote by email. Any earlier sent quote of this lead is replaced by this one.
      </p>

      {noContact ? (
        <div className={shared.dialogError} role="alert">
          This lead has no contact with an email address that can receive emails. Add a contact with an email (or
          fix an unsubscribed one) first.
        </div>
      ) : (
        <div className={styles.formStack}>
          <div className={shared.field}>
            <label htmlFor={`${uid}-contact`} className={shared.label}>
              Send to <span className={shared.req}>*</span>
            </label>
            <select
              id={`${uid}-contact`}
              className={`${shared.input} ${fieldError && !contactId ? shared.inputError : ""}`}
              value={contactId}
              onChange={(e) => {
                setContactId(e.target.value);
                setFieldError("");
                setMessage("");
              }}
              aria-required="true"
            >
              {options.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {contactLabel(c)}
                </option>
              ))}
            </select>
          </div>

          <div className={shared.field}>
            <label htmlFor={`${uid}-note`} className={shared.label}>
              Note for the customer <span className={styles.optional}>(optional)</span>
            </label>
            <textarea
              id={`${uid}-note`}
              className={`${shared.input} ${shared.textarea}`}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setFieldError("");
              }}
              rows={3}
              maxLength={SEND_NOTE_MAX}
            />
          </div>
          {fieldError ? (
            <p className={shared.fieldError} role="alert">
              {fieldError}
            </p>
          ) : null}
        </div>
      )}
    </DialogShell>
  );
}
