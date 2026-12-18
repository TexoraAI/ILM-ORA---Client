"use client";
// Product routing explanation shown above the existing assignment rules (sample mode).
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Panel } from "@/design-system";
import { INT, PI, TEAMOF } from "../data/staffApi";
import s from "../leads/leads.module.css";

const goesTo = (i) => (i === "Request for Teaching" ? "Trainer reviewer" : TEAMOF[i] ? `${TEAMOF[i]} team` : "Sales manager");

export default function RoutingInfo() {
  return (
    <Panel title="Product routing">
      <p className={s.muted}>{PI["Routing rules"]}</p>
      <ResponsiveTable rowKey="interest" rows={INT.map((interest) => ({ interest, team: goesTo(interest) }))}
        columns={[{ key: "interest", label: "Interest", primary: true }, { key: "team", label: "Goes to" }]} />
    </Panel>
  );
}
