"use client";

// Trainer → create / edit a quiz template.
// Start options: Manual, Upload file (PDF/DOC/TXT → AI preview), AI from topic.
// The preview is the same editor: edit / remove / add questions, then Save.
import React, { useCallback, useState } from "react";
import { ArrowLeft, Plus, Save, Sparkles, Trash2, Upload, Pencil, Loader2 } from "lucide-react";
import { CLAUDE_ACCENT, FONT_FAMILY, FONT_SIZE, FONT_WEIGHT, RADIUS, Button } from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import { useNavigate } from "@/lib/routerCompat";
import {
  aiGenerateTemplate,
  createTemplate,
  getTemplate,
  getTemplateUsage,
  updateTemplate,
  uploadTemplateFile,
} from "@/services/templateService";
import { parsePlanError } from "@/services/planErrorHandler";
import {
  Chip,
  ErrorState,
  LoadingState,
  PageHero,
  PracticeStyles,
  PracticeUpgradeModal,
  apiErrorMessage,
  cardStyle,
  inputStyle,
  labelStyle,
  modalVars,
  usePracticeTheme,
} from "@/Student/practice/practiceShared";
import {
  AI_COUNT_MAX,
  AI_COUNT_MIN,
  CATEGORIES,
  DIFFICULTIES,
  OPTIONS_MAX,
  OPTIONS_MIN,
  QUIZ_TYPES,
  TEMPLATE_PATH,
  TOPIC_MAX,
  UPLOAD_ACCEPT,
  blankQuestion,
  counterText,
  hasContent,
  limitBlocked,
  routeTo,
  useRequest,
  useTemplateId,
  validateTemplate,
} from "./templateShared";

const MODES = [
  { id: "manual", label: "Manual", hint: "Type your own questions.", icon: Pencil },
  { id: "upload", label: "Upload file", hint: "PDF, DOC or TXT. AI drafts the questions.", icon: Upload },
  { id: "ai", label: "AI from topic", hint: "Give a topic. AI drafts the questions.", icon: Sparkles },
];

/* ================= SMALL PIECES ================= */

function Field({ t, htmlFor, label, error, hint, children }) {
  return (
    <div style={{ display: "grid", gap: 6, alignContent: "start", minWidth: 0 }}>
      <label htmlFor={htmlFor} style={labelStyle(t)}>{label}</label>
      {children}
      {hint && !error ? <span style={{ fontSize: FONT_SIZE.caption, color: t.textSub }}>{hint}</span> : null}
      {error ? (
        <span id={`${htmlFor}-err`} role="alert" style={{ fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>{error}</span>
      ) : null}
    </div>
  );
}

const areaStyle = (t, invalid) => ({
  ...inputStyle(t, invalid),
  height: "auto",
  minHeight: 72,
  padding: "10px 12px",
  resize: "vertical",
  fontFamily: FONT_FAMILY,
});

function QuestionCard({ t, q, index, error, onChange, onRemove }) {
  const set = (patch) => onChange({ ...q, ...patch });
  const setOption = (i, value) => set({ options: q.options.map((o, k) => (k === i ? value : o)) });
  const removeOption = (i) => {
    const options = q.options.filter((_, k) => k !== i);
    let correctIndex = q.correctIndex;
    if (correctIndex === i) correctIndex = null;
    else if (correctIndex !== null && correctIndex > i) correctIndex -= 1;
    set({ options, correctIndex });
  };
  const textId = `tq-${index}-text`;
  const isChoice = q.type === "Multiple Choice" || q.type === "True / False";

  return (
    <li style={{ ...cardStyle(t), padding: 14, display: "grid", gap: 10, listStyle: "none" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <strong style={{ fontSize: FONT_SIZE.body, color: t.text }}>Question {index + 1}</strong>
        <Button size="sm" variant="ghost" icon={Trash2} onClick={onRemove} aria-label={`Remove question ${index + 1}`}>Remove</Button>
      </div>

      <Field t={t} htmlFor={textId} label="Question">
        <textarea
          id={textId}
          rows={2}
          value={q.text}
          onChange={(e) => set({ text: e.target.value })}
          aria-invalid={Boolean(error)}
          style={areaStyle(t, Boolean(error))}
        />
      </Field>

      {isChoice ? (
        <fieldset style={{ border: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
          <legend style={{ ...labelStyle(t), marginBottom: 6 }}>Options (select the correct one)</legend>
          {q.options.map((opt, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="radio"
                name={`tq-${index}-correct`}
                checked={q.correctIndex === i}
                onChange={() => set({ correctIndex: i })}
                aria-label={`Option ${String.fromCharCode(65 + i)} is correct`}
              />
              {q.type === "True / False" ? (
                <span style={{ color: t.text, fontSize: FONT_SIZE.body }}>{opt}</span>
              ) : (
                <>
                  <input
                    value={opt}
                    onChange={(e) => setOption(i, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    aria-label={`Option ${String.fromCharCode(65 + i)}`}
                    style={{ ...inputStyle(t), flex: 1, minWidth: 0 }}
                  />
                  {q.options.length > OPTIONS_MIN ? (
                    <Button size="sm" variant="ghost" icon={Trash2} onClick={() => removeOption(i)} aria-label={`Remove option ${String.fromCharCode(65 + i)}`} />
                  ) : null}
                </>
              )}
            </div>
          ))}
          {q.type === "Multiple Choice" && q.options.length < OPTIONS_MAX ? (
            <div>
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => set({ options: [...q.options, ""] })}>Add option</Button>
            </div>
          ) : null}
        </fieldset>
      ) : (
        <Field t={t} htmlFor={`tq-${index}-answer`} label={q.type === "Fill in the Blank" ? "Correct answer (blank)" : "Model answer"}>
          <textarea
            id={`tq-${index}-answer`}
            rows={2}
            value={q.correctAnswerText}
            onChange={(e) => set({ correctAnswerText: e.target.value })}
            style={areaStyle(t, false)}
          />
        </Field>
      )}

      <Field t={t} htmlFor={`tq-${index}-expl`} label="Explanation (optional)">
        <input
          id={`tq-${index}-expl`}
          value={q.explanation}
          onChange={(e) => set({ explanation: e.target.value })}
          style={inputStyle(t)}
        />
      </Field>

      {error ? (
        <p role="alert" style={{ margin: 0, fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>{error}</p>
      ) : null}
    </li>
  );
}

/* ================= FORM (mounted after the template, if any, has loaded) ================= */

function EditorForm({ initial }) {
  const { t } = usePracticeTheme();
  const navigate = useNavigate();
  const isEdit = Boolean(initial?.id);

  const fetchUsage = useCallback(() => getTemplateUsage(), []);
  const usageReq = useRequest(fetchUsage, "usage");
  const usage = usageReq.data;

  const [mode, setMode] = useState("manual");
  const [form, setForm] = useState({
    title: initial?.title || "",
    quizType: initial?.quizType || "",
    difficulty: initial?.difficulty || "",
    category: initial?.category || "",
    timeLimit: initial?.timeLimit ?? "",
    totalMarks: initial?.totalMarks ?? "",
    instructions: initial?.instructions || "",
  });
  const [questions, setQuestions] = useState(initial?.questions || []);
  const [source, setSource] = useState(initial?.source || "MANUAL");
  const [isPreview, setIsPreview] = useState(false);

  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(10);
  const [file, setFile] = useState(null);
  const [genErrors, setGenErrors] = useState({});

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");
  const [pendingType, setPendingType] = useState(null);
  const [planConfig, setPlanConfig] = useState(null);

  const aiBlocked = limitBlocked(usage?.aiGenerations);
  const createBlocked = !isEdit && limitBlocked(usage?.templates);

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const applyType = (next) => {
    setForm((f) => ({ ...f, quizType: next }));
    setQuestions(next ? [blankQuestion(next)] : []);
    setPendingType(null); // pendingType is null or { next }
    setErrors({});
  };
  const changeType = (e) => {
    const next = e.target.value;
    if (next === form.quizType) return;
    if (hasContent(questions)) setPendingType({ next });
    else applyType(next);
  };

  const pickMode = (id) => {
    setMode(id);
    setApiError("");
    setGenErrors({});
  };

  const applyPreview = (p, src) => {
    if (p.questions.length === 0) {
      setApiError("No questions came back. Try a different topic or file.");
      return;
    }
    setForm((f) => ({
      ...f,
      title: f.title.trim() ? f.title : p.title,
      quizType: p.quizType || f.quizType || p.questions[0].type,
      difficulty: f.difficulty || p.difficulty,
      category: f.category || p.category,
      instructions: f.instructions || p.instructions,
    }));
    setQuestions(p.questions);
    setSource(src);
    setIsPreview(true);
    setErrors({});
  };

  const handleGenError = (err, fallback) => {
    const plan = parsePlanError(err);
    if (plan) setPlanConfig(plan);
    else setApiError(apiErrorMessage(err, fallback));
  };

  const runAi = async () => {
    const e = {};
    if (!topic.trim()) e.topic = "Enter a topic.";
    if (!form.quizType) e.quizType = "Choose a quiz type above.";
    if (!form.difficulty) e.difficulty = "Choose a difficulty above.";
    const n = Number(count);
    if (!Number.isInteger(n) || n < AI_COUNT_MIN || n > AI_COUNT_MAX) e.count = `Use ${AI_COUNT_MIN} to ${AI_COUNT_MAX}.`;
    setGenErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setApiError("");
    try {
      applyPreview(
        await aiGenerateTemplate({ topic: topic.trim(), quizType: form.quizType, difficulty: form.difficulty, count: n }),
        "AI",
      );
      usageReq.reload();
    } catch (err) {
      handleGenError(err, "Could not generate questions. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const runUpload = async () => {
    const e = {};
    if (!file) e.file = "Choose a PDF, DOC, DOCX or TXT file.";
    else if (!/\.(pdf|doc|docx|txt)$/i.test(file.name)) e.file = "Only PDF, DOC, DOCX and TXT files are accepted.";
    setGenErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setApiError("");
    try {
      applyPreview(await uploadTemplateFile(file, form.quizType), "UPLOAD");
      usageReq.reload();
    } catch (err) {
      handleGenError(err, "Could not read this file. Try another one.");
    } finally {
      setBusy(false);
    }
  };

  const updateQuestion = (i, q) => setQuestions((list) => list.map((x, k) => (k === i ? q : x)));
  const removeQuestion = (i) => setQuestions((list) => list.filter((_, k) => k !== i));
  const addQuestion = () => setQuestions((list) => [...list, blankQuestion(form.quizType || "Multiple Choice")]);

  const save = async () => {
    const draft = { ...form, questions };
    const errs = validateTemplate(draft);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setApiError("");
    try {
      const body = { ...draft, source };
      if (isEdit) await updateTemplate(initial.id, body);
      else await createTemplate(body);
      navigate(routeTo(TEMPLATE_PATH.list));
    } catch (err) {
      handleGenError(err, "Could not save this template.");
    } finally {
      setSaving(false);
    }
  };

  const qErrors = errors.questions || {};
  const errorCount = Object.keys(errors).filter((k) => k !== "questions").length + Object.keys(qErrors).length;
  const working = busy || saving;

  return (
    <div className="pq-root" style={{ fontFamily: FONT_FAMILY, color: t.text }}>
      <PracticeStyles />
      <style>{`
        .tpl-modes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .tpl-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
        @media (max-width: 700px) { .tpl-modes { grid-template-columns: 1fr; } }
      `}</style>

      <PageHero
        t={t}
        title={isEdit ? "Edit template" : "New template"}
        subtitle="Set the quiz details, add questions, then save."
        right={
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(routeTo(TEMPLATE_PATH.list))} disabled={working}>
            Back to templates
          </Button>
        }
      />

      <div style={{ display: "grid", gap: 16, marginTop: 14 }}>
        {!isEdit ? (
          <section aria-labelledby="tpl-start" style={{ ...cardStyle(t), padding: 16 }}>
            <h2 id="tpl-start" style={{ margin: "0 0 10px", fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>How do you want to start?</h2>
            <div className="tpl-modes" role="group" aria-labelledby="tpl-start">
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    disabled={working}
                    onClick={() => pickMode(m.id)}
                    style={{
                      textAlign: "left",
                      display: "grid",
                      gap: 4,
                      padding: 14,
                      fontFamily: FONT_FAMILY,
                      color: t.text,
                      background: active ? t.recentItemBgHov : t.cardBg,
                      border: `${active ? 2 : 1}px solid ${active ? CLAUDE_ACCENT : t.border}`,
                      borderRadius: RADIUS.standardCard,
                      cursor: working ? "not-allowed" : "pointer",
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: FONT_WEIGHT.semibold }}>
                      <m.icon size={16} aria-hidden="true" /> {m.label}
                    </span>
                    <span style={{ fontSize: FONT_SIZE.bodySmall, color: t.textSub }}>{m.hint}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        <section aria-labelledby="tpl-details" style={{ ...cardStyle(t), padding: 16 }}>
          <h2 id="tpl-details" style={{ margin: "0 0 12px", fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>Quiz details</h2>
          <div className="tpl-grid">
            <Field t={t} htmlFor="tpl-title" label="Title" error={errors.title}>
              <input id="tpl-title" value={form.title} maxLength={200} onChange={setField("title")} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "tpl-title-err" : undefined} style={inputStyle(t, Boolean(errors.title))} />
            </Field>
            <Field t={t} htmlFor="tpl-type" label="Quiz type" error={errors.quizType}>
              <select id="tpl-type" value={form.quizType} onChange={changeType} aria-invalid={Boolean(errors.quizType)} aria-describedby={errors.quizType ? "tpl-type-err" : undefined} style={inputStyle(t, Boolean(errors.quizType))}>
                <option value="">Select type</option>
                {QUIZ_TYPES.map((q) => <option key={q} value={q}>{q}</option>)}
              </select>
            </Field>
            <Field t={t} htmlFor="tpl-diff" label="Difficulty">
              <select id="tpl-diff" value={form.difficulty} onChange={setField("difficulty")} style={inputStyle(t)}>
                <option value="">Select difficulty</option>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field t={t} htmlFor="tpl-cat" label="Category">
              <input id="tpl-cat" list="tpl-cat-list" value={form.category} onChange={setField("category")} placeholder="e.g. Programming" style={inputStyle(t)} />
              <datalist id="tpl-cat-list">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field t={t} htmlFor="tpl-time" label="Time limit (minutes)" error={errors.timeLimit}>
              <input id="tpl-time" type="number" min="1" value={form.timeLimit} onChange={setField("timeLimit")} placeholder="e.g. 30" aria-invalid={Boolean(errors.timeLimit)} aria-describedby={errors.timeLimit ? "tpl-time-err" : undefined} style={inputStyle(t, Boolean(errors.timeLimit))} />
            </Field>
            <Field t={t} htmlFor="tpl-marks" label="Total marks" error={errors.totalMarks}>
              <input id="tpl-marks" type="number" min="1" value={form.totalMarks} onChange={setField("totalMarks")} placeholder="e.g. 100" aria-invalid={Boolean(errors.totalMarks)} aria-describedby={errors.totalMarks ? "tpl-marks-err" : undefined} style={inputStyle(t, Boolean(errors.totalMarks))} />
            </Field>
          </div>
          <div style={{ marginTop: 14 }}>
            <Field t={t} htmlFor="tpl-instr" label="Instructions">
              <textarea id="tpl-instr" rows={3} value={form.instructions} onChange={setField("instructions")} placeholder="Instructions for students…" style={areaStyle(t, false)} />
            </Field>
          </div>
        </section>

        {!isEdit && mode === "ai" ? (
          <section aria-labelledby="tpl-ai" style={{ ...cardStyle(t), padding: 16, display: "grid", gap: 12 }}>
            <h2 id="tpl-ai" style={{ margin: 0, fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>AI from topic</h2>
            <div className="tpl-grid">
              <Field t={t} htmlFor="tpl-topic" label="Topic" error={genErrors.topic}>
                <input id="tpl-topic" value={topic} maxLength={TOPIC_MAX} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Java collections" aria-invalid={Boolean(genErrors.topic)} aria-describedby={genErrors.topic ? "tpl-topic-err" : undefined} style={inputStyle(t, Boolean(genErrors.topic))} />
              </Field>
              <Field t={t} htmlFor="tpl-count" label="Number of questions" error={genErrors.count} hint={`${AI_COUNT_MIN} to ${AI_COUNT_MAX}`}>
                <input id="tpl-count" type="number" min={AI_COUNT_MIN} max={AI_COUNT_MAX} value={count} onChange={(e) => setCount(e.target.value)} aria-invalid={Boolean(genErrors.count)} aria-describedby={genErrors.count ? "tpl-count-err" : undefined} style={inputStyle(t, Boolean(genErrors.count))} />
              </Field>
            </div>
            {genErrors.quizType || genErrors.difficulty ? (
              <p role="alert" style={{ margin: 0, fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
                {[genErrors.quizType, genErrors.difficulty].filter(Boolean).join(" ")}
              </p>
            ) : null}
            <GenerateRow t={t} busy={busy} blocked={aiBlocked} usage={usage} hasQuestions={hasContent(questions)} onRun={runAi} disabled={working} label="Generate preview" />
          </section>
        ) : null}

        {!isEdit && mode === "upload" ? (
          <section aria-labelledby="tpl-up" style={{ ...cardStyle(t), padding: 16, display: "grid", gap: 12 }}>
            <h2 id="tpl-up" style={{ margin: 0, fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>Upload file</h2>
            <Field t={t} htmlFor="tpl-file" label="File (PDF, DOC, DOCX or TXT)" error={genErrors.file}>
              <input id="tpl-file" type="file" accept={UPLOAD_ACCEPT} onChange={(e) => setFile(e.target.files?.[0] || null)} aria-invalid={Boolean(genErrors.file)} aria-describedby={genErrors.file ? "tpl-file-err" : undefined} style={{ ...inputStyle(t, Boolean(genErrors.file)), height: "auto", padding: 8 }} />
            </Field>
            <GenerateRow t={t} busy={busy} blocked={aiBlocked} usage={usage} hasQuestions={hasContent(questions)} onRun={runUpload} disabled={working} label="Read file and preview" />
          </section>
        ) : null}

        {apiError ? <ErrorState t={t} title="That did not work" message={apiError} /> : null}
        {busy ? <LoadingState t={t} label="Drafting questions…" /> : null}

        <section aria-labelledby="tpl-q" style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <h2 id="tpl-q" style={{ margin: 0, fontSize: FONT_SIZE.sectionTitle, fontWeight: FONT_WEIGHT.semibold }}>
              Questions ({questions.length})
            </h2>
            {isPreview && !isEdit ? <Chip t={t} tone="accent" icon={Sparkles}>Preview. Review and edit before saving.</Chip> : null}
          </div>

          {questions.length === 0 ? (
            <p style={{ margin: 0, color: t.textSub, fontSize: FONT_SIZE.body }}>
              {mode === "manual" || isEdit ? "No questions yet. Add one below." : "Questions will appear here after you generate a preview."}
            </p>
          ) : (
            <ol style={{ margin: 0, padding: 0, display: "grid", gap: 12 }}>
              {questions.map((q, i) => (
                <QuestionCard key={i} t={t} q={q} index={i} error={qErrors[i]} onChange={(next) => updateQuestion(i, next)} onRemove={() => removeQuestion(i)} />
              ))}
            </ol>
          )}
          {errors.general ? <p role="alert" style={{ margin: 0, color: t.overdueText, fontSize: FONT_SIZE.bodySmall }}>{errors.general}</p> : null}
          <div>
            <Button variant="secondary" icon={Plus} onClick={addQuestion} disabled={working}>Add question</Button>
          </div>
        </section>

        <div style={{ ...cardStyle(t), padding: 14, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Button icon={saving ? Loader2 : Save} onClick={save} disabled={working || createBlocked}>
            {saving ? "Saving…" : isEdit ? "Save changes" : "Save template"}
          </Button>
          <Button variant="secondary" onClick={() => navigate(routeTo(TEMPLATE_PATH.list))} disabled={working}>Cancel</Button>
          {!isEdit && usage ? <Chip t={t} tone={createBlocked ? "danger" : "neutral"}>{counterText("Templates", usage.templates)}</Chip> : null}
          {createBlocked ? (
            <span role="alert" style={{ fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>You have used all your templates. Delete one or upgrade.</span>
          ) : null}
          {errorCount > 0 ? (
            <span role="alert" style={{ fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
              Fix {errorCount} {errorCount === 1 ? "problem" : "problems"} above, then save again.
            </span>
          ) : null}
        </div>
      </div>

      <ResponsiveModal
        open={Boolean(pendingType)}
        onClose={() => setPendingType(null)}
        title="Change quiz type?"
        maxWidth={440}
        panelStyle={modalVars(t)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingType(null)}>Keep current type</Button>
            <Button variant="danger" onClick={() => applyType(pendingType.next)}>Change and clear questions</Button>
          </>
        }
      >
        <p style={{ margin: 0, color: t.text, fontSize: FONT_SIZE.body }}>
          Questions are written for one type. Changing the type removes the {questions.length} question{questions.length === 1 ? "" : "s"} below.
        </p>
      </ResponsiveModal>

      <PracticeUpgradeModal config={planConfig} role="TRAINER" tier={usage?.tier} onClose={() => setPlanConfig(null)} onSuccess={usageReq.reload} />
    </div>
  );
}

function GenerateRow({ t, busy, blocked, usage, hasQuestions, onRun, disabled, label }) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <Button icon={busy ? Loader2 : Sparkles} onClick={onRun} disabled={disabled || blocked}>
          {busy ? "Working…" : label}
        </Button>
        {usage ? <Chip t={t} tone={blocked ? "danger" : "neutral"}>{counterText("AI generations", usage.aiGenerations)}</Chip> : null}
      </div>
      {blocked ? (
        <p role="alert" style={{ margin: 0, fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
          You have no AI generations left on your plan. Upgrade, or add questions manually.
        </p>
      ) : null}
      {hasQuestions && !blocked ? (
        <p style={{ margin: 0, fontSize: FONT_SIZE.caption, color: t.textSub }}>This replaces the questions below.</p>
      ) : null}
    </div>
  );
}

/* ================= PAGE ================= */

export default function TemplateEditor({ id: propId }) {
  const { t } = usePracticeTheme();
  const navigate = useNavigate();
  const id = useTemplateId(propId);

  const fetchOne = useCallback(() => (id ? getTemplate(id) : Promise.resolve(null)), [id]);
  const loaded = useRequest(fetchOne, `tpl-${id || "new"}`);

  if (loaded.status === "error") {
    return (
      <div className="pq-root" style={{ fontFamily: FONT_FAMILY }}>
        <PracticeStyles />
        <ErrorState t={t} title="Could not open this template" message={loaded.error} onRetry={loaded.reload} />
        <div style={{ marginTop: 12 }}>
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(routeTo(TEMPLATE_PATH.list))}>Back to templates</Button>
        </div>
      </div>
    );
  }
  if (loaded.status === "loading" && !loaded.data && id) {
    return (
      <div className="pq-root" style={{ fontFamily: FONT_FAMILY }}>
        <PracticeStyles />
        <LoadingState t={t} label="Loading template…" />
      </div>
    );
  }
  return <EditorForm key={id || "new"} initial={loaded.data} />;
}
