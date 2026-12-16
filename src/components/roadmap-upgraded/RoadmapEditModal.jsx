"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import RuModal from "./RuModal";
import roadmapService from "../../services/roadmapService";
import { DOMAINS, DURATION_UNITS } from "./constants";

const TITLE_MAX = 200;

/**
 * Edit a roadmap's title / domain / custom duration (PUT /{id}).
 * Props: roadmap, onSaved(updatedRoadmap), onClose, showToast
 */
export default function RoadmapEditModal({ roadmap, onSaved, onClose, showToast }) {
  const [title, setTitle] = useState(roadmap.targetRole || "");
  const [domain, setDomain] = useState(roadmap.domain || DOMAINS[0]);
  const [durValue, setDurValue] = useState(roadmap.durationValue != null ? String(roadmap.durationValue) : "");
  const [durUnit, setDurUnit] = useState(roadmap.durationUnit || "WEEKS");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function save() {
    const e = {};
    const t = title.trim();
    if (!t) e.title = "Title is required.";
    else if (t.length < 2) e.title = "Title must be at least 2 characters.";
    else if (t.length > TITLE_MAX) e.title = `Title must be ${TITLE_MAX} characters or fewer.`;
    if (durValue !== "") {
      const n = Number(durValue);
      const unit = DURATION_UNITS.find((u) => u.value === durUnit);
      if (!Number.isInteger(n) || n < 1) e.duration = "Duration must be a whole number of at least 1.";
      else if (n > unit.max) e.duration = `Maximum is ${unit.max} ${unit.label.toLowerCase()}.`;
    }
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      const body = { targetRole: t, domain };
      if (durValue !== "") {
        body.durationValue = Number(durValue);
        body.durationUnit = durUnit;
      }
      const updated = await roadmapService.updateRoadmap(roadmap.id, body);
      showToast?.("Roadmap updated");
      onSaved(updated || { ...roadmap, ...body });
    } catch (err) {
      showToast?.(err?.message || "Couldn't update this roadmap.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <RuModal
      title="Edit roadmap"
      onClose={onClose}
      width={520}
      closeDisabled={busy}
      footer={
        <>
          <button type="button" className="ru-btn ru-btn-ghost" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="button" className="ru-btn ru-btn-primary" disabled={busy} onClick={save}>
            {busy ? <Loader2 size={16} className="ru-spin" /> : null} Save changes
          </button>
        </>
      }
    >
      <label className="ru-field-label" htmlFor="rm-title" style={{ marginTop: 0 }}>Title <span className="ru-req">*</span></label>
      <input
        id="rm-title"
        className={`ru-input${errors.title ? " invalid" : ""}`}
        value={title}
        maxLength={TITLE_MAX + 20}
        onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: undefined })); }}
      />
      <div className="ru-field-meta">
        <span className="ru-field-error" style={{ marginTop: 0 }}>{errors.title || ""}</span>
        <span>{title.trim().length}/{TITLE_MAX}</span>
      </div>

      <label className="ru-field-label" htmlFor="rm-domain">Domain</label>
      <select id="rm-domain" className="ru-input ru-select" value={domain} onChange={(e) => setDomain(e.target.value)}>
        {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
        {roadmap.domain && !DOMAINS.includes(roadmap.domain) && <option value={roadmap.domain}>{roadmap.domain}</option>}
      </select>

      <label className="ru-field-label" htmlFor="rm-dur">Duration (optional)</label>
      <div className="ru-dur-row">
        <input
          id="rm-dur"
          type="number"
          min="1"
          className={`ru-input${errors.duration ? " invalid" : ""}`}
          value={durValue}
          placeholder="e.g. 6"
          onChange={(e) => { setDurValue(e.target.value); setErrors((x) => ({ ...x, duration: undefined })); }}
        />
        <select className="ru-input ru-select" value={durUnit} onChange={(e) => setDurUnit(e.target.value)} aria-label="Duration unit">
          {DURATION_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
        </select>
      </div>
      {errors.duration && <div className="ru-field-error">{errors.duration}</div>}
    </RuModal>
  );
}
