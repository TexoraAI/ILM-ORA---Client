"use client";

// DRAFT and CHANGES_REQUESTED: the journey on top, then the application form.
// Client checks mirror the server. Typed values are kept on every error. Nothing is written to
// the console or to browser storage.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import GettingStarted from "@/components/onboarding/GettingStarted";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getApiErrorMessage } from "@/services/apiClient";
import {
  listSkills,
  saveApplication,
  submitApplication,
  journeyToSteps,
  getStatus,
  getServerMessage,
  parseMissing,
  isHttpUrl,
} from "./trainerApplicationApi";
import styles from "./trainerApplication.module.css";

const MAX_SKILLS = 10;
const EXPERIENCE_MAX = 2000;
const URL_MAX = 500;
const URL_FIELDS = [
  { key: "resumeUrl", label: "Resume link", placeholder: "https://" },
  { key: "linkedinUrl", label: "LinkedIn link", placeholder: "https://www.linkedin.com/in/…" },
  { key: "demoUrl", label: "Demo link (optional)", placeholder: "https://" },
];

const text = (v) => (typeof v === "string" ? v : "");

function fromApplication(a) {
  return {
    skills: Array.isArray(a?.skills) ? a.skills.filter((c) => typeof c === "string") : [],
    experience: text(a?.experience),
    resumeUrl: text(a?.resumeUrl),
    linkedinUrl: text(a?.linkedinUrl),
    demoUrl: text(a?.demoUrl),
  };
}

function sameValues(a, b) {
  return (
    a.experience === b.experience &&
    a.resumeUrl === b.resumeUrl &&
    a.linkedinUrl === b.linkedinUrl &&
    a.demoUrl === b.demoUrl &&
    [...a.skills].sort().join("|") === [...b.skills].sort().join("|")
  );
}

// forSubmit false = checks for "Save draft" (formats and limits only).
// forSubmit true  = also what the server needs before it accepts a submit.
function validate(values, forSubmit) {
  const fieldErrors = {};
  const missing = [];
  const experience = values.experience.trim();

  if (values.skills.length > MAX_SKILLS) fieldErrors.skills = `Choose at most ${MAX_SKILLS} skills`;
  if (values.experience.length > EXPERIENCE_MAX) {
    fieldErrors.experience = `Experience is too long (max ${EXPERIENCE_MAX} characters)`;
  }
  URL_FIELDS.forEach(({ key, label }) => {
    const value = values[key].trim();
    if (!value) return;
    if (value.length > URL_MAX) fieldErrors[key] = `${label} is too long (max ${URL_MAX} characters)`;
    else if (!isHttpUrl(value)) fieldErrors[key] = "Must start with http:// or https://";
  });

  if (forSubmit) {
    if (values.skills.length < 1) {
      missing.push("At least 1 skill");
      fieldErrors.skills = fieldErrors.skills || "Choose at least 1 skill";
    }
    if (!experience) {
      missing.push("Your experience");
      fieldErrors.experience = fieldErrors.experience || "Tell us about your experience";
    }
    if (!values.resumeUrl.trim() && !values.linkedinUrl.trim()) {
      missing.push("A resume link or a LinkedIn link");
      fieldErrors.resumeUrl = fieldErrors.resumeUrl || "Add a resume link or a LinkedIn link";
    }
  }
  return { fieldErrors, missing };
}

function buildBody(values, version) {
  const body = {
    skills: values.skills,
    experience: values.experience.trim(),
    resumeUrl: values.resumeUrl.trim(),
    linkedinUrl: values.linkedinUrl.trim(),
    demoUrl: values.demoUrl.trim(),
  };
  if (Number.isInteger(version)) body.version = version;
  return body;
}

const upperFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export default function ApplicationForm({ application, onChanged, onReload, onDirtyChange }) {
  const uid = useId();
  const initial = useMemo(() => fromApplication(application), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [values, setValues] = useState(initial);
  const [baseline, setBaseline] = useState(initial); // what the server holds
  const versionRef = useRef(application.version);

  const [skillsState, setSkillsState] = useState({ status: "loading", list: [] });
  const [skillsTick, setSkillsTick] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [missing, setMissing] = useState([]); // our own "what is missing" list
  const [serverError, setServerError] = useState(null); // { kind: missing|conflict|message, items, text }
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(""); // "" | "save" | "submit" | "reload"
  const [confirmOpen, setConfirmOpen] = useState(false);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const valuesRef = useRef(values);
  valuesRef.current = values;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dirty = !sameValues(values, baseline);

  // Tell the gate (its Logout button asks before it throws changes away) and the browser.
  useEffect(() => {
    if (typeof onDirtyChange === "function") onDirtyChange(dirty);
    return () => {
      if (typeof onDirtyChange === "function") onDirtyChange(false);
    };
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // ----- skills list -----
  useEffect(() => {
    let cancelled = false;
    setSkillsState((s) => ({ status: "loading", list: s.list }));
    listSkills()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data)
          ? data.filter((s) => s && typeof s.code === "string").map((s) => ({ code: s.code, name: s.name || s.code }))
          : [];
        setSkillsState({ status: "ready", list });
      })
      .catch(() => {
        if (!cancelled) setSkillsState((s) => ({ status: "failed", list: s.list }));
      });
    return () => {
      cancelled = true;
    };
  }, [skillsTick]);

  // Every skill we can show: the server list, plus saved codes the list no longer has.
  const skillChoices = useMemo(() => {
    const list = skillsState.list.slice();
    values.skills.forEach((code) => {
      if (!list.some((s) => s.code === code)) list.push({ code, name: code });
    });
    return list;
  }, [skillsState.list, values.skills]);

  const steps = useMemo(() => journeyToSteps(application), [application]);
  const changesRequested = application.status === "CHANGES_REQUESTED";
  const reviewerNote = text(application.reviewerNote).trim();

  // ----- editing -----
  const clearAnswers = () => {
    setServerError(null);
    setNotice("");
  };
  const setField = (key, value) => {
    setValues((v) => ({ ...v, [key]: value }));
    setFieldErrors((e) => ({ ...e, [key]: undefined }));
    clearAnswers();
  };
  const toggleSkill = (code) => {
    setValues((v) => {
      const has = v.skills.includes(code);
      if (!has && v.skills.length >= MAX_SKILLS) return v;
      return { ...v, skills: has ? v.skills.filter((c) => c !== code) : [...v.skills, code] };
    });
    setFieldErrors((e) => ({ ...e, skills: undefined }));
    clearAnswers();
  };

  // The server answered with a view: it is now the saved state.
  const adopt = useCallback((view) => {
    const next = fromApplication(view);
    setValues(next);
    setBaseline(next);
    versionRef.current = view.version;
  }, []);

  const showError = (err) => {
    const status = getStatus(err);
    const message = getServerMessage(err);
    if (status === 409) {
      setServerError({ kind: "conflict", text: message || getApiErrorMessage(err) });
      return;
    }
    if (status === 400) {
      const items = parseMissing(message);
      if (items.length > 0) {
        setServerError({ kind: "missing", items });
        return;
      }
      setServerError({ kind: "message", text: message || getApiErrorMessage(err) });
      return;
    }
    setServerError({ kind: "message", text: getApiErrorMessage(err) });
  };

  // ----- actions -----
  const saveDraft = async () => {
    if (busyRef.current) return;
    const { fieldErrors: errors } = validate(values, false);
    setFieldErrors(errors);
    setMissing([]);
    if (Object.keys(errors).length > 0) return;

    busyRef.current = true;
    setBusy("save");
    clearAnswers();
    try {
      const view = await saveApplication(buildBody(values, versionRef.current));
      if (!mountedRef.current) return;
      if (view && typeof view === "object") adopt(view);
      setNotice("Draft saved.");
      if (typeof onChanged === "function") onChanged(view);
    } catch (err) {
      if (mountedRef.current) showError(err);
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy("");
    }
  };

  const askSubmit = () => {
    if (busyRef.current) return;
    const { fieldErrors: errors, missing: gaps } = validate(values, true);
    setFieldErrors(errors);
    setMissing(gaps);
    clearAnswers();
    if (Object.keys(errors).length > 0 || gaps.length > 0) return;
    setConfirmOpen(true);
  };

  const confirmSubmit = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setConfirmOpen(false);
    setBusy("submit");
    clearAnswers();
    try {
      let version = versionRef.current;
      const current = valuesRef.current;
      if (!sameValues(current, baseline)) {
        // Unsaved edits are saved first, so the reviewer sees exactly what is on screen.
        const saved = await saveApplication(buildBody(current, version));
        if (mountedRef.current && saved && typeof saved === "object") adopt(saved);
        if (saved && Number.isInteger(saved.version)) version = saved.version;
      }
      const result = await submitApplication(version);
      if (typeof onChanged === "function") onChanged(result); // the gate now shows the status page
    } catch (err) {
      if (mountedRef.current) showError(err);
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy("");
    }
  };

  // 409: throw away what is on screen and take the latest saved version.
  const reload = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy("reload");
    try {
      const fresh = typeof onReload === "function" ? await onReload() : null;
      if (!mountedRef.current) return;
      if (fresh && (fresh.status === "DRAFT" || fresh.status === "CHANGES_REQUESTED")) {
        adopt(fresh);
        setServerError(null);
        setFieldErrors({});
        setMissing([]);
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy("");
    }
  };

  const working = busy !== "";
  const experienceLength = values.experience.length;

  return (
    <div className={styles.pageStack}>
      <GettingStarted
        title={changesRequested ? "Changes requested" : "Welcome. Let us set up your trainer profile"}
        subtitle={
          changesRequested
            ? "Please update your application and submit it again."
            : "Fill in the form below, then send it to us for review."
        }
        steps={steps}
      >
        {changesRequested && reviewerNote ? (
          <div className={styles.noteBox}>
            <div className={styles.noteLabel}>Note from the reviewer</div>
            <p className={styles.textBlock}>{reviewerNote}</p>
          </div>
        ) : null}
      </GettingStarted>

      <form className={styles.card} onSubmit={(e) => e.preventDefault()} noValidate aria-busy={working}>
        <h2 className={styles.cardTitle}>Your trainer profile</h2>

        {serverError && serverError.kind === "conflict" ? (
          <div className={styles.errorBox} role="alert">
            <p className={styles.errorText}>{serverError.text}</p>
            <p className={styles.errorHint}>Reloading replaces what you typed with the latest saved version.</p>
            <button type="button" className={styles.btnGhost} onClick={reload} disabled={working}>
              {busy === "reload" ? "Reloading…" : "Reload"}
            </button>
          </div>
        ) : null}

        {serverError && serverError.kind === "missing" ? (
          <div className={styles.errorBox} role="alert">
            <p className={styles.errorText}>We could not submit yet. Still missing:</p>
            <ul className={styles.bulletList}>
              {serverError.items.map((item, i) => (
                <li key={`${i}-${item}`}>{upperFirst(item)}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {serverError && serverError.kind === "message" ? (
          <div className={styles.errorBox} role="alert">
            <p className={styles.errorText}>{serverError.text}</p>
          </div>
        ) : null}

        {missing.length > 0 ? (
          <div className={styles.errorBox} role="alert">
            <p className={styles.errorText}>To submit, please add:</p>
            <ul className={styles.bulletList}>
              {missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <fieldset className={styles.fieldset} disabled={working}>
          {/* Skills */}
          <div className={styles.field}>
            <span className={styles.label} id={`${uid}-skills`}>
              Skills <span className={styles.req}>*</span>
              <span className={styles.labelHint}>
                {" "}
                Choose 1 to 10 · {values.skills.length} selected
              </span>
            </span>
            {skillsState.status === "loading" && skillChoices.length === 0 ? (
              <div className={styles.chipSkeleton} aria-busy="true" />
            ) : null}
            {skillsState.status === "failed" ? (
              <div className={styles.inlineError} role="alert">
                <span>We could not load the skills list.</span>
                <button type="button" className={styles.btnGhost} onClick={() => setSkillsTick((t) => t + 1)}>
                  Retry
                </button>
              </div>
            ) : null}
            <div className={styles.chipList} role="group" aria-labelledby={`${uid}-skills`}>
              {skillChoices.map((skill) => {
                const selected = values.skills.includes(skill.code);
                const full = !selected && values.skills.length >= MAX_SKILLS;
                return (
                  <button
                    key={skill.code}
                    type="button"
                    className={`${styles.chip} ${selected ? styles.chipOn : ""}`}
                    aria-pressed={selected}
                    disabled={full}
                    onClick={() => toggleSkill(skill.code)}
                  >
                    {skill.name}
                  </button>
                );
              })}
            </div>
            {fieldErrors.skills ? (
              <p className={styles.fieldError} role="alert">
                {fieldErrors.skills}
              </p>
            ) : null}
          </div>

          {/* Experience */}
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${uid}-exp`}>
              Experience <span className={styles.req}>*</span>
            </label>
            <textarea
              id={`${uid}-exp`}
              className={`${styles.input} ${styles.textarea} ${fieldErrors.experience ? styles.inputError : ""}`}
              rows={7}
              maxLength={EXPERIENCE_MAX}
              value={values.experience}
              onChange={(e) => setField("experience", e.target.value)}
              placeholder="What have you taught or built, and for how long?"
              aria-invalid={fieldErrors.experience ? "true" : undefined}
            />
            <div className={styles.counter} aria-live="polite">
              {experienceLength} / {EXPERIENCE_MAX}
            </div>
            {fieldErrors.experience ? (
              <p className={styles.fieldError} role="alert">
                {fieldErrors.experience}
              </p>
            ) : null}
          </div>

          {/* Links */}
          {URL_FIELDS.map(({ key, label, placeholder }) => (
            <div className={styles.field} key={key}>
              <label className={styles.label} htmlFor={`${uid}-${key}`}>
                {label}
              </label>
              <input
                id={`${uid}-${key}`}
                type="url"
                inputMode="url"
                autoComplete="off"
                className={`${styles.input} ${fieldErrors[key] ? styles.inputError : ""}`}
                maxLength={URL_MAX}
                value={values[key]}
                onChange={(e) => setField(key, e.target.value)}
                placeholder={placeholder}
                aria-invalid={fieldErrors[key] ? "true" : undefined}
              />
              {fieldErrors[key] ? (
                <p className={styles.fieldError} role="alert">
                  {fieldErrors[key]}
                </p>
              ) : null}
            </div>
          ))}
          <p className={styles.hint}>To submit, add a resume link or a LinkedIn link (or both).</p>
        </fieldset>

        {notice ? (
          <p className={styles.success} role="status">
            {notice}
          </p>
        ) : null}

        <div className={styles.buttonRow}>
          <button type="button" className={styles.btnGhost} onClick={saveDraft} disabled={working}>
            {busy === "save" ? "Saving…" : "Save draft"}
          </button>
          <button type="button" className={styles.btnPrimary} onClick={askSubmit} disabled={working}>
            {busy === "submit" ? "Submitting…" : "Submit for review"}
          </button>
        </div>
      </form>

      {confirmOpen ? (
        <DialogShell
          title="Submit for review?"
          onClose={() => setConfirmOpen(false)}
          footer={
            <>
              <button type="button" className={styles.btnGhost} onClick={() => setConfirmOpen(false)}>
                Cancel
              </button>
              <button type="button" className={styles.btnPrimary} onClick={confirmSubmit}>
                Yes, submit
              </button>
            </>
          }
        >
          <p className={styles.dialogText}>You cannot edit after submitting until the reviewer replies.</p>
        </DialogShell>
      ) : null}
    </div>
  );
}
