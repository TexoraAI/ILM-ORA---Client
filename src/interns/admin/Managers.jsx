"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import { addManagerCompetency, createManager, deactivateManager, listCompetencies, listManagers, reactivateManager, resendInvite } from "../api/internApi";
import { DOMAINS, isEmail } from "../names";
import { Actions, Box, Loaded, NameEmail, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { CheckGroup, Form, FormGrid, SelectField, TextField } from "../ui/form";
import { useToast } from "../ui/toast";
import { activeOf, inviteMessage, PersonStatus, ResendInvite, Seats } from "./common";

const EMPTY = { name: "", email: "", competencyIds: [] };

function Body({ managers, competencies, reload }) {
  const [f, setF] = useState(EMPTY);
  const [dialog, setDialog] = useState(null); // { type, manager }
  const [value, setValue] = useState("");
  const toast = useToast();
  const set = (key) => (v) => setF((x) => ({ ...x, [key]: v }));
  const ready = competencies.filter((c) => c.status === "READY" && !c.archived);
  const nameOf = (id) => competencies.find((c) => c.id === id)?.name || id;
  const open = (type, manager) => { setValue(""); setDialog({ type, manager }); };
  const close = () => { setDialog(null); reload(); };
  const m = dialog?.manager;
  const others = m ? activeOf(managers).filter((x) => x.userId !== m.userId) : [];
  const addable = m ? ready.filter((c) => !m.competencyIds.includes(c.id)) : [];
  return (
    <>
      <Box title="Create Intern Manager">
        <Seats version={managers.map((x) => x.status).join()} />
        <Form submitLabel="Send invite"
          validate={() => (!f.name.trim() || !isEmail(f.email) || !f.competencyIds.length ? "Enter a name, a valid email and a competency." : "")}
          onSubmit={async () => { const made = await createManager({ name: f.name.trim(), email: f.email.trim(), competencyIds: f.competencyIds }); toast(...inviteMessage(made, f.email.trim())); setF(EMPTY); reload(); }}>
          <FormGrid>
            <TextField label="Full name" value={f.name} onChange={set("name")} />
            <TextField label="Email" type="email" value={f.email} onChange={set("email")} />
          </FormGrid>
          <CheckGroup label="Competencies handled (Ready only)" value={f.competencyIds} onChange={set("competencyIds")}
            groups={Object.entries(DOMAINS).map(([d, title]) => ({ title, options: ready.filter((c) => c.domain === d).map((c) => ({ value: c.id, label: c.name })) }))} />
        </Form>
      </Box>
      <Box title="Intern Managers">
        <Table rowKey="userId" rows={managers} columns={[
          { key: "name", label: "Name and email", render: (r) => <NameEmail row={r} /> },
          { key: "handles", label: "Handles", render: (r) => <span>{r.competencyIds.map(nameOf).join(", ")}</span> },
          { key: "teamCount", label: "Teams" },
          { key: "status", label: "Status", render: (r) => <PersonStatus person={r} /> },
          { key: "invite", label: "Invite", render: (r) => <ResendInvite person={r} send={(uid) => resendInvite("managers", uid)} reload={reload} /> },
          { key: "add", label: "Add competency", render: (r) => (r.status === "ACTIVE" ? <Button variant="secondary" size="sm" aria-label={`Add competency to ${r.name}`} onClick={() => open("add", r)}>Add competency</Button> : "-") },
          { key: "off", label: "Deactivate or Reactivate", render: (r) => (r.status === "ACTIVE" ? <Actions><Button variant="danger" size="sm" aria-label={`Deactivate ${r.name}`} onClick={() => open("off", r)}>Deactivate</Button></Actions> : <Actions><Button variant="secondary" size="sm" aria-label={`Reactivate ${r.name}`} onClick={() => open("on", r)}>Reactivate</Button></Actions>) },
        ]} />
      </Box>
      {dialog?.type === "add" && (
        <FormDialog title={`Add competency to ${m.name}`} submitLabel="Add" onClose={close}
          validate={() => (value ? "" : "Choose a competency.")} onSubmit={async () => { await addManagerCompetency(m.userId, value); toast("Competency added"); }}>
          <SelectField label="Competency" value={value} onChange={setValue}
            options={[{ value: "", label: addable.length ? "Choose" : "No other Ready competency" }, ...addable.map((c) => ({ value: c.id, label: `${c.name} (${DOMAINS[c.domain]})` }))]} />
        </FormDialog>
      )}
      {dialog?.type === "on" && (
        <FormDialog title={`Reactivate ${m.name}?`} submitLabel="Reactivate" onClose={close}
          onSubmit={async () => { await reactivateManager(m.userId); toast(`${m.name} reactivated`); }}>
          <p className="m-0 text-sm">This needs a free seat. Old teams are not given back.</p>
        </FormDialog>
      )}
      {dialog?.type === "off" && (
        <FormDialog title={`Deactivate ${m.name}`} submitLabel="Deactivate" variant="danger" onClose={close}
          validate={() => (value ? "" : "First choose another active manager to take over the work.")}
          onSubmit={async () => { await deactivateManager(m.userId, Number(value)); toast(`${m.name} deactivated`); }}>
          <p className="m-0 text-sm">Teams, interns and observers move to the new manager. All content stays.</p>
          <SelectField label="Who takes over" value={value} onChange={setValue}
            options={[{ value: "", label: others.length ? "Choose manager" : "No other active manager. Create one first." }, ...others.map((x) => ({ value: String(x.userId), label: x.name }))]} />
        </FormDialog>
      )}
    </>
  );
}

export default function Managers() {
  return <Loaded k="managers" load={() => Promise.all([listManagers(), listCompetencies()])}>{([managers, competencies], reload) => <Body managers={managers} competencies={competencies} reload={reload} />}</Loaded>;
}
