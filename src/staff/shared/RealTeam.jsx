"use client";
// Team page on GET /auth/sales/team (Step 10b). The server decides who each manager sees.
// role: only people with this role code are listed (null: everyone returned, for Sales: executives and demo persons).
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Head, LoadError, Skel, productLabel, useLoad } from "./apiUi";
import { getInsight, PATHS } from "./insightsApi";
import s from "../leads/leads.module.css";

const AVAIL = { AVAILABLE: ["Available", "tone_green"], AWAY: ["Away", "tone_amber"], BLOCKED: ["Blocked", "tone_red"] };
const roleName = (c) => String(c || "").toLowerCase().replace(/_/g, " ");

export default function RealTeam({ roles, text = "Your people and their workload." }) {
  const { data, error, status, reload } = useLoad(() => getInsight(PATHS.team, 0, 100), []);
  const rows = ((data && data.content) || []).filter((m) => !roles || (m.roles || []).some((r) => roles.includes(r)));
  return (
    <div className={s.page}>
      <Head title="Team" text={text} />
      {error ? <LoadError error={error} status={status} onRetry={reload} /> : !data ? <Skel /> : (
        <ResponsiveTable rowKey="userId" rows={rows} empty="Nobody here yet." columns={[
          { key: "name", label: "Name", primary: true, render: (m) => m.name },
          { key: "roles", label: "Role", render: (m) => (m.roles || []).map(roleName).join(", ") || "-" },
          { key: "products", label: "Products", render: (m) => (m.products || []).map(productLabel).join(", ") || "-" },
          { key: "openWork", label: "Open work", numeric: true, render: (m) => m.openWork },
          { key: "max", label: "Most at once", numeric: true, render: (m) => `${m.maxWorkload}${m.defaultMaximum ? " (default)" : ""}` },
          { key: "availability", label: "Availability", render: (m) => { const a = AVAIL[m.availability] || [m.availability || "-", "tone_gray"]; return <span className={`${s.badge} ${s[a[1]]}`}>{a[0]}</span>; } },
        ]} />
      )}
      {data && data.totalElements > data.content.length ? <p className={s.subtitle}>Showing the first {data.content.length} of {data.totalElements} people.</p> : null}
    </div>
  );
}
