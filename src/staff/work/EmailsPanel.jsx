"use client";

// Emails card for the lead detail page: the emails sent for this lead (newest first) and a "Send email" button.
// The list is GET /leads/{id}/emails ({ id, templateCode, subject, status, sentAt, sentByName }); the answer has
// no recipient field, so the recipient is not shown. Loaded again after every send (also after a failed one, which
// is stored as a FAILED row). Props: leadId, contacts (lead.contacts), canWrite, onChanged (optional: the page
// reloads the lead, whose timeline gets an EMAIL entry after a send).
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Mail, X } from "lucide-react";
import { useStaff } from "@/staff/StaffContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { listLeadEmails } from "./emailsApi";
import { emailStatusLabel, emailStatusTone, formatWhen, templateCodeLabel } from "./workConstants";
import ComposeEmailDialog from "./ComposeEmailDialog";
import shared from "@/staff/leads/leads.module.css";
import styles from "./work.module.css";

const NOTICE_MS = 8000;

export default function EmailsPanel({ leadId, contacts, canWrite = false, onChanged }) {
  const { can } = useStaff();
  const maySend = canWrite && can("leads:edit");
  const hasContactEmail = Array.isArray(contacts) && contacts.some((c) => c && typeof c.email === "string" && c.email.trim() !== "");

  const [emails, setEmails] = useState(null); // null until the first answer
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const requestRef = useRef(0);
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  const load = useCallback(async () => {
    if (!leadId) return;
    const id = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const raw = await listLeadEmails(leadId);
      if (id !== requestRef.current) return;
      if (!Array.isArray(raw)) throw new Error("Unexpected emails response");
      setEmails(raw);
    } catch (err) {
      if (id !== requestRef.current) return;
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    setEmails(null);
    setNotice("");
    setDialogOpen(false);
    load();
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const refresh = useCallback(() => {
    load();
    if (typeof onChangedRef.current === "function") onChangedRef.current();
  }, [load]);

  // The server says in the answer whether the email was only recorded (DRY_RUN) or really sent (SENT).
  const handleSent = (result) => {
    setDialogOpen(false);
    setNotice(
      result && result.status === "DRY_RUN"
        ? "Test mode: the email was not really sent"
        : "Email sent",
    );
    refresh();
  };

  const list = Array.isArray(emails) ? emails : [];

  return (
    <section className={styles.card} aria-labelledby="lead-emails-title">
      <div className={styles.cardHead}>
        <h2 id="lead-emails-title" className={styles.cardTitle}>
          Emails
        </h2>
        {maySend && hasContactEmail ? (
          <button type="button" className={shared.btnGhost} onClick={() => setDialogOpen(true)}>
            <Mail size={16} aria-hidden="true" />
            Send email
          </button>
        ) : null}
      </div>

      {notice ? (
        <div className={`${shared.notice} ${styles.panelNotice}`} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={shared.noticeText}>{notice}</span>
          <button type="button" className={shared.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {loading && emails === null ? (
        <div className={styles.skeleton} aria-busy="true" aria-label="Loading emails">
          <div className={shared.skelLine} style={{ width: "65%" }} />
          <div className={shared.skelLine} style={{ width: "40%" }} />
        </div>
      ) : error && emails === null ? (
        <div className={styles.inlineError} role="alert">
          <span>{error}</span>
          <button type="button" className={shared.btnGhost} onClick={load}>
            Retry
          </button>
        </div>
      ) : (
        <>
          {error ? (
            <div className={styles.inlineError} role="alert">
              <span>{error}</span>
              <button type="button" className={shared.btnGhost} onClick={load}>
                Retry
              </button>
            </div>
          ) : null}
          {list.length === 0 ? (
            <p className={styles.emptyText}>No emails sent yet</p>
          ) : (
            <ul className={styles.emailList}>
              {list.map((mail) => (
                <li key={mail.id} className={styles.emailItem}>
                  <div className={styles.emailTop}>
                    <span className={styles.emailSubject}>{mail.subject || templateCodeLabel(mail.templateCode)}</span>
                    <span className={`${shared.badge} ${shared[`tone_${emailStatusTone(mail.status)}`] || ""}`}>
                      {emailStatusLabel(mail.status)}
                    </span>
                  </div>
                  <p className={styles.emailMeta}>
                    <span>Template: {templateCodeLabel(mail.templateCode)}</span>
                    {mail.sentByName ? <span>By {mail.sentByName}</span> : null}
                    <span>{formatWhen(mail.sentAt)}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {dialogOpen && maySend ? (
        <ComposeEmailDialog
          leadId={leadId}
          contacts={Array.isArray(contacts) ? contacts : []}
          onClose={() => setDialogOpen(false)}
          onSent={handleSent}
          onFailed={refresh}
        />
      ) : null}
    </section>
  );
}
