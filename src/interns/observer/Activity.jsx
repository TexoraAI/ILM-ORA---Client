"use client";
import { useEffect, useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import ContentViewer, { StatusBadges, kindName } from "../ui/ContentViewer";
import { Box, Loaded, Table } from "../ui/data";
import { col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";

// v5: the page refreshes about every minute.
function Refresh({ reload }) {
  useEffect(() => {
    const timer = setInterval(reload, 60000);
    return () => clearInterval(timer);
  }, [reload]);
  return null;
}

export default function Activity() {
  const [viewing, setViewing] = useState(null);
  return (
    <>
      <PageHeader title="Activity" />
      <Loaded k="obs-activity" load={api.getObserverActivity}>
        {({ uploads, history }, reload) => (
          <>
            <Refresh reload={reload} />
            <Box title="Latest uploads">
              <Table rows={uploads} emptyTitle="Nothing uploaded" columns={[col("date", "Date", (i) => i.submittedAt?.slice(0, 10) || "-"), col("internName", "Intern"), col("title", "Title"), col("kind", "Kind", (i) => kindName(i)), col("status", "Status", (i) => <StatusBadges item={i} />),
                col("view", "", (i) => <Button size="sm" variant="secondary" onClick={() => setViewing(i.id)}>View</Button>)]} />
            </Box>
            <Box title="History">
              <Table rows={history} emptyTitle="No history" columns={[col("at", "When", (e) => api.when(e.at)), col("actorName", "Who"), col("message", "Action"), col("internName", "Intern", (e) => e.internName || "-"), col("before", "Before", (e) => e.before ?? "-"), col("after", "After", (e) => e.after ?? "-")]} />
            </Box>
          </>
        )}
      </Loaded>
      {viewing && <ContentViewer id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
