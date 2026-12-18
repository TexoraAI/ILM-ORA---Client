"use client";
// <LeadDrawer leadId onClose>{list}</LeadDrawer>: the list, with the lead docked beside it.
import { useState } from "react";
import DockLayout from "../ui/DockLayout";
import * as api from "../data/staffApi";
import { useActor, useData } from "./actor";
import s from "../leads/leads.module.css";

function Detail({ lead: l }) {
  const actor = useActor();
  const { team } = actor;
  const [f, setF] = useState({});
  const [msg, setMsg] = useState("");
  const { data: people } = useData(api.listPeople, []);
  const { data: mails } = useData(() => api.listEmails(actor, l.id), [l.id]);
  const { data: tpls } = useData(() => api.listTemplates(actor, l.id), [l.id, team]);

  const run = async (fn, ...args) => { const r = await fn(actor, l.id, ...args); setMsg(r.message); if (r.ok) setF({}); };
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const input = (k, label, extra) => (
    <label className={s.field}><span className={s.label}>{label}</span><input className={s.input} value={f[k] || ""} onChange={set(k)} {...extra} /></label>
  );
  const select = (k, label, options) => (
    <label className={s.field}><span className={s.label}>{label}</span>
      <select className={s.select} value={f[k] || ""} onChange={set(k)}>
        <option value="">Select</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
  const btn = (label, onClick, primary, disabled) => (
    <button type="button" className={primary ? s.btnPrimary : s.btnGhost} onClick={onClick} disabled={disabled}>{label}</button>
  );
  const tick = (label, checked, onChange) => (
    <label key={label} className={s.toggle}><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}</label>
  );

  const open = !["Won", "Lost"].includes(l.stage);
  const showPrice = !["demo", "onb", "svc", "svm"].includes(team);
  const isManager = ["super", "sm", "om", "svm"].includes(team);
  const reTeam = isManager ? api.reassignTeam(actor, l) : "";
  const covering = (people || []).filter((p) => api.canReassignTo(reTeam, l, p));
  const customForSales = reTeam === "sales" && l.interest === "Custom";
  const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
  const steps = api.STEPS(l);
  const features = api.featOn(l);

  return (
    <div className={s.page}>
      <p className={s.subtitle}>{l.interest}, {api.status(l)}</p>
      {msg ? <p className={s.notice} role="status">{msg}</p> : null}
      <p>Contact: {l.contact}. Need: {l.need}.{l.note ? ` Demo notes: ${l.note}${l.lvl ? ` (${l.lvl} interest)` : ""}.` : ""}{l.prom ? ` Promised: ${l.prom}.` : ""}{showPrice && l.plan ? ` Quote: ${l.plan}, ${l.seats} seats, ${l.off}% discount.` : ""}{showPrice && l.approvedBy ? ` Discount approved by ${l.approvedBy}.` : ""}{showPrice && l.paidAt ? ` Paid ${rupees(l.paidAmount)} on ${api.fmtDate(l.paidAt)}.` : ""}{l.planEnd ? ` Plan ends ${api.fmtDate(l.planEnd)}.` : ""}</p>
      {l.email ? <p>{l.email} {l.phone}<br />Industry: {l.industry}<br />{l.info}</p> : null}
      <p className={s.muted}>Sales: {l.sales || "none"}, demo: {l.demo || "none"}, onboarding: {l.onb || "none"}, service: {l.svc || "none"}</p>

      <div className={s.formGrid}>
        {team === "sales" && l.stage === "New" && <>
          {l.att ? <p className={s.muted}>{l.att} of {api.SETTINGS.callAttempts} attempts done.</p> : null}
          {select("out", "Call result", ["Connected", "No answer", "Wrong number", "Not interested"])}
          {btn("Log call", () => run(api.logCall, f.out), true, !f.out)}
        </>}
        {team === "sales" && l.stage === "Contacted" && btn("Mark qualified", () => run(api.qualify), true)}
        {team === "sales" && l.stage === "Qualified" && <>
          {select("day", "Day", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])}
          {select("time", "Time", ["10:30", "11:30", "14:00", "16:00", "18:00"])}
          {btn("Book demo", () => run(api.bookDemo, f.day, f.time), true)}
        </>}
        {team === "sales" && l.stage === "Demo" && l.note && <>
          {select("plan", "Plan", api.SETTINGS.plans)}
          {input("seats", "Seats", { type: "number", min: 1 })}
          {input("discount", "Discount %", { type: "number", min: 0 })}
          {btn("Send quote", () => run(api.sendQuote, f), true, !f.plan || !f.seats)}
        </>}
        {team === "sales" && l.stage === "Demo" && l.noShow && <>
          <p className={`${s.notice} ${s.fieldFull}`}>The customer did not join the demo. Pick a new day and time.</p>
          {select("day", "New day", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])}
          {select("time", "New time", ["10:30", "11:30", "14:00", "16:00", "18:00"])}
          {btn("Rebook demo", () => run(api.rebookDemo, f.day, f.time), true, !f.day || !f.time)}
        </>}
        {team === "sales" && l.stage === "Proposal" && (l.ok === "wait" ? <p className={s.muted}>Waiting for approval.</p> : <>
          {input("paid", `Paid amount (blank = full quote ${rupees(api.dueAmount(l))})`, { type: "number", min: 1 })}
          {btn("Simulate customer payment", () => run(api.pay, f.paid), true)}
        </>)}
        {team === "sales" && open && <>
          {select("why", "Lost reason", ["No response", "Price", "Chose competitor", "Wrong product", "Spam"])}
          {btn("Mark lost", () => run(api.markLost, f.why), false, !f.why)}
        </>}
        {team === "demo" && !l.note && l.noShow && <p className={`${s.notice} ${s.fieldFull}`}>No show recorded. {l.sales || "The sales executive"} will rebook this demo. The demo goes ahead once it is rebooked.</p>}
        {team === "demo" && !l.note && !l.noShow && <>
          <p className={`${s.notice} ${s.fieldFull}`}>Prepare: {l.co}, {l.interest}, industry {l.industry || "not given"}. Need: {l.need}. Show only what this customer needs. Meeting link: {api.SUPPORT.meetingBase}{l.id}</p>
          {select("level", "Interest level (required)", api.INTEREST_LEVELS)}
          {input("notes", "Demo notes (required)")}
          {input("promised", "Features promised, comma separated")}
          {btn("Email reminder to customer", () => run(api.remind))}
          {btn("Demo done", () => run(api.demoDone, f), true)}
          {btn("No show: reschedule", () => run(api.noShow))}
        </>}
        {(team === "sm" || team === "super") && l.ok === "wait" && (team === "super" || l.off <= api.SETTINGS.discount.manager) && btn(`Approve ${l.off}% discount`, () => run(api.approve), true)}
        {team === "onb" && !l.handed && <>
          {api.FEAT[l.interest] ? <fieldset className={s.fieldFull}><legend>Features for this customer</legend>
            {api.FEAT[l.interest].map((x) => tick(x, features.includes(x), (on) => run(api.toggleFeature, x, on)))}
          </fieldset> : null}
          <fieldset className={s.fieldFull}><legend>Setup steps for {l.interest}</legend>
            {steps.map((x, i) => tick(x, l.checks.includes(i), (on) => run(api.toggleStep, i, on)))}
          </fieldset>
          {btn("Hand over: send login and guide", () => run(api.handOver), true, l.checks.length < steps.length)}
        </>}
        {(team === "svc" || team === "svm") && <>
          {btn("Simulate customer issue", () => run(api.raiseIssue, { source: "Staff" }))}
          {l.issues.map((x, i) => x.done ? <p key={i} className={s.muted}>Solved: {x.t}</p> : <span key={i}>{btn(`Resolve: ${x.t}`, () => run(api.resolveIssue, i), true)}</span>)}
        </>}
      </div>

      <div className={s.formGrid}>
        {input("note", "Note about this customer")}
        {btn("Add note", () => run(api.addNote, f.note))}
        {!isManager && team !== "fin" && btn("Ask my manager for help", () => run(api.askManager))}
        {reTeam ? <label className={s.field}><span className={s.label}>Reassign{customForSales ? " (Custom lead: any available sales executive)" : ""}</span>
          <select className={s.select} value="" onChange={(e) => run(api.reassign, e.target.value)}>
            <option value="">Choose</option>
            {covering.map((p) => <option key={p.name} value={p.name}>{p.name}{p.away ? " (away)" : ""}</option>)}
          </select>
        </label> : null}
      </div>

      {isManager && <section>
        <h3>Who handled this customer</h3>
        <ul>
          <li>Sales executive: {l.sales || "None"} ({l.stage})</li>
          <li>Demo person: {l.demo || "None"}{l.note ? ` (done: ${l.note})` : l.slot ? ` (booked ${l.slot})` : ""}</li>
          <li>Onboarding agent: {l.onb || "None"}{l.handed ? " (handed over)" : l.stage === "Won" ? ` (${l.checks.length} of ${steps.length} steps)` : ""}</li>
          <li>Service agent: {l.svc || "None"}{l.handed ? ` (${l.issues.filter((x) => !x.done).length} open issues)` : ""}</li>
          <li>Quote: {l.plan ? `${l.plan}, ${l.seats} seats, ${l.off}% discount${l.ok === "wait" ? " (waiting)" : ""}` : "None"}</li>
        </ul>
      </section>}

      <section>
        <h3>Emails</h3>
        <div className={s.formGrid}>
          <label className={s.field}><span className={s.label}>Template</span>
            <select className={s.select} value="" onChange={(e) => { const t = tpls.find((x) => x.name === e.target.value); if (t) setF((p) => ({ ...p, subject: t.subject, body: t.body })); }}>
              <option value="">Select</option>
              {(tpls || []).map((t) => <option key={t.name}>{t.name}</option>)}
            </select>
          </label>
          {input("subject", "Subject")}
          {input("body", "Message")}
          {btn("Send", () => run(api.sendEmail, f), true)}
          {btn("Simulate customer reply", () => run(api.simulateReply))}
        </div>
        <p className={s.muted}>Customer replies go to {api.replyAddress(l.id)} and appear here.</p>
        <ul>{(mails || []).map((m, i) => <li key={i}>{m.dir}: {m.subject}. {m.body} <span className={s.muted}>{m.status}, {new Date(m.t).toLocaleString()}</span></li>)}</ul>
      </section>

      <section>
        <h3>Activity timeline</h3>
        <ul className={s.muted}>{l.log.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </section>
    </div>
  );
}

export default function LeadDrawer({ leadId, onClose, children }) {
  const { data: lead } = useData(() => (leadId ? api.getLead(leadId) : Promise.resolve(null)), [leadId]);
  const shown = lead && lead.id === leadId ? lead : null;
  return (
    <DockLayout open={!!leadId} title={shown?.co || "Lead"} onClose={onClose} renderDock={() => (shown ? <Detail key={shown.id} lead={shown} /> : <p className={s.muted}>Loading…</p>)}>
      {children}
    </DockLayout>
  );
}
