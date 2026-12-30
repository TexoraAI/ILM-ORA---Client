"use client";
import { useEffect, useState } from "react";
import { Badge, Button } from "@/design-system";
import { approveCompetency, archiveCompetency, createCompetency, deleteCompetency, generateCompetencies, getCommonQuestions, getCompetency, getQuestions, getSkillSuggestions, listCompetencies, updateCompetency } from "../api/internApi";
import { errorText, useAction, useLoad } from "../hooks";
import { competencyNameProblem, DOMAINS, familyProblem, MAX_NAMES, MIN_SKILLS, nameKey, similarCompetency, skillNameProblem } from "../names";
import { Actions, Box, Loaded, Table } from "../ui/data";
import { fieldError } from "../ui/errors";
import { ErrorState, Loading } from "../ui/states";
import { Form, FormError, FormGrid, PercentField, SelectField, TextAreaField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { FormDialog } from "../ui/dialog";
import { useToast } from "../ui/toast";

const DOMAIN_OPTIONS = Object.entries(DOMAINS).map(([value, label]) => ({ value, label }));
const WEIGHTS = [...[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => ({ value: String(n), label: `${n}%` })), { value: "custom", label: "Custom" }];
const sum = (skills) => skills.reduce((a, s) => a + Number(s.weight || 0), 0);
const FewSkills = ({ skills }) => (skills.length < MIN_SKILLS ? <p role="status" className="m-0 text-sm font-semibold text-(--im-danger)">At least {MIN_SKILLS} skills required ({skills.length} now).</p> : null);
const repeated = (names) => names.filter((n, i) => names.findIndex((x) => nameKey(x) === nameKey(n)) !== i);
// Why Approve is blocked. Uses only what the server sent. "" = not blocked.
const approveBlock = (c) => {
  if (c.bankReady === true) return "";
  if (c.bankReady !== false) return "Approve is blocked: the server did not say if the question bank is ready.";
  return `Approve is blocked: the question bank is not ready${c.questionCount == null ? "" : ` (${c.questionCount} questions)`}.`;
};
const Total = ({ skills }) => <p className={`m-0 text-sm font-semibold ${sum(skills) === 100 ? "" : "text-(--im-danger)"}`}>Total {sum(skills)}%. Must be 100%.</p>;

function Generate({ reload }) {
  const [names, setNames] = useState("");
  const [domain, setDomain] = useState("IT");
  const [result, setResult] = useState(null);
  const [invalid, setInvalid] = useState(null); // from the server
  const list = () => names.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
  const problem = () => {
    const all = list();
    if (all.length > MAX_NAMES) return `Type at most ${MAX_NAMES} names (${all.length} now).`;
    if (repeated(all).length) return `Repeated name: ${repeated(all)[0]}.`;
    const bad = all.find(competencyNameProblem);
    return bad ? `"${bad.slice(0, 30)}": ${competencyNameProblem(bad)}` : "";
  };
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
      <Form submitLabel="Generate" validate={() => (list().length ? problem() : "Type at least one name.")} onError={(e) => setInvalid(fieldError(e))}
        onSubmit={async () => { setInvalid(null); setResult(null); const made = await generateCompetencies({ names: list(), domain }); setResult({ ...made, domain }); setNames(""); reload(); }}>
        <TextAreaField label="Names (comma or new line)" value={names} onChange={setNames} placeholder="React, Sales, Accounting" hint={`Up to ${MAX_NAMES} names.`} error={problem() || (invalid?.field === "names" ? invalid.text : "")} />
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
  const [invalid, setInvalid] = useState(null);
  const server = (field) => (invalid?.field === field ? invalid.text : "");
  const suggestions = (ideas.data || []).map((s) => s.name || s);
  const pick = suggestions.includes(f.pick) ? f.pick : "custom";
  const addSkill = () => {
    const skill = (pick === "custom" ? f.custom : pick).trim();
    const weight = Number(f.weight === "custom" ? f.customWeight : f.weight);
    if (skillNameProblem(skill)) return setProblem(`Skill name: ${skillNameProblem(skill)}`);
    if (!skill || !Number.isInteger(weight) || weight < 1 || weight > 100) return setProblem("Choose a skill and a whole weight from 1 to 100.");
    if (f.skills.some((s) => nameKey(s.name) === nameKey(skill))) return setProblem("Skill already added.");
    if (sum(f.skills) + weight > 100) return setProblem("Total would be more than 100%.");
    setProblem("");
    setF((x) => ({ ...x, skills: [...x.skills, { name: skill, weight }], custom: "" }));
  };
  const validate = () => {
    if (competencyNameProblem(name)) return `Competency name: ${competencyNameProblem(name)}`;
    if (familyProblem(f.family)) return `Family: ${familyProblem(f.family)}`;
    // An old server does not check similar names, so the screen does.
    const same = !list.some((c) => "bankReady" in c) && similarCompetency(name, list);
    if (same) return `A similar competency exists: ${same.name}`;
    const p = Number(f.passMark);
    if (!Number.isInteger(p) || p < 1 || p > 100) return "Pass mark must be 1 to 100.";
    if (f.skills.length < MIN_SKILLS) return `At least ${MIN_SKILLS} skills required.`;
    return sum(f.skills) === 100 ? "" : "Skill weights must total 100%.";
  };
  const create = async (force) => {
    setInvalid(null);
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
          <Form submitLabel="Save draft" disabled={f.skills.length < MIN_SKILLS || sum(f.skills) !== 100} validate={validate} onSubmit={() => create(false)} onError={(e) => setInvalid(fieldError(e))}>
            <FormGrid>
              <TextField label="Competency name" value={f.name} onChange={set("name")} error={(name && competencyNameProblem(name)) || server("name")} />
              <TextField label="Family" value={f.family} onChange={set("family")} placeholder="Backend" error={familyProblem(f.family) || server("family")} />
              <SelectField label="Domain" options={DOMAIN_OPTIONS} value={f.domain} onChange={set("domain")} />
              <PercentField label="Entry test pass mark %" value={f.passMark} onChange={set("passMark")} error={server("passMark")} />
            </FormGrid>
            <FormGrid>
              <div className="space-y-2">
                <SelectField label="Skill" value={pick} onChange={set("pick")} options={[...suggestions.map((s) => ({ value: s, label: s })), { value: "custom", label: "Custom" }]} />
                {pick === "custom" && <TextField label="Skill name" value={f.custom} onChange={set("custom")} error={f.custom ? skillNameProblem(f.custom) : ""} />}
              </div>
              <div className="space-y-2">
                <SelectField label="Weight" options={WEIGHTS} value={f.weight} onChange={set("weight")} />
                {f.weight === "custom" && <PercentField label="Whole number 1 to 100" value={f.customWeight} onChange={set("customWeight")} />}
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
            <FewSkills skills={f.skills} />
            <FormError>{server("skills")}</FormError>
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
  const count = (type) => list.filter((q) => q.active !== false && q.type === type).length;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer">{title}: {count("MCQ")} MCQ, {count("TRUE_FALSE")} true/false, {count("WRITTEN")} written (active only)</summary>
      <ol className="list-decimal pl-5">{list.map((q) => (
        <li key={q.id} className="py-1 break-words">{q.text}{q.active === false && " (switched off)"}
          {q.type === "MCQ" && <ul className="pl-5">{(q.options || []).map((o, i) => <li key={i}>{o}</li>)}</ul>}
          <span className="block opacity-70">{answerOf(q)}</span>
        </li>
      ))}</ol>
    </details>
  );
};

// Draft: skills can be added, renamed, removed. Ready: skills locked. Pass mark can always change.
// Fields of contract 11D (inUse, archived, domainWarning, bankReady) may be missing on an old server.
function Check({ item, fresh, stamp, failed, reload, onApprove, invalid, setInvalid, onClose }) {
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
    if (name.trim() !== item.name && competencyNameProblem(name)) return `Competency name: ${competencyNameProblem(name)}`;
    if (family.trim() !== (item.family || "") && familyProblem(family)) return `Family: ${familyProblem(family)}`;
    if (!Number.isInteger(p) || p < 1 || p > 100) return "Pass mark must be 1 to 100.";
    if (locked) return "";
    if (skills.length < MIN_SKILLS) return `At least ${MIN_SKILLS} skills required.`;
    if (skills.some((s) => skillNameProblem(s.name))) return "Fix the skill names marked above.";
    if (repeated(skills.map((s) => s.name)).length) return "Two skills have the same name.";
    if (skills.some((s) => !Number.isInteger(Number(s.weight)) || Number(s.weight) < 1 || Number(s.weight) > 100)) return "Each weight is a whole number from 1 to 100.";
    return sum(skills) === 100 ? "" : "Skill weights must total 100%.";
  };
  // Only what really differs from the saved competency.
  const list = skills.map((s) => ({ name: s.name.trim(), weight: Number(s.weight) }));
  const listChanged = JSON.stringify(list) !== JSON.stringify((item.skills || []).map((s) => ({ name: s.name, weight: Number(s.weight) })));
  const changes = {
    ...(Number(passMark) !== Number(item.passMark) && { passMark: Number(passMark) }),
    ...(!locked && listChanged && { skills: list }),
    ...(canRename && name.trim() !== item.name && { name: name.trim() }),
    ...(canRename && !item.inUse && domain !== item.domain && { domain }),
    ...(canRename && !item.inUse && family.trim() !== (item.family || "") && { family: family.trim() }),
  };
  const [sent, setSent] = useState(""); // stays disabled while the list reloads after a save
  const dirty = Object.keys(changes).length > 0 && JSON.stringify(changes) !== sent;
  const tooFew = !locked && skills.length < MIN_SKILLS;
  const server = (field) => (invalid?.field === field ? invalid.text : "");
  const send = async (body) => { setInvalid(null); await updateCompetency(item.id, body); setSent(JSON.stringify(changes)); toast("Saved"); reload(); };
  const save = async () => {
    const body = { passMark: Number(passMark), ...changes };
    try { await send(body); } catch (e) {
      if (e?.response?.data?.code !== "SIMILAR_NAME") throw e;
      setSimilar({ body, names: e.response.data.details?.similarTo || [] });
    }
  };
  return (
    <Box title={`Check: ${item.name}`} action={<Button variant="secondary" size="sm" onClick={onClose}>Close</Button>}>
      {item.domainWarning && <p role="alert" className="mt-0 text-sm text-(--im-danger)">{item.domainWarning}</p>}
      {item.status === "DRAFT" && !item.archived && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <Button size="sm" disabled={!fresh || dirty || item.bankReady !== true || sum(skills) !== 100} onClick={() => onApprove(item)}>Approve</Button>
          <Button variant="secondary" size="sm" onClick={reload}>Reload</Button>
          <span role="status">{failed ? "This could not be refreshed. Press Reload." : !fresh ? "Checking with the server..." : approveBlock(item) || (dirty ? "Save your changes before you approve." : "")}</span>
        </div>
      )}
      {item.questionCount != null && <p className="mt-0 text-sm opacity-70">Questions counted by the server: {item.questionCount}</p>}
      <Form submitLabel="Save changes" disabled={!dirty || tooFew || (!locked && sum(skills) !== 100)} validate={validate} onSubmit={save} onError={(e) => setInvalid(fieldError(e))}>
        <FormGrid>
          {canRename && <TextField label="Competency name" value={name} onChange={setName} error={(name.trim() !== item.name && competencyNameProblem(name)) || server("name")} />}
          {canRename && <TextField label="Family" value={family} onChange={setFamily} disabled={item.inUse} error={(family.trim() !== (item.family || "") && familyProblem(family)) || server("family")} />}
          {canRename && <SelectField label="Domain" options={DOMAIN_OPTIONS} value={domain} onChange={setDomain} disabled={item.inUse} hint={item.inUse ? "In use. Domain and family cannot change." : undefined} />}
          <PercentField label="Entry test pass mark %" value={passMark} onChange={setPassMark} error={server("passMark")} />
        </FormGrid>
        {skills.map((s, i) => (
          <div key={s.key} className="grid items-end gap-2 sm:grid-cols-[1fr_8rem_auto]">
            <TextField label={`Skill ${i + 1}`} value={s.name} disabled={locked} onChange={(v) => edit(s.key, { name: v })} error={locked ? "" : skillNameProblem(s.name)} />
            <PercentField label="Weight %" value={s.weight} disabled={locked} onChange={(v) => edit(s.key, { weight: v })} />
            {!locked && <Button variant="ghost" size="sm" aria-label={`Remove ${s.name}`} onClick={() => setSkills(skills.filter((x) => x.key !== s.key))}>Remove</Button>}
          </div>
        ))}
        {locked ? <p className="m-0 text-sm opacity-70">This competency is Ready. Skills and weights are locked.</p> : (
          <>
            <div><Button variant="secondary" onClick={() => { setSkills([...skills, { key: next, name: "", weight: "10" }]); setNext(next + 1); }}>Add skill</Button></div>
            <p className="m-0 text-xs opacity-70">If you rename or remove a skill, its questions are switched off and new ones are made.</p>
            <Total skills={skills} />
            <FewSkills skills={skills} />
          </>
        )}
      </Form>
      <FormError>{server("skills")}</FormError>
      {similar && (
        <FormDialog title="A similar name exists" submitLabel="Save anyway" onClose={() => setSimilar(null)} onSubmit={() => send({ ...similar.body, force: true })}>
          <p className="m-0 text-sm">Similar: {similar.names.join(", ") || "another competency"}.</p>
        </FormDialog>
      )}
      <div className="mt-3 space-y-2">
        <Loaded k={`q-${item.id}-${stamp}`} load={() => Promise.all([getQuestions(item.id), getCommonQuestions()])}>
          {([own, common]) => (<><QuestionList title="Question bank" list={own} /><QuestionList title="Common questions used in every test" list={common} /></>)}
        </Loaded>
      </div>
    </Box>
  );
}

// The panel reads the competency by id. Approve works only on a fresh answer.
// It asks again when version changes (Generate, Unarchive, other actions) and on reload.
function CheckPanel({ id, version, reload, onApprove, invalid, setInvalid, onClose }) {
  const [state, setState] = useState({ item: null, fresh: false, error: null, stamp: 0 });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, fresh: false, error: null }));
    getCompetency(id).then(
      (item) => live && setState((s) => ({ item, fresh: true, error: null, stamp: s.stamp + 1 })),
      (error) => live && setState((s) => ({ ...s, fresh: false, error })),
    );
    return () => { live = false; };
  }, [id, version, attempt]);
  const again = () => { setAttempt((n) => n + 1); reload(); };
  const { item, fresh, error, stamp } = state;
  if (!item) return error ? <ErrorState error={error} onRetry={again} /> : <Loading />;
  // Typed text stays during a refresh. The form restarts only if the server's skills or status changed.
  return <Check key={`${item.status}-${JSON.stringify(item.skills)}`} {...{ item, fresh, stamp, onApprove, invalid, setInvalid, onClose }} failed={!!error} reload={again} />;
}

// Confirm before approve, delete, archive.
function Action({ type, item, onClose, reload, onError }) {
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
    <FormDialog title={`${title} ${item.name}?`} submitLabel={warning && type === "approve" ? "Approve anyway" : label} variant={type === "delete" ? "danger" : "primary"} onClose={onClose} onSubmit={run} onError={onError}>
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
  const [version, setVersion] = useState(0);
  const [invalid, setInvalid] = useState(null); // server field error for the open panel
  const changed = () => { setVersion((n) => n + 1); reload(); };
  const visible = list.filter((c) => c.status !== "REQUESTED");
  const rows = visible.filter((c) => (domain === "ALL" || c.domain === domain) && `${c.name} ${c.family || ""}`.toLowerCase().includes(search.trim().toLowerCase()));
  const checked = visible.find((c) => c.id === checkId);
  const button = (c, label, type, extra) => <Button size="sm" variant="secondary" aria-label={`${label} ${c.name}`} onClick={() => setAction({ type, item: c })} {...extra}>{label}</Button>;
  return (
    <>
      <Generate reload={changed} />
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
              {c.status === "DRAFT" && !c.archived && <span className="block w-full text-xs opacity-70">To approve, open Check.</span>}
            </span>
          ) },
          { key: "actions", label: "Actions", render: (c) => (
            <Actions>
              <Button variant="secondary" size="sm" aria-label={`Check ${c.name}`} onClick={() => { setInvalid(null); setCheckId(c.id); }}>Check</Button>
              {c.inUse === false && button(c, "Delete", "delete", { variant: "danger" })}
              {c.archived !== undefined && (c.archived ? button(c, "Unarchive", "unarchive") : button(c, "Archive", "archive"))}
            </Actions>
          ) },
        ]} />
      </Box>
      {checked && <CheckPanel key={checked.id} id={checked.id} {...{ version, reload, invalid, setInvalid }} onApprove={(item) => { setInvalid(null); setAction({ type: "approve", item }); }} onClose={() => setCheckId(null)} />}
      {action && <Action {...action} reload={reload} onError={(e) => setInvalid(fieldError(e))} onClose={() => { setAction(null); changed(); }} />}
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
