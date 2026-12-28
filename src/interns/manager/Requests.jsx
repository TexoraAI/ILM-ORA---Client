"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import ContentViewer from "../ui/ContentViewer";
import { Actions, Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { PageHeader } from "../ui/parts";
import { CanNote, Empty } from "../ui/states";
import { useCan } from "../ui/useCan";
import { useToast } from "../ui/toast";

const TYPES = { EDIT_CONTENT: "Edit approved item", DELETE_CONTENT: "Delete item" };

export default function Requests() {
  const [viewing, setViewing] = useState(null);
  const [deciding, setDeciding] = useState(null);
  const toast = useToast();
  const can = useCan();
  const text = ({ request, approve }) => (!approve ? "The item stays as it is."
    : request.type === "EDIT_CONTENT" ? "The intern can upload a new version." : "The request goes to Admin. Admin decides whether to hide the item.");
  return (
    <>
      <PageHeader title="Requests" subtitle="Edit and delete requests from your interns." />
      <CanNote can={can} />
      <Loaded k="my-requests" load={api.getMyRequests}>
        {(list, reload) => {
          const mine = list.filter((r) => TYPES[r.type]);
          const open = mine.filter((r) => r.status === "OPEN" && r.stage === "MANAGER");
          return (
            <>
              {!open.length && <div className="mb-3"><Empty title="No open requests" /></div>}
              {open.map((r) => (
                <Box key={r.id} title={`${TYPES[r.type]}: ${r.internName || "Intern"}`}>
                  <p className="mt-0 break-words text-sm">{r.reason}</p>
                  {r.contentTitle && <p className="break-words text-sm">Item: {[r.contentKindLabel, r.contentTitle].filter(Boolean).join(" - ")}</p>}
                  <Actions>
                    {r.contentId && <Button size="sm" variant="secondary" onClick={() => setViewing(r.contentId)}>View</Button>}
                    {can("REVIEW_CONTENT") && <>
                      <Button size="sm" onClick={() => setDeciding({ request: r, approve: true })}>Approve</Button>
                      <Button size="sm" variant="secondary" onClick={() => setDeciding({ request: r, approve: false })}>Refuse</Button>
                    </>}
                  </Actions>
                </Box>
              ))}
              <Box title="Decided">
                <Table rows={mine.filter((r) => !open.includes(r))} emptyTitle="Nothing decided yet" columns={[
                  { key: "date", label: "Date", render: (r) => String(r.decidedAt || r.createdAt || "").slice(0, 10) },
                  { key: "type", label: "Type", render: (r) => TYPES[r.type] },
                  { key: "internName", label: "Intern" },
                  { key: "status", label: "Result", render: (r) => (r.status === "APPROVED" ? "Approved" : r.status === "REFUSED" ? "Refused" : "Sent to Admin") },
                ]} />
              </Box>
              {deciding && (
                <FormDialog title={`${deciding.approve ? "Approve" : "Refuse"}: ${TYPES[deciding.request.type]}`} submitLabel={deciding.approve ? "Approve" : "Refuse"}
                  onClose={() => setDeciding(null)} onError={reload}
                  onSubmit={async () => { await api.decideMyRequest(deciding.request.id, deciding.approve); toast(deciding.approve ? "Approved" : "Refused"); reload(); }}>
                  <p className="m-0 text-sm">{text(deciding)}</p>
                </FormDialog>
              )}
            </>
          );
        }}
      </Loaded>
      {viewing && <ContentViewer id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
