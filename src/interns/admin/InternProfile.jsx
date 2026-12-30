"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import { changeInternCompetency, getIntern, getInternHistory, getNotes, getTestResult, listCertificates, listCompetencies, listManagers, listObservers, ROLE_NAMES, STATUS, when } from "../api/internApi";
import { peopleHref } from "../routes";
import { Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { SelectField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { KraBox } from "../ui/KraBox";
import WaiveBox from "./WaiveBox";
import InternSections from "../ui/InternSections";
import { useToast } from "../ui/toast";
import AnswerSheet from "./AnswerSheet";
import { byId } from "./common";
import ObserverSelect from "./ObserverSelect";

const KINDS = { NOTE: "Note", FLAG: "Flag", REMINDER: "Reminder" };

function Test({ result, status }) {
  const x = result.interest;
  const rows = x ? [["Domain", x.domain === "NON_IT" ? "Non-IT" : x.domain], ["Enjoys", x.enjoys], ["Studied", x.studied], ["Tools", x.tools], ["Wants", x.job]] : [];
  return (
    <div className="space-y-3 text-sm">
      {x ? <dl className="m-0 grid gap-2 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="opacity-70">{k}</dt><dd className="m-0">{v || "-"}</dd></div>)}</dl> : <p className="m-0 opacity-70">No interest answers to show.</p>}
      <p className="m-0 font-semibold">Test status: {status}. {result.passMark == null ? "" : `Pass mark: ${result.passMark}%. `}Score: {result.score == null ? "not given" : `${result.score}%`}. Tries used: {result.triesUsed ?? "not given"}.</p>
      <AnswerSheet items={result.items} />
    </div>
  );
}

function Body({ intern, observers, managers, competencies, certificates, reload }) {
  const [changing, setChanging] = useState(false);
  const [competencyId, setCompetencyId] = useState("");
  const [waived, setWaived] = useState(0);
  const toast = useToast();
  const issued = certificates.some((c) => String(c.internUserId) === String(intern.userId) && c.status === "ISSUED");
  const options = competencies.filter((c) => c.status === "READY" && !c.archived && c.id !== intern.competencyId);
  const facts = [
    ["Competency", intern.competencyName || "No competency"], ["Team", intern.teamName || "No team"], ["Status", STATUS[intern.status] || intern.status],
    ["Manager", byId(managers, "userId", intern.managerUserId)?.name || "None"], ["Observer", byId(observers, "userId", intern.observerUserId)?.name || "None"],
  ];
  return (
    <>
      <PageHeader title={intern.name} subtitle={intern.email} />
      <Box>
        <dl className="m-0 grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">{facts.map(([k, v]) => <div key={k} className="min-w-0 break-words"><dt className="opacity-70">{k}</dt><dd className="m-0 font-semibold">{v}</dd></div>)}</dl>
      </Box>
      <Box title="Admin actions">
        <div className="grid gap-3 sm:grid-cols-2">
          {intern.teamId
            ? <div className="text-sm"><span className="mb-1 block font-medium">Observer</span><ObserverSelect key={intern.observerUserId ?? "none"} intern={intern} observers={observers} reload={reload} /></div>
            : <p className="m-0 text-sm opacity-70">An observer can be set after he joins a team.</p>}
          {issued
            ? <p className="m-0 text-sm opacity-70">A certificate is issued. The competency cannot be changed.</p>
            : <div className="self-end"><Button variant="secondary" onClick={() => { setCompetencyId(""); setChanging(true); }}>Change competency</Button></div>}
        </div>
      </Box>
      <Box title="Interest and entry test">
        <Loaded k={`test-${intern.userId}-${intern.competencyId}`} load={() => getTestResult(intern.userId)}>{(result) => <Test result={result} status={STATUS[intern.status] || intern.status} />}</Loaded>
      </Box>
      <Box title="Notes, flags and reminders">
        <p className="mt-0 text-sm opacity-70">The intern sees reminders only.</p>
        <Loaded k={`notes-${intern.userId}`} load={() => getNotes(intern.userId)}>
          {(notes) => <Table rows={notes} columns={[
            { key: "date", label: "Date" },
            { key: "kind", label: "Type", render: (n) => `${KINDS[n.kind] || n.kind}${n.kind === "FLAG" ? (n.open ? " (open)" : " (closed)") : ""}` },
            { key: "byName", label: "By" },
            { key: "text", label: "Text" },
          ]} />}
        </Loaded>
      </Box>
      <Box title="Activity history">
        <Loaded k={`history-${intern.userId}-${intern.status}-${intern.observerUserId}-${intern.competencyId}`} load={() => getInternHistory(intern.userId)}>
          {(history) => <Table rows={history} columns={[
            { key: "at", label: "When", render: (e) => when(e.at) },
            { key: "who", label: "Who", render: (e) => `${e.actorName} (${ROLE_NAMES[e.actorRole] || e.actorRole})` },
            { key: "message", label: "Action", render: (e) => (e.blocked ? `BLOCKED: ${e.message}` : e.message) },
            { key: "before", label: "Before" },
            { key: "after", label: "After" },
          ]} />}
        </Loaded>
      </Box>
      <Box title="KRA"><KraBox key={waived} internId={intern.userId} /></Box>
      <WaiveBox internId={intern.userId} onDone={() => setWaived((n) => n + 1)} />
      <InternSections internId={intern.userId} />
      {changing && (
        <FormDialog title="Change competency" submitLabel="Change" variant="danger" onClose={() => { setChanging(false); reload(); }}
          validate={() => (competencyId ? "" : "Choose a different competency.")}
          onSubmit={async () => { await changeInternCompetency(intern.userId, competencyId); toast("Competency changed. A new entry test is needed."); }}>
          <p className="m-0 text-sm">He needs a new test. He leaves his team. Old content stays.</p>
          <SelectField label="New competency" value={competencyId} onChange={setCompetencyId} options={[{ value: "", label: "Choose" }, ...options.map((c) => ({ value: c.id, label: c.name }))]} />
        </FormDialog>
      )}
    </>
  );
}

export default function InternProfile({ internId, go }) {
  return (
    <>
      <div className="mb-3"><Button variant="secondary" size="sm" onClick={() => go(peopleHref("interns"))}>Back</Button></div>
      <Loaded k={`intern-${internId}`} load={() => Promise.all([getIntern(internId), listObservers(), listManagers(), listCompetencies(), listCertificates()])}>
        {([intern, observers, managers, competencies, certificates], reload) => <Body {...{ intern, observers, managers, competencies, certificates, reload }} />}
      </Loaded>
    </>
  );
}
