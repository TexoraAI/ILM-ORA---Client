"use client";
import { useState } from "react";
import { DialogShell } from "./StageDialog";
import { logCall } from "./callsApi";
import { dealErrorMessage } from "../deal/quotesApi";
import { isClosedStage, lossReasonLabel, stageLabel } from "./leadConstants";
import { formatWhenIst } from "../deal/quoteConstants";
import shared from "./leads.module.css";

const OUTCOMES = [
  ["CONNECTED", "Connected"],
  ["NO_ANSWER", "No answer"],
  ["WRONG_NUMBER", "Wrong number"],
  ["NOT_INTERESTED", "Not interested"],
];

const COMING_SOON = /coming[\s_-]*soon/i;

function summary(r, canSendEmail) {
  const parts = [`Call logged. Contact attempts: ${r.contactAttempts}.`];
  if (r.lossReason) parts.push(`Lead is now ${stageLabel(r.stage)} (${lossReasonLabel(r.lossReason)}).`);
  if (r.nextFollowUpAt) parts.push(`Next follow-up: ${formatWhenIst(r.nextFollowUpAt)}.`);
  if (r.emailStatus && COMING_SOON.test(String(r.emailStatus))) {
    // No "coming soon" text: point to the Send email button, when the lead still has one.
    if (canSendEmail && !isClosedStage(r.stage)) parts.push('To email this contact, use "Send email" in the Emails box.');
  } else if (r.emailStatus) parts.push(`Email: ${r.emailStatus}.`);
  return parts.join(" ");
}

export default function CallDialog({ leadId, onClose, onDone, canSendEmail = false }) {
  const [outcome, setOutcome] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!outcome) return setError("Choose what happened on the call");
    setBusy(true);
    setError("");
    try {
      const body = { outcome };
      if (note.trim()) body.note = note.trim();
      onDone(summary(await logCall(leadId, body), canSendEmail));
    } catch (err) {
      setError(dealErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <DialogShell title="Log call" onClose={onClose} busy={busy} dirty={Boolean(outcome || note)} onSubmit={submit}
      footer={<>
        <button type="button" className={shared.btnGhost} onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className={shared.btnPrimary} disabled={busy}>{busy ? "Saving…" : "Log call"}</button>
      </>}>
      {error ? <div className={shared.dialogError} role="alert">{error}</div> : null}
      <label className={shared.field}>
        <span className={shared.label}>Outcome</span>
        <select className={shared.input} value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          <option value="">Choose an outcome</option>
          {OUTCOMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <label className={shared.field}>
        <span className={shared.label}>Note (optional)</span>
        <textarea className={`${shared.input} ${shared.textarea}`} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </DialogShell>
  );
}
