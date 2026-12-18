"use client";
// Service manager. Reassign and "Who handled this customer" live in the shared lead drawer.
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import { PI, SETTINGS, listLeads, listPeople, renewalInfo } from "../data/staffApi";
import { useData } from "../shared/actor";
import DashboardView from "../shared/DashboardView";
import ListPage from "../shared/ListPage";
import JobBox from "../shared/JobBox";
import WhoAmI from "../shared/WhoAmI";
import IssuesView from "./IssuesView";
import s from "../leads/leads.module.css";
import { Gate } from "../shared/apiUi";
import RealTeam from "../shared/RealTeam";
import { STAFF_MOCK } from "../data/mockFlag";
import RealIssues from "./RealIssues";
import RealCustomers from "./RealCustomers";
import RealRenewals from "./RealRenewals";
import RealServiceDashboard from "./RealServiceDashboard";

const inService = (l) => Boolean(l.handed);

function Heading({ title }) {
  return (
    <header className={s.header}><div className={s.headerText}>
      <h1 className={s.title}>{title}</h1>
      <p className={s.subtitle}>{PI[title]}</p>
    </div></header>
  );
}

function SampleDashboard() {
  return (
    <div className={s.page}>
      <Heading title="Dashboard" />
      <WhoAmI />
      <JobBox />
      <DashboardView />
    </div>
  );
}

function SampleIssues() {
  return <IssuesView title="Issues" />;
}

function SampleCustomers() {
  return <ListPage title="Customers" description="All customers in service and who looks after them." columns={["Company", "Interest", "Service"]} filter={inService} />;
}

const daysText = (r) => (r.ended ? `Ended ${-r.days} day${r.days === -1 ? "" : "s"} ago` : r.days === 0 ? "Ends today" : `Ends in ${r.days} day${r.days === 1 ? "" : "s"}`);

// Plans end 12 months after handover. Plans ending within SETTINGS.renewalReminderDays are marked and listed first.
function SampleRenewals() {
  const soon = (l) => renewalInfo(l)?.soon;
  const status = {
    key: "status", label: "Status",
    render: (l) => {
      const r = renewalInfo(l);
      if (!r) return "-";
      return r.soon || r.ended ? <Badge tone={r.ended ? "danger" : "warning"}>{daysText(r)}</Badge> : daysText(r);
    },
  };
  return (
    <ListPage
      title="Renewals"
      description={`Customers and when their 12 month plan ends. Plans ending within ${SETTINGS.renewalReminderDays} days are marked.`}
      columns={["Company", "Service", "Renewal"]}
      extra={[status]}
      filter={inService}
      sort={(a, b) => (soon(b) ? 1 : 0) - (soon(a) ? 1 : 0) || (a.planEnd || "9").localeCompare(b.planEnd || "9")}
    />
  );
}

// Real numbers from GET /dashboard/service (Step 11a) when the sample mode is off. 404 there shows "switched off".
export function Dashboard() {
  return STAFF_MOCK ? <SampleDashboard /> : <RealServiceDashboard />;
}

// Real list from GET /renewals (Step 10d) when the sample mode is off. 404 there shows "switched off".
export function Renewals() {
  return STAFF_MOCK ? <SampleRenewals /> : <RealRenewals />;
}

function SampleTeam() {
  const { data, loading, error } = useData(() => Promise.all([listPeople(), listLeads()]), []);
  const [people, leads] = data || [[], []];
  const rows = people.filter((p) => p.team === "svc").map((p) => ({
    name: p.name,
    prod: p.prod,
    records: leads.filter((l) => l.svc === p.name).length,
    availability: p.away ? "Away" : "Available",
  }));

  return (
    <div className={s.page}>
      <Heading title="Team" />
      {error ? <p className={s.errorBox} role="alert">{error}</p>
        : loading ? <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>
          : <ResponsiveTable rowKey="name" rows={rows} empty="No service agents yet." columns={[
            { key: "name", label: "Name", primary: true },
            { key: "prod", label: "Team" },
            { key: "records", label: "Records", numeric: true },
            { key: "availability", label: "Availability" },
          ]} />}
    </div>
  );
}

export function Issues() {
  return (
    <Gate flag="issues" real={<RealIssues mode="all" title="Issues" text="All customer issues." />}>
      <SampleIssues />
    </Gate>
  );
}

export function Customers() {
  return (
    <Gate flag="issues" real={<RealCustomers title="Customers" text="All customers in service and who looks after them." />}>
      <SampleCustomers />
    </Gate>
  );
}

// Real people and workload from GET /auth/sales/team (Step 10b). Sample mode keeps the sample page.
export function Team() {
  return STAFF_MOCK ? <SampleTeam /> : <RealTeam roles={["SERVICE_MANAGER", "SERVICE_AGENT"]} text="Your service people and their workload." />;
}
