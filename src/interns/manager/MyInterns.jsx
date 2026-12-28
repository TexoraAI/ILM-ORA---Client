"use client";
import { useState } from "react";
import { useCan } from "../ui/useCan";
import { CanNote } from "../ui/states";
import { useSearchParams } from "next/navigation";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { isEmail } from "../names";
import { roleHref } from "../routes";
import { Actions, Loaded, NameEmail, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { SelectField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";
import InternProfile from "./InternProfile";
import { EmailFailed, inviteMessage, ResendInvite, Seats } from "../admin/common";

function Add({ competencies, teams, onClose, done }) {
  const [v, setV] = useState({ name: "", email: "", competencyId: "", teamId: "" });
  const set = (key) => (value) => setV({ ...v, [key]: value, ...(key === "competencyId" && { teamId: "" }) });
  const choose = (list) => [{ value: "", label: "None" }, ...list.map((x) => ({ value: x.id, label: x.capacity == null ? x.name : `${x.name} (${x.internCount}/${x.capacity})` }))];
  return (
    <FormDialog title="Add intern" submitLabel="Add intern" onClose={onClose}
      validate={() => (!v.name.trim() ? "Write a name." : isEmail(v.email) ? "" : "Write a correct email.")}
      onSubmit={async () => { const made = await api.addMyIntern({ name: v.name.trim(), email: v.email.trim(), competencyId: v.competencyId || undefined, teamId: v.teamId || undefined }); done(...inviteMessage(made, v.email.trim())); }}>
      <TextField label="Name" value={v.name} onChange={set("name")} />
      <TextField label="Email" type="email" value={v.email} onChange={set("email")} />
      <SelectField label="Competency" value={v.competencyId} onChange={set("competencyId")} options={choose(competencies)} />
      <SelectField label="Team" value={v.teamId} onChange={set("teamId")} options={choose(teams.filter((t) => !v.competencyId || !t.competencyIds || t.competencyIds.includes(v.competencyId)))} />
    </FormDialog>
  );
}

export default function MyInterns({ onNavigate }) {
  const can = useCan();
  const internId = useSearchParams().get("intern");
  const [adding, setAdding] = useState(false);
  const [changing, setChanging] = useState(null);
  const toast = useToast();
  const base = roleHref("manager", "my-interns");
  if (internId) return <InternProfile key={internId} internId={internId} onBack={() => onNavigate(base)} />;
  return (
    <>
      <PageHeader title="My Interns" />
      <CanNote can={can} />
      <Loaded k="my-interns" load={api.getMyInterns}>
        {({ people, competencies, teams }, reload) => {
          const done = (message, type) => { toast(message, type); reload(); };
          return (
            <>
              <Seats version={people.map((x) => x.status).join()} />
              {can("ADD_INTERNS") && <div className="mb-3"><Button onClick={() => setAdding(true)}>Add intern</Button></div>}
              <Table rowKey="userId" rows={people} emptyTitle="No interns yet" columns={[
                { key: "name", label: "Intern", render: (r) => <NameEmail row={r} /> },
                { key: "competencyName", label: "Competency", render: (r) => r.competencyName || "Not set" },
                { key: "teamName", label: "Team", render: (r) => r.teamName || "No team" },
                { key: "status", label: "Status", render: (r) => <span>{api.STATUS[r.status] || r.status} <EmailFailed person={r} /></span> },
                { key: "onPacePercent", label: "On pace", render: (r) => (r.onPacePercent == null ? "n/a" : `${r.onPacePercent}%`) },
                { key: "kra", label: "KRA", render: (r) => r.kra ?? "n/a" },
                { key: "actions", label: "", render: (r) => (
                  <Actions>
                    <Button size="sm" onClick={() => onNavigate(`${base}?intern=${encodeURIComponent(r.userId)}`)}>Open</Button>
                    {can("ADD_INTERNS") && <ResendInvite person={r} send={(uid) => api.resendMyInvite("interns", uid)} reload={reload} />}
                    {can("DEACTIVATE_INTERNS") && <Button size="sm" variant="secondary" onClick={() => setChanging(r)}>{r.status === "DEACTIVATED" ? "Reactivate" : "Deactivate"}</Button>}
                  </Actions>
                ) },
              ]} />
              {adding && <Add competencies={competencies} teams={teams} done={done} onClose={() => setAdding(false)} />}
              {changing && (() => {
                const on = changing.status === "DEACTIVATED";
                const word = on ? "Reactivate" : "Deactivate";
                return (
                  <FormDialog title={`${word} ${changing.name}?`} submitLabel={word} onClose={() => setChanging(null)}
                    onSubmit={async () => { await api.setMyInternActive(changing.userId, on); done(on ? "Intern reactivated" : "Intern deactivated"); }}>
                    <p className="m-0 text-sm">{on ? "This intern can sign in again." : "This intern cannot sign in until you reactivate the account."}</p>
                  </FormDialog>
                );
              })()}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
