"use client";
import { useState } from "react";
import { useCan } from "../ui/useCan";
import { CanNote } from "../ui/states";
import { useSearchParams } from "next/navigation";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { orgDay } from "../names";
import { roleHref } from "../routes";
import { Actions, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { SelectField, TextAreaField, TextField } from "../ui/form";
import { PageHeader, Tabs } from "../ui/parts";
import { TASK_TABS, taskColumns } from "../ui/taskColumns";
import { useToast } from "../ui/toast";

function Give({ people, onClose, done }) {
  const [internUserId, setIntern] = useState("");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [dueDate, setDue] = useState(() => orgDay(7));
  return (
    <FormDialog title="Give a task" submitLabel="Give task" onClose={onClose}
      validate={() => (!internUserId ? "Choose an intern." : !title.trim() ? "Write a title." : details.trim().length < 10 ? "Details need 10 letters or more." : dueDate >= orgDay() ? "" : "The due date must be today or later.")}
      onSubmit={async () => { await api.giveTask({ internUserId: Number(internUserId), title: title.trim(), details: details.trim(), dueDate }); done("Task given"); }}>
      <SelectField label="Intern" value={internUserId} onChange={setIntern} options={[{ value: "", label: "Choose one" }, ...people.filter((p) => p.status !== "DEACTIVATED").map((p) => ({ value: String(p.userId), label: p.name }))]} />
      <TextField label="Title" value={title} onChange={setTitle} />
      <TextAreaField label="Details" value={details} onChange={setDetails} />
      <TextField label="Due date" type="date" min={orgDay()} value={dueDate} onChange={setDue} />
    </FormDialog>
  );
}

const ACTIONS = { accept: ["Accept", "Task accepted"], reject: ["Reject", "Task rejected"], cancel: ["Cancel task", "Task cancelled"] };

export default function Tasks({ onNavigate }) {
  const can = useCan();
  const wanted = useSearchParams().get("tab");
  const tab = TASK_TABS.some((t) => t.id === wanted) ? wanted : "active";
  const [giving, setGiving] = useState(false);
  const [deciding, setDeciding] = useState(null);
  const toast = useToast();
  return (
    <>
      <PageHeader title="Tasks" />
      <CanNote can={can} />
      <Tabs label="Tasks" tabs={TASK_TABS} value={tab} onChange={(id) => onNavigate(`${roleHref("manager", "tasks")}?tab=${id}`)} />
      <Loaded k={`tasks-${tab}`} load={() => api.getTasks(tab.toUpperCase())}>
        {({ tasks, people }, reload) => {
          const done = (message) => { toast(message); reload(); };
          const button = (task, action) => <Button size="sm" variant={action === "accept" ? "primary" : "secondary"} onClick={() => setDeciding({ task, action })}>{ACTIONS[action][0]}</Button>;
          return (
            <>
              {can("MANAGE_TASKS") && <div className="mb-3"><Button onClick={() => setGiving(true)}>Give a task</Button></div>}
              <Table rows={tasks} emptyTitle="No tasks here" columns={[
                ...taskColumns(people, tab),
                { key: "actions", label: "", render: (t) => can("MANAGE_TASKS") && (
                  <Actions>
                    {t.status === "SUGGESTED" && <>{button(t, "accept")}{button(t, "reject")}</>}
                    {["TODO", "IN_PROGRESS"].includes(t.status) && button(t, "cancel")}
                  </Actions>
                ) },
              ]} />
              {giving && <Give people={people} done={done} onClose={() => setGiving(false)} />}
              {deciding && (
                <FormDialog title={`${ACTIONS[deciding.action][0]}: ${deciding.task.title}`} submitLabel={ACTIONS[deciding.action][0]} onClose={() => setDeciding(null)}
                  onSubmit={async () => { await api.decideTask(deciding.task.id, deciding.action); done(ACTIONS[deciding.action][1]); }}
                  onError={reload}>
                  <p className="m-0 text-sm">{deciding.action === "accept" ? "The intern will get this task." : deciding.action === "reject" ? "The intern will not get this task." : "This task will be cancelled."}</p>
                </FormDialog>
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
