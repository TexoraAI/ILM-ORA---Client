"use client";
// Real demo lists for the demo person. Flag off or sample mode: the old screen (children) is shown.
import { useCallback, useEffect, useRef, useState } from "react";
import DemoCalendarGrid from "./DemoCalendarGrid";
import DoneDemoDialog from "./DoneDemoDialog";
import { listMyDemos, markNoShow, sendDemoReminder, DEMO_STATUS_LABELS } from "./demosApi";
import { dealErrorMessage } from "../deal/quotesApi";
import { formatWhenIst, parseServerDateTime } from "../deal/quoteConstants";
import { interestLabel } from "../leads/leadConstants";
import { useCrmFlags } from "../data/crmFlags";
import shared from "../leads/leads.module.css";
import styles from "../deal/deal.module.css";

const TITLES = { mine: "My demos", calendar: "Demo calendar", completed: "Completed demos" };
const OPENS_BEFORE_MS = 15 * 60 * 1000; // Done and No show open this long before the start

function List({ mode }) {
  const [date, setDate] = useState("");
  const [demos, setDemos] = useState(null);
  const [error, setError] = useState("");
  const [doneFor, setDoneFor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const request = useRef(0);
  const [only, setOnly] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const tooEarly = (d) => {
    const start = parseServerDateTime(d.startsAt);
    return Boolean(start) && now < start.getTime() - OPENS_BEFORE_MS;
  };

  const started = (d) => {
    const start = parseServerDateTime(d.startsAt);
    return Boolean(start) && now >= start.getTime();
  };
  const remind = async (d) => {
    if (busy || !window.confirm(`Email a demo reminder to ${d.company}?`)) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const r = await sendDemoReminder(d.id);
      setNotice(r.email === "SENT" ? `Reminder sent to ${d.company}.` : `Reminder for ${d.company} was not sent as a normal email. Status: ${r.email}.`);
    } catch (err) {
      window.alert(dealErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const load = useCallback(async () => {
    const id = ++request.current;
    setDemos(null);
    setError("");
    const params = { view: mode === "completed" ? "completed" : "upcoming" };
    if (date) params.date = date;
    try {
      let rows;
      if (only) {
        // Ask for cancelled demos. Both views are still read and filtered, for a server that ignores "status".
        const both = await Promise.all(["upcoming", "completed"].map((view) => listMyDemos({ ...params, view, status: "cancelled" })));
        rows = [...new Map(both.flat().map((d) => [d.id, d])).values()].filter((d) => d.status === only);
      } else {
        rows = await listMyDemos(params);
      }
      if (id === request.current) setDemos(rows);
    } catch (err) {
      if (id === request.current) setError(dealErrorMessage(err));
    }
  }, [mode, date, only]);

  useEffect(() => {
    load();
  }, [load]);

  const noShow = async (d) => {
    if (busy || !window.confirm(`Mark ${d.company} as no show?`)) return;
    setBusy(true);
    try {
      await markNoShow(d.id);
      await load();
    } catch (err) {
      setError(dealErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={shared.page}>
      <h1>{TITLES[mode]}</h1>
      {mode === "mine" ? (
        <label className={shared.field}>
          <span className={shared.label}>Show</span>
          <select className={shared.select} value={only} onChange={(e) => setOnly(e.target.value)}>
            <option value="">Upcoming</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>
      ) : null}
      {mode === "calendar" ? (
        <label className={shared.field}>
          <span className={shared.label}>Date</span>
          <input type="date" className={shared.input} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      ) : null}
      {error ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{error}</p>
          <button type="button" className={shared.btnGhost} onClick={load}>Retry</button>
        </div>
      ) : null}
      {notice ? <p role="status">{notice}</p> : null}
      {!demos && !error ? <p>Loading…</p> : null}
      {mode === "calendar" && demos ? <DemoCalendarGrid demos={demos} date={date} /> : null}
      {demos && demos.length === 0 ? <p className={styles.emptyText}>{only ? "No cancelled demos" : "No demos"}</p> : null}
      <ul className={styles.quoteList}>
        {(demos || []).map((d) => (
          <li key={d.id} className={styles.quoteItem}>
            <div className={styles.quoteTop}>
              <span className={styles.quoteNumber}>{d.company}</span>
              <span className={shared.badge}>{DEMO_STATUS_LABELS[d.status] || d.status}</span>
            </div>
            <dl className={styles.quoteMeta}>
              {[
                ["Date and time", formatWhenIst(d.startsAt)],
                ["Interest", d.interest ? interestLabel(d.interest) : "-"],
                ["Contact", d.contact || "-"],
                ["Industry", d.industry || "-"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {d.need ? <p className={styles.quoteNotes}>Need: {d.need}</p> : null}
            {d.status === "DONE" ? (
              <>
                <p className={styles.quoteNotes}>Interest level: {d.interestLevel ? d.interestLevel.charAt(0) + d.interestLevel.slice(1).toLowerCase() : "-"}</p>
                <p className={styles.quoteNotes}>Notes: {d.notes || "-"}</p>
                <p className={styles.quoteNotes}>Promised features: {d.promisedFeatures || "-"}</p>
              </>
            ) : null}
            {d.status === "SCHEDULED" && d.meetingLink && /^https?:\/\//i.test(d.meetingLink) ? (
              <p><a className={shared.btnPrimary} href={d.meetingLink} target="_blank" rel="noopener noreferrer">Join meeting</a></p>
            ) : null}
            {d.status === "SCHEDULED" ? (
              <>
                <div className={styles.quoteActions}>
                  {!started(d) ? (
                    <button type="button" className={styles.linkBtn} onClick={() => remind(d)} disabled={busy}>Email reminder to customer</button>
                  ) : null}
                  <button type="button" className={styles.linkBtn} onClick={() => setDoneFor(d)} disabled={busy || tooEarly(d)}>Mark done</button>
                  <button type="button" className={styles.linkBtn} onClick={() => noShow(d)} disabled={busy || tooEarly(d)}>No show</button>
                </div>
                {tooEarly(d) ? <p className={styles.hint}>Mark done and No show open 15 minutes before the start time.</p> : null}
              </>
            ) : null}
          </li>
        ))}
      </ul>
      {doneFor ? <DoneDemoDialog demo={doneFor} onClose={() => setDoneFor(null)} onDone={() => { setDoneFor(null); load(); }} /> : null}
    </div>
  );
}

export default function RealDemos({ mode, children }) {
  const flags = useCrmFlags();
  if (!flags.loaded) return <p>Loading…</p>;
  return flags.demos ? <List mode={mode} /> : children;
}
