"use client";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { COL, PI, listLeads } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import s from "../leads/leads.module.css";

// Sample leads can be in the Demo stage with no booked slot. The demo spec makes one up
// from the lead number; its 10:00 is 10:30 here, the start of working time.
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const TIMES = ["10:30", "11:30", "14:00", "16:00"];
const slotOf = (l) => (l.slot ? l.slot.split(" ") : [DAYS[l.id % DAYS.length], TIMES[l.id % TIMES.length]]);

const COLUMNS = [
  { key: "day", label: "Day", render: (l) => slotOf(l)[0] },
  { key: "time", label: "Time", render: (l) => slotOf(l)[1] },
  { key: "company", label: "Company", primary: true, render: (l) => COL.Company(l) },
  { key: "interest", label: "Interest", render: (l) => COL.Interest(l) },
  { key: "industry", label: "Industry", render: (l) => COL.Industry(l) },
];

export default function DemoCalendar() {
  const actor = useActor();
  const { data, loading, error } = useData(() => listLeads(actor), [actor.team, actor.name]);
  const rows = (data || []).filter((l) => l.stage === "Demo" && !l.note && !l.noShow).slice(0, 25);

  return (
    <div className={s.page}>
      <header className={s.header}><div className={s.headerText}>
        <h1 className={s.title}>Calendar</h1>
        <p className={s.subtitle}>{PI.Calendar}</p>
      </div></header>
      {error ? <p className={s.errorBox} role="alert">{error}</p>
        : loading ? <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>
          : <ResponsiveTable columns={COLUMNS} rows={rows} empty="No demos booked." />}
    </div>
  );
}
