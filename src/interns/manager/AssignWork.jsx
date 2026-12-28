"use client";
import { useState } from "react";
import { useCan } from "../ui/useCan";
import { CanNote } from "../ui/states";
import { useSearchParams } from "next/navigation";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { orgDay as day } from "../names";
import { roleHref } from "../routes";
import { Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { Form, Select, SelectField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";


const SKIPPED = { NOT_FOUND: "Not found", INTERN_NOT_WORKING: "Intern is not working yet", OTHER_COMPETENCY: "Intern has another competency", MODULE_ALREADY_GIVEN: "Module is already given" };

function Modules({ competencyId, chosen, onDone, allowed }) {
  const toast = useToast();
  const [give, setGive] = useState({});
  const [per, setPer] = useState("");
  const [due, setDue] = useState(() => day(21));
  return (
    <Loaded k={`modules-${competencyId}`} load={() => api.getAssignable(competencyId)}>
      {(data, reload) => {
        const free = data.modules.filter((m) => !m.takenByName);
        const split = () => {
          const size = Number(per) > 0 ? Math.floor(Number(per)) : 0;
          const next = {};
          free.forEach((m, i) => {
            const at = size ? Math.floor(i / size) : Math.floor((i * chosen.length) / free.length);
            if (chosen[at]) next[m.moduleId] = String(chosen[at].userId);
          });
          setGive(next);
        };
        const picked = () => chosen
          .map((p) => ({ internUserId: p.userId, moduleIds: free.filter((m) => give[m.moduleId] === String(p.userId)).map((m) => m.moduleId) }))
          .filter((x) => x.moduleIds.length);
        return (
          <Form submitLabel="Assign work" disabled={!allowed || !chosen.length || !free.length}
            validate={() => (due <= day() ? "Choose a due date after today." : picked().length ? "" : "Give at least one module.")}
            onError={reload}
            onSubmit={async () => {
              const out = await api.assignWork({ courseId: data.courseId, dueDate: due, items: picked() });
              const why = [...new Set((out.skipped || []).map((x) => SKIPPED[x.reason] || x.reason))];
              toast(`Assigned: ${out.created?.length || 0}. Skipped: ${out.skipped?.length || 0}.${why.length ? ` ${why.join(". ")}.` : ""}`);
              setGive({}); reload(); onDone();
            }}>
            {!chosen.length && <p className="m-0 text-sm">Go back and choose interns.</p>}
            <div className="flex flex-wrap items-end gap-2">
              <TextField label="Modules per intern (optional)" inputMode="numeric" value={per} onChange={setPer} />
              <Button variant="secondary" disabled={!chosen.length || !free.length} onClick={split}>Split automatically</Button>
            </div>
            <Table rowKey="moduleId" rows={data.modules.map((m, i) => ({ ...m, number: i + 1 }))} emptyTitle="No modules" columns={[
              { key: "number", label: "Number" },
              { key: "title", label: "Module" },
              { key: "itemCount", label: "Items" },
              { key: "give", label: "Give to", render: (m) => m.takenByName
                ? <span>Taken: {m.takenByName}</span>
                : <Select aria-label={`Give ${m.title} to`} value={give[m.moduleId] || ""} onChange={(v) => setGive({ ...give, [m.moduleId]: v })}
                    options={[{ value: "", label: "Nobody" }, ...chosen.map((p) => ({ value: String(p.userId), label: p.name }))]} /> },
            ]} />
            <TextField label="Due date" type="date" min={day(1)} value={due} onChange={setDue} />
          </Form>
        );
      }}
    </Loaded>
  );
}

export default function AssignWork({ onNavigate }) {
  const can = useCan();
  const params = useSearchParams();
  const [competencyId, setCompetency] = useState(params.get("competency") || "");
  const [interns, setInterns] = useState((params.get("interns") || "").split(",").filter(Boolean));
  const [step, setStep] = useState(params.get("competency") ? 3 : 1);
  const [cancelling, setCancelling] = useState(null);
  const toast = useToast();
  return (
    <>
      <PageHeader title="Assign Work" subtitle="Three steps: competency, interns, modules." />
      <CanNote can={can} />
      <Loaded k="assign" load={api.getAssignData}>
        {({ competencies, courses, people, assignments }, reload) => {
          const published = courses.some((c) => c.competencyId === competencyId && c.status === "PUBLISHED");
          const list = people.filter((p) => p.competencyId === competencyId);
          const ready = (p) => p.status === "WORKING" && Boolean(p.teamId);
          const chosen = list.filter((p) => ready(p) && interns.includes(String(p.userId)));
          const courseOf = (id) => courses.find((c) => c.id === id);
          const nameOf = (a) => competencies.find((c) => c.id === courseOf(a.courseId)?.competencyId)?.name || "Course";
          const has = (p) => assignments.filter((a) => a.status === "ACTIVE" && String(a.internUserId) === String(p.userId)).reduce((n, a) => n + a.moduleIds.length, 0);
          const create = () => {
            const back = `${roleHref("manager", "assign-work")}?competency=${encodeURIComponent(competencyId)}&interns=${encodeURIComponent(interns.join(","))}`;
            onNavigate(`${roleHref("manager", "roadmaps")}?back=${encodeURIComponent(back)}`);
          };
          return (
            <>
              <Box title={`Step ${step} of 3: ${["Competency", "Interns", "Modules and due date"][step - 1]}`}>
                {step === 1 && <>
                  <SelectField label="Competency" value={competencyId} onChange={(v) => { setCompetency(v); setInterns([]); }}
                    options={[{ value: "", label: "Choose one" }, ...competencies.map((c) => ({ value: c.id, label: c.name }))]} />
                  {competencyId && <p className="text-sm">{published ? "A published course exists." : "No published course yet."}</p>}
                </>}
                {step === 2 && <ul className="m-0 list-none p-0 text-sm">
                  {!list.length && <li>No interns for this competency.</li>}
                  {list.map((p) => (
                    <li key={p.userId}><label className="flex items-start gap-2 py-2">
                      <input type="checkbox" disabled={!ready(p)} checked={ready(p) && interns.includes(String(p.userId))}
                        onChange={(e) => setInterns(e.target.checked ? [...interns, String(p.userId)] : interns.filter((x) => x !== String(p.userId)))} />
                      <span className="min-w-0 break-words">{p.name}. {api.STATUS[p.status] || p.status}{p.teamId ? "" : ", not in a team"}. Modules: {has(p)}</span>
                    </label></li>
                  ))}
                </ul>}
                {step === 3 && (published
                  ? <Modules competencyId={competencyId} chosen={chosen} onDone={reload} allowed={can("ASSIGN_MODULES")} />
                  : <><p className="text-sm">No published course for this competency.</p><Button onClick={create}>Create course</Button></>)}
                <div className="mt-3 flex gap-2">
                  {step > 1 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
                  {step < 3 && <Button disabled={step === 1 ? !competencyId : !chosen.length} onClick={() => setStep(step + 1)}>Next</Button>}
                </div>
              </Box>
              <Box title="Current assignments">
                <Table rows={assignments} emptyTitle="No assignments yet" columns={[
                  { key: "intern", label: "Intern", render: (a) => people.find((p) => String(p.userId) === String(a.internUserId))?.name || "Intern" },
                  { key: "course", label: "Course", render: nameOf },
                  { key: "modules", label: "Modules", render: (a) => a.moduleIds.map((id) => courseOf(a.courseId)?.modules?.find((m) => m.moduleId === id)?.position ?? id).join(", ") },
                  { key: "dueDate", label: "Due" },
                  { key: "status", label: "Status", render: (a) => (a.status === "ACTIVE" ? "Active" : "Cancelled") },
                  { key: "approvedPercent", label: "Approved", render: (a) => `${a.approvedPercent}%` },
                  { key: "cancel", label: "", render: (a) => a.status === "ACTIVE" && can("ASSIGN_MODULES") && <Button size="sm" variant="secondary" onClick={() => setCancelling(a)}>Cancel</Button> },
                ]} />
              </Box>
              {cancelling && (
                <FormDialog title="Cancel this assignment?" submitLabel="Cancel assignment" onClose={() => setCancelling(null)}
                  onSubmit={async () => { await api.cancelAssignment(cancelling.id); toast("Assignment cancelled"); reload(); }}>
                  <p className="m-0 text-sm">Before the due date there is no penalty. After it, unfinished items count.</p>
                </FormDialog>
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
