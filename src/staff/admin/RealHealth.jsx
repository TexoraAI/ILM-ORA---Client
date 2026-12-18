"use client";
// Health checks (Step 10b): ten checks, OK when the result is 0, else ACTION. Fits one page.
import InsightsList from "../shared/InsightsList";
import { Head } from "../shared/apiUi";
import { PATHS } from "../shared/insightsApi";
import s from "../leads/leads.module.css";

export default function RealHealth() {
  return (
    <div className={s.page}>
      <Head title="Health checks" text="Gaps in lead data, follow-ups and system jobs. Read only." />
      <InsightsList path={PATHS.health} rowKey="code" size={100} empty="No checks." columns={[
        { key: "name", label: "Check", primary: true, render: (r) => r.name },
        { key: "result", label: "Result", numeric: true, render: (r) => r.result },
        { key: "status", label: "Status", render: (r) => <span className={`${s.badge} ${r.status === "OK" ? s.tone_green : s.tone_orange}`}>{r.status === "OK" ? "OK" : "Action needed"}</span> },
        { key: "detail", label: "Detail", render: (r) => r.detail || "-" },
        { key: "whatToDo", label: "What to do", render: (r) => (r.status === "OK" ? "-" : r.whatToDo || "-") },
      ]} />
    </div>
  );
}
