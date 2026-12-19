"use client";

import React, { useEffect, useState } from "react";
import WorkspaceModal from "./WorkspaceModal";
import { Field } from "./FormControls";
import { getMyEvents } from "../../../../../services/eventService";
import { getMySchedules } from "../../../../../services/scheduleService";

const OFFSETS = [
  { value: "5", label: "5 minutes before", mins: 5 },
  { value: "10", label: "10 minutes before", mins: 10 },
  { value: "30", label: "30 minutes before", mins: 30 },
  { value: "60", label: "1 hour before", mins: 60 },
  { value: "1440", label: "1 day before", mins: 1440 },
];

const p2 = (n) => String(n).padStart(2, "0");
// Local ISO "yyyy-MM-ddTHH:mm:ss" = start of the linked item minus the offset.
function computeReminderTime(item, mins) {
  const date = item?.date || item?.startDate || String(item?.startDateTime || "").slice(0, 10);
  const time =
    item?.startTime || (item?.startDateTime ? String(item.startDateTime).slice(11, 16) : "09:00");
  if (!date) return null;
  const d = new Date(`${date}T${String(time).slice(0, 5)}:00`);
  if (isNaN(d.getTime())) return null;
  d.setMinutes(d.getMinutes() - mins);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:00`;
}

/* Create a reminder linked to one of the user's events or schedules. */
export default function ReminderForm({ onClose, onSubmit }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [linked, setLinked] = useState("");
  const [offset, setOffset] = useState(OFFSETS[1].value);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    const unwrap = (p) =>
      Promise.resolve(p)
        .then((r) => (Array.isArray(r?.data) ? r.data : r?.data?.content || []))
        .catch(() => []);
    Promise.all([unwrap(getMyEvents()), unwrap(getMySchedules())]).then(([ev, sc]) => {
      if (!alive) return;
      setOptions([
        ...ev.map((e) => ({ key: `event:${e.id}`, kind: "event", id: e.id, label: `Event · ${e.title}`, raw: e })),
        ...sc.map((s) => ({ key: `schedule:${s.id}`, kind: "schedule", id: s.id, label: `Schedule · ${s.title}`, raw: s })),
      ]);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleSave = () => {
    if (!linked) {
      setError("Select an event or schedule to link this reminder to.");
      return;
    }
    const opt = options.find((o) => o.key === linked);
    const mins = OFFSETS.find((o) => o.value === offset)?.mins || 10;
    const reminderTime = computeReminderTime(opt.raw, mins);
    if (!reminderTime) {
      setError("This item has no start date, so a reminder can't be set.");
      return;
    }
    setSaving(true);
    Promise.resolve(
      onSubmit({
        eventId: opt.kind === "event" ? opt.id : null,
        scheduleId: opt.kind === "schedule" ? opt.id : null,
        reminderTime,
      }),
    ).finally(() => setSaving(false));
  };

  return (
    <WorkspaceModal
      title="Add Reminder"
      subtitle="Get notified before an event or schedule starts."
      onClose={onClose}
      width={480}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleSave} disabled={saving || loading}>
            {saving ? "Saving..." : "Save Reminder"}
          </button>
        </>
      }
    >
      <Field label="Linked to" required error={error}>
        <select
          className="wm-input"
          value={linked}
          onChange={(e) => {
            setLinked(e.target.value);
            setError("");
          }}
        >
          <option value="">{loading ? "Loading..." : options.length ? "Select event or schedule" : "No events or schedules found"}</option>
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Remind me" required>
        <select className="wm-input" value={offset} onChange={(e) => setOffset(e.target.value)}>
          {OFFSETS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
    </WorkspaceModal>
  );
}
