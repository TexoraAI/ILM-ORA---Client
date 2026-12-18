"use client";
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { P, PI, assignTask, listLeads, listPeople, listTasks } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import PageHead from "./PageHead";
import s from "../leads/leads.module.css";

export default function TeamTasksPage() {
  const actor = useActor();
  const [f, setF] = useState({});
  const [note, setNote] = useState("");
  const { data, loading, error } = useData(() => Promise.all([listPeople(), listLeads(actor), listTasks()]), [actor.team, actor.name]);
  const [people, leads, tasks] = data || [[], [], []];
  const executives = people.filter((x) => x.team === "sales" && !x.blocked && (!f.product || x.prod === f.product));
  const linked = leads.filter((l) => f.to && l.sales === f.to).slice(0, 30);

  const field = (label, control) => <label className={s.field}><span className={s.label}>{label}</span>{control}</label>;
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const select = (key, label, options, onChange = set(key)) => field(label,
    <select className={s.select} value={f[key] || ""} onChange={onChange}><option value="">Select</option>{options}</select>);

  const submit = async () => {
    if (!f.product) return setNote("Choose the product team.");
    const r = await assignTask(actor, { to: f.to, title: (f.title || "").trim(), due: f.due, leadName: f.lead });
    setNote(r.message);
    if (r.ok) setF({});
  };

  return (
    <div className={s.page}>
      <PageHead title="Tasks" description={PI.Tasks} />
      {error || note ? <p className={s.notice} role="status">{error || note}</p> : null}
      <div className={s.formGrid}>
        {select("product", "1. Product team", P.map((x) => <option key={x}>{x}</option>), (e) => setF({ ...f, product: e.target.value, to: "", lead: "" }))}
        {select("to", "2. Executive", executives.map((x) => <option key={x.name} value={x.name}>{x.name} ({x.prods.join(", ")}){x.away ? " away" : ""}</option>), (e) => setF({ ...f, to: e.target.value, lead: "" }))}
        {field("3. Task", <input className={s.input} value={f.title || ""} onChange={set("title")} />)}
        {select("due", "4. Due", ["Today", "Tomorrow", "This week"].map((x) => <option key={x}>{x}</option>))}
        {select("lead", "Linked lead (optional)", linked.map((l) => <option key={l.id}>{l.co}</option>))}
        <button type="button" className={s.btnPrimary} onClick={submit}>Assign task</button>
      </div>
      <p className={s.muted}>The executive sees it under My tasks and in the dashboard count.</p>
      <ResponsiveTable rows={tasks} empty={loading ? "Loading…" : "No tasks yet."} columns={[
        { key: "to", label: "To", primary: true },
        { key: "title", label: "Task" },
        { key: "due", label: "Due" },
        { key: "lead", label: "Lead", render: (t) => t.lead || "-" },
        { key: "by", label: "By" },
        { key: "done", label: "Status", render: (t) => (t.done ? "Done" : "Open") },
      ]} />
    </div>
  );
}
