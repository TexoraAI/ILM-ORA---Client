"use client";
import { useCallback, useEffect, useState } from "react";
import BookDemoDialog from "./BookDemoDialog";
import MoveDemoDialog from "../demo/MoveDemoDialog";
import { listLeadDemos, cancelDemo, DEMO_STATUS_LABELS } from "../demo/demosApi";
import { dealErrorMessage } from "../deal/quotesApi";
import { formatWhenIst, parseServerDateTime } from "../deal/quoteConstants";
import shared from "./leads.module.css";
import styles from "../deal/deal.module.css";
import { interestLabel } from "./leadConstants";

export default function LeadDemosPanel({ lead, canWrite, isManager, onChanged }) {
  const [demos, setDemos] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState(null);
  const closed = ["WON", "LOST", "DISQUALIFIED"].includes(lead.stage);
  const scheduled = (demos || []).some((d) => d.status === "SCHEDULED");
  const mayBook = canWrite && !closed && !scheduled && demos !== null && (lead.interest !== "CUSTOM" || isManager);

  const load = useCallback(async () => {
    try {
      setDemos(await listLeadDemos(lead.id));
      setError("");
    } catch (err) {
      setError(dealErrorMessage(err));
    }
  }, [lead.id]);

  useEffect(() => {
    load();
  }, [load, lead.version, lead.updatedAt]);

  const changed = (message) => {
    setOpen(false);
    setNotice(message);
    load();
    onChanged();
  };

  // Move: scheduled demos that have not started. CUSTOM needs a manager (the server checks too).
  const canMove = (d) => {
    const start = parseServerDateTime(d.startsAt);
    return canWrite && d.status === "SCHEDULED" && Boolean(start) && start.getTime() > Date.now() && (lead.interest !== "CUSTOM" || isManager);
  };

  const cancel = async (demo) => {
    if (busy || !window.confirm("Cancel this demo?")) return;
    setBusy(true);
    try {
      await cancelDemo(demo.id);
      changed("Demo cancelled.");
    } catch (err) {
      setError(dealErrorMessage(err));
      load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.card} aria-label="Demos">
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>Demos</h2>
        {mayBook ? <button type="button" className={shared.btnPrimary} onClick={() => setOpen(true)}>Book demo</button> : null}
      </div>
      <div className={styles.stack}>
        {notice ? <p className={styles.hint} role="status">{notice}</p> : null}
        {error ? <div className={styles.inlineError} role="alert"><span>{error}</span></div> : null}
        {canWrite && lead.interest === "CUSTOM" && !isManager ? <p className={styles.hint}>A manager books demos for custom leads.</p> : null}
        {demos && demos.length === 0 ? <p className={styles.emptyText}>No demos yet</p> : null}
        <ul className={styles.quoteList}>
          {(demos || []).map((d) => (
            <li key={d.id} className={styles.quoteItem}>
              <div className={styles.quoteTop}>
                <span className={styles.quoteNumber}>{formatWhenIst(d.startsAt)}</span>
                <span className={shared.badge}>{DEMO_STATUS_LABELS[d.status] || d.status}</span>
              </div>
              <p className={styles.quoteNotes}>{d.demoUserName || "No demo person. Use Move to assign one."}</p>
              <p className={styles.quoteNotes}>Interest: {lead.interest ? interestLabel(lead.interest) : "-"}</p>
              {d.demoNeed ? <p className={styles.quoteNotes}>Need: {d.demoNeed}</p> : null}
              {d.notes ? <p className={styles.quoteNotes}>Notes: {d.notes}</p> : null}
              {d.promisedFeatures ? <p className={styles.quoteNotes}>Promised: {d.promisedFeatures}</p> : null}
              {d.interestLevel ? <p className={styles.quoteNotes}>Interest level: {d.interestLevel.toLowerCase()}</p> : null}
              {d.status === "SCHEDULED" && d.meetingLink && /^https?:\/\//i.test(d.meetingLink) ? (
                <p><a className={shared.btnPrimary} href={d.meetingLink} target="_blank" rel="noopener noreferrer">Join meeting</a></p>
              ) : null}
              {canWrite && d.status === "SCHEDULED" ? (
                <div className={styles.quoteActions}>
                  {canMove(d) ? <button type="button" className={styles.linkBtn} disabled={busy} onClick={() => setMoving(d)}>Move</button> : null}
                  <button type="button" className={`${styles.linkBtn} ${styles.linkBtnDanger}`} disabled={busy} onClick={() => cancel(d)}>Cancel demo</button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      {moving ? <MoveDemoDialog demo={moving} custom={lead.interest === "CUSTOM"} onClose={() => setMoving(null)} onDone={(m) => { setMoving(null); changed(m); }} /> : null}
      {open ? <BookDemoDialog lead={lead} isManager={isManager} onClose={() => setOpen(false)} onDone={changed} /> : null}
    </section>
  );
}
