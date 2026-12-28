"use client";
import { useState } from "react";
import { DialogShell } from "../leads/StageDialog";
import { markDone } from "./demosApi";
import { dealErrorMessage } from "../deal/quotesApi";
import shared from "../leads/leads.module.css";

export default function DoneDemoDialog({ demo, onClose, onDone }) {
  const [v, setV] = useState({ notes: "", interestLevel: "", promisedFeatures: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((c) => ({ ...c, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!v.notes.trim()) return setError("Notes are required");
    if (!v.interestLevel) return setError("Choose an interest level");
    setBusy(true);
    setError("");
    const body = {};
    Object.entries(v).forEach(([k, x]) => x.trim() && (body[k] = x.trim()));
    try {
      await markDone(demo.id, body);
      onDone();
    } catch (err) {
      setError(dealErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <DialogShell title={`Demo done: ${demo.company || ""}`} onClose={onClose} busy={busy} dirty={Object.values(v).some(Boolean)} onSubmit={submit}
      footer={<>
        <button type="button" className={shared.btnGhost} onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className={shared.btnPrimary} disabled={busy}>{busy ? "Saving…" : "Mark done"}</button>
      </>}>
      {error ? <div className={shared.dialogError} role="alert">{error}</div> : null}
      <label className={shared.field}>
        <span className={shared.label}>Notes <span className={shared.req}>*</span></span>
        <textarea className={`${shared.input} ${shared.textarea}`} rows={3} required maxLength={4000} value={v.notes} onChange={set("notes")} />
      </label>
      <label className={shared.field}>
        <span className={shared.label}>Interest level <span className={shared.req}>*</span></span>
        <select className={shared.input} value={v.interestLevel} onChange={set("interestLevel")}>
          <option value="">Choose</option>
          <option value="HOT">Hot</option>
          <option value="WARM">Warm</option>
          <option value="COLD">Cold</option>
        </select>
      </label>
      <label className={shared.field}>
        <span className={shared.label}>Promised features</span>
        <textarea className={`${shared.input} ${shared.textarea}`} rows={2} value={v.promisedFeatures} onChange={set("promisedFeatures")} />
      </label>
    </DialogShell>
  );
}
