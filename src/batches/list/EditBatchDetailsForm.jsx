"use client";

// Edit form for the details of ONE batch: PUT /batch/admin/batches/{id}/details (STEP 0.3: the request can
// change batchName, landingCourseId, courseId, startDate, endDate, capacity, mode, description and active).
// This form shows name, course, start date, end date, mode, capacity and description. It sends ONLY the fields
// that changed, and never an empty one: a field that is not sent stays as it is on the server, so a value
// that was set earlier cannot be cleared here (the form says so instead of silently ignoring it).
// Props:
//   batch         the batch row (see normalizeBatch in batchView.js)
//   onSaved(dto)  called once with the answer of the server after a successful save
//   onCancel      called by the Cancel button
// Server errors are shown as text in the form. Never logs, never stores anything, adds no dependency.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import useCourseOptions from "@/batches/create/useCourseOptions";
import RequiredSkillsField from "@/batches/skills/RequiredSkillsField";
import { sameKeys } from "@/batches/skills/groupSkills";
import { getGroupSkills, updateBatchDetails } from "./batchesApi";
import { MODES, MODE_LABELS, isRealDate, parseWhole } from "./batchView";
import styles from "./batches.module.css";

const NAME_MAX = 255; // BatchDetailsValidator.cleanName
const COURSE_ID_MAX = 100; // BatchDetailsValidator.cleanId
const DESCRIPTION_MAX = 1000; // BatchDetailsValidator.cleanDescription
const CAPACITY_MIN = 1; // BatchDetailsValidator.cleanCapacity
const CAPACITY_MAX = 10000;
const FOCUS_ORDER = ["name", "course", "start", "end", "mode", "capacity", "description"];
const CANNOT_CLEAR = "A value that was saved cannot be cleared here. Choose a new value or keep the old one.";

function describedBy(id, hasHint, hasError) {
  const parts = [];
  if (hasHint) parts.push(`${id}-hint`);
  if (hasError) parts.push(`${id}-err`);
  return parts.length ? parts.join(" ") : undefined;
}

function Field({ id, label, required, optional, hint, error, children }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required ? (
          <span className={styles.req} aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
        {optional ? <span className={styles.optional}> (optional)</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default function EditBatchDetailsForm({ batch, onSaved, onCancel }) {
  const uid = useId();
  const ids = {
    name: `${uid}-name`,
    course: `${uid}-course`,
    start: `${uid}-start`,
    end: `${uid}-end`,
    mode: `${uid}-mode`,
    capacity: `${uid}-capacity`,
    description: `${uid}-description`,
    skills: `${uid}-skills`,
  };

  const courses = useCourseOptions();

  const [name, setName] = useState(batch.name || "");
  const [courseId, setCourseId] = useState(batch.course || "");
  const [startDate, setStartDate] = useState(batch.start || "");
  const [endDate, setEndDate] = useState(batch.end || "");
  const [mode, setMode] = useState(MODES.includes(batch.mode) ? batch.mode : "");
  const [capacity, setCapacity] = useState(batch.capacity === null ? "" : String(batch.capacity));
  const [description, setDescription] = useState(batch.description || "");
  // saved.list stays null until the server's value is known; until then groupSkills is never sent.
  const [saved, setSaved] = useState({ list: null, failed: false });
  const [skillKeys, setSkillKeys] = useState([]);
  const [skillAttempt, setSkillAttempt] = useState(0);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const fieldRefs = useRef({});

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setSaved({ list: null, failed: false });
    getGroupSkills(batch.id)
      .then((list) => {
        if (!alive) return;
        setSaved({ list, failed: false });
        setSkillKeys(list.map((s) => s.key));
      })
      .catch(() => alive && setSaved({ list: null, failed: true }));
    return () => {
      alive = false;
    };
  }, [batch.id, skillAttempt]);

  const reg = (key) => (el) => {
    fieldRefs.current[key] = el;
  };

  const clearError = (key) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setMessage("");
  };

  // The course the batch has now stays selectable even when the course list does not contain it (or failed).
  const courseChoices = useMemo(() => {
    const list = courses.options.slice();
    if (batch.course && !list.some((c) => c.id === batch.course)) {
      list.unshift({ id: batch.course, label: batch.course });
    }
    return list;
  }, [courses.options, batch.course]);

  const coursesDisabled = saving || courses.loading || (courses.failed && courseChoices.length === 0);

  // What changed, as the body for the server. Unchanged and empty fields are left out.
  const buildChanges = () => {
    const body = {};
    const n = name.trim();
    if (n !== batch.name) body.batchName = n;
    const course = courseId.trim();
    if (course && course !== batch.course) body.landingCourseId = course;
    if (startDate && startDate !== batch.start) body.startDate = startDate;
    if (endDate && endDate !== batch.end) body.endDate = endDate;
    if (mode && mode !== batch.mode) body.mode = mode;
    const cap = capacity.trim();
    if (cap && parseWhole(cap) !== batch.capacity) body.capacity = parseWhole(cap);
    const desc = description.trim();
    if (desc && desc !== batch.description.trim()) body.description = desc;
    if (saved.list && !sameKeys(skillKeys, saved.list.map((s) => s.key))) body.groupSkills = skillKeys;
    return body;
  };

  const validate = () => {
    const errs = {};
    const trimmedName = name.trim();
    if (!trimmedName) errs.name = "Enter a batch name";
    else if (trimmedName.length > NAME_MAX) errs.name = `The batch name is too long (max ${NAME_MAX} characters)`;

    const course = courseId.trim();
    if (!course && batch.course) errs.course = CANNOT_CLEAR;
    else if (course.length > COURSE_ID_MAX) errs.course = `The course id is too long (max ${COURSE_ID_MAX} characters)`;

    if (startDate && !isRealDate(startDate)) errs.start = "The start date is not valid";
    else if (!startDate && batch.start) errs.start = CANNOT_CLEAR;

    if (endDate && !isRealDate(endDate)) errs.end = "The end date is not valid";
    else if (!endDate && batch.end) errs.end = CANNOT_CLEAR;
    else if (endDate && startDate && isRealDate(startDate) && endDate < startDate) {
      errs.end = "The end date cannot be before the start date";
    }

    if (mode && !MODES.includes(mode)) errs.mode = "Choose a mode";
    else if (!mode && batch.mode) errs.mode = CANNOT_CLEAR;

    const cap = capacity.trim();
    if (cap) {
      const value = parseWhole(cap);
      if (value === null || value < CAPACITY_MIN || value > CAPACITY_MAX) {
        errs.capacity = `Capacity must be a whole number from ${CAPACITY_MIN} to ${CAPACITY_MAX}, or empty`;
      }
    } else if (batch.capacity !== null) {
      errs.capacity = CANNOT_CLEAR;
    }

    if (description.length > DESCRIPTION_MAX) {
      errs.description = `The description is too long (max ${DESCRIPTION_MAX} characters)`;
    } else if (!description.trim() && batch.description.trim()) {
      errs.description = CANNOT_CLEAR;
    }
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    setMessage("");
    const errs = validate();
    setErrors(errs);
    const firstKey = FOCUS_ORDER.find((key) => errs[key]);
    if (firstKey) {
      const el = fieldRefs.current[firstKey];
      if (el && typeof el.focus === "function") el.focus();
      return;
    }

    const body = buildChanges();
    if (Object.keys(body).length === 0) {
      setMessage("Nothing to save yet. Change a field first.");
      return;
    }

    sendingRef.current = true;
    setSaving(true);
    try {
      const answer = await updateBatchDetails(batch.id, body);
      try {
        if (typeof onSaved === "function") onSaved(answer && typeof answer === "object" ? answer : {});
      } catch (ignored) {
        // a parent callback problem must not look like a failed save
      }
    } catch (err) {
      if (mountedRef.current) setMessage(getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {message ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{message}</p>
        </div>
      ) : null}

      <Field id={ids.name} label="Batch name" required error={errors.name}>
        <input
          id={ids.name}
          ref={reg("name")}
          type="text"
          className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearError("name");
          }}
          maxLength={NAME_MAX}
          autoComplete="off"
          disabled={saving}
          aria-required="true"
          aria-invalid={errors.name ? "true" : undefined}
          aria-describedby={describedBy(ids.name, false, Boolean(errors.name))}
        />
      </Field>

      <Field
        id={ids.course}
        label="Course"
        optional
        error={errors.course}
        hint={
          !courses.loading && !courses.failed && courses.options.length === 0
            ? "No courses are available yet. You can add the course later."
            : "You can add the course later."
        }
      >
        <select
          id={ids.course}
          ref={reg("course")}
          className={`${styles.input} ${errors.course ? styles.inputError : ""}`}
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            clearError("course");
          }}
          disabled={coursesDisabled}
          aria-invalid={errors.course ? "true" : undefined}
          aria-describedby={describedBy(ids.course, true, Boolean(errors.course))}
        >
          <option value="">{courses.loading ? "Loading courses..." : "No course yet"}</option>
          {courseChoices.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>
      {courses.failed ? (
        <div className={styles.notice} role="alert">
          <span>Courses could not be loaded.</span>
          <button type="button" className={styles.btnLink} onClick={courses.reload}>
            Retry
          </button>
        </div>
      ) : null}

      <div className={styles.fieldRow}>
        <Field id={ids.start} label="Start date" error={errors.start}>
          <input
            id={ids.start}
            ref={reg("start")}
            type="date"
            className={`${styles.input} ${errors.start ? styles.inputError : ""}`}
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              clearError("start");
              clearError("end");
            }}
            disabled={saving}
            aria-invalid={errors.start ? "true" : undefined}
            aria-describedby={describedBy(ids.start, false, Boolean(errors.start))}
          />
        </Field>
        <Field id={ids.end} label="End date" error={errors.end}>
          <input
            id={ids.end}
            ref={reg("end")}
            type="date"
            className={`${styles.input} ${errors.end ? styles.inputError : ""}`}
            value={endDate}
            min={startDate && isRealDate(startDate) ? startDate : undefined}
            onChange={(e) => {
              setEndDate(e.target.value);
              clearError("end");
            }}
            disabled={saving}
            aria-invalid={errors.end ? "true" : undefined}
            aria-describedby={describedBy(ids.end, false, Boolean(errors.end))}
          />
        </Field>
      </div>

      <div className={styles.fieldRow}>
        <Field id={ids.mode} label="Mode" error={errors.mode}>
          <select
            id={ids.mode}
            ref={reg("mode")}
            className={`${styles.input} ${errors.mode ? styles.inputError : ""}`}
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              clearError("mode");
            }}
            disabled={saving}
            aria-invalid={errors.mode ? "true" : undefined}
            aria-describedby={describedBy(ids.mode, false, Boolean(errors.mode))}
          >
            <option value="">Choose a mode</option>
            {MODES.map((m) => (
              <option key={m} value={m}>
                {MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </Field>
        <Field id={ids.capacity} label="Capacity" optional error={errors.capacity}>
          <input
            id={ids.capacity}
            ref={reg("capacity")}
            type="text"
            inputMode="numeric"
            className={`${styles.input} ${errors.capacity ? styles.inputError : ""}`}
            value={capacity}
            onChange={(e) => {
              setCapacity(e.target.value);
              clearError("capacity");
            }}
            placeholder="For example 30"
            autoComplete="off"
            disabled={saving}
            aria-invalid={errors.capacity ? "true" : undefined}
            aria-describedby={describedBy(ids.capacity, false, Boolean(errors.capacity))}
          />
        </Field>
      </div>

      <Field id={ids.description} label="Description" optional error={errors.description}>
        <textarea
          id={ids.description}
          ref={reg("description")}
          className={`${styles.input} ${errors.description ? styles.inputError : ""}`}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            clearError("description");
          }}
          disabled={saving}
          aria-invalid={errors.description ? "true" : undefined}
          aria-describedby={describedBy(ids.description, false, Boolean(errors.description))}
        />
      </Field>

      <Field id={ids.skills} label="Required skills" optional>
        {saved.list ? (
          <RequiredSkillsField
            id={ids.skills}
            value={skillKeys}
            onChange={(keys) => {
              setSkillKeys(keys);
              setMessage("");
            }}
            disabled={saving}
            current={saved.list}
          />
        ) : saved.failed ? (
          <p className={styles.hint} role="alert">
            The saved skills could not be loaded, so they will not be changed.{" "}
            <button type="button" className={styles.btnLink} onClick={() => setSkillAttempt((n) => n + 1)}>
              Retry
            </button>
          </p>
        ) : (
          <p className={styles.hint} role="status">
            Loading skills…
          </p>
        )}
      </Field>

      <div className={styles.formActions}>
        {typeof onCancel === "function" ? (
          <button type="button" className={styles.btnGhost} onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        ) : null}
        <button type="submit" className={styles.btnPrimary} disabled={saving}>
          {saving ? "Saving..." : "Save details"}
        </button>
      </div>
    </form>
  );
}
