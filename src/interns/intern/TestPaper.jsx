"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Panel } from "@/design-system";
import * as api from "../api/internApi";
import { useAction } from "../hooks";
import { FormDialog } from "../ui/dialog";
import { TextAreaField } from "../ui/form";
import { useImVars } from "../ui/ImRoot";
import { useAnswerSaver, useTimeLeft } from "./useAnswerSaver";

const answered = (v) => v !== null && v !== undefined && String(v).trim() !== "";
const words = (v) => String(v || "").trim().split(/\s+/).filter(Boolean).length;
const needsWords = (q) => q.type === "WRITTEN" && q.category === "BEHAVIOURAL";
const SAVE_TEXT = { saved: "Saved", pending: "Saving", saving: "Saving", failed: "Not saved. Trying again." };

// Full screen, one question at a time. It covers the portal menu on purpose.
export default function TestPaper({ paper, onDone }) {
  const { values, set, save, state } = useAnswerSaver(paper);
  const left = useTimeLeft(paper);
  const [at, setAt] = useState(0);
  const [marked, setMarked] = useState([]); // on this screen only
  const [confirm, setConfirm] = useState(false);
  const fired = useRef(false);
  const { busy, error, run } = useAction();
  const vars = useImVars();
  const list = paper.questions;
  const q = list[at];
  const count = list.filter((x) => answered(values[x.questionId])).length;
  const empty = list.length - count;
  const short = list.filter((x) => needsWords(x) && answered(values[x.questionId]) && words(values[x.questionId]) < 20).length;

  // atEnd: the server marks what it has, so send even if the last save failed.
  const submit = useCallback((atEnd) => run(async () => {
    const saved = await save();
    if (!saved && !atEnd) throw { response: { data: { message: "Your last answers are not saved, so the test was not submitted. Check your connection and try again." } } };
    await api.submitTest(paper.attemptId);
    onDone();
  }, (e) => e?.response?.status === 409 && onDone()), [run, save, paper.attemptId, onDone]);
  useEffect(() => { if (left === 0 && !fired.current) { fired.current = true; submit(true); } }, [left, submit]);

  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const warning = left === 0 ? "Time is up." : left <= 60 ? "1 minute or less is left." : left <= 300 ? "5 minutes or less are left." : "";

  // Drawn on <body>: the page container has its own layer, under the portal header.
  return createPortal(
    <div role="region" aria-label="Entry test" style={vars} className="fixed inset-0 z-[70] overflow-y-auto bg-(--im-card) text-(--im-text)">
      <div className="sticky top-0 z-10 border-b border-(--im-border) bg-(--im-card) px-3 py-2">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-sm">
          <strong role="timer" className={`text-lg ${left <= 300 ? "text-(--im-danger)" : ""}`}>{time}</strong>
          <span>{count} of {list.length} answered</span>
          <span role="status" className={state === "failed" ? "text-(--im-danger)" : "text-(--im-sub)"}>{SAVE_TEXT[state]}</span>
        </div>
        <p aria-live="assertive" className="m-0 mx-auto max-w-3xl text-sm font-semibold text-(--im-danger)">{warning}</p>
      </div>
      <div className="mx-auto max-w-3xl space-y-3 px-3 pt-4 pb-24">
        <nav aria-label="Questions" className="flex flex-wrap gap-1">
          {list.map((x, n) => (
            <button key={x.questionId} type="button" aria-current={n === at ? "step" : undefined}
              aria-label={`Question ${n + 1}${answered(values[x.questionId]) ? ", answered" : ""}${marked.includes(x.questionId) ? ", marked" : ""}`}
              onClick={() => setAt(n)}
              className={`h-9 w-9 cursor-pointer rounded-lg border text-sm ${n === at ? "border-(--im-accent) border-2 font-bold" : "border-(--im-border)"} ${marked.includes(x.questionId) ? "bg-amber-300 text-black" : answered(values[x.questionId]) ? "bg-(--im-accent) text-white" : "bg-transparent text-inherit"}`}>
              {n + 1}
            </button>
          ))}
        </nav>
        <Panel>
          <fieldset key={q.questionId} disabled={left === 0 || busy} className="m-0 min-w-0 border-0 p-0 break-words">
            <legend className="mb-2 font-semibold">{at + 1}. {q.text}</legend>
            <p className="mt-0 text-xs text-(--im-sub)">{q.category === "TECHNICAL" ? q.skill : q.category.toLowerCase()}</p>
            {q.type === "WRITTEN" ? (
              <TextAreaField label="Your answer" rows={8} hint={needsWords(q) ? `Write at least 20 words with a real example. Now: ${words(values[q.questionId])}.` : undefined} value={values[q.questionId] || ""} onChange={(v) => set(q.questionId, v)} />
            ) : (q.type === "MCQ" ? q.options.map((o, i) => [i, o]) : [[true, "True"], [false, "False"]]).map(([v, label]) => (
              <label key={String(v)} className={`mb-2 flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${values[q.questionId] === v ? "border-(--im-accent) border-2" : "border-(--im-border)"}`}>
                <input type="radio" name={q.questionId} checked={values[q.questionId] === v} onChange={() => set(q.questionId, v)} /> {label}
              </label>
            ))}
          </fieldset>
        </Panel>
        {error && <p role="alert" className="text-sm text-(--im-danger)">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</Button>
          <Button variant="secondary" disabled={at === list.length - 1} onClick={() => setAt(at + 1)}>Next</Button>
          <Button variant="ghost" aria-pressed={marked.includes(q.questionId)} onClick={() => setMarked(marked.includes(q.questionId) ? marked.filter((x) => x !== q.questionId) : [...marked, q.questionId])}>{marked.includes(q.questionId) ? "Remove mark" : "Mark for later"}</Button>
          <Button disabled={busy} onClick={left === 0 ? () => submit(true) : () => setConfirm(true)}>{busy ? "Saving" : error ? "Try again" : "Submit test"}</Button>
        </div>
      </div>
      {confirm && (
        <FormDialog title="Submit your test?" submitLabel="Submit test" onClose={() => setConfirm(false)} onSubmit={async () => { submit(false); }}>
          <p className="m-0 text-sm">{empty ? `${empty} answers are empty. ` : "All questions are answered. "}{short ? `${short} behaviour answers have fewer than 20 words. ` : ""}You cannot change answers after this.</p>
        </FormDialog>
      )}
    </div>,
    document.body
  );
}
