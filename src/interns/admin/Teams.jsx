"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import { createTeam, deleteTeam, listCompetencies, listManagers, listTeams, setTeamCapacity, updateTeam } from "../api/internApi";
import { DOMAINS } from "../names";
import { Actions, Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { CheckGroup, Form, FormGrid, SelectField, TextField } from "../ui/form";
import { useToast } from "../ui/toast";
import { activeOf, byId } from "./common";

// ASSUMPTION: "today" is the browser's date, not the organisation timezone.
export const inSevenDays = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const newTeamFields = (name = "") => ({ name, durationMonths: "3", startDate: inSevenDays(), capacity: "10" });
export const teamProblem = (f) => {
  if (!f.name.trim() || !f.startDate) return "Enter the team name and start date.";
  return Number.isInteger(Number(f.capacity)) && Number(f.capacity) >= 1 ? "" : "Capacity must be 1 or more.";
};
export const teamBody = (f) => ({ name: f.name.trim(), durationMonths: Number(f.durationMonths), startDate: f.startDate, capacity: Number(f.capacity) });

export function TeamFields({ f, set }) {
  return (
    <>
      <TextField label="Team name" value={f.name} onChange={set("name")} />
      <SelectField label="Duration" hint="A team runs for 1 or 3 months." value={f.durationMonths} onChange={set("durationMonths")} options={[{ value: "1", label: "1 month" }, { value: "3", label: "3 months" }]} />
      <TextField label="Start date" type="date" value={f.startDate} onChange={set("startDate")} />
      <TextField label="Capacity" type="number" min={1} value={f.capacity} onChange={set("capacity")} />
    </>
  );
}

function Body({ teams, managers, competencies, reload }) {
  const active = activeOf(managers);
  const [f, setF] = useState(newTeamFields);
  const [managerId, setManagerId] = useState("");
  const [chosen, setChosen] = useState([]);
  const [edit, setEdit] = useState(null);
  const [capacity, setCapacity] = useState("");
  const toast = useToast();
  const [change, setChange] = useState(null); // { team, name, capacity, startDate }
  const [removing, setRemoving] = useState(null);
  const setC = (key) => (v) => setChange((x) => ({ ...x, [key]: v }));
  const changes = () => {
    const t = change.team;
    return {
      ...(change.name.trim() !== t.name && { name: change.name.trim() }),
      ...(Number(change.capacity) !== t.capacity && { capacity: Number(change.capacity) }),
      ...(!t.internCount && change.startDate !== t.startDate && { startDate: change.startDate }),
    };
  };
  const set = (key) => (v) => setF((x) => ({ ...x, [key]: v }));
  const manager = byId(active, "userId", Number(managerId)) || active[0];
  const offered = competencies.filter((c) => c.status === "READY" && !c.archived && manager?.competencyIds.includes(c.id));
  const picked = offered.filter((c) => chosen.includes(c.id));
  const validate = () => {
    if (!manager) return "Create an active manager first.";
    const problem = teamProblem(f);
    if (problem) return problem;
    if (!picked.length) return "Choose at least one competency.";
    return new Set(picked.map((c) => c.domain)).size > 1 ? "One team cannot mix IT and Non-IT." : "";
  };
  const nameOf = (id) => byId(competencies, "id", id)?.name || id;
  return (
    <>
      <Box title="Create intern team">
        <Form submitLabel="Create team" validate={validate}
          onSubmit={async () => { await createTeam({ ...teamBody(f), managerUserId: manager.userId, competencyIds: picked.map((c) => c.id) }); toast("Team created"); setF(newTeamFields()); setChosen([]); reload(); }}>
          <FormGrid>
            <TeamFields f={f} set={set} />
            <SelectField label="Intern Manager" value={manager ? String(manager.userId) : ""} onChange={(v) => { setManagerId(v); setChosen([]); }}
              options={active.length ? active.map((m) => ({ value: String(m.userId), label: m.name })) : [{ value: "", label: "No active manager" }]} />
          </FormGrid>
          <CheckGroup label="Competencies (only this manager's)" value={chosen} onChange={setChosen}
            groups={[{ title: "", options: offered.map((c) => ({ value: c.id, label: `${c.name} (${DOMAINS[c.domain]})` })) }]} />
          <p className="m-0 text-xs opacity-70">The pass mark is set on the competency.</p>
        </Form>
      </Box>
      <Box title="Teams">
        <Table rows={teams} columns={[
          { key: "name", label: "Team" },
          { key: "domain", label: "Domain", render: (t) => DOMAINS[t.domain] || t.domain },
          { key: "comps", label: "Competencies", render: (t) => <span>{t.competencyIds.map(nameOf).join(", ")}</span> },
          { key: "manager", label: "Manager", render: (t) => byId(managers, "userId", t.managerUserId)?.name || "-" },
          { key: "dates", label: "Dates", render: (t) => `${t.startDate} to ${t.endDate}` },
          { key: "seats", label: "Interns / capacity", render: (t) => `${t.internCount} / ${t.capacity}` },
          { key: "cap", label: "Set capacity", render: (t) => <Button variant="secondary" size="sm" aria-label={`Set capacity of ${t.name}`} onClick={() => { setCapacity(String(t.capacity)); setEdit(t); }}>Set capacity</Button> },
          { key: "act", label: "Edit or Delete", render: (t) => (
            <Actions>
              <Button variant="secondary" size="sm" aria-label={`Edit ${t.name}`} onClick={() => setChange({ team: t, name: t.name, capacity: String(t.capacity), startDate: t.startDate })}>Edit</Button>
              <Button variant="danger" size="sm" aria-label={`Delete ${t.name}`} disabled={t.internCount > 0} title={t.internCount > 0 ? "A team with interns cannot be deleted." : undefined} onClick={() => setRemoving(t)}>Delete</Button>
            </Actions>
          ) },
        ]} />
      </Box>
      {change && (
        <FormDialog title={`Edit ${change.team.name}`} submitLabel="Save changes" onClose={() => { setChange(null); reload(); }}
          validate={() => {
            if (!change.name.trim() || !change.startDate) return "Enter the team name and start date.";
            if (!Number.isInteger(Number(change.capacity)) || Number(change.capacity) < Math.max(1, change.team.internCount)) return "Capacity cannot be below current interns, and at least 1.";
            return Object.keys(changes()).length ? "" : "Nothing was changed.";
          }}
          onSubmit={async () => { await updateTeam(change.team.id, changes()); toast("Team saved"); }}>
          <TextField label="Team name" value={change.name} onChange={setC("name")} />
          <TextField label="Capacity" type="number" min={Math.max(1, change.team.internCount)} value={change.capacity} onChange={setC("capacity")} />
          <TextField label="Start date" type="date" value={change.startDate} onChange={setC("startDate")} disabled={change.team.internCount > 0} hint={change.team.internCount > 0 ? "The team has interns, so the start date cannot change." : undefined} />
        </FormDialog>
      )}
      {removing && (
        <FormDialog title={`Delete ${removing.name}?`} submitLabel="Delete" variant="danger" onClose={() => { setRemoving(null); reload(); }}
          onSubmit={async () => { await deleteTeam(removing.id); toast("Team deleted"); }}>
          <p className="m-0 text-sm">Only a team with no interns and no history can be deleted. You cannot undo this.</p>
        </FormDialog>
      )}
      {edit && (
        <FormDialog title={`Capacity of ${edit.name}`} submitLabel="Save" onClose={() => { setEdit(null); reload(); }}
          validate={() => (Number.isInteger(Number(capacity)) && Number(capacity) >= Math.max(1, edit.internCount) ? "" : "Capacity cannot be below current interns, and at least 1.")}
          onSubmit={async () => { await setTeamCapacity(edit.id, Number(capacity)); toast("Capacity changed"); }}>
          <TextField label={`New capacity (current interns: ${edit.internCount})`} type="number" min={Math.max(1, edit.internCount)} value={capacity} onChange={setCapacity} />
        </FormDialog>
      )}
    </>
  );
}

export default function Teams() {
  return <Loaded k="teams" load={() => Promise.all([listTeams(), listManagers(), listCompetencies()])}>{([teams, managers, competencies], reload) => <Body teams={teams} managers={managers} competencies={competencies} reload={reload} />}</Loaded>;
}
