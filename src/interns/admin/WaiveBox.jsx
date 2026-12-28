"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { TextAreaField } from "../ui/form";
import { col } from "../ui/InternSections";
import { useToast } from "../ui/toast";

// Admin only. A cancelled assignment that was overdue still counts until it is waived.
export default function WaiveBox({ internId, onDone }) {
  const [row, setRow] = useState(null);
  const [reason, setReason] = useState("");
  const toast = useToast();
  return (
    <Box title="Cancelled work that still counts">
      <Loaded k={`waive-${internId}`} load={() => api.getCancelledWork(internId)}>
        {(rows, reload) => (
          <>
            <Table rows={rows} emptyTitle="Nothing to waive" columns={[
              col("modules", "Modules", (a) => `${a.moduleIds.length} modules`), col("dueDate", "Due"), col("approvedPercent", "Approved", (a) => `${a.approvedPercent}%`),
              col("waive", "", (a) => <Button size="sm" variant="secondary" aria-label={`Waive work due ${a.dueDate}`} onClick={() => { setReason(""); setRow(a); }}>Waive</Button>),
            ]} />
            {row && (
              <FormDialog title="Waive overdue work" submitLabel="Waive" onClose={() => { setRow(null); reload(); onDone?.(); }}
                validate={() => (reason.trim().length >= 3 ? "" : "A reason is needed.")}
                onSubmit={async () => { await api.waiveAssignment(row.id, reason.trim()); toast("Overdue items waived"); }}>
                <TextAreaField label="Reason for waiving" value={reason} onChange={setReason} />
              </FormDialog>
            )}
          </>
        )}
      </Loaded>
    </Box>
  );
}
