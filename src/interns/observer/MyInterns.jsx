"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { roleHref } from "../routes";
import { Box, Loaded, NameEmail, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { TextAreaField } from "../ui/form";
import InternSections, { Part, col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";
import { KraBox } from "../ui/KraBox";
import { useToast } from "../ui/toast";
import { useCan } from "../ui/useCan";
import { CanNote } from "../ui/states";

const ACTIONS = [
  { kind: "NOTE", permission: "ADD_NOTES", label: "Add note", hint: "The intern does not see notes.", min: 1 },
  { kind: "FLAG", permission: "RAISE_FLAGS", label: "Raise flag", hint: "The intern does not see flags.", min: 1 },
  { kind: "REMINDER", permission: "SEND_REMINDERS", label: "Send reminder", hint: "The intern sees this.", min: 3 },
];

function Profile({ intern }) {
  const can = useCan();
  const toast = useToast();
  const [action, setAction] = useState(null);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(0);
  const id = intern.userId;
  return (
    <>
      <PageHeader title={intern.name} subtitle={[intern.email, intern.competencyName || "No competency", intern.teamName || "No team", api.STATUS[intern.status] || intern.status].filter(Boolean).join(". ")} />
      <CanNote can={can} />
      <div className="mb-3 flex flex-wrap gap-2">
        {ACTIONS.filter((a) => can(a.permission)).map((a) => <Button key={a.kind} size="sm" onClick={() => { setText(""); setAction(a); }}>{a.label}</Button>)}
      </div>
      <InternSections internId={id} />
      <Box title="Interest and entry test">
        <Loaded k={`test-${id}`} load={() => api.getInternTest(id)}>
          {(test) => (
            <>
              <p className="mt-0 text-sm">Interest: {test.interest ? Object.values(test.interest).filter(Boolean).join(", ") : "Not given"}</p>
              <Table rows={test.items.map((q, n) => ({ ...q, id: n }))} emptyTitle="No test answers yet" columns={[col("category", "Section", (q) => q.category?.toLowerCase() || "-"), col("text", "Question"), col("answer", "Answer", (q) => String(q.answer ?? "Not answered")), col("marks", "Marks", (q) => `${q.marks} of ${q.maxMarks}`)]} />
            </>
          )}
        </Loaded>
      </Box>
      <Part title="Notes and flags" k={`note-${id}-${saved}`} load={() => api.getInternNotes(id)} empty="No notes"
        columns={[col("text", "Text"), col("kind", "Kind", (n) => (n.kind === "FLAG" ? `Flag, ${n.open ? "open" : "closed"}` : n.kind === "NOTE" ? "Note" : "Reminder")), col("byName", "By"), col("date", "Date")]} />
      <Box title="KRA"><KraBox internId={id} /></Box>
      <Part title="Activity history" k={`his-${id}-${saved}`} load={() => api.getMyInternHistory(id)} empty="No history"
        columns={[col("at", "When", (e) => new Date(e.at).toLocaleString()), col("actorName", "Who"), col("message", "Action")]} />
      {action && (
        <FormDialog title={action.label} submitLabel={action.label} onClose={() => setAction(null)}
          validate={() => (text.trim().length >= action.min ? "" : action.min > 1 ? "Write 3 or more letters." : "Write something.")}
          onSubmit={async () => { await api.addObserverNote({ internUserId: id, kind: action.kind, text: text.trim() }); toast("Saved"); setSaved(saved + 1); }}>
          <TextAreaField label="Text" hint={action.hint} value={text} onChange={setText} />
        </FormDialog>
      )}
    </>
  );
}

export default function ObserverMyInterns({ onNavigate }) {
  const internId = useSearchParams().get("intern");
  const base = roleHref("observer", "my-interns");
  if (internId) return (
    <>
      <div className="mb-3"><Button variant="secondary" size="sm" onClick={() => onNavigate(base)}>Back to My Interns</Button></div>
      {/* Sections load only after the server allows this intern. */}
      <Loaded key={internId} k={`obs-${internId}`} load={() => api.getObservedIntern(internId)}>{(intern) => <Profile intern={intern} />}</Loaded>
    </>
  );
  return (
    <>
      <PageHeader title="My Interns" />
      <Loaded k="observed" load={api.getObservedInterns}>
        {(people) => (
          <Table rowKey="userId" rows={people} emptyTitle="No interns assigned to you" columns={[
            { key: "name", label: "Intern", render: (r) => <NameEmail row={r} /> },
            { key: "competencyName", label: "Competency", render: (r) => r.competencyName || "Not set" },
            { key: "teamName", label: "Team", render: (r) => r.teamName || "No team" },
            { key: "status", label: "Status", render: (r) => api.STATUS[r.status] || r.status },
            { key: "onPacePercent", label: "On pace", render: (r) => (r.onPacePercent == null ? "n/a" : `${r.onPacePercent}%`) },
            { key: "kra", label: "KRA", render: (r) => r.kra ?? "n/a" },
            { key: "open", label: "", render: (r) => <Button size="sm" onClick={() => onNavigate(`${base}?intern=${encodeURIComponent(r.userId)}`)}>Open</Button> },
          ]} />
        )}
      </Loaded>
    </>
  );
}
