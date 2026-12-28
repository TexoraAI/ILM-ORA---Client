"use client";
import { useState } from "react";
import { useCan } from "../ui/useCan";
import { CanNote } from "../ui/states";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import ObserverSelect from "../admin/ObserverSelect";
import InternSections, { Part, col } from "../ui/InternSections";
import { Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { TextAreaField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { KraBox } from "../ui/KraBox";

export default function InternProfile({ internId, onBack }) {
  const can = useCan();
  const [noting, setNoting] = useState(false);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(0);
  return (
    <>
      <div className="mb-3"><Button variant="secondary" size="sm" onClick={onBack}>Back to My Interns</Button></div>
      <Loaded k={`profile-${internId}`} load={() => api.getMyIntern(internId)}>
        {({ intern, observers }, reload) => (
          <>
            <PageHeader title={intern.name} subtitle={`${intern.email}. ${intern.competencyName || "No competency"}. ${intern.teamName || "No team"}. ${api.STATUS[intern.status] || intern.status}.`} />
            <CanNote can={can} />
            <Box title="Observer">{!intern.teamId ? <p className="m-0 text-sm">An observer can be set after the intern joins a team.</p> : can("MANAGE_OBSERVERS")
              ? <ObserverSelect intern={intern} observers={observers} reload={reload} save={api.setMyObserver} />
              : <p className="m-0 text-sm">{observers.find((o) => o.userId === intern.observerUserId)?.name || "None"}</p>}</Box>
          </>
        )}
      </Loaded>
      <InternSections internId={internId} courseNames />
      <Box title="Interest and entry test">
        <Loaded k={`test-${internId}`} load={() => api.getInternTest(internId)}>
          {(test) => (
            <>
              <p className="mt-0 text-sm">Interest: {test.interest ? Object.values(test.interest).filter(Boolean).join(", ") : "Not given"}</p>
              <Table rows={test.items.map((q, id) => ({ ...q, id }))} emptyTitle="No test answers yet" columns={[
                col("category", "Section", (q) => q.category?.toLowerCase() || "-"), col("text", "Question"), col("answer", "Answer", (q) => String(q.answer ?? "Not answered")), col("marks", "Marks", (q) => `${q.marks} of ${q.maxMarks}`),
              ]} />
            </>
          )}
        </Loaded>
      </Box>
      <Part title="Notes and flags" k={`note-${internId}-${saved}`} load={() => api.getInternNotes(internId)} empty="No notes"
        action={<Button size="sm" onClick={() => { setText(""); setNoting(true); }}>Add note</Button>} columns={[
          col("text", "Text"), col("kind", "Kind", (n) => (n.kind === "FLAG" ? `Flag, ${n.open ? "open" : "closed"}` : n.kind === "NOTE" ? "Note" : "Reminder")), col("byName", "By"), col("date", "Date"),
        ]} />
      <Box title="KRA"><KraBox internId={internId} /></Box>
      <Part title="Activity history" k={`his-${internId}-${saved}`} load={() => api.getMyInternHistory(internId)} empty="No history" columns={[
        col("at", "When", (e) => api.when(e.at)), col("actorName", "Who"), col("message", "Action", (e) => (e.blocked ? `BLOCKED: ${e.message}` : e.message)),
      ]} />
      {noting && (
        <FormDialog title="Add note" submitLabel="Save note" onClose={() => setNoting(false)} validate={() => (text.trim() ? "" : "Write a note.")}
          onSubmit={async () => { await api.addMyNote(Number(internId), text.trim()); setSaved(saved + 1); }}>
          <TextAreaField label="Note" hint="The intern does not see notes." value={text} onChange={setText} />
        </FormDialog>
      )}
    </>
  );
}
