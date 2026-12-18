"use client";
// Move a scheduled demo to another person (Step 10d). Only CUSTOM demos ask for a person (manager); for the
// other products the server picks someone free. The time and meeting link do not change.
import { useEffect, useState } from "react";
import { DialogShell } from "../leads/StageDialog";
import { listAvailablePeople, moveDemo } from "./demosApi";
import { dealErrorMessage } from "../deal/quotesApi";
import { formatWhenIst } from "../deal/quoteConstants";
import shared from "../leads/leads.module.css";

export default function MoveDemoDialog({ demo, custom, onClose, onDone }) {
  const [people, setPeople] = useState(null);
  const [personId, setPersonId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!custom) return undefined;
    let live = true;
    listAvailablePeople(demo.startsAt).then(
      (free) => live && setPeople((Array.isArray(free) ? free : []).filter((p) => p.id !== demo.demoUserId)),
      (err) => {
        if (!live) return;
        setPeople([]);
        setError(err?.response?.status === 404 ? "Demo booking is switched off." : dealErrorMessage(err));
      },
    );
    return () => {
      live = false;
    };
  }, [custom, demo.startsAt, demo.demoUserId]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (custom && !personId) return setError("Choose the person who will give the demo");
    setBusy(true);
    setError("");
    try {
      const r = await moveDemo(demo.id, custom ? { demoUserId: Number(personId) } : undefined);
      onDone(`Demo moved${r && r.demoUserName ? ` to ${r.demoUserName}` : ""}. The time and meeting link are unchanged.`);
    } catch (err) {
      setError(err?.response?.status === 404 ? "Moving demos is not available (demo booking is switched off)." : dealErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <DialogShell title="Move demo" onClose={onClose} busy={busy} dirty={Boolean(personId)} onSubmit={submit}
      footer={<>
        <button type="button" className={shared.btnGhost} onClick={onClose} disabled={busy}>Close</button>
        <button type="submit" className={shared.btnPrimary} disabled={busy || (custom && !personId)}>{busy ? "Moving…" : "Move demo"}</button>
      </>}>
      {error ? <div className={shared.dialogError} role="alert">{error}</div> : null}
      <p className={shared.subtitle}>
        {formatWhenIst(demo.startsAt)}{demo.demoUserName ? ` with ${demo.demoUserName}` : ""}. The time and meeting link stay the same, and the customer gets no new email.
      </p>
      {custom ? (
        <label className={shared.field}>
          <span className={shared.label}>New demo person</span>
          <select className={shared.input} value={personId} onChange={(e) => setPersonId(e.target.value)} disabled={busy || people === null}>
            <option value="">{people === null ? "Loading…" : people.length ? "Choose a person" : "Nobody else is free at this time"}</option>
            {(people || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className={shared.subtitle}>People free at the time of this demo.</span>
        </label>
      ) : (
        <p className={shared.subtitle}>The system will pick another free person who has this product.</p>
      )}
    </DialogShell>
  );
}
