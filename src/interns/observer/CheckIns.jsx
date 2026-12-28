"use client";
import * as api from "../api/internApi";
import { Loaded, Table } from "../ui/data";
import { col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";

export default function CheckIns() {
  return (
    <>
      <PageHeader title="Check-ins" />
      <Loaded k="obs-checkins" load={api.getObserverCheckins}>
        {(rows) => <Table rows={rows} emptyTitle="No check-ins" columns={[col("date", "Date"), col("internName", "Intern"), col("workedOn", "Worked on"), col("done", "What was done"),
          col("next", "Next", (c) => c.next || "None"), col("problem", "Problem", (c) => (c.problem ? `${c.problem}${c.problemSolved ? " (solved)" : ""}` : "None")), col("hours", "Hours")]} />}
      </Loaded>
    </>
  );
}
