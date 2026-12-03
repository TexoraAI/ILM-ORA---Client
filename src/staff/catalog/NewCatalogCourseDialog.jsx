"use client";

// Dialog: new catalog course (title required, description, category). POST /courses/catalog.
import { useState } from "react";
import { createCatalogCourse, errorText } from "./catalogApi";
import m from "@/staff/manager/manager.module.css";
import c from "./catalog.module.css";

export default function NewCatalogCourseDialog({ onClose, onCreated }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const created = await createCatalogCourse({
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
      });
      onCreated(created);
    } catch (err) {
      setError(errorText(err));
      setSaving(false);
    }
  };

  return (
    <div className={c.backdrop} role="dialog" aria-modal="true" aria-label="New catalog course">
      <form className={c.dialog} onSubmit={submit} noValidate>
        <h2 className={c.dialogTitle}>New catalog course</h2>
        <div className={c.field}>
          <label className={c.label} htmlFor="cc-title">Title *</label>
          <input id="cc-title" className={c.input} value={title} maxLength={200} autoFocus onChange={(e) => setTitle(e.target.value)} />
          {touched && !title.trim() ? <span className={c.fieldError}>Title is required.</span> : null}
        </div>
        <div className={c.field}>
          <label className={c.label} htmlFor="cc-desc">Description</label>
          <textarea id="cc-desc" className={c.textarea} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className={c.field}>
          <label className={c.label} htmlFor="cc-cat">Category</label>
          <input id="cc-cat" className={c.input} value={category} maxLength={100} onChange={(e) => setCategory(e.target.value)} />
        </div>
        {error ? (
          <div className={m.errorBox} role="alert">
            <p className={m.errorText}>{error}</p>
          </div>
        ) : null}
        <div className={c.dialogActions}>
          <button type="button" className={m.btnGhost} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className={m.btnPrimary} disabled={saving}>{saving ? "Creating…" : "Create"}</button>
        </div>
      </form>
    </div>
  );
}
