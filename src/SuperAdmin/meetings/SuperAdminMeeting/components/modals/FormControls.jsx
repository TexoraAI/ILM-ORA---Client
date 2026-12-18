"use client";

import React, { useState } from "react";
import { X as XIcon } from "lucide-react";

/* -----------------------------------------------------------------------
 * Small, reusable building blocks shared by every Workspace modal form
 * (EventForm, ScheduleForm, EmailComposer, ContactForm, MeetingSetup).
 * Kept in one file so every form field looks and behaves identically.
 * ----------------------------------------------------------------------- */

export function Field({ label, required, hint, children, id, error, count, max }) {
  return (
    <div className="wm-field">
      {label && (
        <label className="wm-label" htmlFor={id}>
          {label} {required && <span className="wm-required">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="wm-field-error" role="alert">
          {error}
        </p>
      )}
      {(hint || max != null) && (
        <p className="wm-hint wm-hint-row">
          <span>{hint}</span>
          {max != null && (
            <span className={`wm-counter${count >= max ? " is-max" : ""}`}>
              {count}/{max}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

export function Row({ children, cols = 2 }) {
  return (
    <div className="wm-row" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {children}
    </div>
  );
}

export function Section({ title, children }) {
  return (
    <div className="wm-section">
      {title && <div className="wm-section-title">{title}</div>}
      {children}
    </div>
  );
}

let tagInputSeq = 0;

export const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;

/* validateEmail: reject malformed addresses (inline message, text stays so it can
 * be fixed). maxItems: cap how many can be added. maxLength: cap one entry. */
export function TagInput({
  value,
  onChange,
  placeholder,
  suggestions = [],
  validateEmail = false,
  maxItems,
  maxLength = 254,
}) {
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const [listId] = useState(() => `wm-taginput-list-${++tagInputSeq}`);

  const commit = () => {
    const raw = draft.trim().replace(/,$/, "");
    if (!raw) {
      setDraft("");
      return;
    }
    if (!validateEmail) {
      if (!value.includes(raw)) onChange([...value, raw]);
      setDraft("");
      return;
    }
    const parts = raw.split(/[,;\s]+/).filter(Boolean);
    const next = [...value];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      let problem = "";
      if (!EMAIL_RE.test(p) || p.length > 254) problem = `"${p.length > 40 ? p.slice(0, 40) + "…" : p}" is not a valid email address.`;
      else if (next.some((x) => x.toLowerCase() === p.toLowerCase())) problem = `${p} is already added.`;
      else if (maxItems && next.length >= maxItems) problem = `You can add up to ${maxItems} email addresses.`;
      if (problem) {
        if (next.length !== value.length) onChange(next);
        setDraft(parts.slice(i).join(", "));
        setErr(problem);
        return;
      }
      next.push(p);
    }
    onChange(next);
    setDraft("");
    setErr("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit();
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <>
      <div className={`wm-taginput${err ? " is-invalid" : ""}`}>
        {value.map((v) => (
          <span className="wm-tag" key={v}>
            <span className="wm-tag-text" title={v}>
              {v}
            </span>
            <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`}>
              <XIcon size={11} />
            </button>
          </span>
        ))}
        <input
          list={suggestions.length > 0 ? listId : undefined}
          value={draft}
          maxLength={maxLength}
          placeholder={value.length ? "" : placeholder}
          onChange={(e) => {
            setDraft(e.target.value);
            if (err) setErr("");
          }}
          onKeyDown={handleKeyDown}
          onBlur={commit}
        />
        {suggestions.length > 0 && (
          <datalist id={listId}>
            {suggestions.map((s) => (
              <option value={s} key={s} />
            ))}
          </datalist>
        )}
      </div>
      {err && (
        <p className="wm-field-error" role="alert">
          {err}
        </p>
      )}
    </>
  );
}

export function Switch({ checked, onChange, label, hint }) {
  return (
    <div className="wm-switch-row">
      <div>
        <div className="wm-switch-label">{label}</div>
        {hint && <div className="wm-switch-hint">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`wm-switch ${checked ? "is-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span className="wm-switch-knob" />
      </button>
    </div>
  );
}

export function SegmentedToggle({ options, value, onChange }) {
  return (
    <div className="wm-segmented">
      {options.map((opt) => (
        <button
          type="button"
          key={opt}
          className={`wm-segment ${value === opt ? "is-active" : ""}`}
          onClick={() => onChange(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function CheckOption({ checked, onChange, label, hint }) {
  return (
    <label className="wm-check-option">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="wm-check-label">{label}</span>
        {hint && <span className="wm-check-hint">{hint}</span>}
      </span>
    </label>
  );
}
