"use client";

// Start a trial (managers only, lead in DEMO). The server turns the lead into WON, queues the creation of a TRIAL
// organization and makes the chosen contact its first admin (the contact then gets a set-password email). This
// cannot be undone from here, so the dialog warns clearly and needs a confirm tick.
// onDone(result): { jobId, status } came back; the panel closes the dialog, reloads and shows a message.
// onStale(): a 400/404/409 answer may mean the lead changed; the panel reloads the lead in the background.
import { useEffect, useId, useRef, useState } from "react";
import { DialogShell } from "../leads/StageDialog";
import { startTrial, dealErrorMessage, getErrorStatus } from "./quotesApi";
import {
  TRIAL_DAYS_DEFAULT,
  TRIAL_DAYS_MAX,
  TRIAL_DAYS_MIN,
  contactLabel,
  defaultContactId,
  trialContacts,
} from "./quoteConstants";
import shared from "../leads/leads.module.css";
import styles from "./deal.module.css";

export default function StartTrialDialog({ lead, contacts, onClose, onDone, onStale }) {
  const uid = useId();
  const options = trialContacts(contacts);
  const [days, setDays] = useState(String(TRIAL_DAYS_DEFAULT));
  const [contactId, setContactId] = useState(defaultContactId(options));
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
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
  const dirty = days !== String(TRIAL_DAYS_DEFAULT) || confirmed;
  const chosen = options.find((c) => String(c.id) === contactId) || null;

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || noContact) return;
    const found = {};
    const daysText = days.trim();
    let trialDays = null;
    if (!daysText) found.days = "Enter the number of trial days";
    else if (!/^\d+$/.test(daysText)) found.days = "Trial days must be a whole number";
    else {
      const n = daysText.length > 3 ? Number.POSITIVE_INFINITY : Number(daysText);
      if (n < TRIAL_DAYS_MIN || n > TRIAL_DAYS_MAX) {
        found.days = `Trial days must be between ${TRIAL_DAYS_MIN} and ${TRIAL_DAYS_MAX}`;
      } else trialDays = n;
    }
    if (!contactId) found.contact = "Choose the contact who becomes the organization admin";
    if (!confirmed) found.confirm = "Tick the box to confirm";
    setErrors(found);
    setMessage("");
    const firstKey = ["days", "contact", "confirm"].find((k) => found[k]);
    if (firstKey) {
      const el = document.getElementById(`${uid}-${firstKey}`);
      if (el) el.focus();
      return;
    }

    sendingRef.current = true;
    setSending(true);
    try {
      const result = await startTrial(lead.id, { trialDays, contactId });
      if (!mountedRef.current) return;
      onDone(result);
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(dealErrorMessage(err));
      const status = getErrorStatus(err);
      if (status === 400 || status === 404 || status === 409) onStale();
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  return (
    <DialogShell
      title="Start trial"
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending || noContact || !confirmed}>
            {sending ? "Starting…" : "Start trial"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          {message}
        </div>
      ) : null}

      <div className={styles.warnBox}>
        <p className={styles.warnTitle}>Please read before you continue</p>
        <ul className={styles.warnList}>
          <li>
            This lead becomes <strong>Won</strong>.
          </li>
          <li>A trial organization is created for the customer.</li>
          <li>The contact you choose becomes the first admin and receives an email to set a password.</li>
          <li>
            <strong>This cannot be undone</strong> from this screen.
          </li>
        </ul>
      </div>

      {noContact ? (
        <div className={shared.dialogError} role="alert" style={{ marginTop: 14 }}>
          None of this lead&rsquo;s contacts has a valid email address. Add a contact with an email first.
        </div>
      ) : (
        <div className={styles.formStack} style={{ marginTop: 14 }}>
          <div className={shared.field}>
            <label htmlFor={`${uid}-days`} className={shared.label}>
              Trial days <span className={shared.req}>*</span>
            </label>
            <input
              id={`${uid}-days`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className={`${shared.input} ${errors.days ? shared.inputError : ""}`}
              value={days}
              onChange={(e) => {
                setDays(e.target.value);
                setErrors((c) => ({ ...c, days: undefined }));
                setMessage("");
              }}
              aria-required="true"
              aria-invalid={errors.days ? "true" : undefined}
            />
            {errors.days ? (
              <p className={shared.fieldError} role="alert">
                {errors.days}
              </p>
            ) : (
              <p className={styles.fieldHint}>
                From {TRIAL_DAYS_MIN} to {TRIAL_DAYS_MAX} days (default {TRIAL_DAYS_DEFAULT})
              </p>
            )}
          </div>

          <div className={shared.field}>
            <label htmlFor={`${uid}-contact`} className={shared.label}>
              Organization admin (contact) <span className={shared.req}>*</span>
            </label>
            <select
              id={`${uid}-contact`}
              className={`${shared.input} ${errors.contact ? shared.inputError : ""}`}
              value={contactId}
              onChange={(e) => {
                setContactId(e.target.value);
                setErrors((c) => ({ ...c, contact: undefined }));
                setMessage("");
              }}
              aria-required="true"
              aria-invalid={errors.contact ? "true" : undefined}
            >
              {options.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {contactLabel(c)}
                </option>
              ))}
            </select>
            {errors.contact ? (
              <p className={shared.fieldError} role="alert">
                {errors.contact}
              </p>
            ) : null}
            {chosen && chosen.unsubscribed ? (
              <p className={styles.fieldHint}>
                This contact has unsubscribed from sales emails. Check that they still expect this account.
              </p>
            ) : null}
          </div>

          <div className={shared.field}>
            <label className={styles.checkRow}>
              <input
                id={`${uid}-confirm`}
                type="checkbox"
                checked={confirmed}
                onChange={(e) => {
                  setConfirmed(e.target.checked);
                  setErrors((c) => ({ ...c, confirm: undefined }));
                }}
                aria-required="true"
              />
              <span>
                I understand: the lead becomes Won, an organization is created, the contact is emailed, and this
                cannot be undone.
              </span>
            </label>
            {errors.confirm ? (
              <p className={shared.fieldError} role="alert">
                {errors.confirm}
              </p>
            ) : null}
          </div>
        </div>
      )}
    </DialogShell>
  );
}
