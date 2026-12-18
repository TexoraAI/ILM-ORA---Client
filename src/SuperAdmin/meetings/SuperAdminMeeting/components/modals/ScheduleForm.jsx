"use client";

import React, { useState } from "react";
import WorkspaceModal from "./WorkspaceModal";
import { Field, Row } from "./FormControls";

const TYPE_OPTIONS = ["Session", "Class", "Meeting", "Task", "Personal"];
const REMINDER_OPTIONS = [
  "No reminder",
  "5 minutes before",
  "10 minutes before",
  "30 minutes before",
  "1 hour before",
  "1 day before",
];
const REMINDER_MAP = {
  "No reminder": "NO_REMINDER",
  "5 minutes before": "5MIN",
  "10 minutes before": "10MIN",
  "30 minutes before": "30MIN",
  "1 hour before": "1HOUR",
  "1 day before": "1DAY",
};

// Max lengths (also enforced with maxLength on each input)
const LIMITS = { title: 100, location: 150, description: 1000 };

const pad2 = (n) => String(n).padStart(2, "0");
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const nowTimeStr = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export default function ScheduleForm({ onClose, onSubmit }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [type, setType] = useState(TYPE_OPTIONS[0]);
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [reminder, setReminder] = useState(REMINDER_OPTIONS[2]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const clearErr = (k) => setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));

  // Live checks: no past date, end time must be after start time
  const today = todayStr();
  const live = {};
  if (date && date < today) live.date = "Date can't be in the past.";
  if (!live.date && date === today && startTime && startTime < nowTimeStr())
    live.startTime = "Start time has already passed.";
  if (startTime && endTime && endTime <= startTime)
    live.endTime = "End time must be after the start time.";
  const err = (k) => live[k] || errors[k];

  const FIELD_IDS = {
    title: "sc-title",
    date: "sc-date",
    startTime: "sc-start",
    endTime: "sc-end",
  };

  const handleSave = () => {
    if (saving) return;
    const e = {};
    if (!title.trim()) e.title = "Give this schedule item a title before saving.";
    if (!date) e.date = "Pick a date.";
    if (!startTime) e.startTime = "Pick a start time.";
    if (!endTime) e.endTime = "Pick an end time.";
    setErrors(e);
    const all = { ...e, ...live };
    const firstKey = Object.keys(FIELD_IDS).find((k) => all[k]);
    if (firstKey) {
      document.getElementById(FIELD_IDS[firstKey])?.focus();
      return;
    }
    setSaving(true);
    // onSubmit returns the request promise; the drawer closes itself on success,
    // and on failure the form stays open so the button is re-enabled here
    Promise.resolve(
      onSubmit({
        title: title.trim(),
        date,
        startTime,
        endTime,
        type,
        location: location.trim(),
        description: description.trim(),
        reminder: REMINDER_MAP[reminder],
      }),
    ).finally(() => setSaving(false));
  };

  return (
    <WorkspaceModal
      title="Add Schedule"
      subtitle="Add a personal schedule item to your calendar."
      onClose={onClose}
      width={600}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save Schedule"}
          </button>
        </>
      }
    >
      <Field
        label="Schedule Title"
        required
        id="sc-title"
        error={err("title")}
        count={title.length}
        max={LIMITS.title}
      >
        <input
          id="sc-title"
          className={`wm-input${err("title") ? " is-invalid" : ""}`}
          placeholder="e.g. Prep for DSA workshop"
          maxLength={LIMITS.title}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            clearErr("title");
          }}
        />
      </Field>

      <Row cols={2}>
        <Field label="Date" required id="sc-date" error={err("date")}>
          <input
            id="sc-date"
            type="date"
            className={`wm-input${err("date") ? " is-invalid" : ""}`}
            min={today}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              clearErr("date");
            }}
          />
        </Field>
        <Field label="Type" id="sc-type">
          <select
            id="sc-type"
            className="wm-input"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {TYPE_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
      </Row>

      <Row cols={2}>
        <Field label="Start Time" required id="sc-start" error={err("startTime")}>
          <input
            id="sc-start"
            type="time"
            className={`wm-input${err("startTime") ? " is-invalid" : ""}`}
            value={startTime}
            onChange={(e) => {
              setStartTime(e.target.value);
              clearErr("startTime");
            }}
          />
        </Field>
        <Field label="End Time" required id="sc-end" error={err("endTime")}>
          <input
            id="sc-end"
            type="time"
            className={`wm-input${err("endTime") ? " is-invalid" : ""}`}
            value={endTime}
            onChange={(e) => {
              setEndTime(e.target.value);
              clearErr("endTime");
            }}
          />
        </Field>
      </Row>

      <Field
        label="Location"
        id="sc-location"
        count={location.length}
        max={LIMITS.location}
      >
        <input
          id="sc-location"
          className="wm-input"
          placeholder="e.g. Online, or Room 12"
          maxLength={LIMITS.location}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </Field>

      <Field
        label="Description"
        id="sc-desc"
        count={description.length}
        max={LIMITS.description}
      >
        <textarea
          id="sc-desc"
          className="wm-textarea"
          rows={3}
          placeholder="Add any notes for this schedule item..."
          maxLength={LIMITS.description}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>

      <Field label="Reminder" id="sc-reminder">
        <select
          id="sc-reminder"
          className="wm-input"
          value={reminder}
          onChange={(e) => setReminder(e.target.value)}
        >
          {REMINDER_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </Field>

      {Object.values(errors).some(Boolean) && (
        <p className="wm-error">Please fix the highlighted fields.</p>
      )}
    </WorkspaceModal>
  );
}
