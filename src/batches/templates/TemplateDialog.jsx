"use client";

// Create or edit one batch template. Client checks mirror the server limits (name 1-150, landing course
// required up to 100, course id up to 100, duration 1-730 days, capacity 1-10000 or empty, description up
// to 1000, at most 10 skills). Server messages stay inside the dialog and typed values are kept. A second
// click while sending is ignored. Escape and the backdrop go through DialogShell, which asks before it
// throws away anything that was typed.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { createTemplate, updateTemplate } from "./templatesApi";
import shared from "@/staff/leads/leads.module.css";
import styles from "./templates.module.css";

export const NAME_MAX = 150;
export const LANDING_MAX = 100;
export const COURSE_ID_MAX = 100;
export const DURATION_MIN = 1;
export const DURATION_MAX = 730;
export const CAPACITY_MIN = 1;
export const CAPACITY_MAX = 10000;
export const DESCRIPTION_MAX = 1000;
export const SKILLS_MAX = 10;
const COURSE_SEARCH_FROM = 15; // a search box above the course select when there are more courses than this

export const MODES = ["ONLINE", "OFFLINE", "HYBRID"];
const MODE_LABELS = { ONLINE: "Online", OFFLINE: "Offline", HYBRID: "Hybrid" };
export function modeLabel(mode) {
  if (MODE_LABELS[mode]) return MODE_LABELS[mode];
  const t = String(mode || "").replace(/_/g, " ").toLowerCase().trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "—";
}

function asText(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

function skillList(value) {
  return Array.isArray(value) ? value.filter((c) => typeof c === "string" && c.trim()).map((c) => c.trim()) : [];
}

function sameSkills(a, b) {
  if (a.length !== b.length) return false;
  const x = [...a].sort();
  const y = [...b].sort();
  return x.every((v, i) => v === y[i]);
}

function parseWhole(text) {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) ? n : null;
}

// template: null = create, otherwise edit.
// courses: [{ id, label }], skills: [{ code, name }]; *State: "loading" | "ready" | "failed".
// onDone(saved, wasEdit): saved. The caller closes the dialog and reloads its list.
export default function TemplateDialog({
  template,
  courses,
  coursesState,
  onRetryCourses,
  skills,
  skillsState,
  onRetrySkills,
  onClose,
  onDone,
}) {
  const uid = useId();
  const editing = Boolean(template);

  const [initial] = useState(() => ({
    name: asText(template && template.name),
    landingCourseId: asText(template && template.landingCourseId),
    courseId: asText(template && template.courseId),
    durationDays: asText(template && template.durationDays),
    capacity: asText(template && template.capacity),
    mode: template && MODES.includes(template.mode) ? template.mode : "",
    description: asText(template && template.description),
    requiredSkills: skillList(template && template.requiredSkills),
  }));

  const [name, setName] = useState(initial.name);
  const [landingCourseId, setLandingCourseId] = useState(initial.landingCourseId);
  const [courseId, setCourseId] = useState(initial.courseId);
  const [durationDays, setDurationDays] = useState(initial.durationDays);
  const [capacity, setCapacity] = useState(initial.capacity);
  const [mode, setMode] = useState(initial.mode);
  const [description, setDescription] = useState(initial.description);
  const [selected, setSelected] = useState(initial.requiredSkills);
  const [courseSearch, setCourseSearch] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dirty =
    name !== initial.name ||
    landingCourseId !== initial.landingCourseId ||
    courseId !== initial.courseId ||
    durationDays !== initial.durationDays ||
    capacity !== initial.capacity ||
    mode !== initial.mode ||
    description !== initial.description ||
    !sameSkills(selected, initial.requiredSkills);

  // ----- landing course options -----
  const courseList = Array.isArray(courses) ? courses : [];
  const showCourseSearch = courseList.length > COURSE_SEARCH_FROM;
  const courseOptions = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    let list = q
      ? courseList.filter((c) => c.label.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
      : courseList;
    // The current choice always stays selectable, even when it is not in the list (or the search hides it).
    if (landingCourseId && !list.some((c) => c.id === landingCourseId)) {
      const known = courseList.find((c) => c.id === landingCourseId);
      list = [known || { id: landingCourseId, label: landingCourseId }, ...list];
    }
    return list;
  }, [courseList, courseSearch, landingCourseId]);
  const noCourseMatch = showCourseSearch && courseSearch.trim() && courseOptions.length <= (landingCourseId ? 1 : 0);

  // ----- skill chips -----
  const skillItems = useMemo(() => {
    const items = (Array.isArray(skills) ? skills : []).filter((s) => s && typeof s.code === "string");
    const seen = new Set(items.map((s) => s.code));
    const extra = selected.filter((c) => !seen.has(c)).map((c) => ({ code: c, name: c }));
    return [...items, ...extra];
  }, [skills, selected]);

  const toggleSkill = (code) => {
    setSelected((current) => {
      if (current.includes(code)) return current.filter((c) => c !== code);
      if (current.length >= SKILLS_MAX) return current;
      return [...current, code];
    });
    setFieldErrors((e) => ({ ...e, skills: undefined }));
  };

  const validate = () => {
    const errors = {};
    const n = name.trim();
    if (!n) errors.name = "Enter a name";
    else if (n.length > NAME_MAX) errors.name = `The name is too long (max ${NAME_MAX} characters)`;

    if (!landingCourseId.trim()) errors.landingCourseId = "Choose a landing course";
    else if (landingCourseId.trim().length > LANDING_MAX) errors.landingCourseId = `The course id is too long (max ${LANDING_MAX} characters)`;

    if (courseId.trim().length > COURSE_ID_MAX) errors.courseId = `The course id is too long (max ${COURSE_ID_MAX} characters)`;

    const days = parseWhole(durationDays);
    if (!durationDays.trim()) errors.durationDays = "Enter the duration in days";
    else if (days === null || days < DURATION_MIN || days > DURATION_MAX) {
      errors.durationDays = `Duration must be a whole number from ${DURATION_MIN} to ${DURATION_MAX}`;
    }

    if (capacity.trim()) {
      const cap = parseWhole(capacity);
      if (cap === null || cap < CAPACITY_MIN || cap > CAPACITY_MAX) {
        errors.capacity = `Capacity must be a whole number from ${CAPACITY_MIN} to ${CAPACITY_MAX}, or empty`;
      }
    }

    if (!MODES.includes(mode)) errors.mode = "Choose a mode";

    if (description.trim().length > DESCRIPTION_MAX) {
      errors.description = `The description is too long (max ${DESCRIPTION_MAX} characters)`;
    }
    if (selected.length > SKILLS_MAX) errors.skills = `Choose at most ${SKILLS_MAX} skills`;
    return errors;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const errors = validate();
    setFieldErrors(errors);
    setMessage("");
    if (Object.keys(errors).length > 0) return;

    const n = name.trim();
    const landing = landingCourseId.trim();
    const course = courseId.trim();
    const days = Number(durationDays.trim());
    const cap = capacity.trim() ? Number(capacity.trim()) : null;
    const desc = description.trim();

    let body;
    if (editing) {
      // Only the fields that changed are sent (PUT changes only what it receives).
      body = {};
      if (n !== initial.name.trim()) body.name = n;
      if (landing !== initial.landingCourseId.trim()) body.landingCourseId = landing;
      if (course !== initial.courseId.trim()) body.courseId = course || null;
      if (durationDays.trim() !== initial.durationDays.trim()) body.durationDays = days;
      if (capacity.trim() !== initial.capacity.trim()) body.capacity = cap;
      if (mode !== initial.mode) body.mode = mode;
      if (desc !== initial.description.trim()) body.description = desc || null;
      if (!sameSkills(selected, initial.requiredSkills)) body.requiredSkills = selected;
      if (Object.keys(body).length === 0) {
        onClose(); // nothing changed, nothing to send
        return;
      }
    } else {
      body = { name: n, landingCourseId: landing, durationDays: days, mode };
      if (course) body.courseId = course;
      if (cap !== null) body.capacity = cap;
      if (desc) body.description = desc;
      if (selected.length > 0) body.requiredSkills = selected;
    }

    sendingRef.current = true;
    setSending(true);
    try {
      const saved = editing ? await updateTemplate(template.id, body) : await createTemplate(body);
      if (!mountedRef.current) return;
      onDone(saved, editing);
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const ids = {
    name: `${uid}-name`,
    landing: `${uid}-landing`,
    landingSearch: `${uid}-landing-search`,
    courseId: `${uid}-course`,
    days: `${uid}-days`,
    capacity: `${uid}-capacity`,
    mode: `${uid}-mode`,
    description: `${uid}-description`,
    skills: `${uid}-skills`,
  };

  const err = (key) => fieldErrors[key];
  const describedBy = (errKey, idKey) => (err(errKey) ? `${ids[idKey]}-err` : undefined);

  const footer = (
    <>
      <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
        Cancel
      </button>
      <button type="submit" className={shared.btnPrimary} disabled={sending}>
        {sending ? "Saving…" : editing ? "Save changes" : "Create template"}
      </button>
    </>
  );

  return (
    <DialogShell
      title={editing ? "Edit template" : "New template"}
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={footer}
      wide
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          <span>{message}</span>
        </div>
      ) : null}

      <div className={styles.formStack}>
        <div className={shared.field}>
          <label htmlFor={ids.name} className={shared.label}>
            Name <span className={shared.req}>*</span>
          </label>
          <input
            id={ids.name}
            type="text"
            className={`${shared.input} ${err("name") ? shared.inputError : ""}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX + 50}
            disabled={sending}
            aria-invalid={err("name") ? "true" : undefined}
            aria-describedby={describedBy("name", "name")}
          />
          {err("name") ? (
            <p id={`${ids.name}-err`} className={shared.fieldError}>
              {err("name")}
            </p>
          ) : null}
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.landing} className={shared.label}>
            Landing course <span className={shared.req}>*</span>
          </label>
          {showCourseSearch ? (
            <input
              id={ids.landingSearch}
              type="search"
              className={shared.input}
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
              placeholder="Search courses"
              aria-label="Search landing courses"
              autoComplete="off"
              disabled={sending}
            />
          ) : null}
          <select
            id={ids.landing}
            className={`${shared.select} ${err("landingCourseId") ? shared.inputError : ""}`}
            value={landingCourseId}
            onChange={(e) => setLandingCourseId(e.target.value)}
            disabled={sending || (coursesState === "loading" && courseList.length === 0)}
            aria-invalid={err("landingCourseId") ? "true" : undefined}
            aria-describedby={describedBy("landingCourseId", "landing")}
          >
            <option value="">{coursesState === "loading" && courseList.length === 0 ? "Loading courses…" : "Choose a course"}</option>
            {courseOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          {noCourseMatch ? <p className={styles.hint}>No course matches your search.</p> : null}
          {coursesState === "failed" ? (
            <p className={styles.hint}>
              The courses could not be loaded.{" "}
              <button type="button" className={styles.linkBtn} onClick={onRetryCourses}>
                Retry
              </button>
            </p>
          ) : null}
          {err("landingCourseId") ? (
            <p id={`${ids.landing}-err`} className={shared.fieldError}>
              {err("landingCourseId")}
            </p>
          ) : null}
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.courseId} className={shared.label}>
            Course id <span className={styles.optional}>(optional)</span>
          </label>
          <input
            id={ids.courseId}
            type="text"
            className={`${shared.input} ${err("courseId") ? shared.inputError : ""}`}
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            maxLength={COURSE_ID_MAX + 50}
            disabled={sending}
            aria-invalid={err("courseId") ? "true" : undefined}
            aria-describedby={describedBy("courseId", "courseId")}
          />
          {err("courseId") ? (
            <p id={`${ids.courseId}-err`} className={shared.fieldError}>
              {err("courseId")}
            </p>
          ) : (
            <p className={styles.hint}>Set later by the content team</p>
          )}
        </div>

        <div className={styles.twoCols}>
          <div className={shared.field}>
            <label htmlFor={ids.days} className={shared.label}>
              Duration (days) <span className={shared.req}>*</span>
            </label>
            <input
              id={ids.days}
              type="number"
              inputMode="numeric"
              min={DURATION_MIN}
              max={DURATION_MAX}
              step="1"
              className={`${shared.input} ${err("durationDays") ? shared.inputError : ""}`}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              disabled={sending}
              aria-invalid={err("durationDays") ? "true" : undefined}
              aria-describedby={describedBy("durationDays", "days")}
            />
            {err("durationDays") ? (
              <p id={`${ids.days}-err`} className={shared.fieldError}>
                {err("durationDays")}
              </p>
            ) : null}
          </div>

          <div className={shared.field}>
            <label htmlFor={ids.capacity} className={shared.label}>
              Capacity <span className={styles.optional}>(optional)</span>
            </label>
            <input
              id={ids.capacity}
              type="number"
              inputMode="numeric"
              min={CAPACITY_MIN}
              max={CAPACITY_MAX}
              step="1"
              className={`${shared.input} ${err("capacity") ? shared.inputError : ""}`}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              disabled={sending}
              aria-invalid={err("capacity") ? "true" : undefined}
              aria-describedby={describedBy("capacity", "capacity")}
            />
            {err("capacity") ? (
              <p id={`${ids.capacity}-err`} className={shared.fieldError}>
                {err("capacity")}
              </p>
            ) : null}
          </div>
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.mode} className={shared.label}>
            Mode <span className={shared.req}>*</span>
          </label>
          <select
            id={ids.mode}
            className={`${shared.select} ${err("mode") ? shared.inputError : ""}`}
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            disabled={sending}
            aria-invalid={err("mode") ? "true" : undefined}
            aria-describedby={describedBy("mode", "mode")}
          >
            <option value="">Choose a mode</option>
            {MODES.map((m) => (
              <option key={m} value={m}>
                {modeLabel(m)}
              </option>
            ))}
          </select>
          {err("mode") ? (
            <p id={`${ids.mode}-err`} className={shared.fieldError}>
              {err("mode")}
            </p>
          ) : null}
        </div>

        <div className={shared.field}>
          <label htmlFor={ids.description} className={shared.label}>
            Description <span className={styles.optional}>(optional)</span>
          </label>
          <textarea
            id={ids.description}
            className={`${shared.input} ${shared.textarea} ${err("description") ? shared.inputError : ""}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            disabled={sending}
            aria-invalid={err("description") ? "true" : undefined}
            aria-describedby={describedBy("description", "description")}
          />
          <p className={styles.hint}>
            {description.length} / {DESCRIPTION_MAX}
          </p>
          {err("description") ? (
            <p id={`${ids.description}-err`} className={shared.fieldError}>
              {err("description")}
            </p>
          ) : null}
        </div>

        <div className={shared.field} role="group" aria-labelledby={`${ids.skills}-label`}>
          <span id={`${ids.skills}-label`} className={shared.label}>
            Required skills <span className={styles.optional}>(optional, up to {SKILLS_MAX})</span>
          </span>
          {skillsState === "loading" && skillItems.length === 0 ? (
            <p className={styles.hint}>Loading skills…</p>
          ) : skillItems.length === 0 ? (
            <p className={styles.hint}>
              {skillsState === "failed" ? "The skills could not be loaded. " : "No skills are available. "}
              {skillsState === "failed" ? (
                <button type="button" className={styles.linkBtn} onClick={onRetrySkills}>
                  Retry
                </button>
              ) : null}
            </p>
          ) : (
            <ul className={styles.pickList}>
              {skillItems.map((s) => {
                const on = selected.includes(s.code);
                const full = !on && selected.length >= SKILLS_MAX;
                return (
                  <li key={s.code}>
                    <button
                      type="button"
                      className={`${styles.pick} ${on ? styles.pickOn : ""}`}
                      aria-pressed={on}
                      disabled={sending || full}
                      onClick={() => toggleSkill(s.code)}
                    >
                      {s.name || s.code}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className={styles.hint}>
            {selected.length} of {SKILLS_MAX} selected
            {skillsState === "failed" && skillItems.length > 0 ? (
              <>
                {" · The skill list could not be loaded. "}
                <button type="button" className={styles.linkBtn} onClick={onRetrySkills}>
                  Retry
                </button>
              </>
            ) : null}
          </p>
          {err("skills") ? (
            <p className={shared.fieldError} role="alert">
              {err("skills")}
            </p>
          ) : null}
        </div>
      </div>
    </DialogShell>
  );
}
