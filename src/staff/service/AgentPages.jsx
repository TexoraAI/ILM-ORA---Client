"use client";
// Service agent.
import ListPage from "../shared/ListPage";
import JobBox from "../shared/JobBox";
import WhoAmI from "../shared/WhoAmI";
import IssuesView from "./IssuesView";
import s from "../leads/leads.module.css";
import { Gate } from "../shared/apiUi";
import RealIssues from "./RealIssues";
import RealCustomers from "./RealCustomers";

function SampleMyIssues() {
  return (
    <div className={s.page}>
      <WhoAmI />
      <JobBox />
      <IssuesView title="My issues" />
    </div>
  );
}

function SampleMyCustomers() {
  // The shared "My customers" description is about setup, so this page gives its own.
  return <ListPage title="My customers" description="Customers you look after. Open one to see what they asked for and their issues." columns={["Company", "Contact", "Interest", "Notes"]} filter={(l) => Boolean(l.handed)} />;
}

export function MyIssues() {
  return (
    <Gate flag="issues" real={<RealIssues mode="mine" title="My issues" text="Customer issues assigned to you." />}>
      <SampleMyIssues />
    </Gate>
  );
}

export function MyCustomers() {
  return (
    <Gate flag="issues" real={<RealCustomers title="My customers" text="Customers you look after." />}>
      <SampleMyCustomers />
    </Gate>
  );
}
