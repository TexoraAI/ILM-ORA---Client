"use client";
import { useState } from "react";
import * as api from "../api/internApi";
import { Box, Loaded } from "../ui/data";
import { Form, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";

const NO_PASSWORDS = { currentPassword: "", newPassword: "", again: "" };

function Body({ me, reload }) {
  const [name, setName] = useState(me.name || "");
  const [p, setP] = useState(NO_PASSWORDS);
  const toast = useToast();
  const set = (key) => (v) => setP((x) => ({ ...x, [key]: v }));
  const checkPasswords = () => {
    if (!p.currentPassword || !p.newPassword) return "Enter your current and new password.";
    return p.newPassword === p.again ? "" : "The two new passwords are not the same.";
  };
  return (
    <>
      <Box title="My details">
        {me.email && <p className="mt-0 text-sm break-words">Email: {me.email}</p>}
        <Form submitLabel="Save name" validate={() => (name.trim().length < 2 ? "Enter your name." : "")}
          onSubmit={async () => { await api.saveMyName(name.trim()); toast("Saved"); window.dispatchEvent(new Event("im:profile")); reload(); }}>
          <TextField label="Full name" value={name} onChange={setName} />
        </Form>
      </Box>
      <Box title="Change password">
        <Form submitLabel="Change password" validate={checkPasswords}
          onSubmit={async () => { await api.changePassword({ currentPassword: p.currentPassword, newPassword: p.newPassword }); setP(NO_PASSWORDS); toast("Password changed"); }}>
          <TextField label="Current password" type="password" autoComplete="current-password" value={p.currentPassword} onChange={set("currentPassword")} />
          <TextField label="New password" type="password" autoComplete="new-password" value={p.newPassword} onChange={set("newPassword")} />
          <TextField label="New password again" type="password" autoComplete="new-password" value={p.again} onChange={set("again")} />
        </Form>
      </Box>
    </>
  );
}

export default function Profile() {
  return (
    <>
      <PageHeader title="Profile" />
      <Loaded k="profile" load={api.getProfile}>{(me, reload) => <Body me={me} reload={reload} />}</Loaded>
    </>
  );
}
