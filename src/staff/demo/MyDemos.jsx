"use client";
// Demos still to give. The prep card and the demo buttons live in the shared lead drawer.
import ListPage from "../shared/ListPage";
import JobBox from "../shared/JobBox";
import WhoAmI from "../shared/WhoAmI";
import s from "../leads/leads.module.css";

const toGive = (l) => l.stage === "Demo" && !l.note;

export default function MyDemos() {
  return (
    <div className={s.page}>
      <WhoAmI />
      <JobBox />
      <ListPage title="My demos" columns={["Company", "Contact", "Industry", "Interest", "Need"]} filter={toGive} />
    </div>
  );
}
