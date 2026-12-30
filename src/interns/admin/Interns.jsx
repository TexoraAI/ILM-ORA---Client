"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import { createIntern, listCertificates, listCompetencies, listInterns, listManagers, listTeams, promoteIntern, renameIntern, resendInvite, setInternActive, STATUS } from "../api/internApi";
import { isEmail } from "../names";
import { peopleHref } from "../routes";
import { Actions, Box, Loaded, NameEmail, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { Form, FormGrid, SelectField, TextField } from "../ui/form";
import { useToast } from "../ui/toast";
import { byId, EditName, EmailFailed, inviteMessage, ResendInvite, Seats } from "./common";

const EMPTY = { name: "", email: "", competencyId: "", teamId: "" };

function Body({ interns, competencies, teams, managers, issued, reload, go }) {
  const [f, setF] = useState(EMPTY);
  const [dialog, setDialog] = useState(null); // { type: "off" | "on" | "promote", intern }
  const toast = useToast();
  const set = (key) => (v) => setF((x) => ({ ...x, [key]: v }));
  const ready = competencies.filter((c) => c.status === "READY" && !c.archived);
  const validate = () => {
    if (!f.name.trim() || !isEmail(f.email)) return "Enter a name and a valid email.";
    const t = byId(teams, "id", f.teamId);
    if (t && f.competencyId && !t.competencyIds.includes(f.competencyId)) return "This team does not have that competency.";
    return t && t.internCount >= t.capacity ? "That team is full." : "";
  };
  const add = async () => {
    const made = await createIntern({ name: f.name.trim(), email: f.email.trim(), ...(f.competencyId && { competencyId: f.competencyId }), ...(f.teamId && { teamId: f.teamId }) });
    toast(...inviteMessage(made, f.email.trim()));
    setF(EMPTY);
    reload();
  };
  const i = dialog?.intern;
  const words = {
    off: { title: "Deactivate", text: "Content stays. Unfinished modules become free again.", run: () => setInternActive(i.userId, false) },
    on: { title: "Reactivate", text: "This needs a free seat.", run: () => setInternActive(i.userId, true) },
    promote: { title: "Promote to Manager", text: "They become an Intern Manager. Their intern record and content stay.", run: () => promoteIntern(i.userId) },
  }[dialog?.type];
  const button = (label, intern, type, variant = "secondary") => <Button size="sm" variant={variant} aria-label={`${label} ${intern.name}`} onClick={() => setDialog({ type, intern })}>{label}</Button>;
  return (
    <>
      <Box title="Add intern">
        <Seats version={interns.map((x) => x.status).join()} />
        <Form submitLabel="Create and send invite" validate={validate} onSubmit={add}>
          <FormGrid>
            <TextField label="Intern name (required)" value={f.name} onChange={set("name")} />
            <TextField label="Intern email (required)" type="email" value={f.email} onChange={set("email")} />
            <SelectField label="Competency (optional)" value={f.competencyId} onChange={set("competencyId")}
              options={[{ value: "", label: "Intern will choose" }, ...ready.map((c) => ({ value: c.id, label: c.name }))]} />
            <SelectField label="Team (optional)" value={f.teamId} onChange={set("teamId")}
              options={[{ value: "", label: "Automatic after passing" }, ...teams.map((t) => ({ value: t.id, label: `${t.name} (${t.internCount}/${t.capacity}${t.internCount >= t.capacity ? ", full" : ""})` }))]} />
          </FormGrid>
        </Form>
      </Box>
      <Box title="Interns">
        <Table rowKey="userId" rows={interns} columns={[
          { key: "name", label: "Name and email", render: (r) => <NameEmail row={r} /> },
          { key: "competency", label: "Competency", render: (r) => r.competencyName || "-" },
          { key: "team", label: "Team", render: (r) => r.teamName || "-" },
          { key: "status", label: "Status", render: (r) => <span>{STATUS[r.status] || r.status} <EmailFailed person={r} /></span> },
          { key: "pace", label: "On pace", render: (r) => (r.onPacePercent == null ? "n/a" : `${r.onPacePercent}%`) },
          { key: "kra", label: "KRA", render: (r) => r.kra ?? "n/a" },
          { key: "open", label: "Open", render: (r) => (
            <Actions>
              <Button size="sm" variant="secondary" aria-label={`Open ${r.name}`} onClick={() => go(peopleHref("interns", r.userId))}>Open</Button>
              <EditName person={r} save={renameIntern} reload={reload} /><ResendInvite person={r} send={(uid) => resendInvite("interns", uid)} reload={reload} />
              {r.status === "DEACTIVATED" ? button("Reactivate", r, "on") : button("Deactivate", r, "off", "danger")}
              {issued.has(String(r.userId)) && r.status !== "DEACTIVATED" && !managers.some((m) => String(m.userId) === String(r.userId) || m.email === r.email) && button("Promote to Manager", r, "promote")}
            </Actions>
          ) },
        ]} />
      </Box>
      {dialog && (
        <FormDialog title={`${words.title}: ${i.name}`} submitLabel={words.title} variant={dialog.type === "off" ? "danger" : "primary"}
          onClose={() => { setDialog(null); reload(); }} onSubmit={async () => { await words.run(); toast("Saved"); }}>
          <p className="m-0 text-sm">{words.text}</p>
        </FormDialog>
      )}
    </>
  );
}

// If the certificate list fails, no Promote button is shown.
const issuedIds = () => listCertificates().then((l) => new Set(l.filter((c) => c.status === "ISSUED").map((c) => String(c.internUserId))), () => new Set());

export default function Interns({ go }) {
  return (
    <Loaded k="interns" load={() => Promise.all([listInterns(), listCompetencies(), listTeams(), listManagers(), issuedIds()])}>
      {([interns, competencies, teams, managers, issued], reload) => <Body {...{ interns, competencies, teams, managers, issued, reload, go }} />}
    </Loaded>
  );
}
