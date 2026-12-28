"use client";
import { useState } from "react";
import * as api from "../api/internApi";
import { Box, Loaded, Table } from "../ui/data";
import { Form, FormGrid, SelectField, TextAreaField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";
import { useCan } from "../ui/useCan";
import { CanNote, Loading } from "../ui/states";

const EMPTY = { workedOn: "", done: "", next: "", problem: "", hours: "4" };
// The server decides the date and whether today is already done.
function CheckInForm({ options, onSent }) {
  const [f, setF] = useState(EMPTY);
  const toast = useToast();
  const set = (key) => (value) => setF((old) => ({ ...old, [key]: value }));
  const topics = (options.items || []).map((x) => x.value);
  const workedOn = f.workedOn || topics[0] || "";
  const validate = () => {
    if (!workedOn) return "There is nothing to choose yet.";
    if (f.done.trim().length < 30) return "Write exactly what you did (30+ letters).";
    const h = Number(f.hours);
    if (!(h > 0 && h <= 12)) return "Hours must be between 0 and 12.";
    return "";
  };
  const send = async () => {
    await api.sendCheckin({ workedOn, done: f.done.trim(), next: f.next.trim(), problem: f.problem.trim(), hours: Number(f.hours) });
    toast("Check-in sent");
    onSent();
  };
  return (
    <Form validate={validate} onSubmit={send} onError={(e) => e?.response?.data?.code === "DUPLICATE" && onSent()} submitLabel="Send">
      <SelectField label="What did you work on?" value={workedOn} onChange={set("workedOn")} options={topics.map((x) => ({ value: x, label: x }))} />
      <TextAreaField label="Exactly what did you do today?" hint="30+ letters" value={f.done} onChange={set("done")} />
      <FormGrid>
        <TextField label="What is next?" value={f.next} onChange={set("next")} />
        <TextField label="Any problem? (optional)" value={f.problem} onChange={set("problem")} />
        <TextField label="Hours today" type="number" min="0" max="12" step="0.5" value={f.hours} onChange={set("hours")} />
      </FormGrid>
    </Form>
  );
}

export default function CheckIn() {
  const can = useCan();
  return (
    <>
      <PageHeader title="Check-in" />
      <Loaded k="my-checkin" load={api.getMyCheckinPage}>
        {({ options, rows }, reload) => (
          <>
            <Box title="Daily check-in">
              {options.checkedInToday ? <p role="status">Done for today.</p>
                : can.status === "loading" ? <Loading />
                : can.status === "error" ? <CanNote can={can} />
                : !can("SEND_CHECKIN") ? <p>Check-in is switched off.</p>
                : <CheckInForm options={options} onSent={reload} />}
            </Box>
            <Box title="My check-ins">
              <Table rows={[...rows].sort((a, b) => b.date.localeCompare(a.date))} emptyTitle="No check-ins" columns={[
                { key: "date", label: "Date" },
                { key: "workedOn", label: "Worked on" },
                { key: "done", label: "What was done" },
                { key: "next", label: "Next", render: (c) => c.next || "None" },
                { key: "problem", label: "Problem", render: (c) => !c.problem ? "None" : `${c.problem}${c.problemSolved ? " (solved)" : ""}` },
                { key: "hours", label: "Hours" },
              ]} />
            </Box>
          </>
        )}
      </Loaded>
    </>
  );
}
