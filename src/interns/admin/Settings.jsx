"use client";
import { useState } from "react";
import { getSettings, saveSettings } from "../api/internApi";
import { Box, Loaded } from "../ui/data";
import { Form, SelectField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";

const zones = (current) => [...new Set([current, "Asia/Kolkata", ...(Intl.supportedValuesOf?.("timeZone") || ["UTC"])])];

function Zone({ start }) {
  const [timezone, setZone] = useState(start || "Asia/Kolkata");
  const toast = useToast();
  return (
    <Form submitLabel="Save timezone" onSubmit={async () => { await saveSettings({ timezone }); toast("Timezone saved"); }}>
      <SelectField label="Organisation timezone" hint="Used for today, one check-in per day and working days." value={timezone} onChange={setZone} options={zones(start || "Asia/Kolkata").map((z) => ({ value: z, label: z }))} />
    </Form>
  );
}

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" />
      <Box title="Timezone"><Loaded k="settings" load={getSettings}>{(s) => <Zone start={s.timezone} />}</Loaded></Box>
    </>
  );
}
