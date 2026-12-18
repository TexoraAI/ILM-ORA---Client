"use client";
// Reports, Team and Health checks: read-only tables.
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge, Panel } from "@/design-system";
import { PI, areaRead } from "../data/staffApi";
import { useData } from "../shared/actor";
import PageHead from "./PageHead";
import s from "../leads/leads.module.css";

const cols = (...pairs) => pairs.map(([key, label, numeric], i) => ({ key, label, numeric, primary: i === 0 }));

function useSales(name) {
  const { data, loading, error } = useData(() => areaRead("sales", name), [name]);
  return { data, empty: loading ? "Loading…" : "Nothing here yet.", error: error ? <p className={s.errorBox} role="alert">{error}</p> : null };
}

export function Reports() {
  const { data, empty, error } = useSales("reports");
  return (
    <div className={s.page}>
      <PageHead title="Reports" description={PI.Reports} />
      {error}
      <Panel title="By executive">
        <ResponsiveTable rowKey="name" empty={empty} rows={data?.byExecutive || []}
          columns={cols(["name", "Executive"], ["leads", "Leads", true], ["won", "Won", true], ["lost", "Lost", true], ["rate", "Won %", true], ["late", "Late", true])} />
      </Panel>
      <Panel title="By product">
        <ResponsiveTable rowKey="name" empty={empty} rows={data?.byProduct || []}
          columns={cols(["name", "Interest"], ["leads", "Leads", true], ["won", "Won", true], ["value", "Won value", true])} />
      </Panel>
    </div>
  );
}

export function Team() {
  const { data, empty, error } = useSales("team");
  return (
    <div className={s.page}>
      <PageHead title="Team" description={PI.Team} />
      {error}
      <ResponsiveTable rowKey="name" empty={empty} rows={data || []}
        columns={cols(["name", "Name"], ["team", "Team"], ["records", "Records", true], ["availability", "Availability"])} />
    </div>
  );
}

export function Health() {
  const { data, empty, error } = useSales("healthChecks");
  const columns = cols(["check", "Check"], ["result", "Result", true], ["detail", "Detail"], ["status", "Status"], ["todo", "What to do"]);
  columns[3].render = (r) => <Badge tone={r.status === "OK" ? "success" : "danger"}>{r.status}</Badge>;
  return (
    <div className={s.page}>
      <PageHead title="Health checks" description={PI["Health checks"]} />
      {error}
      <ResponsiveTable rowKey="check" empty={empty} rows={data || []} columns={columns} />
    </div>
  );
}
