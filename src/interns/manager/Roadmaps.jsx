"use client";
import { useEffect, useState } from "react";
import { useCan } from "../ui/useCan";
import { useSearchParams } from "next/navigation";
import { Badge, Button } from "@/design-system";
import * as api from "../api/internApi";
import { Actions, Box, Loaded } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { SelectField, TextAreaField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import ModuleList from "../ui/ModuleList";
import { CanNote, Empty } from "../ui/states";
import { useToast } from "../ui/toast";
import { errorText, useAction } from "../hooks";

const LEVELS = [["BEGINNER", "Beginner"], ["INTERMEDIATE", "Intermediate"], ["ADVANCED", "Advanced"]].map(([value, label]) => ({ value, label }));
const whole = (v, max) => /^\d+$/.test(v.trim()) && +v >= 1 && +v <= max;

function Generate({ competencies, courses, first, onClose, done }) {
  const free = competencies.filter((c) => !courses.some((k) => k.competencyId === c.id));
  const [competencyId, setCompetency] = useState((free.find((c) => c.id === first) || free[0])?.id || "");
  const [level, setLevel] = useState("BEGINNER");
  const [count, setCount] = useState("8");
  const [focus, setFocus] = useState("");
  return (
    <FormDialog title="Generate a course" submitLabel="Generate draft" onClose={onClose}
      validate={() => (!competencyId ? "Choose a competency." : whole(count, 30) ? "" : "Modules must be 1 to 30.")}
      onSubmit={async () => { await api.generateCourse({ competencyId, level, moduleCount: +count, focus: focus.trim() || undefined }); done("Generation started"); }}>
      <SelectField label="Competency" hint={free.length ? "One shared course per competency." : "Each of your competencies already has a course."} value={competencyId} onChange={setCompetency} options={free.map((c) => ({ value: c.id, label: c.name }))} />
      <SelectField label="Level" value={level} onChange={setLevel} options={LEVELS} />
      <TextField label="Modules (1 to 30)" inputMode="numeric" value={count} onChange={setCount} />
      <TextAreaField label="Focus (optional)" value={focus} onChange={setFocus} />
    </FormDialog>
  );
}

// kind: publish, discard or version.
function CourseDialog({ kind, course, onClose, done }) {
  const [value, setValue] = useState("3");
  const [title, submitLabel, message, run] = {
    publish: ["Publish course", "Publish", "Published", () => api.publishCourse(course.id)],
    discard: ["Discard draft", "Discard draft", "Draft discarded", () => api.discardCourse(course.id)],
    version: ["Add more modules (new version)", "Create draft", "Generation started", () => api.newCourseVersion(course.id, +value)],
  }[kind];
  return (
    <FormDialog title={title} submitLabel={submitLabel} onClose={onClose} variant="primary"
      validate={() => (kind === "version" && !whole(value, 29) ? "Enter how many modules to add." : "")}
      onSubmit={async () => { await run(); done(message); }}>
      {kind === "publish" && <p className="m-0 text-sm">After you publish, this version is locked. You cannot edit it.</p>}
      {kind === "discard" && <p className="m-0 text-sm">This draft will be removed. Published versions stay.</p>}
      {kind === "version" && <TextField label="Modules to add" hint="A course has 30 modules at most." inputMode="numeric" value={value} onChange={setValue} />}
    </FormDialog>
  );
}

const lines = (text) => text.split("\n").map((x) => x.trim()).filter(Boolean);

// Everything the contract lets a manager change in a draft module.
function ModuleDialog({ course, module: m, onClose, done }) {
  const [title, setTitle] = useState(m.title);
  const [goal, setGoal] = useState(m.goal);
  const [outcomes, setOutcomes] = useState((m.outcomes || []).join("\n"));
  const [task, setTask] = useState(m.practicalTask || "");
  const [topics, setTopics] = useState(() => (m.topics || []).map((t) => ({ ...t, subTopics: (t.subTopics || []).join("\n") })));
  const edit = (i, part) => setTopics(topics.map((t, n) => (n === i ? { ...t, ...part } : t)));
  return (
    <FormDialog title={`Edit module ${m.position}`} submitLabel="Save module" onClose={onClose}
      validate={() => (!title.trim() || !goal.trim() || !task.trim() || topics.some((t) => !t.title.trim()) ? "Title, goal, practical task and topic titles cannot be empty." : "")}
      onSubmit={async () => {
        await api.saveModule(course.id, m.moduleId, { title: title.trim(), goal: goal.trim(), outcomes: lines(outcomes), practicalTask: task.trim(), topics: topics.map((t) => ({ ...t, title: t.title.trim(), subTopics: lines(t.subTopics) })) });
        done("Module saved");
      }}>
      <TextField label="Title" value={title} onChange={setTitle} />
      <TextAreaField label="Goal" value={goal} onChange={setGoal} />
      <TextAreaField label="Outcomes (one per line)" value={outcomes} onChange={setOutcomes} />
      <TextAreaField label="Practical task" value={task} onChange={setTask} />
      {topics.map((t, i) => (
        <div key={t.topicId} className="space-y-2 border-t border-(--im-border) pt-2">
          <TextField label={`Topic ${i + 1} title`} value={t.title} onChange={(v) => edit(i, { title: v })} />
          <TextAreaField label="Overview" value={t.overview || ""} onChange={(v) => edit(i, { overview: v })} />
          <TextAreaField label="Sub-topics (one per line)" value={t.subTopics} onChange={(v) => edit(i, { subTopics: v })} />
        </div>
      ))}
    </FormDialog>
  );
}

function Modules({ course, open, canEdit }) {
  return (
    <Loaded k={`course-${course.id}`} load={() => api.getCourse(course.id)}>
      {(full, reload) => (
        <ModuleList modules={full.modules} action={(m) => canEdit && course.status === "DRAFT" && <Button size="sm" variant="secondary" onClick={() => open({ kind: "module", course, module: m, after: reload })}>Edit module</Button>} />
      )}
    </Loaded>
  );
}

// Never discards the draft. ASSUMPTION: the server accepts a new generation for a failed draft.
function TryAgain({ course, reload }) {
  const { busy, run } = useAction();
  const toast = useToast();
  return (
    <Button size="sm" disabled={busy} onClick={() => run(async () => {
      await api.generateCourse({ competencyId: course.competencyId, level: course.level, moduleCount: course.moduleCount || course.modules?.length || 8 });
      toast("Generation started");
      reload();
    }, (e) => toast(errorText(e), "error"))}>Try again</Button>
  );
}

// Asks again while the server is still writing. Stops after 5 minutes.
function Poll({ on, reload }) {
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!on || tries >= 100) return undefined;
    const timer = setTimeout(() => { setTries(tries + 1); reload(); }, 3000);
    return () => clearTimeout(timer);
  }, [on, tries, reload]);
  return on && tries >= 100 ? <p role="alert" className="text-sm">This takes longer than normal. <Button size="sm" variant="secondary" onClick={() => setTries(0)}>Check again</Button></p> : null;
}

export default function Roadmaps({ onNavigate }) {
  const can = useCan();
  // Set when Assign Work sent us here. Only that page is accepted.
  const back = useSearchParams().get("back");
  const toast = useToast();
  const [dialog, setDialog] = useState(null);
  const [shown, setShown] = useState([]);
  return (
    <>
      <PageHeader title="Roadmaps" subtitle="One course per competency." />
      <CanNote can={can} />
      <Loaded k="courses" load={api.getRoadmaps}>
        {({ courses, competencies }, reload) => {
          const done = (message) => { toast(message); dialog?.after?.(); reload(); if (dialog?.kind === "publish" && back?.startsWith("/interns/manager/assign-work?")) onNavigate(back); };
          return (
            <>
              <Poll on={courses.some((c) => c.generationStatus === "RUNNING")} reload={reload} />
              <div className="mb-3"><Button disabled={!competencies.length || !can("MANAGE_ROADMAPS")} onClick={() => setDialog({ kind: "generate" })}>Generate a course</Button></div>
              {!courses.length && <Empty title="No courses yet" />}
              {courses.map((c) => {
                const name = competencies.find((x) => x.id === c.competencyId)?.name || "Course";
                const draft = c.status === "DRAFT";
                const ready = c.generationStatus === "DONE";
                const hasDraft = courses.some((x) => x.competencyId === c.competencyId && x.status === "DRAFT");
                return (
                  <Box key={c.id} title={`${name}, version ${c.version}`}>
                    <p className="mt-0 mb-3 flex flex-wrap items-center gap-2 text-sm"><Badge tone={draft ? "warning" : "success"}>{draft ? "Draft" : "Published, locked"}</Badge> {LEVELS.find((l) => l.value === c.level)?.label}</p>
                    {!draft && <p className="mt-0 mb-3 text-sm">Locked. Use 'Add more modules' to make a new version.</p>}
                    {c.generationStatus === "RUNNING" && <p role="status" className="text-sm">Writing the modules. This can take a few minutes.</p>}
                    {c.generationStatus === "FAILED" && <p role="alert" className="mt-0 mb-3 break-words text-sm text-(--im-danger)">Generation failed. {c.generationError || c.errorMessage || "The server did not say why."}</p>}
                    <Actions>
                      {can("MANAGE_ROADMAPS") && draft && c.generationStatus === "FAILED" && <TryAgain course={c} reload={reload} />}
                      {ready && <Button size="sm" variant="secondary" aria-expanded={shown.includes(c.id)} onClick={() => setShown(shown.includes(c.id) ? shown.filter((x) => x !== c.id) : [...shown, c.id])}>{shown.includes(c.id) ? "Hide modules" : "Show modules"}</Button>}
                      {can("MANAGE_ROADMAPS") && draft && ready && <Button size="sm" onClick={() => setDialog({ kind: "publish", course: c })}>Publish</Button>}
                      {can("MANAGE_ROADMAPS") && draft && c.generationStatus !== "RUNNING" && <span className="ml-auto pl-4"><Button size="sm" variant="danger" onClick={() => setDialog({ kind: "discard", course: c })}>Discard draft</Button></span>}
                      {can("MANAGE_ROADMAPS") && !draft && !hasDraft && <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: "version", course: c })}>Add more modules (new version)</Button>}
                    </Actions>
                    {ready && shown.includes(c.id) && <Modules course={c} open={setDialog} canEdit={can("MANAGE_ROADMAPS")} />}
                  </Box>
                );
              })}
              {dialog?.kind === "generate" && <Generate first={new URLSearchParams(back?.split("?")[1]).get("competency")} competencies={competencies} courses={courses} done={done} onClose={() => setDialog(null)} />}
              {dialog?.kind === "module" && <ModuleDialog {...dialog} done={done} onClose={() => setDialog(null)} />}
              {dialog && !["generate", "module"].includes(dialog.kind) && <CourseDialog {...dialog} done={done} onClose={() => setDialog(null)} />}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
