"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "../api/internApi";

const answered = (v) => v !== null && v !== undefined && String(v).trim() !== "";

// Safe autosave for the entry test.
// - saves 0.8 s after a change, and at least every 10 s while the intern keeps typing
// - tries again every 5 s after a failed save
// - sends a cleared written answer as ""
// - warns before the page is closed while something is not saved
export function useAnswerSaver(paper) {
  const [values, setValues] = useState(() => Object.fromEntries(paper.questions.map((q) => [q.questionId, q.savedValue])));
  const [state, setState] = useState("saved"); // saved | pending | saving | failed
  const latest = useRef(values);
  const touched = useRef(new Set());
  const version = useRef(0);
  const savedVersion = useRef(0);
  const queue = useRef(Promise.resolve(true));
  const closed = useRef(false); // the server answered 409: the attempt takes no more answers

  // Resolves to true when everything on screen is on the server.
  const save = useCallback(() => {
    queue.current = queue.current.then(async () => {
      if (closed.current || savedVersion.current === version.current) return true;
      const sending = version.current;
      const answers = Object.entries(latest.current)
        .filter(([qid, v]) => answered(v) || touched.current.has(qid))
        .map(([questionId, v]) => ({ questionId, value: v ?? "" }));
      setState("saving");
      try {
        await api.saveAnswers(paper.attemptId, answers);
        savedVersion.current = sending;
        setState(version.current === sending ? "saved" : "pending");
        return version.current === sending;
      } catch (e) {
        if (e?.response?.status === 409) { closed.current = true; return true; }
        setState("failed");
        return false;
      }
    });
    return queue.current;
  }, [paper.attemptId]);

  useEffect(() => { const t = setTimeout(save, 800); return () => clearTimeout(t); }, [values, save]);
  useEffect(() => { const t = setInterval(save, state === "failed" ? 5000 : 10000); return () => clearInterval(t); }, [save, state]);
  useEffect(() => {
    const warn = (e) => {
      if (savedVersion.current === version.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const set = useCallback((qid, v) => {
    latest.current = { ...latest.current, [qid]: v };
    touched.current.add(qid);
    version.current += 1;
    setState("pending");
    setValues(latest.current);
  }, []);
  return { values, set, save, state };
}

// Seconds left, corrected with the server clock (contract 11D: serverNow).
export function useTimeLeft(paper) {
  const [offset] = useState(() => (paper.serverNow ? Date.parse(paper.serverNow) - Date.now() : 0));
  const end = Date.parse(paper.endsAt);
  const read = useCallback(() => Math.max(0, Math.ceil((end - Date.now() - offset) / 1000)), [end, offset]);
  const [left, setLeft] = useState(read);
  useEffect(() => { const t = setInterval(() => setLeft(read()), 1000); return () => clearInterval(t); }, [read]);
  return left;
}
