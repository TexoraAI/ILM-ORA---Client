"use client";
import { useState } from "react";
import * as api from "../api/internApi";
import { orgDay } from "../names";
import { Box, Loaded, Table } from "../ui/data";
import { Form, SelectField, TextAreaField, TextField } from "../ui/form";
import { PageHeader, Tabs } from "../ui/parts";
import { TASK_TABS, taskColumns } from "../ui/taskColumns";
import { useToast } from "../ui/toast";
import { useCan } from "../ui/useCan";
import { CanNote } from "../ui/states";

const EMPTY = { internUserId: "", title: "", details: "", dueDate: "" };

function Suggest({ people, onSent }) {
  const [f, setF] = useState(EMPTY);
  const toast = useToast();
  const field = (key) => ({ value: f[key], onChange: (v) => setF((o) => ({ ...o, [key]: v })) });
  const internUserId = f.internUserId || String(people[0].userId);
  return (
    <Box title="Suggest a task to the manager">
      <Form submitLabel="Send suggestion" validate={() => (!f.title.trim() ? "Write a title." : !f.dueDate || f.dueDate < orgDay() ? "Choose a due date from today." : "")}
        onSubmit={async () => { await api.suggestTask({ internUserId: Number(internUserId), title: f.title.trim(), details: f.details.trim(), dueDate: f.dueDate }); toast("Suggestion sent"); setF(EMPTY); onSent(); }}>
        <SelectField label="Intern" {...field("internUserId")} value={internUserId} options={people.map((p) => ({ value: String(p.userId), label: p.name }))} />
        <TextField label="Title" {...field("title")} />
        <TextAreaField label="Details" {...field("details")} />
        <TextField label="Due date" type="date" {...field("dueDate")} />
      </Form>
    </Box>
  );
}

export default function Tasks() {
  const [tab, setTab] = useState("active");
  const [sent, setSent] = useState(0);
  const can = useCan();
  return (
    <>
      <PageHeader title="Tasks" />
      <CanNote can={can} />
      {can("SUGGEST_TASKS") && (
        <Loaded k="obs-people" load={api.getObservedInterns}>{(people) => people.length > 0 && <Suggest people={people} onSent={() => setSent(sent + 1)} />}</Loaded>
      )}
      <Tabs label="Tasks" tabs={TASK_TABS} value={tab} onChange={setTab} />
      <Box>
        <Loaded key={`${tab}-${sent}`} k={`obs-tasks-${tab}-${sent}`} load={() => api.getObserverTasks(tab.toUpperCase())}>
          {({ tasks, people }) => <Table rows={tasks} emptyTitle="No tasks" columns={taskColumns(people, tab)} />}
        </Loaded>
      </Box>
    </>
  );
}
