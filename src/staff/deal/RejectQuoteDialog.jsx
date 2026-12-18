"use client";
import { useState } from "react";
import { DialogShell } from "../leads/StageDialog";
import { rejectQuote, dealErrorMessage } from "./quotesApi";
import shared from "../leads/leads.module.css";

export default function RejectQuoteDialog({ quote, onClose, onDone, onStale }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await rejectQuote(quote.id, reason.trim());
      onDone();
    } catch (err) {
      setError(dealErrorMessage(err));
      setBusy(false);
      onStale();
    }
  };

  return (
    <DialogShell title={`Reject discount on ${quote.quoteNumber || "quote"}`} onClose={onClose} busy={busy} dirty={Boolean(reason)} onSubmit={submit}
      footer={<>
        <button type="button" className={shared.btnGhost} onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className={shared.btnPrimary} disabled={busy}>{busy ? "Saving…" : "Reject discount"}</button>
      </>}>
      {error ? <div className={shared.dialogError} role="alert">{error}</div> : null}
      <label className={shared.field}>
        <span className={shared.label}>Reason (optional)</span>
        <textarea className={`${shared.input} ${shared.textarea}`} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
    </DialogShell>
  );
}
