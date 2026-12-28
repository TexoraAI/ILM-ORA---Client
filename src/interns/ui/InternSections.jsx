"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import ContentViewer, { StatusBadges, kindName } from "./ContentViewer";
import { Box, Loaded, Table } from "./data";

export const col = (key, label, render) => ({ key, label, render });

// One box with its own loading, error and empty state.
export const Part = ({ title, k, load, columns, empty, action }) => (
  <Box title={title} action={action}>
    <Loaded k={k} load={load}>{(rows) => <Table rows={rows} columns={columns.filter((c) => c.key !== "topic" || rows.some((r) => r.topicTitle || r.moduleTitle))} emptyTitle={empty} />}</Loaded>
  </Box>
);

// Modules, uploads, tasks and check-ins of one intern. courseNames: only a manager may read courses.
export default function InternSections({ internId, courseNames = false }) {
  const [viewing, setViewing] = useState(null);
  return (
    <>
      <Part title="Modules" k={`mod-${internId}`} load={() => api.getInternModules(internId, courseNames)} empty="No modules given" columns={[
        col("modules", "Modules"), col("dueDate", "Due"), col("status", "Status", (a) => `${a.status === "ACTIVE" ? "Active" : "Cancelled"}${a.overdueAtCancel && !a.waived ? " (still counts)" : ""}`), col("approvedPercent", "Approved", (a) => `${a.approvedPercent ?? 0}%`),
      ]} />
      <Part title="Uploaded items" k={`up-${internId}`} load={() => api.getInternContent(internId)} empty="Nothing uploaded" columns={[
        col("title", "Title"), col("date", "Date", (i) => i.submittedAt?.slice(0, 10) || "-"), col("topic", "Topic", (i) => i.topicTitle || i.moduleTitle || "-"), col("kind", "Kind", (i) => `${kindName(i)}, v${i.versionNo}`), col("status", "Status", (i) => <StatusBadges item={i} />),
        col("score", "Score", (i) => i.score ?? "None"), col("view", "", (i) => <Button size="sm" variant="secondary" onClick={() => setViewing(i.id)}>View</Button>),
      ]} />
      <Part title="Tasks" k={`task-${internId}`} load={() => api.getInternTasks(internId)} empty="No tasks" columns={[
        col("title", "Task"), col("givenByName", "Given by"), col("dueDate", "Due"), col("status", "Status"), col("note", "Note", (t) => t.note || "None"),
      ]} />
      <Part title="Check-ins" k={`ci-${internId}`} load={() => api.getInternCheckins(internId)} empty="No check-ins" columns={[
        col("date", "Date"), col("workedOn", "Worked on"), col("done", "Done"), col("next", "Next"), col("problem", "Problem", (c) => (c.problem ? `${c.problem}${c.problemSolved ? " (solved)" : ""}` : "None")), col("hours", "Hours"),
      ]} />
      {viewing && <ContentViewer id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
