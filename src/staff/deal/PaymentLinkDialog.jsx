"use client";

// Payment link of a SENT quote. The server creates the link (or returns the same live link when asked again),
// optionally emails it to a contact. The link is shown in a read-only box with Copy and Open and the expiry in
// India time. The link is never written to the console or to any browser storage; it only lives in this
// dialog's state. If the email part fails the link still exists and is shown with a warning (the server never
// undoes a link because of a mail problem).
// onChanged(): the quote now has a link (or the server answered 404/409); the panel reloads in the background
// and this dialog stays open so the link can be copied.
import { useEffect, useId, useRef, useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { DialogShell } from "../leads/StageDialog";
import { createPaymentLink, dealErrorMessage, getErrorStatus } from "./quotesApi";
import {
  SEND_NOTE_MAX,
  contactLabel,
  defaultContactId,
  formatWhenIst,
  isPastIst,
  mailableContacts,
} from "./quoteConstants";
import shared from "../leads/leads.module.css";
import styles from "./deal.module.css";

const COPY_NOTE_MS = 3000;

function liveLinkOf(quote) {
  const url = quote && typeof quote.paymentLinkUrl === "string" ? quote.paymentLinkUrl : "";
  if (!url || !quote.paymentLinkExpiresAt || isPastIst(quote.paymentLinkExpiresAt)) return null;
  return { url, expiresAt: quote.paymentLinkExpiresAt };
}

export default function PaymentLinkDialog({ quote, contacts, onClose, onChanged }) {
  const uid = useId();
  const options = mailableContacts(contacts);
  const [link, setLink] = useState(() => liveLinkOf(quote)); // { url, expiresAt } or null
  const [sendEmail, setSendEmail] = useState(false);
  const [contactId, setContactId] = useState(defaultContactId(options));
  const [note, setNote] = useState("");
  const [emailResult, setEmailResult] = useState(null); // { status, to }
  const [message, setMessage] = useState("");
  const [copyNote, setCopyNote] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const linkRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const hadOldLink = Boolean(quote && quote.paymentLinkUrl) && !link;
  const noContact = options.length === 0;
  const dirty = note.trim() !== "";
  const showAction = !link || sendEmail;
  const actionLabel = (() => {
    if (sending) return link ? "Sending…" : "Creating…";
    if (!link) return sendEmail ? "Create link and send email" : "Create link";
    return "Send email";
  })();

  const flashCopyNote = (text) => {
    setCopyNote(text);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setCopyNote("");
    }, COPY_NOTE_MS);
  };

  const copy = async () => {
    const text = link ? link.url : "";
    if (!text) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        if (mountedRef.current) flashCopyNote("Link copied");
        return;
      }
    } catch (_) {
      // fall through to the selection fallback
    }
    const el = linkRef.current;
    if (!el) return;
    el.focus();
    el.select();
    try {
      el.setSelectionRange(0, text.length);
    } catch (_) {
      // some browsers refuse; the selection above is enough
    }
    let ok = false;
    try {
      ok = typeof document.execCommand === "function" && document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    if (mountedRef.current) {
      flashCopyNote(ok ? "Link copied" : "The link is selected. Press Ctrl+C (or long-press) to copy it.");
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || !showAction) return;
    if (sendEmail) {
      if (!contactId) {
        setMessage("Choose who should receive the email");
        return;
      }
      if (note.trim().length > SEND_NOTE_MAX) {
        setMessage(`The note is too long (max ${SEND_NOTE_MAX} characters)`);
        return;
      }
    }
    const body = { sendEmail: Boolean(sendEmail) };
    if (sendEmail) {
      body.contactId = contactId;
      if (note.trim()) body.note = note.trim();
    }
    const sentTo = sendEmail ? options.find((c) => String(c.id) === contactId) : null;

    sendingRef.current = true;
    setSending(true);
    setMessage("");
    setEmailResult(null);
    try {
      const data = await createPaymentLink(quote.id, body);
      if (!mountedRef.current) return;
      const url = data && typeof data.paymentLinkUrl === "string" ? data.paymentLinkUrl : "";
      if (!url) {
        setMessage("The server did not return a payment link. Please try again.");
        return;
      }
      setLink({ url, expiresAt: data.expiresAt });
      if (sendEmail && data.emailStatus) {
        setEmailResult({ status: data.emailStatus, to: sentTo ? contactLabel(sentTo) : "" });
      }
      onChanged();
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(dealErrorMessage(err));
      const status = getErrorStatus(err);
      if (status === 404 || status === 409) onChanged();
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const urlIsHttp = link ? /^https?:\/\//i.test(link.url) : false;

  return (
    <DialogShell
      title={`Payment link for ${quote.quoteNumber || "quote"}`}
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Close
          </button>
          {showAction ? (
            <button type="submit" className={shared.btnPrimary} disabled={sending || (sendEmail && noContact)}>
              {actionLabel}
            </button>
          ) : null}
        </>
      }
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          {message}
        </div>
      ) : null}

      {!link ? (
        <p className={styles.dialogLead}>
          A payment link lets the customer pay this quote online. It stops working after 7 days, or at the end of the
          quote&rsquo;s valid-until date (India time), whichever comes first. Asking again gives the same link.
          {hadOldLink ? " The earlier link has expired, so a new one will be made." : ""}
        </p>
      ) : null}

      {link ? (
        <div className={styles.linkBox}>
          <p className={styles.linkBoxLabel}>Payment link</p>
          <input
            ref={linkRef}
            type="text"
            readOnly
            className={styles.linkInput}
            value={link.url}
            onFocus={(e) => e.target.select()}
            aria-label="Payment link"
          />
          <div className={styles.linkButtons}>
            <button type="button" className={shared.btnGhost} onClick={copy}>
              <Copy size={16} aria-hidden="true" />
              Copy
            </button>
            {urlIsHttp ? (
              <a className={shared.btnGhost} href={link.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={16} aria-hidden="true" />
                Open
              </a>
            ) : null}
          </div>
          {copyNote ? (
            <p className={styles.linkExpiry} role="status">
              {copyNote}
            </p>
          ) : null}
          <p className={styles.linkExpiry}>Expires {formatWhenIst(link.expiresAt)}</p>
        </div>
      ) : null}

      {emailResult && emailResult.status === "SENT" ? (
        <div className={styles.okBox} role="status" style={{ marginTop: 14 }}>
          The link was emailed{emailResult.to ? ` to ${emailResult.to}` : ""}.
        </div>
      ) : null}
      {emailResult && emailResult.status === "DRY_RUN" ? (
        <div className={styles.infoBox} role="status" style={{ marginTop: 14 }}>
          The email system is in test mode: the email was recorded but not delivered. Copy the link and send it
          yourself if the customer needs it now.
        </div>
      ) : null}
      {emailResult && emailResult.status === "FAILED" ? (
        <div className={styles.warnBox} role="alert" style={{ marginTop: 14 }}>
          <p className={styles.warnTitle}>The link was created, but the email could not be sent</p>
          <p className={styles.warnText}>Copy the link above and send it yourself, or try the email again.</p>
        </div>
      ) : null}

      <div className={styles.formStack} style={{ marginTop: 14 }}>
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={sendEmail}
            disabled={sending || noContact}
            onChange={(e) => {
              setSendEmail(e.target.checked);
              setMessage("");
            }}
          />
          <span>Also email the link to the customer</span>
        </label>
        {noContact ? (
          <p className={styles.fieldHint}>
            No contact on this lead has an email address that can receive emails, so the link cannot be emailed.
          </p>
        ) : null}

        {sendEmail && !noContact ? (
          <div className={styles.emailPart}>
            <div className={shared.field}>
              <label htmlFor={`${uid}-contact`} className={shared.label}>
                Send to
              </label>
              <select
                id={`${uid}-contact`}
                className={shared.input}
                value={contactId}
                onChange={(e) => setContactId(e.target.value)}
                disabled={sending}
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
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={SEND_NOTE_MAX}
                disabled={sending}
              />
            </div>
          </div>
        ) : null}
      </div>
    </DialogShell>
  );
}
