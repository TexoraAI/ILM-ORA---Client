"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import { approveCompetencyRequest, decideRequest, getIntern, getTestResult, listCompetencies, listManagers, listRequests, listTeams, refuseCompetencyRequest, when } from "../api/internApi";
import { errorText, useAction } from "../hooks";
import { competencyNameProblem, DOMAINS, isEmail, similarCompetency } from "../names";
import { Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { Form, FormGrid, SelectField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { Empty } from "../ui/states";
import { useToast } from "../ui/toast";
import AnswerSheet from "./AnswerSheet";
import ContentViewer from "../ui/ContentViewer";
import { activeOf, byId } from "./common";
import { newTeamFields, teamBody, TeamFields, teamProblem } from "./Teams";

const TYPES = { COMPETENCY: "New competency request", RETEST: "Another test try", CHANGE_COMPETENCY: "Different competency or domain", CLOSE_RESULT: "Close test result", EDIT_CONTENT: "Edit approved item", DELETE_CONTENT: "Delete item" };
const RESULTS = { APPROVED: "Approved", REFUSED: "Refused" };

// A decided request: say so and load the list again.
const useDecideError = (reload) => {
  const toast = useToast();
  return (e) => {
    if (e?.response?.data?.code !== "ALREADY_DECIDED") return false;
    toast("This request was already decided. The list is up to date now.", "error");
    reload();
    return true;
  };
};

const Sheet = ({ result, summary }) => (
  <details className="text-sm">
    <summary className="cursor-pointer">{summary}</summary>
    <div className="mt-2"><AnswerSheet items={result.items} /></div>
  </details>
);

function CompetencyRequest({ request, competencies, managers, teams, reload }) {
  const [f, setF] = useState({ name: request.competencyName || "", manager: "", team: "new", managerName: "", managerEmail: "" });
  const [team, setTeam] = useState(() => newTeamFields(`${request.competencyName || "New"} Interns`));
  const [refusing, setRefusing] = useState(false);
  const toast = useToast();
  const onError = useDecideError(reload);
  const set = (key) => (v) => setF((x) => ({ ...x, [key]: v }));
  const setT = (key) => (v) => setTeam((x) => ({ ...x, [key]: v }));
  const active = activeOf(managers);
  const managerValue = f.manager || (active[0] ? String(active[0].userId) : "new");
  const isNew = managerValue === "new";
  return (
    <Loaded k={`comp-${request.id}`} load={() => Promise.all([getIntern(request.internUserId), getTestResult(request.internUserId)])}>
      {([intern, result]) => {
        const domain = byId(competencies, "id", intern.competencyId)?.domain;
        const fitting = isNew ? [] : teams.filter((t) => t.managerUserId === Number(managerValue) && t.domain === domain && t.internCount < t.capacity);
        const teamValue = fitting.some((t) => t.id === f.team) ? f.team : "new";
        const validate = () => {
          if (competencyNameProblem(f.name)) return `Competency name: ${competencyNameProblem(f.name)}`;
          const same = similarCompetency(f.name, competencies);
          if (same) return `Similar competency exists: ${same.name}. Change the name or refuse.`;
          if (isNew && (!f.managerName.trim() || !isEmail(f.managerEmail))) return "Enter the new manager's name and email.";
          return teamValue === "new" ? teamProblem(team) : "";
        };
        const approve = async () => {
          await approveCompetencyRequest(request.id, {
            name: f.name.trim(),
            ...(isNew ? { newManager: { name: f.managerName.trim(), email: f.managerEmail.trim() } } : { managerUserId: Number(managerValue) }),
            ...(teamValue === "new" ? { newTeam: teamBody(team) } : { teamId: teamValue }),
          });
          toast("Competency created and assigned");
          reload();
        };
        return (
          <>
            <p className="mt-0 text-sm">Passed with {result.score == null ? "a score not given" : `${result.score}%`}. The questions were not checked by a person yet.</p>
            <div className="mb-3"><Sheet result={result} summary="Check the answer sheet" /></div>
            <Form submitLabel="Create competency and assign" validate={validate} onSubmit={approve} onError={onError}
              secondary={(busy) => <Button variant="danger" disabled={busy} onClick={() => setRefusing(true)}>Refuse</Button>}>
              <FormGrid>
                <TextField label={`Competency name${domain ? ` (${DOMAINS[domain]})` : ""}`} value={f.name} onChange={set("name")} error={competencyNameProblem(f.name)} />
                <SelectField label="Intern Manager" value={managerValue} onChange={set("manager")}
                  options={[...active.map((m) => ({ value: String(m.userId), label: m.name })), { value: "new", label: "Create new manager" }]} />
                {isNew && <TextField label="New manager name" value={f.managerName} onChange={set("managerName")} />}
                {isNew && <TextField label="New manager email" type="email" value={f.managerEmail} onChange={set("managerEmail")} />}
                <SelectField label="Team" value={teamValue} onChange={set("team")}
                  options={[{ value: "new", label: "Create new team" }, ...fitting.map((t) => ({ value: t.id, label: `${t.name} (${t.internCount}/${t.capacity})` }))]} />
                {teamValue === "new" && <TeamFields f={team} set={setT} />}
              </FormGrid>
            </Form>
            {refusing && (
              <FormDialog title="Refuse this competency?" submitLabel="Refuse" variant="danger" onClose={() => setRefusing(false)} onError={onError}
                onSubmit={async () => { await refuseCompetencyRequest(request.id); toast("Refused. The intern can choose again."); reload(); }}>
                <p className="m-0 text-sm">The intern can choose again.</p>
              </FormDialog>
            )}
          </>
        );
      }}
    </Loaded>
  );
}

// Approve / Refuse (or Pass / Not pass) for all other types.
function Decide({ request, reload }) {
  const [tries, setTries] = useState("1");
  const [confirm, setConfirm] = useState(null); // true | false
  const { busy, error, run } = useAction();
  const toast = useToast();
  const decided = useDecideError(reload);
  const close = request.type === "CLOSE_RESULT";
  const send = (approve) => {
    run(async () => {
      await decideRequest(request.id, { approve, ...(approve && request.type === "RETEST" && { extraTries: Number(tries) }) });
      toast("Saved");
      reload();
    }, (e) => { if (!decided(e)) toast(errorText(e), "error"); });
  };
  return (
    <div className="mt-3 flex flex-col gap-2">
      {request.type === "RETEST" && <div className="max-w-xs"><SelectField label="Extra tries (only if no try is left)" value={tries} onChange={setTries} options={["1", "2", "3"].map((n) => ({ value: n, label: n }))} /></div>}
      {error && <p role="alert" className="m-0 text-sm text-(--im-danger)">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => setConfirm(true)}>{close ? "Pass" : "Approve"}</Button>
        <Button variant="danger" disabled={busy} onClick={() => setConfirm(false)}>{close ? "Not pass" : "Refuse"}</Button>
      </div>
      {confirm !== null && (
        <FormDialog title={`${confirm ? (close ? "Pass" : "Approve") : (close ? "Not pass" : "Refuse")}: ${request.internName}?`} submitLabel="Yes" variant={confirm ? "primary" : "danger"} onClose={() => setConfirm(null)} onSubmit={async () => { send(confirm); }}>
          <p className="m-0 text-sm">{TYPES[request.type]}. You cannot change this decision.</p>
        </FormDialog>
      )}
    </div>
  );
}

function CloseResult({ request }) {
  return (
    <Loaded k={`close-${request.id}`} load={() => getTestResult(request.internUserId)}>
      {(result) => <Sheet result={result} summary={`Answer sheet (score ${result.score ?? "not given"}%, pass mark ${result.passMark ?? "not given"}%)`} />}
    </Loaded>
  );
}

function Body({ requests, competencies, managers, teams, reload }) {
  const [viewing, setViewing] = useState(null);
  const open = requests.filter((r) => r.status === "OPEN" && r.stage === "ADMIN");
  const done = requests.filter((r) => r.status !== "OPEN");
  return (
    <>
      {open.length === 0 && <div className="mb-3"><Empty title="No open requests" /></div>}
      {open.map((r) => (
        <Box key={r.id} title={`${TYPES[r.type] || r.type}: ${r.internName}`}>
          <p className="mt-0 text-sm opacity-70">Asked on {String(r.createdAt || "").slice(0, 10)}</p>
          {r.reason && <p className="mt-0 break-words text-sm">{r.reason}</p>}
          {r.contentId && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {r.contentTitle && <span>Item: {[r.contentKindLabel, r.contentTitle].filter(Boolean).join(" - ")}</span>}
              <Button variant="secondary" size="sm" onClick={() => setViewing(r.contentId)}>View</Button>
            </div>
          )}
          {r.type === "DELETE_CONTENT" && <p className="mb-0 text-sm opacity-70">Delete means hide. Admin can restore it.</p>}
          {r.type === "RETEST" && <p className="mt-0 text-sm">Approve opens the next try now.</p>}
          {r.type === "CLOSE_RESULT" && <CloseResult request={r} />}
          {r.type === "COMPETENCY"
            ? <CompetencyRequest request={r} {...{ competencies, managers, teams, reload }} />
            : TYPES[r.type] && <Decide request={r} reload={reload} />}
        </Box>
      ))}
      {viewing && <ContentViewer id={viewing} onClose={() => setViewing(null)} />}
      <Box title="Decided">
        <Table rows={done} emptyTitle="Nothing decided yet" columns={[
          { key: "date", label: "Date", render: (r) => when(r.decidedAt || r.createdAt) },
          { key: "type", label: "Type", render: (r) => TYPES[r.type] || r.type },
          { key: "internName", label: "Intern" },
          { key: "status", label: "Result", render: (r) => RESULTS[r.status] || r.status },
        ]} />
      </Box>
    </>
  );
}

export default function Requests() {
  return (
    <>
      <PageHeader title="Requests" subtitle="Things waiting for your decision." />
      <Loaded k="requests" load={() => Promise.all([listRequests(), listCompetencies(), listManagers(), listTeams()])}>
        {([requests, competencies, managers, teams], reload) => <Body {...{ requests, competencies, managers, teams, reload }} />}
      </Loaded>
    </>
  );
}
