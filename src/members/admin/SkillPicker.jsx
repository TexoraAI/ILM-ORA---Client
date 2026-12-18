"use client";

// Multi-select skills dropdown. The search box only filters: nothing new can be typed in.
// With addFrom (the skill catalog), organization admins also get "Add new skill".
// options: [{ key, label, active }]. Only active ones are offered; a selected inactive
// one stays visible so that it can be removed. value: array of keys.
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { MAX_SKILLS } from "@/members/skillsApi";
import PickerAddSkill from "./PickerAddSkill";
import styles from "./members.module.css";

export default function SkillPicker({ id, options, value, onChange, disabled, limit = MAX_SKILLS, addFrom }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value; // the newest selection, for use after a slow "add"
  const full = value.length >= limit;
  const q = query.trim().toLowerCase();
  const shown = options.filter((o) => o.active && o.label.toLowerCase().includes(q));

  // Escape closes the list only, not the dialog around it (hence a native listener).
  // A click outside also closes it.
  useEffect(() => {
    const root = rootRef.current;
    if (!open || !root) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onDown = (e) => {
      if (!root.contains(e.target)) setOpen(false);
    };
    root.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      root.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  function toggle(key) {
    if (value.includes(key)) onChange(value.filter((k) => k !== key));
    else if (!full) onChange([...value, key]);
  }

  function selectNew(key) {
    const now = valueRef.current;
    if (!now.includes(key) && now.length < limit) onChange([...now, key]);
    setQuery("");
  }

  function nameOf(key) {
    const found = options.find((o) => o.key === key);
    if (!found) return `Unavailable skill (${key})`;
    return found.active ? found.label : `${found.label} (inactive)`;
  }

  return (
    <div ref={rootRef}>
      <button
        ref={toggleRef}
        id={id}
        type="button"
        className={`${styles.select} ${styles.selectFull} ${styles.pickerToggle}`}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        <span>
          Select skills ({value.length} of {limit})
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>

      {open && !disabled ? (
        <div id={`${id}-panel`} className={styles.pickerPanel}>
          <input
            type="search"
            className={styles.input}
            placeholder="Search skills"
            aria-label="Search skills"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault(); // do not submit the surrounding form
            }}
          />
          {full ? <p className={styles.help}>Limit reached. Remove a skill to choose another.</p> : null}
          <div className={styles.pickerList} role="group" aria-label="Skills">
            {shown.map((o) => {
              const checked = value.includes(o.key);
              return (
                <label key={o.key} className={`${styles.pickerOption} ${!checked && full ? styles.disabledRow : ""}`}>
                  <input type="checkbox" checked={checked} disabled={!checked && full} onChange={() => toggle(o.key)} />
                  <span>{o.label}</span>
                  {o.isGroup ? <span className={styles.pickerHint}>Skill group</span> : null}
                </label>
              );
            })}
            {shown.length === 0 ? <p className={styles.help}>{q ? "No skills match your search" : "No skills yet"}</p> : null}
          </div>
          {addFrom ? <PickerAddSkill id={id} catalog={addFrom} full={full} onCreated={selectNew} /> : null}
        </div>
      ) : null}

      {value.length > 0 ? (
        <div className={`${styles.chips} ${styles.pickerChosen}`}>
          {value.map((key) => (
            <button
              key={key}
              type="button"
              className={`${styles.chip} ${styles.pickerChip}`}
              disabled={disabled}
              aria-label={`Remove ${nameOf(key)}`}
              onClick={() => toggle(key)}
            >
              {nameOf(key)} ×
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
