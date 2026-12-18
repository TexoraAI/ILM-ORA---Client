"use client";
// Team messages on the real API (Step 9A): inbox, sent, thread, reply, new message, unread.
// Shown only while team_messages_enabled is on (see app/staff/messages/page.jsx).
import { useEffect, useRef, useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Head, LoadError, PagedPager, Skel, Tabs, errText, fmt, productLabel, statusOf, useLoad } from "./apiUi";
import {
  BODY_MAX, PRIORITY_LABELS, SUBJECT_MAX, announceMessagesChanged, getMessage, getRecipients, getUnreadCount,
  listInbox, listSent, markMessageRead, replyMessage, sendMessage,
} from "./messagesApi";
import s from "../leads/leads.module.css";

const names = (list) => (list || []).map((n) => n.name || "Former staff").join(", ") || "-";
const sender = (m) => (m.sender && m.sender.name) || "Former staff";
const OFF = "Team messages are switched off.";
const tone = (p) => (p === "URGENT" ? s.tone_red : p === "HIGH" ? s.tone_orange : s.tone_gray);

function Priority({ value }) {
  return value && value !== "NORMAL" ? <span className={`${s.badge} ${tone(value)}`}>{PRIORITY_LABELS[value] || value}</span> : null;
}

function Compose({ onSent }) {
  const { data, error, status } = useLoad(getRecipients, []);
  const [f, setF] = useState({ userIds: [], roles: [], products: [], subject: "", body: "", priority: "NORMAL" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: "", bad: false });
  const lock = useRef(false);
  const toggle = (key, value) =>
    setF((c) => ({ ...c, [key]: c[key].includes(value) ? c[key].filter((x) => x !== value) : [...c[key], value] }));

  const submit = async (e) => {
    e.preventDefault();
    if (lock.current) return;
    const count = f.userIds.length + f.roles.length + f.products.length;
    if (!count) return setMsg({ text: "Choose at least one person or group.", bad: true });
    if (!f.subject.trim()) return setMsg({ text: "Enter a subject.", bad: true });
    if (!f.body.trim()) return setMsg({ text: "Write a message.", bad: true });
    lock.current = true;
    setBusy(true);
    setMsg({ text: "", bad: false });
    try {
      await sendMessage({ ...f, subject: f.subject.trim(), body: f.body.trim() });
      setF({ userIds: [], roles: [], products: [], subject: "", body: "", priority: "NORMAL" });
      announceMessagesChanged();
      onSent();
    } catch (err) {
      setMsg({ text: errText(err), bad: true });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  if (error) return <LoadError error={error} status={status} offText={OFF} />;
  if (!data) return <Skel />;
  const check = (key, value, label) => (
    <label key={`${key}-${value}`} className={s.toggle}>
      <input type="checkbox" checked={f[key].includes(value)} onChange={() => toggle(key, value)} disabled={busy} />
      <span>{label}</span>
    </label>
  );
  return (
    <form className={s.formGrid} onSubmit={submit} noValidate>
      {msg.text ? <p className={msg.bad ? s.errorBox : s.notice} role={msg.bad ? "alert" : "status"}>{msg.text}</p> : null}
      <fieldset className={s.field}>
        <legend className={s.label}>To (people)</legend>
        {(data.people || []).length ? (data.people || []).map((p) => check("userIds", p.id, `${p.name}${p.superAdmin ? " (Super admin)" : p.roles && p.roles.length ? ` (${p.roles.join(", ")})` : ""}`)) : <span className={s.subtitle}>Nobody else can receive messages.</span>}
      </fieldset>
      {(data.roles || []).length ? (
        <fieldset className={s.field}>
          <legend className={s.label}>Or a whole role</legend>
          {data.roles.map((g) => check("roles", g.code, `${g.code} (${g.members})`))}
        </fieldset>
      ) : null}
      {(data.products || []).length ? (
        <fieldset className={s.field}>
          <legend className={s.label}>Or a whole product team</legend>
          {data.products.map((g) => check("products", g.code, `${productLabel(g.code)} (${g.members})`))}
        </fieldset>
      ) : null}
      <span className={s.subtitle}>Roles and products are turned into the people in them now. People who join later do not see this message.</span>
      <label className={s.field}>
        <span className={s.label}>Subject</span>
        <input className={s.input} value={f.subject} maxLength={SUBJECT_MAX} onChange={(e) => setF({ ...f, subject: e.target.value })} disabled={busy} />
      </label>
      <label className={s.field}>
        <span className={s.label}>Message</span>
        <textarea className={s.textarea} rows={5} value={f.body} maxLength={BODY_MAX} onChange={(e) => setF({ ...f, body: e.target.value })} disabled={busy} />
        <span className={s.subtitle}>{f.body.length} / {BODY_MAX}</span>
      </label>
      <label className={s.field}>
        <span className={s.label}>Priority</span>
        <select className={s.select} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} disabled={busy}>
          {Object.entries(PRIORITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <div><button type="submit" className={s.btnPrimary} disabled={busy}>{busy ? "Sending…" : "Send message"}</button></div>
    </form>
  );
}

// One message and the thread it belongs to. Opening marks it read (the server does not do that by itself).
function Thread({ id, onBack, onChanged }) {
  const { data, error, status, reload } = useLoad(() => getMessage(id), [id]);
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const lock = useRef(false);
  const marked = useRef("");

  useEffect(() => {
    if (!data || !data.message || data.message.read || marked.current === id) return;
    marked.current = id;
    markMessageRead(id).then(() => { announceMessagesChanged(); onChanged(); }, () => {});
  }, [data, id, onChanged]);

  const reply = async (e) => {
    e.preventDefault();
    if (lock.current) return;
    if (!body.trim()) return setMsg("Write a reply.");
    lock.current = true;
    setBusy(true);
    setMsg("");
    try {
      await replyMessage(id, { body: body.trim(), ...(priority ? { priority } : {}) });
      setBody("");
      setPriority("");
      announceMessagesChanged();
      reload();
      onChanged();
    } catch (err) {
      setMsg(errText(err)); // 409: nobody left to reply to
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <div>
      <button type="button" className={s.btnGhost} onClick={onBack}>Back to the list</button>
      {error ? <LoadError error={error} status={status} onRetry={reload} offText={OFF} /> : !data ? <Skel /> : (
        <>
          <h2>{data.message.subject}</h2>
          {(data.messages || []).map((m) => (
            <article key={m.id} className={s.field} style={{ borderBottom: "1px solid var(--border, #e5e7eb)", paddingBottom: 12 }}>
              <p className={s.subtitle}>
                <strong>{sender(m)}</strong> to {names(m.recipients)} · {fmt(m.createdAt)} <Priority value={m.priority} />
              </p>
              {/* Plain text only, line breaks kept. */}
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }}>{m.body}</p>
              {m.leadId ? <p className={s.subtitle}>About a lead (open it from Leads): {m.leadId}</p> : null}
            </article>
          ))}
          <form onSubmit={reply} noValidate className={s.formGrid}>
            <p className={s.subtitle}>A reply goes to the sender and everyone who got the message, not to you.</p>
            {msg ? <p className={s.errorBox} role="alert">{msg}</p> : null}
            <label className={s.field}>
              <span className={s.label}>Reply</span>
              <textarea className={s.textarea} rows={3} value={body} maxLength={BODY_MAX} onChange={(e) => setBody(e.target.value)} disabled={busy} />
            </label>
            <label className={s.field}>
              <span className={s.label}>Priority</span>
              <select className={s.select} value={priority} onChange={(e) => setPriority(e.target.value)} disabled={busy}>
                <option value="">Same as the message</option>
                {Object.entries(PRIORITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <div><button type="submit" className={s.btnPrimary} disabled={busy}>{busy ? "Sending…" : "Send reply"}</button></div>
          </form>
        </>
      )}
    </div>
  );
}

function Box({ sent, onOpen, refreshKey }) {
  const [page, setPage] = useState(0);
  const { data, error, status, reload } = useLoad(() => (sent ? listSent(page) : listInbox(page)), [sent, page, refreshKey]);
  if (error) return <LoadError error={error} status={status} onRetry={reload} offText={OFF} />;
  if (!data) return <Skel />;
  const rows = data.content || [];
  return (
    <>
      <ResponsiveTable rowKey="id" rows={rows} empty={sent ? "Nothing sent yet." : "No messages yet."} columns={[
        { key: "who", label: sent ? "To" : "From", primary: true, render: (m) => (sent ? names(m.recipients) : sender(m)) },
        { key: "subject", label: "Subject", render: (m) => <span style={!sent && !m.read ? { fontWeight: 700 } : undefined}>{m.subject} <Priority value={m.priority} /></span> },
        { key: "createdAt", label: "Time", render: (m) => fmt(m.createdAt) },
        ...(sent ? [] : [{ key: "read", label: "Status", render: (m) => (m.read ? "Read" : "Unread") }]),
        { key: "open", label: "", render: (m) => <button type="button" className={s.btnGhost} onClick={() => onOpen(m.id)}>Open</button> },
      ]} />
      <PagedPager data={data} onPage={setPage} />
    </>
  );
}

export default function RealMessages() {
  const [tab, setTab] = useState("inbox");
  const [openId, setOpenId] = useState("");
  const [note, setNote] = useState("");
  const [tick, setTick] = useState(0);
  const [unread, setUnread] = useState(null);
  const refresh = () => {
    setTick((t) => t + 1);
    getUnreadCount().then((r) => setUnread(Number(r && r.count) || 0), () => {});
  };
  useEffect(() => { refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={s.page}>
      <Head title="Team messages" text={unread ? `${unread} unread` : "Messages between staff."} />
      {note ? <p className={s.notice} role="status">{note}</p> : null}
      {openId ? (
        <Thread id={openId} onBack={() => setOpenId("")} onChanged={refresh} />
      ) : (
        <>
          <Tabs tabs={[["inbox", `Inbox${unread ? ` (${unread})` : ""}`], ["sent", "Sent"], ["new", "New message"]]} value={tab} onChange={(t) => { setNote(""); setTab(t); }} />
          {tab === "new" ? (
            <Compose onSent={() => { setNote("Message sent."); setTab("sent"); refresh(); }} />
          ) : (
            <Box sent={tab === "sent"} onOpen={setOpenId} refreshKey={tick} />
          )}
        </>
      )}
    </div>
  );
}
