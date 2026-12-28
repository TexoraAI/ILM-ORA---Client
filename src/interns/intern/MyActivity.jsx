"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import ContentViewer, { StatusBadges, kindName } from "../ui/ContentViewer";
import { Box, Loaded, Table } from "../ui/data";
import { col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";

const TYPES = { COMPETENCY: "New competency", CLOSE_RESULT: "Test result check", RETEST: "Another try", CHANGE_COMPETENCY: "Different competency", EDIT_CONTENT: "Edit an item", DELETE_CONTENT: "Delete an item" };

const REQUEST_STATUS = { OPEN: "Waiting", APPROVED: "Approved", REFUSED: "Refused" };
const WITH = { MANAGER: "your manager", ADMIN: "Admin" };

export default function MyActivity() {
  const [viewing, setViewing] = useState(null);
  return (
    <>
      <PageHeader title="My Activity" />
      <Loaded k="my-activity" load={api.getMyActivity}>
        {({ content, tasks, checkins, requests }) => {
          const rows = [
            ...content.map((i) => ({ id: `c-${i.id}`, date: i.submittedAt?.slice(0, 10) || "", type: `${kindName(i)}, v${i.versionNo}`, title: i.topicTitle ? `${i.title} (${i.topicTitle})` : i.title, status: i.hidden ? "Deleted" : <StatusBadges item={i} />, score: i.status === "APPROVED" ? i.score : null, view: i.hidden ? null : i.id })),
            ...tasks.map((t) => ({ id: `t-${t.id}`, date: t.doneDate || "", type: "Task", title: t.title, status: { TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done", CANCELLED: "Cancelled" }[t.status] || t.status })),
            ...checkins.map((c) => ({ id: `k-${c.id}`, date: c.date, type: "Check-in", title: c.done, status: "Sent" })),
          ].sort((a, b) => b.date.localeCompare(a.date));
          return (
            <>
              <Box title="Everything I added">
                <Table rows={rows} emptyTitle="Nothing added yet" columns={[col("date", "Date", (r) => r.date || "None"), col("type", "Type"), col("title", "Title"), col("status", "Status"), col("score", "Score", (r) => r.score ?? "None"), col("view", "", (r) => r.view && <Button size="sm" variant="secondary" aria-label={`View ${r.title}`} onClick={() => setViewing(r.view)}>View</Button>)]} />
              </Box>
              <Box title="My requests">
                <Table rows={requests} emptyTitle="No requests" columns={[col("date", "Date", (r) => r.createdAt?.slice(0, 10) || "-"), col("type", "Request", (r) => `${TYPES[r.type] || r.type}${r.contentTitle ? `: ${r.contentTitle}` : ""}`), col("status", "Status", (r) => (r.status === "OPEN" && WITH[r.stage] ? `Waiting for ${WITH[r.stage]}` : REQUEST_STATUS[r.status] || r.status))]} />
              </Box>
            </>
          );
        }}
      </Loaded>
      {viewing && <ContentViewer id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
