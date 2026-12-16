"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import RuModal from "./RuModal";

/** Confirm dialog (delete etc.). Props: title, message, confirmLabel, danger, busy, onConfirm, onClose */
export function ConfirmModal({ title, message, confirmLabel = "Confirm", danger = true, busy = false, onConfirm, onClose }) {
  return (
    <RuModal
      title={title}
      onClose={onClose}
      width={440}
      closeDisabled={busy}
      footer={
        <>
          <button type="button" className="ru-btn ru-btn-ghost" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`ru-btn ${danger ? "ru-btn-danger" : "ru-btn-primary"}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? <Loader2 size={16} className="ru-spin" /> : null} {confirmLabel}
          </button>
        </>
      }
    >
      <p className="ru-dialog-text">{message}</p>
    </RuModal>
  );
}

/** Single text input dialog. Props: title, label, initial, max, min, placeholder, saveLabel, onSave(value) => Promise, onClose */
export function PromptModal({ title, label, initial = "", max = 120, min = 2, placeholder, saveLabel = "Save", onSave, onClose }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    const v = value.trim();
    if (!v) return setError(`${label} is required.`);
    if (v.length < min) return setError(`${label} must be at least ${min} characters.`);
    if (v.length > max) return setError(`${label} must be ${max} characters or fewer.`);
    setBusy(true);
    try {
      await onSave(v);
    } finally {
      setBusy(false);
    }
  }

  return (
    <RuModal
      title={title}
      onClose={onClose}
      width={480}
      closeDisabled={busy}
      footer={
        <>
          <button type="button" className="ru-btn ru-btn-ghost" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="ru-btn ru-btn-primary" disabled={busy} onClick={submit}>
            {busy ? <Loader2 size={16} className="ru-spin" /> : null} {saveLabel}
          </button>
        </>
      }
    >
      <label className="ru-field-label" htmlFor="ru-prompt" style={{ marginTop: 0 }}>
        {label} <span className="ru-req">*</span>
      </label>
      <input
        id="ru-prompt"
        className={`ru-input${error ? " invalid" : ""}`}
        autoFocus
        value={value}
        maxLength={max + 20}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          setError("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <div className="ru-field-meta">
        <span className="ru-field-error" style={{ marginTop: 0 }}>{error}</span>
        <span>{value.trim().length}/{max}</span>
      </div>
    </RuModal>
  );
}
