"use client";
import { useState } from "react";
import { useCan } from "../ui/useCan";
import { CanNote } from "../ui/states";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import ObserverSelect from "../admin/ObserverSelect";
import { inviteMessage, PersonStatus, ResendInvite, Seats } from "../admin/common";
import { isEmail } from "../names";
import { Actions, Box, Loaded, NameEmail, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";

function Create({ onClose, done }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <FormDialog title="Create observer" submitLabel="Create observer" onClose={onClose}
      validate={() => (!name.trim() ? "Write a name." : isEmail(email) ? "" : "Write a correct email.")}
      onSubmit={async () => { const made = await api.addMyObserver({ name: name.trim(), email: email.trim() }); done(...inviteMessage(made, email.trim())); }}>
      <TextField label="Name" value={name} onChange={setName} />
      <TextField label="Email" type="email" value={email} onChange={setEmail} />
    </FormDialog>
  );
}

export default function Observers() {
  const can = useCan();
  const [creating, setCreating] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();
  return (
    <>
      <PageHeader title="Observers" />
      <CanNote can={can} />
      <Loaded k="observers" load={api.getMyObserverData}>
        {({ observers, people, flags }, reload) => {
          const done = (message, type) => { toast(message, type); reload(); };
          const nameOf = (uid) => people.find((p) => String(p.userId) === String(uid))?.name || "Intern";
          const toggle = (o) => {
            const on = o.status === "DEACTIVATED";
            const word = on ? "Reactivate" : "Deactivate";
            setConfirm({ title: `${word} ${o.name}?`, label: word, text: on ? "This observer can sign in again." : "This observer cannot sign in until you reactivate the account.", run: () => api.setMyObserverActive(o.userId, on), message: on ? "Observer reactivated" : "Observer deactivated" });
          };
          return (
            <>
              <Seats version={observers.map((o) => o.status).join()} />
              {can("MANAGE_OBSERVERS") && <div className="mb-3"><Button onClick={() => setCreating(true)}>Create observer</Button></div>}
              <Box title="Observers">
                <Table rowKey="userId" rows={observers} emptyTitle="No observers yet" columns={[
                  { key: "name", label: "Observer", render: (o) => <NameEmail row={o} /> },
                  { key: "internCount", label: "Interns" },
                  { key: "status", label: "Status", render: (o) => <PersonStatus person={o} /> },
                  { key: "actions", label: "", render: (o) => can("MANAGE_OBSERVERS") && <Actions><Button size="sm" variant="secondary" onClick={() => toggle(o)}>{o.status === "DEACTIVATED" ? "Reactivate" : "Deactivate"}</Button><ResendInvite person={o} send={(uid) => api.resendMyInvite("observers", uid)} reload={reload} /></Actions> },
                ]} />
              </Box>
              <Box title="Who watches whom">
                <Table rowKey="userId" rows={people.filter((p) => p.status !== "DEACTIVATED")} emptyTitle="No interns yet" columns={[
                  { key: "name", label: "Intern" },
                  { key: "observer", label: "Observer", render: (p) => !can("MANAGE_OBSERVERS") ? observers.find((o) => o.userId === p.observerUserId)?.name || "None" : <ObserverSelect key={`${p.userId}-${p.observerUserId}-${observers.map((o) => o.status).join()}`} intern={p} observers={observers} reload={reload} save={api.setMyObserver} /> },
                ]} />
              </Box>
              <Box title="Open flags">
                <Table rows={flags} emptyTitle="No open flags" columns={[
                  { key: "intern", label: "Intern", render: (f) => f.internName || nameOf(f.internUserId) },
                  { key: "text", label: "Flag" },
                  { key: "byName", label: "Raised by" },
                  { key: "date", label: "Date" },
                  { key: "close", label: "", render: (f) => <Button size="sm" variant="secondary" onClick={() => setConfirm({ title: "Close this flag?", label: "Close flag", text: f.text, run: () => api.closeFlag(f.id), message: "Flag closed" })}>Close flag</Button> },
                ]} />
              </Box>
              {creating && <Create done={done} onClose={() => setCreating(false)} />}
              {confirm && (
                <FormDialog title={confirm.title} submitLabel={confirm.label} onClose={() => setConfirm(null)} onError={reload}
                  onSubmit={async () => { await confirm.run(); done(confirm.message); }}>
                  <p className="m-0 break-words text-sm">{confirm.text}</p>
                </FormDialog>
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
