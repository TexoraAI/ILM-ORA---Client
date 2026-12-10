"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, RotateCcw } from "lucide-react";
import RuModal from "./RuModal";

/**
 * Renders quizContentJson ({ questions: [{ question, options[], correctOptionIndex }] })
 * as an inline quiz. Score is computed client-side and submitted via
 * onSubmit(score) -> /resource/{id}/complete (unchanged).
 *
 * Props: title, quizContentJson, onSubmit(score) => Promise<boolean?>, onClose, pending
 */
export default function QuizModal({ title, quizContentJson, onSubmit, onClose, pending }) {
  const questions = useMemo(() => {
    try {
      const parsed = typeof quizContentJson === "string" ? JSON.parse(quizContentJson) : quizContentJson;
      const list = Array.isArray(parsed?.questions) ? parsed.questions : [];
      // FIX: drop malformed questions (no options) so they can't block
      // "Answer all questions" forever.
      return list.filter((q) => q && Array.isArray(q.options) && q.options.length > 0);
    } catch {
      return [];
    }
  }, [quizContentJson]);

  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const answeredCount = questions.filter((_, i) => answers[i] != null).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  function pick(qIndex, oIndex) {
    if (result || pending) return;
    setAnswers((a) => ({ ...a, [qIndex]: oIndex }));
  }

  async function handleSubmit() {
    if (!allAnswered || pending || result) return;
    let correct = 0;
    questions.forEach((q, i) => {
      // FIX: answer keys sometimes arrive as strings ("2") — compare as numbers.
      if (Number(answers[i]) === Number(q.correctOptionIndex)) correct += 1;
    });
    const score = Math.round((correct / questions.length) * 100);
    setResult({ correct, total: questions.length, score });
    setSaveFailed(false);
    const ok = await onSubmit(score);
    if (ok === false) setSaveFailed(true);
  }

  function retry() {
    setResult(null);
    setSaveFailed(false);
  }

  let footer = null;
  if (questions.length > 0) {
    footer = result ? (
      saveFailed ? (
        <button type="button" className="ru-btn ru-btn-primary" onClick={retry}>
          <RotateCcw size={16} /> Couldn’t save — try again
        </button>
      ) : (
        <button type="button" className="ru-btn ru-btn-ghost" onClick={onClose} disabled={pending}>
          {pending ? <><Loader2 size={16} className="ru-spin" /> Saving…</> : "Close"}
        </button>
      )
    ) : (
      <button type="button" className="ru-btn ru-btn-primary" disabled={!allAnswered || pending} onClick={handleSubmit}>
        {pending ? (
          <><Loader2 size={16} className="ru-spin" /> Saving…</>
        ) : allAnswered ? (
          <><Check size={16} /> Submit quiz</>
        ) : (
          `Answered ${answeredCount} of ${questions.length}`
        )}
      </button>
    );
  }

  return (
    <RuModal title={title} onClose={onClose} width={600} footer={footer} closeDisabled={!!pending}>
      {questions.length === 0 ? (
        <div className="ru-mh-sub">This quiz couldn't be loaded. Try regenerating the roadmap.</div>
      ) : (
        <>
          {result && (
            <div className="ru-q-result" style={{ marginBottom: 16 }} aria-live="polite">
              <div className="ru-q-score">Score: {result.score}%</div>
              <div className="ru-mh-sub">{result.correct} of {result.total} correct</div>
            </div>
          )}
          {questions.map((q, qi) => (
            <fieldset key={qi} className="ru-q" style={{ border: 0, padding: 0, margin: "0 0 20px" }}>
              <legend className="ru-q-title">{qi + 1}. {q.question}</legend>
              {q.options.map((opt, oi) => {
                const selected = answers[qi] === oi;
                const isCorrectOption = Number(oi) === Number(q.correctOptionIndex);
                let cls = "ru-q-opt";
                if (result && isCorrectOption) cls += " correct";
                else if (result && selected) cls += " wrong";
                else if (selected) cls += " selected";
                if (result) cls += " locked";
                return (
                  <label key={oi} className={cls}>
                    <input
                      type="radio"
                      name={`ru-q-${qi}`}
                      checked={selected}
                      disabled={!!result || !!pending}
                      onChange={() => pick(qi, oi)}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </fieldset>
          ))}
        </>
      )}
    </RuModal>
  );
}
