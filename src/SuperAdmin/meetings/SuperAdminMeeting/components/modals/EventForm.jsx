"use client";

import React, { useState } from "react";
import WorkspaceModal from "./WorkspaceModal";
import { Field, Row, TagInput, SegmentedToggle } from "./FormControls";
import { contacts } from "../../data/mockData";

const REMINDER_OPTIONS = [
  "No reminder",
  "5 minutes before",
  "10 minutes before",
  "30 minutes before",
  "1 hour before",
  "1 day before",
];
const PURPOSE_OPTIONS = [
  "Live Class / Lecture",
  "Workshop",
  "Doubt Clearing / Q&A",
  "Exam / Assessment",
  "Orientation",
  "Webinar",
  "Review / Feedback Session",
  "Custom...",
];
const REPEAT_OPTIONS = [
  "Does not repeat",
  "Daily",
  "Weekly",
  "Monthly",
  "Custom...",
];
const AVAILABILITY_OPTIONS = ["Busy", "Free", "Tentative", "Out of office"];
const contactEmails = contacts.map((c) => c.email);

// Max lengths (also enforced with maxLength on each input)
const LIMITS = {
  title: 100,
  customPurpose: 60,
  description: 1000,
  location: 150,
  attendees: 50,
};

const pad2 = (n) => String(n).padStart(2, "0");
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const nowTimeStr = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const hm = (t) => (t || "").slice(0, 5);

export default function EventForm({ onClose, onSubmit, eventToEdit }) {
  const isEdit = Boolean(eventToEdit);

  const [title, setTitle] = useState(eventToEdit?.title || "");
  const [required, setRequired] = useState(
    eventToEdit?.attendees
      ?.filter((a) => a.type === "REQUIRED")
      .map((a) => a.attendeeEmail) || [],
  );
  const [optional, setOptional] = useState(
    eventToEdit?.attendees
      ?.filter((a) => a.type === "OPTIONAL")
      .map((a) => a.attendeeEmail) || [],
  );
  const [date, setDate] = useState(eventToEdit?.date || "");
  const [startTime, setStartTime] = useState(eventToEdit?.startTime || "");
  const [endTime, setEndTime] = useState(eventToEdit?.endTime || "");
  const [purpose, setPurpose] = useState(
    eventToEdit?.purpose || PURPOSE_OPTIONS[0],
  );
  const [customPurpose, setCustomPurpose] = useState("");
  const [location, setLocation] = useState(eventToEdit?.location || "");
  const [mode, setMode] = useState(
    eventToEdit?.mode === "IN_PERSON" ? "In-person" : "Online",
  );
  const [meetingLink, setMeetingLink] = useState(eventToEdit?.meetingUrl || "");
  const [description, setDescription] = useState(
    eventToEdit?.description || "",
  );
  const [reminder, setReminder] = useState(
    eventToEdit?.reminder || REMINDER_OPTIONS[2],
  );
  const [repeat, setRepeat] = useState(
    eventToEdit?.repeat || REPEAT_OPTIONS[0],
  );
  const [availability, setAvailability] = useState(
    eventToEdit?.availability || AVAILABILITY_OPTIONS[0],
  );
  const [errors, setErrors] = useState({});

  // Clear one field's saved error as soon as the user edits it
  const clearErr = (k) =>
    setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));

  // Past dates are not selectable; when editing an event that is already in the
  // past its own date stays allowed.
  const today = todayStr();
  const originalDate = isEdit ? eventToEdit?.date : "";
  const minDate = originalDate && originalDate < today ? originalDate : today;

  const timeChanged =
    !isEdit ||
    date !== originalDate ||
    hm(startTime) !== hm(eventToEdit?.startTime);

  // Live (as-you-type) checks
  const live = {};
  if (date && date < minDate) live.date = "Date can't be in the past.";
  if (
    !live.date &&
    date === today &&
    startTime &&
    timeChanged &&
    startTime < nowTimeStr()
  )
    live.startTime = "Start time has already passed.";
  if (startTime && endTime && endTime <= startTime)
    live.endTime = "End time must be after the start time.";

  const err = (k) => live[k] || errors[k];

  const FIELD_IDS = {
    title: "ev-title",
    customPurpose: "ev-custom-purpose",
    date: "ev-date",
    startTime: "ev-start",
    endTime: "ev-end",
    location: "ev-location",
  };

  const handleSave = () => {
    const e = {};
    if (!title.trim()) e.title = "Event title is required.";
    if (purpose === "Custom..." && !customPurpose.trim())
      e.customPurpose = "Enter a custom purpose for this event.";
    if (!date) e.date = "Pick a date.";
    if (!startTime) e.startTime = "Pick a start time.";
    if (!endTime) e.endTime = "Pick an end time.";
    if (mode === "In-person" && location.length > LIMITS.location)
      e.location = `Location can be at most ${LIMITS.location} characters.`;
    const dup = optional.find((o) =>
      required.some((r) => r.toLowerCase() === o.toLowerCase()),
    );
    if (dup) e.optional = `${dup} is already a required attendee.`;
    setErrors(e);
    const all = { ...e, ...live };
    const firstKey = Object.keys(FIELD_IDS).find((k) => all[k]);
    if (Object.keys(all).some((k) => all[k])) {
      if (firstKey) document.getElementById(FIELD_IDS[firstKey])?.focus();
      return;
    }
    onSubmit({
      title: title.trim(),
      purpose: purpose === "Custom..." ? customPurpose.trim() : purpose,
      required,
      optional,
      date,
      startTime,
      endTime,
      location,
      mode,
      meetingLink,
      description,
      reminder,
      repeat,
      availability,
    });
  };

  return (
    <WorkspaceModal
      title={isEdit ? "Edit Event" : "Create Event"}
      subtitle="Schedule a live session, workshop or review for your students."
      onClose={onClose}
      width={520}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleSave}>
            {isEdit ? "Update Event" : "Save Event"}
          </button>
        </>
      }
    >
      <Field
        label="Event Title"
        required
        id="ev-title"
        error={err("title")}
        count={title.length}
        max={LIMITS.title}
      >
        <input
          id="ev-title"
          className={`wm-input${err("title") ? " is-invalid" : ""}`}
          placeholder="e.g. Learning React - Live Session"
          maxLength={LIMITS.title}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            clearErr("title");
          }}
        />
      </Field>
      <Field label="Purpose" id="ev-purpose">
        <select
          id="ev-purpose"
          className="wm-input"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
        >
          {PURPOSE_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </Field>

      {purpose === "Custom..." && (
        <Field
          label="Custom Purpose"
          required
          id="ev-custom-purpose"
          error={err("customPurpose")}
          count={customPurpose.length}
          max={LIMITS.customPurpose}
        >
          <input
            id="ev-custom-purpose"
            className={`wm-input${err("customPurpose") ? " is-invalid" : ""}`}
            placeholder="Describe why you're creating this event"
            maxLength={LIMITS.customPurpose}
            value={customPurpose}
            onChange={(e) => {
              setCustomPurpose(e.target.value);
              clearErr("customPurpose");
            }}
          />
        </Field>
      )}

      <Field
        label="Required Attendees"
        hint="Press Enter or comma to add an email."
        count={required.length}
        max={LIMITS.attendees}
      >
        <TagInput
          value={required}
          onChange={setRequired}
          placeholder="Add required attendee email"
          suggestions={contactEmails}
          validateEmail
          maxItems={LIMITS.attendees}
        />
      </Field>

      <Field
        label="Optional Attendees"
        hint="Press Enter or comma to add an email."
        error={errors.optional}
        count={optional.length}
        max={LIMITS.attendees}
      >
        <TagInput
          value={optional}
          onChange={(v) => {
            setOptional(v);
            clearErr("optional");
          }}
          placeholder="Add optional attendee email"
          suggestions={contactEmails}
          validateEmail
          maxItems={LIMITS.attendees}
        />
      </Field>

      <Row cols={3}>
        <Field label="Date" required id="ev-date" error={err("date")}>
          <input
            id="ev-date"
            type="date"
            className={`wm-input${err("date") ? " is-invalid" : ""}`}
            min={minDate}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              clearErr("date");
            }}
          />
        </Field>
        <Field label="Start Time" required id="ev-start" error={err("startTime")}>
          <input
            id="ev-start"
            type="time"
            className={`wm-input${err("startTime") ? " is-invalid" : ""}`}
            value={startTime}
            onChange={(e) => {
              setStartTime(e.target.value);
              clearErr("startTime");
            }}
          />
        </Field>
        <Field label="End Time" required id="ev-end" error={err("endTime")}>
          <input
            id="ev-end"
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

      <Field label="Online / In-person">
        <SegmentedToggle
          options={["Online", "In-person"]}
          value={mode}
          onChange={setMode}
        />
      </Field>

      {mode === "Online" ? (
        <Field label="Meeting Link" id="ev-link">
          <input
            id="ev-link"
            className="wm-input"
            value={
              eventToEdit?.meetingUrl ||
              "Will be generated automatically when you save"
            }
            disabled
            readOnly
          />
        </Field>
      ) : (
        <Field
          label="Location"
          id="ev-location"
          error={err("location")}
          count={location.length}
          max={LIMITS.location}
        >
          <input
            id="ev-location"
            className={`wm-input${err("location") ? " is-invalid" : ""}`}
            placeholder="e.g. ILM ORA Campus, Room 204"
            maxLength={LIMITS.location}
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              clearErr("location");
            }}
          />
        </Field>
      )}

      <Field
        label="Description"
        id="ev-desc"
        count={description.length}
        max={LIMITS.description}
      >
        <textarea
          id="ev-desc"
          className="wm-textarea"
          rows={4}
          placeholder="What will this event cover?"
          maxLength={LIMITS.description}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>

      <Row cols={3}>
        <Field label="Reminder" id="ev-reminder">
          <select
            id="ev-reminder"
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
        <Field label="Repeat / Series" id="ev-repeat">
          <select
            id="ev-repeat"
            className="wm-input"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
          >
            {REPEAT_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Availability" id="ev-availability">
          <select
            id="ev-availability"
            className="wm-input"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
          >
            {AVAILABILITY_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
      </Row>

      {Object.values(errors).some(Boolean) && (
        <p className="wm-error">Please fix the highlighted fields.</p>
      )}
    </WorkspaceModal>
  );
}
