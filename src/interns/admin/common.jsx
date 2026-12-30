"use client";
import { useState } from "react";
import { Badge, Button } from "@/design-system";
import { FormDialog } from "../ui/dialog";
import { TextField } from "../ui/form";
import { getSeats } from "../api/internApi";
import { errorText, useAction, useLoad } from "../hooks";
import { useToast } from "../ui/toast";

export const activeOf = (list) => list.filter((p) => p.status === "ACTIVE");
export const byId = (list, key, value) => list.find((x) => x[key] === value);
export const PersonStatus = ({ person }) => (
  <span className="inline-flex flex-wrap gap-1">
    <Badge tone={person.status === "ACTIVE" ? "success" : "neutral"}>
      {person.status !== "ACTIVE" ? "Deactivated" : person.inviteStatus === "INVITED" ? "Active, invited" : "Active"}
    </Badge>
    <EmailFailed person={person} />
  </span>
);
// inviteEmailSent is new (contract 11D). Missing or null shows nothing.
export const EmailFailed = ({ person }) => (person.inviteStatus === "INVITED" && person.inviteEmailSent === false ? <Badge tone="danger">Invite email failed</Badge> : null);

// Edit the name of a person. The email cannot change. save(userId, name) does the call.
export function EditName({ person, save, reload }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const toast = useToast();
  return (
    <>
      <Button size="sm" variant="secondary" aria-label={`Edit ${person.name}`} onClick={() => { setName(person.name || ""); setOpen(true); }}>Edit</Button>
      {open && (
        <FormDialog title={`Edit ${person.name}`} submitLabel="Save" onClose={() => setOpen(false)}
          validate={() => (name.trim().length < 2 ? "Enter a name." : "")}
          onSubmit={async () => { await save(person.userId, name.trim()); toast("Saved"); reload(); }}>
          <TextField label="Full name" value={name} onChange={setName} />
          <p className="m-0 text-xs opacity-70">Email: {person.email}. It cannot change.</p>
        </FormDialog>
      )}
    </>
  );
}

// Shown only while the invite is not accepted. send(userId) does the call.
export function ResendInvite({ person, send, reload }) {
  const { busy, run } = useAction();
  const toast = useToast();
  if (person.inviteStatus !== "INVITED" || person.status === "DEACTIVATED") return null;
  return (
    <Button size="sm" variant="secondary" disabled={busy} aria-label={`Resend invite to ${person.name}`}
      onClick={() => run(async () => {
        const result = await send(person.userId);
        if (result?.inviteEmailSent === false) toast("The invite email failed. Try again later.", "error");
        else toast(`Invite sent again to ${person.email}`);
        reload?.();
      }, (e) => toast(errorText(e), "error"))}>
      Resend invite
    </Button>
  );
}
// Message after an account is created.
export const inviteMessage = (result, email) => (result?.inviteEmailSent === false
  ? ["The account is made, but the invite email failed. Use Resend invite.", "error"]
  : [`Invite sent to ${email}`]);
// Invite seats. Shows nothing if the server does not answer; the server still enforces the limit.
export function Seats({ version }) {
  const { data } = useLoad(getSeats, `seats-${version}`);
  if (!data) return null;
  return <p className="m-0 mb-3 text-sm opacity-70">{data.limit == null ? "Invite seats: no limit." : `Invite seats left: ${data.available} of ${data.limit}.`}</p>;
}
