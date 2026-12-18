"use client";
// Onboarding agent. Features, setup steps and Hand over live in the shared lead drawer.
import ListPage from "../shared/ListPage";
import JobBox from "../shared/JobBox";
import WhoAmI from "../shared/WhoAmI";
import s from "../leads/leads.module.css";
import { Gate } from "../shared/apiUi";
import RealOnboardings from "./RealOnboardings";

// Real screen while onboarding_enabled is on; otherwise the sample screen below.
const gated = (mode, title, text, Sample) => function Page() {
  return (
    <Gate flag="onboarding" real={<RealOnboardings mode={mode} title={title} text={text} />}>
      <Sample />
    </Gate>
  );
};

const inSetup = (l) => l.stage === "Won" && !l.handed;
const handedOver = (l) => Boolean(l.handed);

function SampleMyCustomers() {
  return (
    <div className={s.page}>
      <WhoAmI />
      <JobBox />
      <ListPage title="My customers" columns={["Company", "Contact", "Email", "Industry", "Need", "Notes", "Checklist"]} filter={inSetup} />
    </div>
  );
}

function SampleChecklist() {
  return <ListPage title="Checklist" columns={["Company", "Checklist", "Due"]} filter={inSetup} />;
}

function SampleCompleted() {
  // The shared "Completed" description is about demos, so this page gives its own.
  return <ListPage title="Completed" description="Customers you have set up and handed over." columns={["Company", "Service"]} filter={handedOver} />;
}

export const MyCustomers = gated("open", "My customers", "Customers you are onboarding.", SampleMyCustomers);
export const Checklist = gated("open", "Checklist", "Open a customer to tick setup steps and features, then hand over.", SampleChecklist);
export const Completed = gated("done", "Completed", "Customers whose checklist is complete.", SampleCompleted);
