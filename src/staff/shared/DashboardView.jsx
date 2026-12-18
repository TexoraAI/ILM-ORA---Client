"use client";
import { useState } from "react";
import { AlarmClock, BadgeCheck, Inbox, IndianRupee, LifeBuoy, ListChecks, UserPlus, Users } from "lucide-react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { StatCard, Panel } from "@/design-system";
import * as api from "../data/staffApi";
import { useActor, useData } from "./actor";
import LeadDrawer from "./LeadDrawer";
import { leadColumns } from "./ListPage";
import s from "../leads/leads.module.css";

const lakh = (list) => list.reduce((a, l) => a + l.val, 0) / 100000;
const OPS = ["sales", "demo", "onb", "svc"];

export default function DashboardView() {
  const actor = useActor();
  const { team, name } = actor;
  const [prod, setProd] = useState("");
  const [stage, setStage] = useState("");
  const [openId, setOpenId] = useState(null);
  const { data, loading, error } = useData(() => Promise.all([api.listLeads(actor), api.listPeople(), api.listMessages(actor), api.listTasks()]), [team, name]);
  const [all, people, messages, tasks] = data || [[], [], { unread: 0 }, []];

  const v = all.filter((l) => !prod || l.prod === prod);
  const open = v.filter((l) => !["Won", "Lost"].includes(l.stage));
  const issues = v.flatMap((l) => l.issues.filter((x) => !x.done));
  const wide = team === "sm" || team === "super";
  const show = (l) => setOpenId(l.id);
  const kpi = (label, numericValue, icon, colorKey = "blue") => ({ label, numericValue, icon, colorKey });
  const stats = [
    kpi("Unread messages", messages.unread, Inbox),
    ...(team === "svm" || team === "svc" ? [kpi("Open issues", issues.length, LifeBuoy), kpi("Late issues", issues.filter(api.slaLate).length, AlarmClock)] : []),
    ...(team === "sales" ? [kpi("My open tasks", tasks.filter((t) => t.to === name && !t.done).length, ListChecks)] : []),
    kpi("Open leads", open.length, Users),
    kpi("Unassigned", open.filter((l) => !l.sales).length, UserPlus),
    kpi("Late", v.filter((l) => l.late).length, AlarmClock),
    kpi("Need approval", v.filter((l) => l.ok === "wait").length, BadgeCheck),
    kpi("Won value (₹ lakh)", Math.round(lakh(v.filter((l) => l.stage === "Won"))), IndianRupee),
    kpi("Active customers", v.filter((l) => l.handed).length, Users),
  ];
  if (error) return <p className={s.errorBox} role="alert">{error}</p>;

  return (
    <LeadDrawer leadId={openId} onClose={() => setOpenId(null)}>
      <div className={s.page}>
        {wide && <select className={s.select} aria-label="Product" value={prod} onChange={(e) => setProd(e.target.value)}>
          <option value="">All products</option>
          {api.P.map((x) => <option key={x}>{x}</option>)}
        </select>}
        <div className="stat-grid">{stats.map((stat, i) => <StatCard key={stat.label} stat={stat} index={i} loading={loading} />)}</div>
        <Panel title="Pipeline by stage: click a stage to open its list">
          <div className={s.tabs}>
            {api.ST.map((x) => {
              const list = v.filter((l) => l.stage === x);
              return <button type="button" key={x} className={`${s.tab} ${stage === x ? s.tabActive : ""}`} onClick={() => setStage(stage === x ? "" : x)}>{x}: {list.length} (₹{lakh(list).toFixed(1)}L)</button>;
            })}
          </div>
          {stage && <ResponsiveTable columns={leadColumns(["Company", "Owner", "Stage"], show)} rows={v.filter((l) => l.stage === stage).slice(0, 25)} onRowClick={show} empty="Nothing here yet." />}
        </Panel>
        <Panel title="Needs attention first">
          <ResponsiveTable columns={leadColumns(["Company", "Owner", "Alert"], show)} rows={v.filter((l) => l.late || (!l.sales && !["Won", "Lost"].includes(l.stage))).slice(0, 6)} onRowClick={show} empty="Nothing here yet." />
        </Panel>
        {wide && <Panel title="Team workload">
          <ResponsiveTable rowKey="name" rows={people.filter((x) => OPS.includes(x.team) && (!prod || x.prod === prod))} columns={[
            { key: "name", label: "Person", primary: true },
            { key: "team", label: "Role", render: (x) => api.ROLES[x.team] },
            { key: "prods", label: "Products", render: (x) => x.prods.join(", ") },
            { key: "load", label: "Open work", numeric: true },
            { key: "max", label: "Maximum", numeric: true },
          ]} />
        </Panel>}
      </div>
    </LeadDrawer>
  );
}
