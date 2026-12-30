"use client";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button } from "@/design-system";
import * as api from "../api/internApi";
import { errorText, useAction } from "../hooks";
import { Box, Loaded } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { TextAreaField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";
import TestPaper from "./TestPaper";

const STEPS = ["Interest", "Competency", "Test", "Result", "Team"];
const STEP_OF = { ANSWER_INTEREST: 0, CHOOSE_COMPETENCY: 1, TAKE_TEST: 2, ASK_ADMIN: 3, WAIT_RESULT_CHECK: 3, WAIT_COMPETENCY_APPROVAL: 3, WAIT_FOR_SEAT: 4, NONE: 4 };

const Stepper = ({ at }) => (
  <ol aria-label="Progress" className="m-0 mb-4 flex list-none gap-1 p-0 text-xs">
    {STEPS.map((s, i) => (
      <li key={s} aria-current={i === at ? "step" : undefined} className={`min-w-0 flex-1 border-t-4 pt-1 ${i <= at ? "border-(--im-accent)" : "border-(--im-border)"} ${i === at ? "font-bold" : "text-(--im-sub)"}`}>
        <span className="block truncate">{s}</span>
      </li>
    ))}
  </ol>
);

const Tiles = ({ label, options, value, onPick }) => (
  <div role="group" aria-label={label} className="grid gap-2 sm:grid-cols-2">
    {options.map(([v, text]) => (
      <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}
        className={`cursor-pointer rounded-xl border bg-transparent p-4 text-left text-sm text-inherit ${value === v ? "border-2 border-(--im-accent) font-bold" : "border-(--im-border)"}`}>{text}</button>
    ))}
  </div>
);

const same = (...list) => list.map((x) => [x, x]);
// The five questions. Choices are fixed, as before.
const QUESTIONS = [
  { key: "domain", label: "IT or Non-IT?", options: [["IT", "IT"], ["NON_IT", "Non-IT"]] },
  { key: "enjoys", label: "What do you enjoy most?", options: same("Building things", "Analysing data", "Writing", "Talking with people") },
  { key: "studied", label: "What did you study?", options: same("Computers", "Commerce", "Arts", "Other") },
  { key: "tools", label: "Which tools or languages have you tried?" },
  { key: "job", label: "What job do you want?" },
];

function Interest({ reload }) {
  const [f, setF] = useState({ domain: "", enjoys: "", studied: "", tools: "", job: "" });
  const [at, setAt] = useState(0);
  const { busy, error, run } = useAction();
  const q = QUESTIONS[at];
  const set = (v) => setF((o) => ({ ...o, [q.key]: v }));
  const last = at === QUESTIONS.length - 1;
  return (
    <Box title={`Question ${at + 1} of ${QUESTIONS.length} (no marks)`}>
      <div className="space-y-3">
        {q.options ? <><p className="m-0 font-semibold">{q.label}</p><Tiles label={q.label} options={q.options} value={f[q.key]} onPick={set} /></> : <TextField key={q.key} label={q.label} value={f[q.key]} onChange={set} />}
        {error && <p role="alert" className="m-0 text-sm text-(--im-danger)">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {at > 0 && <Button variant="secondary" onClick={() => setAt(at - 1)}>Back</Button>}
          <Button disabled={busy || !f[q.key].trim()} onClick={() => (last ? run(async () => { await api.saveInterest(f); reload(); }) : setAt(at + 1))}>{last ? (busy ? "Saving" : "Show my choices") : "Next"}</Button>
        </div>
      </div>
    </Box>
  );
}

const Confirm = ({ title, label, text, run, onClose }) => (
  <FormDialog title={title} submitLabel={label} onClose={onClose} onSubmit={run}><p className="m-0 text-sm">{text}</p></FormDialog>
);

function Ask({ types, open, reload }) {
  const [sent, setSent] = useState(false);
  const [reason, setReason] = useState("");
  const { busy, error, setError, run } = useAction();
  const toast = useToast();
  const send = (type) => (reason.trim().length < 5 ? setError("Write a short reason.") : run(async () => { await api.sendTestRequest({ type, reason: reason.trim() }); setSent(true); toast("Request sent to Admin"); reload?.(); }));
  if (open || sent) return <p role="status" className="font-semibold">Request sent. Waiting for Admin.</p>;
  return (
    <div className="space-y-2">
      <TextAreaField label="Reason" value={reason} onChange={setReason} />
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">{types.map(([type, label]) => <Button key={type} variant="secondary" disabled={busy} onClick={() => send(type)}>{label}</Button>)}</div>
    </div>
  );
}

// Why the other pages are still closed, and what to do next.
const NEXT = {
  ANSWER_INTEREST: "Answer the 5 questions.",
  CHOOSE_COMPETENCY: "Choose a competency.",
  TAKE_TEST: "Take the entry test and pass it.",
  ASK_ADMIN: "No try is left. Ask Admin for another try.",
  WAIT_RESULT_CHECK: "Wait while your result is checked.",
  WAIT_COMPETENCY_APPROVAL: "Wait while Admin prepares your competency.",
  WAIT_FOR_SEAT: "Wait for a seat in a team.",
};
const LockNote = ({ step }) => (NEXT[step] ? (
  <p role="status" className="mt-0 mb-4 text-sm"><b>Your courses and tasks are locked</b> until you pass the entry test and join a team. Next step: {NEXT[step]}</p>
) : null);

// Waiting screens ask the server again every 30 seconds.
function Refresh({ reload }) {
  useEffect(() => { const t = setInterval(reload, 30000); return () => clearInterval(t); }, [reload]);
  return null;
}

const Result = ({ test }) => (
  <>
    {test.lastScore != null && <p className="m-0 text-4xl font-extrabold">{test.lastScore}% <span className="text-sm font-normal text-(--im-sub)">pass mark {test.passMark}%</span></p>}
    {test.sections?.filter((s) => s.max > 0).map((s) => (
      <label key={s.category} className="mt-2 block text-sm">{s.category.charAt(0) + s.category.slice(1).toLowerCase()}: {s.got} of {s.max}
        <progress className="block h-2 w-full accent-(--im-accent)" value={s.got} max={s.max} />
      </label>
    ))}
  </>
);

function Screen({ data, reload }) {
  const { status, test, options } = data;
  const [paper, setPaper] = useState(null);
  const [custom, setCustom] = useState("");
  const [ready, setReady] = useState(false);
  const [confirm, setConfirm] = useState(null); // { title, label, text, run }
  const { busy, error, setError, run } = useAction();
  const toast = useToast();
  const act = (fn) => run(async () => { await fn(); reload(); }, (e) => toast(errorText(e), "error"));
  const done = useCallback(() => { setPaper(null); reload(); }, [reload]);
  const step = status.nextStep;

  if (paper) return <TestPaper paper={paper} onDone={done} />;
  const failed = Boolean(test && !test.passed && !test.onHold && !test.activeAttemptId && test.lastScore != null && step !== "WAIT_RESULT_CHECK");
  const page = (content, waiting) => (
    <>
      <Stepper at={failed ? 3 : STEP_OF[step] ?? 0} />
      <LockNote step={step} />
      {content}
      {waiting && <Refresh reload={reload} />}
      {confirm && <Confirm {...confirm} onClose={() => setConfirm(null)} />}
    </>
  );
  const note = (title, text, extra, waiting) => page(<Box title={title}><p>{text}</p>{extra}</Box>, waiting);

  if (step === "ANSWER_INTEREST") return page(<Interest reload={reload} />);
  if (step === "CHOOSE_COMPETENCY") return page(
    <>
      <Box title="Choose one competency">
        {!options.length && <p className="text-sm">No competency matches your answers yet. Change your answers, or type your interest below if you see that box.</p>}
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          {options.map((c) => (
            <div key={c.id} className="min-w-0 rounded-xl border border-(--im-border) p-4 break-words">
              <p className="m-0 font-bold">{c.name} {c.suggested && <Badge tone="success">Suggested</Badge>}</p>
              {c.skills?.length > 0 && <p className="text-sm text-(--im-sub)">{c.skills.map((s) => s.name).join(", ")}</p>}
              <Button size="sm" disabled={busy} aria-label={`Choose ${c.name}`} onClick={() => setConfirm({ title: `Choose ${c.name}?`, label: "Choose", text: "Your entry test will be on this competency.", run: async () => { await api.chooseCompetency(c.id); reload(); } })}>Choose</Button>
            </div>
          ))}
        </div>
        <Button variant="secondary" disabled={busy} onClick={() => setConfirm({ title: "Change your answers?", label: "Change", text: "You answer the 5 questions again.", run: async () => { await api.clearInterest(); reload(); } })}>Change my answers</Button>
      </Box>
      {status.canRequestCustomCompetency && (
        <Box title="My interest is not listed">
          <TextField label="Type it here" value={custom} onChange={setCustom} />
          {error && <p role="alert">{error}</p>}
          <Button disabled={busy} onClick={() => (custom.trim().length < 2 ? setError("Type your interest.") : act(() => api.requestCompetency(custom.trim())))}>Create my test</Button>
        </Box>
      )}
    </>
  );
  if (step === "WAIT_COMPETENCY_APPROVAL" && !test?.passed) return note("New competency waiting", "Admin is checking your competency. This page checks again by itself.", null, true);
  if (test?.onHold || step === "WAIT_RESULT_CHECK") return note("Result being checked", "Your score is close to the pass mark. Please wait. This page checks again by itself.", null, true);
  if (test?.passed) {
    const open = step === "NONE";
    return note("You passed", open ? "Your pages are open." : step === "WAIT_COMPETENCY_APPROVAL" ? "Admin is now creating this competency." : "You are on the waiting list for a team seat.",
      <><Result test={test} />{open && <div className="mt-3"><Button onClick={() => window.location.assign("/interns/intern")}>Open my portal</Button></div>}</>, !open);
  }
  if (!test) return note("Entry test", "Your test is not ready yet. This page checks again by itself.", null, true);
  const noTries = test.triesLeft <= 0 && !test.activeAttemptId;
  // canAskRetest is new (contract 11F). An older server allows the request only when no try is left.
  const waitingAdmin = test.canAskRetest === false || data.openRequest;
  const canAsk = !waitingAdmin && (test.canAskRetest === true || noTries);
  const types = [["RETEST", "Ask Admin for another try"], ...(noTries ? [["CHANGE_COMPETENCY", "Ask for a different competency"]] : [])];
  const ask = canAsk ? <Ask reload={reload} types={types} /> : waitingAdmin && <p role="status" className="font-semibold">Request sent. Waiting for Admin.</p>;
  if (noTries && !failed) return note("Both tries used", "You cannot go further until you pass. Ask Admin.", <><Result test={test} />{ask}</>, true);

  const begin = () => run(async () => setPaper(await api.startTest()), (e) => { toast(errorText(e), "error"); reload(); });
  const startButton = (label) => <Button disabled={busy || !test.canStart} onClick={() => setConfirm({ title: "Start the test now?", label: "Start test", text: "The 30 minutes start at once. You use one try.", run: async () => { begin(); } })}>{label}</Button>;
  if (failed) return page(
    <Box title={`Result: ${test.competencyName}`}>
      <Result test={test} />
      <p className="text-sm">You did not pass. Tries left: {Math.max(test.triesLeft, 0)}.{!test.canStart && test.nextTryAt && test.triesLeft > 0 ? ` The next try opens on ${new Date(test.nextTryAt).toLocaleString()}.` : ""}</p>
      <div className="mb-3">{startButton("Retake test")}</div>
      {ask}
    </Box>,
    !test.canStart
  );
  return page(
    <Box title={`Entry test: ${test.competencyName}`}>
      <Result test={test} />
      <ul className="pl-5 text-sm">
        <li>20 questions: 10 MCQ, 5 true/false and 5 written.</li>
        <li>30 minutes. The clock does not stop, also if you close the page.</li>
        <li>Pass mark {test.passMark}%. Tries left: {test.triesLeft}. Every try has new questions.</li>
        <li>Answers are saved while you work.</li>
      </ul>
      {test.activeAttemptId ? <Button disabled={busy} onClick={begin}>Continue test</Button>
        : test.canStart ? (
          <>
            <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} />I am ready</label>
            <Button disabled={busy || !ready} onClick={() => setConfirm({ title: "Start the test now?", label: "Start test", text: "The 30 minutes start at once. You use one try.", run: async () => { begin(); } })}>Start test</Button>
          </>
        ) : <p><b>{test.nextTryAt ? `The second try opens on ${new Date(test.nextTryAt).toLocaleString()}.` : "The test cannot be started now."}</b></p>}
    </Box>
  );
}

export default function EntryTest() {
  return (
    <>
      <PageHeader title="Entry Test" />
      <Loaded k="entry-test" load={api.getEntry}>{(data, reload) => <Screen data={data} reload={reload} />}</Loaded>
    </>
  );
}
