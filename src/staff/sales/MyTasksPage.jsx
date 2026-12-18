"use client";
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { PI, areaRead, taskDone } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import LeadDrawer from "../shared/LeadDrawer";
import PageHead from "./PageHead";
import s from "../leads/leads.module.css";

export default function MyTasksPage() {
  const actor = useActor();
  const [openId, setOpenId] = useState(null);
  const { data, loading, error } = useData(() => areaRead("sales", "myTasks", actor), [actor.team, actor.name]);

  const status = (t) => {
    if (t.leadId) return <button type="button" className={s.btnGhost} onClick={() => setOpenId(t.leadId)}>Open the lead</button>;
    return t.done ? "Done" : <button type="button" className={s.btnPrimary} onClick={() => taskDone(actor, t.id)}>Mark done</button>;
  };

  return (
    <LeadDrawer leadId={openId} onClose={() => setOpenId(null)}>
      <div className={s.page}>
        <PageHead title="My tasks" description={PI["My tasks"]} />
        {error ? <p className={s.errorBox} role="alert">{error}</p> : null}
        <ResponsiveTable rows={data || []} empty={loading ? "Loading…" : "No tasks."} columns={[
          { key: "title", label: "Task", primary: true },
          { key: "by", label: "From" },
          { key: "due", label: "Due" },
          { key: "lead", label: "Lead", render: (t) => t.lead || "-" },
          { key: "status", label: "Status", render: status },
        ]} />
      </div>
    </LeadDrawer>
  );
}
