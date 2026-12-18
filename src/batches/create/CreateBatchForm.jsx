"use client";

// ONE create-batch form body for the organization admin (no modal shell, no panel). It always asks for
// the batch details, so a batch is never created with only a name:
//   - with a template: POST /batch/admin/batches/from-template { templateId, startDate, batchName, branchId? }.
//     Course, mode, duration and capacity come from the template and are shown read-only; the end date is
//     start + durationDays - 1 (read-only).
//   - without a template: POST /batch/admin/batches { batchName, branchId?, landingCourseId?, startDate,
//     endDate, capacity?, mode }. The course is OPTIONAL on this path (an organization may not have a course
//     yet; it can be linked later). Empty optional fields, the course included, are left out of the body.
// Props:
//   branches       optional array of branches. A select is shown ONLY when there are 2 or more; the first
//                  option "Automatic (default branch)" sends no branchId (the server uses the Main branch).
//   onSubmitted(batch)  called once after a batch was created (the parent refreshes its list).
//   onError(err)   optional. When given, the parent shows the error (plan limits included); it is called
//                  with null when a new attempt starts so the parent can clear it. When not given, the form
//                  shows the server message itself.
//   onCancel       optional, shows a Cancel button.
//   onGoToMembers(batch)  optional, shows "Add members to this batch" on the success screen.
// Never logs, never stores anything, adds no dependency.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createBatch } from "@/services/batchService";
import { createBatchFromTemplate } from "@/batches/templates/templatesApi";
import RequiredSkillsField from "@/batches/skills/RequiredSkillsField";
import useCourseOptions from "./useCourseOptions";
import useTemplateOptions from "./useTemplateOptions";
import { readBatchError } from "./batchErrors";
import styles from "./createBatchForm.module.css";

const NAME_MAX = 255; // BatchDetailsValidator.cleanName
const COURSE_ID_MAX = 100; // BatchDetailsValidator.cleanId
const CAPACITY_MIN = 1; // BatchDetailsValidator.cleanCapacity
const CAPACITY_MAX = 10000;
const MODES = ["ONLINE", "OFFLINE", "HYBRID"];
const MODE_LABELS = { ONLINE: "Online", OFFLINE: "Offline", HYBRID: "Hybrid" };

// Field names that could mark the automatic default ("Main") branch in the branch data. The branch DTO is
// not part of this pack, so every plausible flag is checked; a flagged branch is not listed a second time.
const DEFAULT_BRANCH_FLAGS = [
  "isDefault",
  "defaultBranch",
  "isMain",
  "main",
  "mainBranch",
  "isAutoCreated",
  "autoCreated",
  "systemDefault",
];

const FOCUS_ORDER = ["template", "name", "course", "start", "end", "mode", "capacity", "branch"];

// Local calendar date as yyyy-MM-dd (what <input type="date"> uses).
function todayText() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

// yyyy-MM-dd plus n days (calendar arithmetic in UTC, so daylight saving never shifts the day).
function addDays(text, n) {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function parseWhole(text) {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) ? n : null;
}

function isDefaultBranch(b) {
  return DEFAULT_BRANCH_FLAGS.some((key) => b[key] === true);
}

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

export default function CreateBatchForm({ branches, onSubmitted, onError, onCancel, onGoToMembers }) {
  const uid = useId();
  const ids = {
    template: `${uid}-template`,
    name: `${uid}-name`,
    course: `${uid}-course`,
    start: `${uid}-start`,
    end: `${uid}-end`,
    mode: `${uid}-mode`,
    duration: `${uid}-duration`,
    capacity: `${uid}-capacity`,
    branch: `${uid}-branch`,
    skills: `${uid}-skills`,
  };

  const courses = useCourseOptions();
  const templateList = useTemplateOptions();

  const [today] = useState(todayText);
  const [templateId, setTemplateId] = useState("");
  const [name, setName] = useState("");
  const [courseId, setCourseId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [mode, setMode] = useState("");
  const [capacity, setCapacity] = useState("");
  const [branchId, setBranchId] = useState("");
  const [skillKeys, setSkillKeys] = useState([]);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const fieldRefs = useRef({});
  const successRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // After a batch was created, move the keyboard focus to the success message.
  useEffect(() => {
    if (created && successRef.current) successRef.current.focus();
  }, [created]);

  const reg = (key) => (el) => {
    fieldRefs.current[key] = el;
  };

  // ----- template, course and branch data -----
  const template = useMemo(
    () => templateList.templates.find((t) => String(t.id) === templateId) || null,
    [templateList.templates, templateId],
  );
  const usingTemplate = template !== null;

  const courseLabels = useMemo(() => {
    const map = new Map();
    courses.options.forEach((c) => map.set(c.id, c.label));
    return map;
  }, [courses.options]);

  const courseLabelFor = (id) => (id ? courseLabels.get(id) || `Course ${id}` : "");

  // The current choice always stays selectable, even when it is not in the loaded list.
  const courseChoices = useMemo(() => {
    if (courseId && !courseLabels.has(courseId)) {
      return [{ id: courseId, label: `Course ${courseId}` }, ...courses.options];
    }
    return courses.options;
  }, [courses.options, courseLabels, courseId]);

  const branchCount = Array.isArray(branches) ? branches.length : 0;
  const branchChoices = useMemo(() => {
    const seen = new Set();
    const out = [];
    (Array.isArray(branches) ? branches : []).forEach((b) => {
      if (!b || typeof b !== "object") return;
      if (b.id === undefined || b.id === null || b.id === "") return;
      if (isDefaultBranch(b)) return;
      const id = String(b.id);
      if (seen.has(id)) return;
      seen.add(id);
      const label = typeof b.name === "string" && b.name.trim() ? b.name.trim() : `Branch ${id}`;
      out.push({ id, label });
    });
    return out;
  }, [branches]);
  const showBranch = branchCount >= 2 && branchChoices.length >= 1;

  const templateDays = usingTemplate ? template.durationDays : null;
  const templateEnd =
    usingTemplate && templateDays && startDate && isRealDate(startDate) ? addDays(startDate, templateDays - 1) : "";

  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  // ----- handlers -----
  const onTemplateChange = (e) => {
    const nextId = e.target.value;
    // Choosing "No template" unlocks the fields; empty ones start with the values the template had.
    if (nextId === "" && template) {
      if (!courseId && template.landingCourseId) setCourseId(template.landingCourseId);
      if (!mode && MODES.includes(template.mode)) setMode(template.mode);
      if (!endDate && templateEnd) setEndDate(templateEnd);
      if (!capacity.trim() && template.capacity) setCapacity(String(template.capacity));
    }
    setTemplateId(nextId);
    setErrors({});
    setMessage("");
  };

  const validate = () => {
    const errs = {};
    const trimmedName = name.trim();
    if (!trimmedName) errs.name = "Enter a batch name";
    else if (trimmedName.length > NAME_MAX) errs.name = `The batch name is too long (max ${NAME_MAX} characters)`;

    if (!startDate) errs.start = "Pick a start date";
    else if (!isRealDate(startDate)) errs.start = "The start date is not valid";
    else if (usingTemplate && startDate < today) errs.start = "The start date cannot be in the past";

    if (usingTemplate) return errs;

    // The course is optional; it is only checked when one is chosen.
    const course = courseId.trim();
    if (course && course.length > COURSE_ID_MAX) {
      errs.course = `The course id is too long (max ${COURSE_ID_MAX} characters)`;
    }

    if (!endDate) errs.end = "Pick an end date";
    else if (!isRealDate(endDate)) errs.end = "The end date is not valid";
    else if (startDate && isRealDate(startDate) && endDate < startDate) {
      errs.end = "The end date cannot be before the start date";
    }

    if (!MODES.includes(mode)) errs.mode = "Choose a mode";

    if (capacity.trim()) {
      const cap = parseWhole(capacity);
      if (cap === null || cap < CAPACITY_MIN || cap > CAPACITY_MAX) {
        errs.capacity = `Capacity must be a whole number from ${CAPACITY_MIN} to ${CAPACITY_MAX}, or empty`;
      }
    }
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || created) return;
    setMessage("");
    const errs = validate();
    setErrors(errs);
    const firstKey = FOCUS_ORDER.find((key) => errs[key]);
    if (firstKey) {
      const el = fieldRefs.current[firstKey];
      if (el && typeof el.focus === "function") el.focus();
      return;
    }

    const branchValue = showBranch && branchId ? (/^\d+$/.test(branchId) ? Number(branchId) : branchId) : null;

    sendingRef.current = true;
    setSaving(true);
    if (typeof onError === "function") onError(null);
    try {
      let batch;
      if (usingTemplate) {
        const body = { templateId: template.id, startDate, batchName: name.trim() };
        if (branchValue !== null) body.branchId = branchValue;
        if (skillKeys.length) body.groupSkills = skillKeys;
        batch = await createBatchFromTemplate(body);
      } else {
        const body = {
          batchName: name.trim(),
          startDate,
          endDate,
          mode,
        };
        if (courseId.trim()) body.landingCourseId = courseId.trim();
        if (branchValue !== null) body.branchId = branchValue;
        if (capacity.trim()) body.capacity = Number(capacity.trim());
        if (skillKeys.length) body.groupSkills = skillKeys;
        const res = await createBatch(body);
        batch = res && res.data !== undefined ? res.data : res;
      }
      const made = batch && typeof batch === "object" ? batch : {};
      try {
        if (typeof onSubmitted === "function") onSubmitted(made);
      } catch (ignored) {
        // a parent callback problem must not look like a failed save
      }
      if (mountedRef.current) setCreated(made);
    } catch (err) {
      if (mountedRef.current) {
        if (typeof onError === "function") onError(err);
        else setMessage(readBatchError(err).text);
      }
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  };

  const createAnother = () => {
    setTemplateId("");
    setName("");
    setCourseId("");
    setStartDate("");
    setEndDate("");
    setMode("");
    setCapacity("");
    setBranchId("");
    setSkillKeys([]);
    setErrors({});
    setMessage("");
    setCreated(null);
    if (typeof onError === "function") onError(null);
  };

  // ----- success -----
  if (created) {
    const code = typeof created.batchCode === "string" ? created.batchCode.trim() : "";
    // Prefer what the server returned; when the response does not carry the field, fall back to what was sent.
    const noCourse =
      created.landingCourseId !== undefined
        ? !(typeof created.landingCourseId === "string" && created.landingCourseId.trim())
        : usingTemplate
          ? !template.landingCourseId
          : !courseId.trim();
    return (
      <div className={styles.root}>
        <div className={styles.success} role="status" tabIndex={-1} ref={successRef}>
          <p className={styles.successTitle}>{code ? `Batch created. Code: ${code}` : "Batch created."}</p>
          {noCourse ? <p className={styles.hint}>No course is linked to this batch yet.</p> : null}
          <div className={styles.successActions}>
            {typeof onGoToMembers === "function" ? (
              <button type="button" className={styles.btnPrimary} onClick={() => onGoToMembers(created)}>
                Add members to this batch
              </button>
            ) : null}
            <button type="button" className={styles.btnGhost} onClick={createAnother}>
              Create another
            </button>
          </div>
        </div>
      </div>
    );
  }

  const coursesDisabled = saving || courses.loading || courses.failed;

  return (
    <div className={styles.root}>
      <form className={styles.form} onSubmit={submit} noValidate>
        {message ? (
          <div className={styles.banner} role="alert">
            {message}
          </div>
        ) : null}

        <Field
          id={ids.template}
          label="Start from a template"
          optional
          hint={
            templateList.loading
              ? "Loading templates…"
              : usingTemplate
                ? "Course, mode, duration and capacity come from the template."
                : "A template fills in the course, mode, duration and capacity for you."
          }
        >
          <select
            id={ids.template}
            ref={reg("template")}
            className={styles.input}
            value={template ? templateId : ""}
            onChange={onTemplateChange}
            disabled={saving}
            aria-describedby={describedBy(ids.template, true, false)}
          >
            <option value="">No template</option>
            {templateList.templates.map((t) => (
              <option key={String(t.id)} value={String(t.id)}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        {templateList.failed ? (
          <div className={styles.notice} role="alert">
            <span>Templates could not be loaded.</span>
            <button type="button" className={styles.btnLink} onClick={templateList.reload} disabled={templateList.loading}>
              Retry
            </button>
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
            placeholder="Enter batch name"
            autoComplete="off"
            disabled={saving}
            aria-required="true"
            aria-invalid={errors.name ? "true" : undefined}
            aria-describedby={describedBy(ids.name, false, Boolean(errors.name))}
          />
        </Field>

        {usingTemplate ? (
          <Field id={ids.course} label="Course">
            <input
              id={ids.course}
              type="text"
              className={`${styles.input} ${styles.readOnly}`}
              value={courseLabelFor(template.landingCourseId) || "Not set"}
              readOnly
            />
          </Field>
        ) : (
          <>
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
                <option value="">{courses.loading ? "Loading courses…" : "No course yet"}</option>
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
          </>
        )}

        <div className={styles.row}>
          <Field id={ids.start} label="Start date" required error={errors.start}>
            <input
              id={ids.start}
              ref={reg("start")}
              type="date"
              className={`${styles.input} ${errors.start ? styles.inputError : ""}`}
              value={startDate}
              min={usingTemplate ? today : undefined}
              onChange={(e) => {
                setStartDate(e.target.value);
                clearError("start");
                clearError("end");
              }}
              disabled={saving}
              aria-required="true"
              aria-invalid={errors.start ? "true" : undefined}
              aria-describedby={describedBy(ids.start, false, Boolean(errors.start))}
            />
          </Field>

          {usingTemplate ? (
            <Field id={ids.end} label="End date" hint="Start date plus the template duration.">
              <input
                id={ids.end}
                type="text"
                className={`${styles.input} ${styles.readOnly}`}
                value={templateEnd || "Pick a start date"}
                readOnly
                aria-describedby={describedBy(ids.end, true, false)}
              />
            </Field>
          ) : (
            <Field id={ids.end} label="End date" required error={errors.end}>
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
                aria-required="true"
                aria-invalid={errors.end ? "true" : undefined}
                aria-describedby={describedBy(ids.end, false, Boolean(errors.end))}
              />
            </Field>
          )}
        </div>

        <div className={styles.row}>
          {usingTemplate ? (
            <>
              <Field id={ids.mode} label="Mode">
                <input
                  id={ids.mode}
                  type="text"
                  className={`${styles.input} ${styles.readOnly}`}
                  value={MODE_LABELS[template.mode] || "Not set"}
                  readOnly
                />
              </Field>
              <Field id={ids.duration} label="Duration">
                <input
                  id={ids.duration}
                  type="text"
                  className={`${styles.input} ${styles.readOnly}`}
                  value={templateDays ? `${templateDays} ${templateDays === 1 ? "day" : "days"}` : "Not set"}
                  readOnly
                />
              </Field>
              <Field id={ids.capacity} label="Capacity">
                <input
                  id={ids.capacity}
                  type="text"
                  className={`${styles.input} ${styles.readOnly}`}
                  value={template.capacity ? String(template.capacity) : "Not set"}
                  readOnly
                />
              </Field>
            </>
          ) : (
            <>
              <Field id={ids.mode} label="Mode" required error={errors.mode}>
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
                  aria-required="true"
                  aria-invalid={errors.mode ? "true" : undefined}
                  aria-describedby={describedBy(ids.mode, false, Boolean(errors.mode))}
                >
                  <option value="">Select a mode</option>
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
            </>
          )}
        </div>

        {showBranch ? (
          <Field id={ids.branch} label="Branch" optional>
            <select
              id={ids.branch}
              ref={reg("branch")}
              className={styles.input}
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              disabled={saving}
            >
              <option value="">Automatic (default branch)</option>
              {branchChoices.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        <Field
          id={ids.skills}
          label="Required skills"
          optional
          hint={usingTemplate ? "Leave empty to copy the template's skills." : undefined}
        >
          <RequiredSkillsField id={ids.skills} value={skillKeys} onChange={setSkillKeys} disabled={saving} />
        </Field>

        <div className={styles.actions}>
          {typeof onCancel === "function" ? (
            <button type="button" className={styles.btnGhost} onClick={onCancel} disabled={saving}>
              Cancel
            </button>
          ) : null}
          <button type="submit" className={styles.btnPrimary} disabled={saving}>
            {saving ? "Creating…" : "Create batch"}
          </button>
        </div>
      </form>
    </div>
  );
}
