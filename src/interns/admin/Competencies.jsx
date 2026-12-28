"use client";
import { useEffect, useState } from "react";
import { Badge, Button } from "@/design-system";
import { approveCompetency, archiveCompetency, createCompetency, deleteCompetency, generateCompetencies, getCommonQuestions, getQuestions, getSkillSuggestions, listCompetencies, updateCompetency } from "../api/internApi";
import { errorText, useAction, useLoad } from "../hooks";
import { DOMAINS, similarCompetency } from "../names";
import { Actions, Box, Loaded, Table } from "../ui/data";
import { Form, FormError, FormGrid, SelectField, TextAreaField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { FormDialog } from "../ui/dialog";
import { useToast } from "../ui/toast";

const DOMAIN_OPTIONS = Object.entries(DOMAINS).map(([value, label]) => ({ value, label }));
const WEIGHTS = [...[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => ({ value: String(n), label: `${n}%` })), { value: "custom", label: "Custom" }];
const sum = (skills) => skills.reduce((a, s) => a + Number(s.weight || 0), 0);
const Total = ({ skills }) => <p className={`m-0 text-sm font-semibold ${sum(skills) === 100 ? "" : "text-(--im-danger)"}`}>Total {sum(skills)}%. Must be 100%.</p>;

function Generate({ reload }) {
  const [names, setNames] = useState("");
  const [domain, setDomain] = useState("IT");
  const [result, setResult] = useState(null);
  const list = () => names.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
  const { busy, run } = useAction();
  const toast = useToast();
  // ASSUMPTION: a skipped item for a similar name has details.similarTo, similarTo, or the word "similar" in its reason.
  const isSimilar = (s) => !!(s.similarTo || s.details?.similarTo) || /similar/i.test(s.reason || "");
  const anyway = (item) => run(async () => {
    const more = await generateCompetencies({ names: [item.name], domain: result.domain, force: true });
    setResult((r) => ({ ...r, created: [...(r.created || []), ...(more.created || [])], skipped: [...r.skipped.filter((s) => s !== item), ...(more.skipped || [])] }));
    reload();
  }, (e) => toast(errorText(e), "error"));
  return (
    <Box title="Add competencies">
      <Form submitLabel="Generate" validate={() => (list().length ? "" : "Type at least one name.")}
        onSubmit={async () => { setResult(null); const made = await generateCompetencies({ names: list(), domain }); setResult({ ...made, domain }); setNames(""); reload(); }}>
        <TextAreaField label="Names (comma or new line)" value={names} onChange={setNames} placeholder="React, Sales, Accounting" />
        <SelectField label="Domain" options={DOMAIN_OPTIONS} value={domain} onChange={setDomain} />
      </Form>
      {result && (
        <div role="status" className="mt-3 text-sm">
          <p className="m-0">{result.created?.length ? `Drafts made: ${result.created.map((c) => c.name || c).join(", ")}. Check, then approve.` : "Nothing was made."}</p>
          {result.skipped?.length > 0 && <ul className="mt-1 list-disc pl-5">{result.skipped.map((s, i) => <li key={i}>Skipped {s.name}: {s.reason} {isSimilar(s) && <Button size="sm" variant="secondary" disabled={busy} onClick={() => anyway(s)}>Make anyway</Button>}</li>)}</ul>}
        </div>
      )}
    </Box>
  );
}

const EMPTY = { name: "", family: "", domain: "IT", skills: [], pick: "custom", custom: "", weight: "10", customWeight: "", passMark: "60" };

function ByHand({ list, reload }) {
  const [f, setF] = useState(EMPTY);
  const [problem, setProblem] = useState("");
  const toast = useToast();
  const set = (key) => (value) => setF((x) => ({ ...x, [key]: value }));
  // Suggestions are a help only. If they fail, Custom still works.
  const name = f.name.trim();
  // Ask only after the person stops typing.
  const [asked, setAsked] = useState("");
  useEffect(() => { const t = setTimeout(() => setAsked(name), 600); return () => clearTimeout(t); }, [name]);
  const ideas = useLoad(() => (asked ? getSkillSuggestions(asked, f.domain) : []), `${asked}|${f.domain}`);
  const [similar, setSimilar] = useState(null);
  const suggestions = (ideas.data || []).map((s) => s.name || s);
  const pick = suggestions.includes(f.pick) ? f.pick : "custom";
  const addSkill = () => {
    const skill = (pick === "custom" ? f.custom : pick).trim();
    const weight = Number(f.weight === "custom" ? f.customWeight : f.weight);
    if (!skill || !Number.isInteger(weight) || weight < 1 || weight > 100) return setProblem("Choose a skill and a whole weight from 1 to 100.");
    if (f.skills.some((s) => s.name.toLowerCase() === skill.toLowerCase())) return setProblem("Skill already added.");
    if (sum(f.skills) + weight > 100) return setProblem("Total would be more than 100%.");
    setProblem("");
    setF((x) => ({ ...x, skills: [...x.skills, { name: skill, weight }], custom: "" }));
  };
  const validate = () => {
    if (!name) return "Enter a name.";
    // An old server does not check similar names, so the screen does.
    const same = !list.some((c) => "bankReady" in c) && similarCompetency(name, list);
    if (same) return `A similar competency exists: ${same.name}`;
    const p = Number(f.passMark);
    if (!Number.isInteger(p) || p < 1 || p > 100) return "Pass mark must be 1 to 100.";
    if (!f.skills.length) return "Add at least one skill.";
    return sum(f.skills) === 100 ? "" : "Skill weights must total 100%.";
  };
  const create = async (force) => {
    const body = { name, family: f.family.trim(), domain: f.domain, skills: f.skills, passMark: Number(f.passMark), ...(force && { force: true }) };
    try { await createCompetency(body); } catch (e) {
      if (force || e?.response?.data?.code !== "SIMILAR_NAME") throw e;
      return setSimilar(e.response.data.details?.similarTo || []);
    }
    setF(EMPTY); toast("Draft saved. Check it, then approve."); reload();
  };
  return (
    <Box title="Create by hand">
      <details>
        <summary className="cursor-pointer text-sm">Use this if the AI got it wrong</summary>
        <div className="mt-3">
          <Form submitLabel="Save draft" validate={validate} onSubmit={() => create(false)}>
            <FormGrid>
              <TextField label="Competency name" value={f.name} onChange={set("name")} />
              <TextField label="Family" value={f.family} onChange={set("family")} placeholder="Backend" />
              <SelectField label="Domain" options={DOMAIN_OPTIONS} value={f.domain} onChange={set("domain")} />
              <TextField label="Entry test pass mark %" type="number" min={1} max={100} value={f.passMark} onChange={set("passMark")} />
            </FormGrid>
            <FormGrid>
              <div className="space-y-2">
                <SelectField label="Skill" value={pick} onChange={set("pick")} options={[...suggestions.map((s) => ({ value: s, label: s })), { value: "custom", label: "Custom" }]} />
                {pick === "custom" && <TextField label="Skill name" value={f.custom} onChange={set("custom")} />}
              </div>
              <div className="space-y-2">
                <SelectField label="Weight" options={WEIGHTS} value={f.weight} onChange={set("weight")} />
                {f.weight === "custom" && <TextField label="Whole number 1 to 100" type="number" min={1} max={100} value={f.customWeight} onChange={set("customWeight")} />}
              </div>
            </FormGrid>
            <div><Button variant="secondary" onClick={addSkill}>Add skill</Button></div>
            <FormError>{problem}</FormError>
            {f.skills.length > 0 && (
              <ul className="m-0 list-none p-0 text-sm">
                {f.skills.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-2 py-1">
                    <span className="min-w-0 break-words">{s.name}: {s.weight}%</span>
                    <Button variant="ghost" size="sm" aria-label={`Remove ${s.name}`} onClick={() => set("skills")(f.skills.filter((x) => x !== s))}>Remove</Button>
                  </li>
                ))}
              </ul>
            )}
            <Total skills={f.skills} />
          </Form>
          {similar && (
            <FormDialog title="A similar name exists" submitLabel="Save anyway" onClose={() => setSimilar(null)} onSubmit={() => create(true)}>
              <p className="m-0 text-sm">Similar: {similar.join(", ") || "another competency"}.</p>
            </FormDialog>
          )}
        </div>
      </details>
    </Box>
  );
}

const answerOf = (q) => {
  if (q.type === "MCQ") return `Answer: ${q.options?.[q.correctIndex] ?? "not given"}`;
  if (q.type === "TRUE_FALSE") return `Answer: ${q.correctBoolean ? "True" : "False"}`;
  return `Key points: ${(q.keyPoints || []).join(", ")}`;
};
const QuestionList = ({ title, list }) => {
  const count = (type) => list.filter((q) => q.type === type).length;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer">{title}: {count("MCQ")} MCQ, {count("TRUE_FALSE")} true/false, {count("WRITTEN")} written</summary>
      <ol className="list-decimal pl-5">{list.map((q) => (
        <li key={q.id} className="py-1 break-words">{q.text}
          {q.type === "MCQ" && <ul className="pl-5">{(q.options || []).map((o, i) => <li key={i}>{o}</li>)}</ul>}
          <span className="block opacity-70">{answerOf(q)}</span>
        </li>
      ))}</ol>
    </details>
  );
};

// Draft: skills can be added, renamed, removed. Ready: skills locked. Pass mark can always change.
// Fields of contract 11D (inUse, archived, domainWarning, bankReady) may be missing on an old server.
function Check({ item, reload, onClose }) {
  const [skills, setSkills] = useState(() => (item.skills || []).map((s, i) => ({ key: i, name: s.name, weight: String(s.weight) })));
  const [next, setNext] = useState((item.skills || []).length);
  const [name, setName] = useState(item.name);
  const [family, setFamily] = useState(item.family || "");
  const [domain, setDomain] = useState(item.domain);
  const [passMark, setPassMark] = useState(String(item.passMark));
  const [similar, setSimilar] = useState(null); // body to send again with force
  const toast = useToast();
  const locked = item.status === "READY";
  const canRename = item.inUse !== undefined;
  const edit = (key, part) => setSkills((all) => all.map((s) => (s.key === key ? { ...s, ...part } : s)));
  const validate = () => {
    const p = Number(passMark);
    if (!name.trim()) return "Enter a name.";
    if (!Number.isInteger(p) || p < 1 || p > 100) return "Pass mark must be 1 to 100.";
    if (locked) return "";
    if (!skills.length) return "Add at least one skill.";
    if (skills.some((s) => !s.name.trim())) return "Each skill needs a name.";
    if (new Set(skills.map((s) => s.name.trim().toLowerCase())).size !== skills.length) return "Two skills have the same name.";
    if (skills.some((s) => !Number.isInteger(Number(s.weight)) || Number(s.weight) < 1 || Number(s.weight) > 100)) return "Each weight is a whole number from 1 to 100.";
    return sum(skills) === 100 ? "" : "Skill weights must total 100%.";
  };
  const send = async (body) => { await updateCompetency(item.id, body); toast("Saved"); reload(); };
  const save = async () => {
    const list = skills.map((s) => ({ name: s.name.trim(), weight: Number(s.weight) }));
    const changed = JSON.stringify(list) !== JSON.stringify((item.skills || []).map((s) => ({ name: s.name, weight: Number(s.weight) })));
    const body = {
      passMark: Number(passMark),
      ...(!locked && changed && { skills: list }),
      ...(canRename && name.trim() !== item.name && { name: name.trim() }),
      ...(canRename && !item.inUse && domain !== item.domain && { domain }),
      ...(canRename && !item.inUse && family.trim() !== (item.family || "") && { family: family.trim() }),
    };
    try { await send(body); } catch (e) {
      if (e?.response?.data?.code !== "SIMILAR_NAME") throw e;
      setSimilar({ body, names: e.response.data.details?.similarTo || [] });
    }
  };
  return (
    <Box title={`Check: ${item.name}`} action={<Button variant="secondary" size="sm" onClick={onClose}>Close</Button>}>
      {item.domainWarning && <p role="alert" className="mt-0 text-sm text-(--im-danger)">{item.domainWarning}</p>}
      {item.bankReady === false && <p role="status" className="mt-0 text-sm">The question bank is not ready ({item.questionCount ?? 0} questions). You cannot approve yet. Reload after a few minutes.</p>}
      <Form submitLabel="Save changes" validate={validate} onSubmit={save}>
        <FormGrid>
          {canRename && <TextField label="Competency name" value={name} onChange={setName} />}
          {canRename && <TextField label="Family" value={family} onChange={setFamily} disabled={item.inUse} />}
          {canRename && <SelectField label="Domain" options={DOMAIN_OPTIONS} value={domain} onChange={setDomain} disabled={item.inUse} hint={item.inUse ? "In use. Domain and family cannot change." : undefined} />}
          <TextField label="Entry test pass mark %" type="number" min={1} max={100} value={passMark} onChange={setPassMark} />
        </FormGrid>
        {skills.map((s, i) => (
          <div key={s.key} className="grid items-end gap-2 sm:grid-cols-[1fr_8rem_auto]">
            <TextField label={`Skill ${i + 1}`} value={s.name} disabled={locked} onChange={(v) => edit(s.key, { name: v })} />
            <TextField label="Weight %" type="number" min={1} max={100} value={s.weight} disabled={locked} onChange={(v) => edit(s.key, { weight: v })} />
            {!locked && <Button variant="ghost" size="sm" aria-label={`Remove ${s.name}`} onClick={() => setSkills(skills.filter((x) => x.key !== s.key))}>Remove</Button>}
          </div>
        ))}
        {locked ? <p className="m-0 text-sm opacity-70">This competency is Ready. Skills and weights are locked.</p> : (
          <>
            <div><Button variant="secondary" onClick={() => { setSkills([...skills, { key: next, name: "", weight: "10" }]); setNext(next + 1); }}>Add skill</Button></div>
            <p className="m-0 text-xs opacity-70">If you rename or remove a skill, its questions are switched off and new ones are made.</p>
            <Total skills={skills} />
          </>
        )}
      </Form>
      {similar && (
        <FormDialog title="A similar name exists" submitLabel="Save anyway" onClose={() => setSimilar(null)} onSubmit={() => send({ ...similar.body, force: true })}>
          <p className="m-0 text-sm">Similar: {similar.names.join(", ") || "another competency"}.</p>
        </FormDialog>
      )}
      <div className="mt-3 space-y-2">
        <Loaded k={`q-${item.id}`} load={() => Promise.all([getQuestions(item.id), getCommonQuestions()])}>
          {([own, common]) => (<><QuestionList title="Question bank" list={own} /><QuestionList title="Common questions used in every test" list={common} /></>)}
        </Loaded>
      </div>
    </Box>
  );
}

// Confirm before approve, delete, archive.
function Action({ type, item, onClose, reload }) {
  const [warning, setWarning] = useState(item.domainWarning || "");
  const toast = useToast();
  const [title, label, text, done] = {
    approve: ["Approve", "Approve", "After you approve, skills and weights are locked.", "is Ready"],
    delete: ["Delete", "Delete", "This removes the competency. You cannot undo it.", "deleted"],
    archive: ["Archive", "Archive", "It is not offered for anything new. Old records stay.", "archived"],
    unarchive: ["Unarchive", "Unarchive", "It can be used again.", "is back"],
  }[type];
  const run = async () => {
    try {
      if (type === "approve") await approveCompetency(item.id, !!warning);
      else if (type === "delete") await deleteCompetency(item.id);
      else await archiveCompetency(item.id, type === "archive");
    } catch (e) {
      // The next click sends force.
      if (e?.response?.data?.code === "DOMAIN_WARNING") setWarning(e.response.data.message || "Check the domain.");
      throw e;
    }
    toast(`${item.name} ${done}`);
    reload();
  };
  return (
    <FormDialog title={`${title} ${item.name}?`} submitLabel={warning && type === "approve" ? "Approve anyway" : label} variant={type === "delete" ? "danger" : "primary"} onClose={onClose} onSubmit={run}>
      <p className="m-0 text-sm">{text}</p>
      {type === "approve" && warning && <p role="alert" className="m-0 text-sm text-(--im-danger)">{warning}</p>}
    </FormDialog>
  );
}

function Body({ list, reload }) {
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState("ALL");
  const [checkId, setCheckId] = useState(null);
  const [action, setAction] = useState(null); // { type, item }
  const visible = list.filter((c) => c.status !== "REQUESTED");
  const rows = visible.filter((c) => (domain === "ALL" || c.domain === domain) && `${c.name} ${c.family || ""}`.toLowerCase().includes(search.trim().toLowerCase()));
  const checked = visible.find((c) => c.id === checkId);
  const button = (c, label, type, extra) => <Button size="sm" variant="secondary" aria-label={`${label} ${c.name}`} onClick={() => setAction({ type, item: c })} {...extra}>{label}</Button>;
  return (
    <>
      <Generate reload={reload} />
      <ByHand list={list} reload={reload} />
      <Box title="Competencies">
        <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_12rem]">
          <TextField label="Search" value={search} onChange={setSearch} />
          <SelectField label="Filter" value={domain} onChange={setDomain} options={[{ value: "ALL", label: "All" }, ...DOMAIN_OPTIONS]} />
        </div>
        <Table key={`${search}|${domain}`} pageSize={10} rows={rows} emptyTitle="No competencies found" columns={[
          { key: "name", label: "Name" },
          { key: "domain", label: "Domain", render: (c) => DOMAINS[c.domain] || c.domain },
          { key: "skills", label: "Skills and weights", render: (c) => <span>{(c.skills || []).map((s) => `${s.name} ${s.weight}%`).join(", ")}</span> },
          { key: "passMark", label: "Pass mark", render: (c) => `${c.passMark}%` },
          { key: "status", label: "Status", render: (c) => (
            <span className="inline-flex flex-wrap gap-1">
              <Badge tone={c.status === "READY" ? "success" : "warning"}>{c.status === "READY" ? "Ready" : "Draft"}</Badge>
              {c.archived && <Badge tone="neutral">Archived</Badge>}
              {c.status === "DRAFT" && c.bankReady === false && <Badge tone="warning">Bank not ready</Badge>}
            </span>
          ) },
          { key: "actions", label: "Actions", render: (c) => (
            <Actions>
              <Button variant="secondary" size="sm" aria-label={`Check ${c.name}`} onClick={() => setCheckId(c.id)}>Check</Button>
              {c.status === "DRAFT" && !c.archived && button(c, "Approve", "approve", { variant: "primary", disabled: c.bankReady === false })}
              {c.inUse === false && button(c, "Delete", "delete", { variant: "danger" })}
              {c.archived !== undefined && (c.archived ? button(c, "Unarchive", "unarchive") : button(c, "Archive", "archive"))}
            </Actions>
          ) },
        ]} />
      </Box>
      {checked && <Check key={`${checked.id}-${checked.status}-${JSON.stringify(checked.skills)}`} item={checked} reload={reload} onClose={() => setCheckId(null)} />}
      {action && <Action {...action} reload={reload} onClose={() => { setAction(null); reload(); }} />}
    </>
  );
}

export default function Competencies() {
  return (
    <>
      <PageHeader title="Competencies" subtitle="What interns can be tested and trained on." />
      <Loaded k="competencies" load={listCompetencies}>{(list, reload) => <Body list={list} reload={reload} />}</Loaded>
    </>
  );
}
