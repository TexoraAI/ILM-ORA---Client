"use client";
import { useEffect, useState } from "react";
import { DialogShell } from "./StageDialog";
import { bookDemo, listAvailablePeople, listTeam } from "../demo/demosApi";
import { dealErrorMessage } from "../deal/quotesApi";
import shared from "./leads.module.css";

// CUSTOM leads: only a manager books and must choose the person (demoUserId).
export default function BookDemoDialog({ lead, isManager, onClose, onDone }) {
  const needsPerson = lead.interest === "CUSTOM" && isManager;
  const [v, setV] = useState({ startsAt: "", meetingLink: "", demoNeed: "", demoUserId: "" });
  const [team, setTeam] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((c) => ({ ...c, [k]: e.target.value }));

  // Step 10C: with a date and time chosen, only people who are free then are listed.
  // Older server (404): the full team list, as before.
  const [freeOnly, setFreeOnly] = useState(false);
  useEffect(() => {
    if (!needsPerson) return undefined;
    let live = true;
    const load = async () => {
      try {
        if (v.startsAt) {
          const free = await listAvailablePeople(`${v.startsAt}:00+05:30`);
          if (live) {
            setTeam((Array.isArray(free) ? free : []).map((p) => ({ userId: p.id, name: p.name })));
            setFreeOnly(true);
            setError("");
          }
          return;
        }
        const d = await listTeam();
        if (live) {
          setTeam(Array.isArray(d) ? d : d.items || d.content || []);
          setFreeOnly(false);
        }
      } catch (err) {
        if (!live) return;
        if (v.startsAt && err?.response?.status === 404) {
          listTeam().then((d) => live && setTeam(Array.isArray(d) ? d : d.items || d.content || []), () => {});
          setFreeOnly(false);
        } else {
          setError(dealErrorMessage(err));
        }
      }
    };
    load();
    return () => {
      live = false;
    };
  }, [needsPerson, v.startsAt]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!v.startsAt || !v.meetingLink.trim()) return setError("Enter the date, time and meeting link");
    if (needsPerson && !v.demoUserId) return setError("Choose the person who gives the demo");
    const body = { startsAt: `${v.startsAt}:00+05:30`, meetingLink: v.meetingLink.trim() };
    if (v.demoNeed.trim()) body.demoNeed = v.demoNeed.trim();
    if (needsPerson) body.demoUserId = Number(v.demoUserId);
    setBusy(true);
    setError("");
    try {
      const r = await bookDemo(lead.id, body);
      const who = r.demo && r.demo.demoUserName ? ` with ${r.demo.demoUserName}` : "";
      onDone(`Demo booked${who}. Invitation email: ${r.invitationEmail}.`);
    } catch (err) {
      setError(dealErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <DialogShell title="Book demo" onClose={onClose} busy={busy} dirty={Boolean(v.startsAt || v.meetingLink || v.demoNeed)} onSubmit={submit}
      footer={<>
        <button type="button" className={shared.btnGhost} onClick={onClose} disabled={busy}>Close</button>
        <button type="submit" className={shared.btnPrimary} disabled={busy}>{busy ? "Booking…" : "Book demo"}</button>
      </>}>
      {error ? <div className={shared.dialogError} role="alert">{error}</div> : null}
      <label className={shared.field}>
        <span className={shared.label}>Date and time (India)</span>
        <input type="datetime-local" className={shared.input} value={v.startsAt} onChange={set("startsAt")} />
      </label>
      <label className={shared.field}>
        <span className={shared.label}>Meeting link</span>
        <input type="url" className={shared.input} value={v.meetingLink} onChange={set("meetingLink")} />
      </label>
      {needsPerson ? (
        <label className={shared.field}>
          <span className={shared.label}>Demo person</span>
          <select className={shared.input} value={v.demoUserId} onChange={set("demoUserId")}>
            <option value="">{freeOnly && !team.length ? "Nobody is free at this time" : "Choose a person"}</option>
            {team.map((m) => <option key={m.userId} value={m.userId}>{m.name}{m.roles ? ` (${m.roles.join(", ")})` : ""}</option>)}
          </select>
          {needsPerson ? <span className={shared.subtitle}>{freeOnly ? "People free at the chosen time." : "Choose the date and time to see who is free."}</span> : null}
        </label>
      ) : null}
      <label className={shared.field}>
        <span className={shared.label}>What they want to see (optional, do not write prices)</span>
        <textarea className={`${shared.input} ${shared.textarea}`} rows={3} value={v.demoNeed} onChange={set("demoNeed")} />
      </label>
    </DialogShell>
  );
}
