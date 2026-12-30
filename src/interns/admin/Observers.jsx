"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import { createObserver, listFlags, listInterns, listManagers, listObservers, renameObserver, resendInvite, setObserverActive } from "../api/internApi";
import { isEmail } from "../names";
import { peopleHref } from "../routes";
import { Actions, Box, Loaded, NameEmail, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { Form, FormGrid, SelectField, TextField } from "../ui/form";
import { useToast } from "../ui/toast";
import { activeOf, byId, EditName, inviteMessage, PersonStatus, ResendInvite, Seats } from "./common";
import ObserverSelect from "./ObserverSelect";

function Body({ observers, managers, interns, flags, reload, go }) {
  const active = activeOf(managers);
  const [f, setF] = useState({ name: "", email: "", managerId: "" });
  const [target, setTarget] = useState(null);
  const toast = useToast();
  const set = (key) => (v) => setF((x) => ({ ...x, [key]: v }));
  const manager = byId(active, "userId", Number(f.managerId)) || active[0];
  const open = (i) => <Button variant="secondary" size="sm" aria-label={`Open ${i.name}`} onClick={() => go(peopleHref("interns", i.userId))}>Open</Button>;
  const watched = interns.filter((i) => i.status !== "DEACTIVATED" && i.teamId);
  return (
    <>
      <Box title="Create observer">
        <Seats version={observers.map((o) => o.status).join()} />
        <Form submitLabel="Send invite" validate={() => (!f.name.trim() || !isEmail(f.email) || !manager ? "Enter a name, a valid email and a manager." : "")}
          onSubmit={async () => { const made = await createObserver({ name: f.name.trim(), email: f.email.trim(), managerUserId: manager.userId }); toast(...inviteMessage(made, f.email.trim())); setF({ name: "", email: "", managerId: "" }); reload(); }}>
          <FormGrid>
            <TextField label="Full name" value={f.name} onChange={set("name")} />
            <TextField label="Email" type="email" value={f.email} onChange={set("email")} />
            <SelectField label="Works under manager" value={manager ? String(manager.userId) : ""} onChange={set("managerId")}
              options={active.length ? active.map((m) => ({ value: String(m.userId), label: m.name })) : [{ value: "", label: "No active manager" }]} />
          </FormGrid>
          <p className="m-0 text-xs opacity-70">Interns are given automatically to the observer with the fewest interns.</p>
        </Form>
      </Box>
      <Box title="Observers">
        <Table rowKey="userId" rows={observers} columns={[
          { key: "name", label: "Name", render: (r) => <NameEmail row={r} /> },
          { key: "manager", label: "Manager", render: (r) => byId(managers, "userId", r.managerUserId)?.name || "-" },
          { key: "internCount", label: "Interns" },
          { key: "status", label: "Status", render: (r) => <PersonStatus person={r} /> },
          { key: "act", label: "Actions", render: (r) => { const on = r.status === "ACTIVE"; return <Actions><Button size="sm" variant={on ? "danger" : "secondary"} aria-label={`${on ? "Deactivate" : "Reactivate"} ${r.name}`} onClick={() => setTarget(r)}>{on ? "Deactivate" : "Reactivate"}</Button><EditName person={r} save={renameObserver} reload={reload} /><ResendInvite person={r} send={(uid) => resendInvite("observers", uid)} reload={reload} /></Actions>; } },
        ]} />
      </Box>
      <Box title="Who watches whom">
        <Table rowKey="userId" rows={watched} emptyTitle="No interns in a team yet" columns={[
          { key: "name", label: "Intern" },
          { key: "observer", label: "Observer", render: (i) => <ObserverSelect key={`${i.userId}-${i.observerUserId}`} intern={i} observers={observers} reload={reload} /> },
          { key: "open", label: "Open", render: open },
        ]} />
      </Box>
      <Box title="Open flags from observers">
        <Table rows={flags} emptyTitle="No open flags" columns={[
          { key: "date", label: "Date" },
          { key: "intern", label: "Intern", render: (n) => { const i = byId(interns, "userId", n.internUserId); return i ? <Actions><span>{i.name}</span>{open(i)}</Actions> : n.internName || "-"; } },
          { key: "byName", label: "From" },
          { key: "text", label: "Flag" },
        ]} />
      </Box>
      {target && (
        <FormDialog title={`${target.status === "ACTIVE" ? "Deactivate" : "Reactivate"} ${target.name}`} submitLabel={target.status === "ACTIVE" ? "Deactivate" : "Reactivate"}
          variant={target.status === "ACTIVE" ? "danger" : "primary"} onClose={() => { setTarget(null); reload(); }}
          onSubmit={async () => { await setObserverActive(target.userId, target.status !== "ACTIVE"); toast("Saved"); }}>
          <p className="m-0 text-sm">{target.status === "ACTIVE" ? "Their interns move to other observers, if any." : "They can watch interns again."}</p>
        </FormDialog>
      )}
    </>
  );
}

export default function Observers({ go }) {
  return (
    <Loaded k="observers" load={() => Promise.all([listObservers(), listManagers(), listInterns(), listFlags()])}>
      {([observers, managers, interns, flags], reload) => <Body observers={observers} managers={managers} interns={interns} flags={flags} reload={reload} go={go} />}
    </Loaded>
  );
}
