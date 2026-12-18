"use client";
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import * as api from "../data/staffApi";
import { useActor, useData } from "./actor";
import s from "../leads/leads.module.css";

export default function TeamMessagesPage() {
  const actor = useActor();
  const [f, setF] = useState({});
  const [note, setNote] = useState("");
  const { data, error } = useData(() => Promise.all([api.listMessages(actor), api.listRecipients(actor), api.listLeads(actor)]), [actor.team, actor.name]);
  const [box, to, leads] = data || [{ inbox: [], sent: [], unread: 0 }, [], []];
  const bind = (k) => ({ value: f[k] || "", onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const field = (label, control) => <label className={s.field}><span className={s.label}>{label}</span>{control}</label>;
  const send = async () => {
    const r = await api.sendMessage(actor, { ...f, urgent: f.priority === "Urgent" });
    setNote(r.message);
    if (r.ok) setF({});
  };
  const reply = async (m) => { setF({ to: m.from, subject: `Re: ${m.subject}` }); await api.markRead(actor, m.id); };

  return (
    <div className={s.page}>
      <h1 className={s.title}>Team messages</h1>
      <p className={s.subtitle}>{api.PI["Team messages"]}</p>
      {error || note ? <p className={s.notice} role="status">{error || note}</p> : null}
      <div className={s.formGrid}>
        {field("To", <select className={s.select} {...bind("to")}><option value="">Select</option>
          {to.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
          {f.to && !to.some((x) => x.value === f.to) ? <option value={f.to}>{api.lab(f.to)}</option> : null}</select>)}
        {field("Subject", <input className={s.input} {...bind("subject")} />)}
        {field("Message", <textarea className={s.textarea} {...bind("body")} />)}
        {field("About a customer (optional)", <select className={s.select} {...bind("customer")}><option value="">None</option>{leads.map((l) => <option key={l.id}>{l.co}</option>)}</select>)}
        {field("Priority", <select className={s.select} {...bind("priority")}><option>Normal</option><option>Urgent</option></select>)}
        <button type="button" className={s.btnPrimary} onClick={send}>Send message</button>
      </div>
      <h2>Inbox ({box.unread} unread)</h2>
      <ResponsiveTable rows={box.inbox.slice(0, 30)} empty="No messages yet." columns={[
        { key: "from", label: "From", primary: true, render: (m) => api.lab(m.from) },
        { key: "subject", label: "Subject", render: (m) => `${m.urgent ? "URGENT: " : ""}${m.subject}` },
        { key: "body", label: "Message" },
        { key: "customer", label: "Customer" },
        { key: "t", label: "Time", render: (m) => new Date(m.t).toLocaleString() },
        { key: "read", label: "Status", render: (m) => (m.read ? "Read" : "Unread") },
        { key: "act", label: "", render: (m) => <>
          <button type="button" className={s.btnGhost} onClick={() => api.markRead(actor, m.id)}>Mark read</button>
          <button type="button" className={s.btnGhost} onClick={() => reply(m)}>Reply</button></> },
      ]} />
      <h2>Sent</h2>
      <ResponsiveTable rows={box.sent.slice(0, 20)} empty="Nothing sent yet." columns={[
        { key: "to", label: "To", primary: true, render: (m) => api.lab(m.to) },
        { key: "subject", label: "Subject" },
        { key: "t", label: "Time", render: (m) => new Date(m.t).toLocaleString() },
        { key: "read", label: "Status", render: (m) => (m.read ? "Read" : "Not read yet") },
      ]} />
    </div>
  );
}
