"use client";
// Onboarding manager. Reassign and "Who handled this customer" live in the shared lead drawer.
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { PI, listLeads, listPeople, setupDueDate } from "../data/staffApi";
import { useData } from "../shared/actor";
import DashboardView from "../shared/DashboardView";
import ListPage from "../shared/ListPage";
import JobBox from "../shared/JobBox";
import WhoAmI from "../shared/WhoAmI";
import s from "../leads/leads.module.css";
import { Gate } from "../shared/apiUi";
import RealTeam from "../shared/RealTeam";
import { STAFF_MOCK } from "../data/mockFlag";
import RealOnboardings from "./RealOnboardings";
import RealHandedOver from "./RealHandedOver";
import RealOnboardingDashboard from "./RealOnboardingDashboard";

// True once the last day for setup (the 2nd working day after payment) is over.
const pastDue = (paidAt) => Date.now() > setupDueDate(paidAt).getTime();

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

function SampleCustomers() {
  return <ListPage title="Customers" columns={["Company", "Interest", "Agent", "Checklist", "Stage"]} filter={(l) => l.stage === "Won"} />;
}

// A lead paid in the app has paidAt (stored by the payment). Sample leads have none, so they keep the demo spec's rule (every third lead).
const late = (l) => l.stage === "Won" && !l.handed && (l.paidAt ? pastDue(l.paidAt) : l.id % 3 === 0);

function SampleDelayed() {
  return <ListPage title="Delayed" columns={["Company", "Agent", "Checklist", "Due"]} filter={late} />;
}

function SampleHandedOver() {
  return <ListPage title="Handed over" empty="Nothing handed over yet" columns={["Company", "Agent", "Service"]} filter={(l) => Boolean(l.handed)} />;
}

// Real numbers from GET /dashboard/onboarding (Step 11a) when the sample mode is off. 404 there shows "switched off".
export function Dashboard() {
  return STAFF_MOCK ? <SampleDashboard /> : <RealOnboardingDashboard />;
}

// Real list from GET /handed-over (Step 10d) when the sample mode is off. 404 there shows "switched off".
export function HandedOver() {
  return STAFF_MOCK ? <SampleHandedOver /> : <RealHandedOver />;
}

function SampleTeam() {
  const { data, loading, error } = useData(() => Promise.all([listPeople(), listLeads()]), []);
  const [people, leads] = data || [[], []];
  const rows = people.filter((p) => p.team === "onb").map((p) => ({
    name: p.name,
    prod: p.prod,
    records: leads.filter((l) => l.onb === p.name).length,
    availability: p.away ? "Away" : "Available",
  }));

  return (
    <div className={s.page}>
      <Heading title="Team" />
      {error ? <p className={s.errorBox} role="alert">{error}</p>
        : loading ? <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>
          : <ResponsiveTable rowKey="name" rows={rows} empty="No onboarding agents yet." columns={[
            { key: "name", label: "Name", primary: true },
            { key: "prod", label: "Team" },
            { key: "records", label: "Records", numeric: true },
            { key: "availability", label: "Availability" },
          ]} />}
    </div>
  );
}

export function Customers() {
  return (
    <Gate flag="onboarding" real={<RealOnboardings mode="all" title="Customers" text="All customers in onboarding." />}>
      <SampleCustomers />
    </Gate>
  );
}

export function Delayed() {
  return (
    <Gate flag="onboarding" real={<RealOnboardings mode="delayed" title="Delayed" text="Open onboardings past their due time." />}>
      <SampleDelayed />
    </Gate>
  );
}

// Real people and workload from GET /auth/sales/team (Step 10b). Sample mode keeps the sample page.
export function Team() {
  return STAFF_MOCK ? <SampleTeam /> : <RealTeam roles={["ONBOARDING_MANAGER", "ONBOARDING_AGENT"]} text="Your onboarding people and their workload." />;
}
