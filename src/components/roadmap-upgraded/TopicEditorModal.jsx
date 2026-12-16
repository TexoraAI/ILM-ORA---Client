"use client";

import { useRef, useState } from "react";
import { Loader2, Pencil, Trash2, Plus, Upload, Link2, X } from "lucide-react";
import RuModal from "./RuModal";
import { ConfirmModal } from "./RuDialogs";
import roadmapService from "../../services/roadmapService";

const TITLE_MAX = 120;
const DESC_MAX = 2000;
const BODY_MAX = 20000;
const MAX_VIDEO_MB = 200;
const MAX_PDF_MB = 20;

const TYPES = [
  { value: "VIDEO", label: "Video" },
  { value: "PDF", label: "PDF" },
  { value: "ARTICLE", label: "Article" },
  { value: "LINK", label: "Link" },
];

const isHttpUrl = (v) => {
  try {
    const u = new URL(v);
    return (u.protocol === "http:" || u.protocol === "https:") && /^[^\s.]+(\.[^\s.]+)+$/.test(u.hostname);
  } catch {
    return false;
  }
};

const youTubeId = (v) => {
  const s = (v || "").trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
};

/** Add / edit one resource: title, type, link or file upload, duration. */
function ResourceForm({ initial, topicId, onDone, onCancel, showToast }) {
  const editing = !!initial?.id;
  const [type, setType] = useState(initial?.type && initial.type !== "QUIZ" ? initial.type : "VIDEO");
  const [title, setTitle] = useState(initial?.title || "");
  const [link, setLink] = useState(initial?.sourceUrl || "");
  const [body, setBody] = useState(initial?.contentBody || "");
  const [duration, setDuration] = useState(initial?.durationOrLength || "");
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef(null);

  const isQuiz = initial?.type === "QUIZ";
  const acceptsFile = type === "VIDEO" || type === "PDF";
  const fileAccept = type === "PDF" ? "application/pdf" : "video/mp4,video/webm";
  const maxMb = type === "PDF" ? MAX_PDF_MB : MAX_VIDEO_MB;

  function pickFile(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const okType = type === "PDF" ? f.type === "application/pdf" : ["video/mp4", "video/webm"].includes(f.type);
    if (!okType) return setErrors((x) => ({ ...x, file: type === "PDF" ? "Please choose a PDF file." : "Please choose an MP4 or WebM video." }));
    if (f.size > maxMb * 1024 * 1024) return setErrors((x) => ({ ...x, file: `File must be ${maxMb} MB or smaller.` }));
    setFile(f);
    setErrors((x) => ({ ...x, file: undefined }));
  }

  function validate() {
    const e = {};
    const t = title.trim();
    if (!t) e.title = "Title is required.";
    else if (t.length < 2) e.title = "Title must be at least 2 characters.";
    else if (t.length > TITLE_MAX) e.title = `Title must be ${TITLE_MAX} characters or fewer.`;

    if (!isQuiz) {
      if (type === "LINK") {
        if (!link.trim()) e.link = "Link is required.";
        else if (!isHttpUrl(link.trim())) e.link = "Enter a valid URL starting with http:// or https://";
      } else if (type === "VIDEO") {
        const hasExisting = editing && initial.type === "VIDEO" && (initial.sourceUrl || initial.videoUrl);
        if (!file && !link.trim() && !hasExisting) e.link = "Add a YouTube link or upload a video.";
        else if (link.trim() && !youTubeId(link) && !isHttpUrl(link.trim())) e.link = "Enter a valid YouTube link or video URL.";
      } else if (type === "PDF") {
        const hasExisting = editing && initial.type === "PDF" && (initial.hasPdf || initial.sourceUrl);
        if (!file && !link.trim() && !hasExisting) e.file = "Upload a PDF or paste a PDF link.";
        else if (link.trim() && !isHttpUrl(link.trim())) e.link = "Enter a valid URL starting with http:// or https://";
      } else if (type === "ARTICLE") {
        if (!body.trim() && !link.trim()) e.body = "Write the article text or add a link.";
        else if (body.length > BODY_MAX) e.body = `Article text must be ${BODY_MAX} characters or fewer.`;
        else if (link.trim() && !isHttpUrl(link.trim())) e.link = "Enter a valid URL starting with http:// or https://";
      }
    }
    if (duration.length > 20) e.duration = "Duration must be 20 characters or fewer.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function save() {
    if (busy || !validate()) return;
    setBusy(true);
    setProgress(0);
    try {
      const data = { title: title.trim(), type: isQuiz ? "QUIZ" : type === "LINK" ? "ARTICLE" : type, durationOrLength: duration.trim() || null };
      if (!isQuiz) {
        const yt = type === "VIDEO" ? youTubeId(link) : null;
        data.sourceUrl = yt || link.trim() || null;
        if (type === "ARTICLE") data.contentBody = body.trim() || null;
        if (type === "LINK") data.linkOnly = true;
      }
      const updated = editing
        ? await roadmapService.updateResource(initial.id, data, file, setProgress)
        : await roadmapService.addResource(topicId, data, file, setProgress);
      showToast?.(editing ? "Resource updated" : "Resource added");
      onDone(updated);
    } catch (err) {
      showToast?.(err?.message || "Couldn't save this resource.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ru-res-form">
      <div className="ru-res-form-head">
        <b>{editing ? "Edit resource" : "Add resource"}</b>
        <button type="button" className="ru-icon-btn" onClick={onCancel} disabled={busy} aria-label="Cancel"><X size={16} /></button>
      </div>

      {!isQuiz && (
        <>
          <label className="ru-field-label" style={{ marginTop: 0 }}>Type</label>
          <div className="ru-chip-row" style={{ marginTop: 6 }}>
            {TYPES.map((t) => (
              <button
                type="button"
                key={t.value}
                className={`ru-chip${type === t.value ? " selected" : ""}`}
                aria-pressed={type === t.value}
                onClick={() => { setType(t.value); setFile(null); setErrors({}); }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}

      <label className="ru-field-label" htmlFor="rf-title">Title <span className="ru-req">*</span></label>
      <input id="rf-title" className={`ru-input${errors.title ? " invalid" : ""}`} value={title} maxLength={TITLE_MAX + 20}
        onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: undefined })); }} />
      <div className="ru-field-meta"><span className="ru-field-error" style={{ marginTop: 0 }}>{errors.title || ""}</span><span>{title.trim().length}/{TITLE_MAX}</span></div>

      {!isQuiz && (
        <>
          {acceptsFile && (
            <>
              <label className="ru-field-label">{type === "PDF" ? "Upload PDF" : "Upload video"}</label>
              <div className="ru-upload-row">
                <input ref={fileRef} type="file" accept={fileAccept} onChange={pickFile} style={{ display: "none" }} />
                <button type="button" className="ru-tool-btn" disabled={busy} onClick={() => fileRef.current?.click()}>
                  <Upload size={14} /> {file ? "Change file" : "Choose file"}
                </button>
                <span className="ru-upload-name">
                  {file ? `${file.name} (${(file.size / 1048576).toFixed(1)} MB)` : editing && (initial.hasPdf || initial.videoUrl) ? "Current file kept unless you choose a new one" : `${type === "PDF" ? "PDF" : "MP4 / WebM"} up to ${maxMb} MB`}
                </span>
              </div>
              {errors.file && <div className="ru-field-error">{errors.file}</div>}
            </>
          )}

          {(
            <>
              <label className="ru-field-label" htmlFor="rf-link">
                <Link2 size={13} style={{ verticalAlign: "-2px" }} />{" "}
                {type === "VIDEO" ? "or YouTube / video link" : type === "PDF" ? "or PDF link" : type === "LINK" ? "Link" : "Source link (optional)"}
                {type === "LINK" && <span className="ru-req"> *</span>}
              </label>
              <input id="rf-link" className={`ru-input${errors.link ? " invalid" : ""}`} value={link} maxLength={500}
                placeholder="https://…" onChange={(e) => { setLink(e.target.value); setErrors((x) => ({ ...x, link: undefined, file: undefined })); }} />
              {errors.link && <div className="ru-field-error">{errors.link}</div>}
            </>
          )}

          {type === "ARTICLE" && (
            <>
              <label className="ru-field-label" htmlFor="rf-body">Article text</label>
              <textarea id="rf-body" className={`ru-input ru-textarea${errors.body ? " invalid" : ""}`} rows={6} value={body} maxLength={BODY_MAX + 100}
                onChange={(e) => { setBody(e.target.value); setErrors((x) => ({ ...x, body: undefined })); }} />
              <div className="ru-field-meta"><span className="ru-field-error" style={{ marginTop: 0 }}>{errors.body || ""}</span><span>{body.length}/{BODY_MAX}</span></div>
            </>
          )}
        </>
      )}

      <label className="ru-field-label" htmlFor="rf-dur">Duration / length (optional)</label>
      <input id="rf-dur" className={`ru-input${errors.duration ? " invalid" : ""}`} value={duration} maxLength={30} placeholder="e.g. 12 min"
        onChange={(e) => { setDuration(e.target.value); setErrors((x) => ({ ...x, duration: undefined })); }} />
      {errors.duration && <div className="ru-field-error">{errors.duration}</div>}

      {busy && file && (
        <div className="ru-upload-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${progress}%` }} />
          <span>{progress}%</span>
        </div>
      )}

      <div className="ru-res-form-actions">
        <button type="button" className="ru-btn ru-btn-ghost" disabled={busy} onClick={onCancel}>Cancel</button>
        <button type="button" className="ru-btn ru-btn-primary" disabled={busy} onClick={save}>
          {busy ? <Loader2 size={16} className="ru-spin" /> : null} {editing ? "Save resource" : "Add resource"}
        </button>
      </div>
    </div>
  );
}

/**
 * Edit a topic: its title/description, and add / edit / delete its resources
 * (video upload, PDF upload, links, articles).
 * Props: topic (live object from the latest roadmap), onChanged(updatedRoadmap|undefined), onClose, showToast
 */
export default function TopicEditorModal({ topic, onChanged, onClose, showToast }) {
  const [title, setTitle] = useState(topic.title || "");
  const [desc, setDesc] = useState(topic.description || "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null); // null | { initial? }
  const [deleting, setDeleting] = useState(null);
  const [delBusy, setDelBusy] = useState(false);

  const resources = topic.resources || [];

  async function saveTopic() {
    const e = {};
    const t = title.trim();
    if (!t) e.title = "Topic title is required.";
    else if (t.length < 2) e.title = "Topic title must be at least 2 characters.";
    else if (t.length > TITLE_MAX) e.title = `Topic title must be ${TITLE_MAX} characters or fewer.`;
    if (desc.length > DESC_MAX) e.desc = `Description must be ${DESC_MAX} characters or fewer.`;
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const updated = await roadmapService.updateTopic(topic.id, { title: t, description: desc.trim() || null });
      showToast?.("Topic updated");
      onChanged(updated);
    } catch (err) {
      showToast?.(err?.message || "Couldn't update this topic.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setDelBusy(true);
    try {
      const updated = await roadmapService.deleteResource(deleting.id);
      showToast?.("Resource deleted");
      setDeleting(null);
      onChanged(updated);
    } catch (err) {
      showToast?.(err?.message || "Couldn't delete this resource.");
    } finally {
      setDelBusy(false);
    }
  }

  return (
    <RuModal title="Edit topic" onClose={onClose} width={680} tall closeDisabled={saving}>
      <label className="ru-field-label" htmlFor="tp-title" style={{ marginTop: 0 }}>Topic title <span className="ru-req">*</span></label>
      <input id="tp-title" className={`ru-input${errors.title ? " invalid" : ""}`} value={title} maxLength={TITLE_MAX + 20}
        onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: undefined })); }} />
      <div className="ru-field-meta"><span className="ru-field-error" style={{ marginTop: 0 }}>{errors.title || ""}</span><span>{title.trim().length}/{TITLE_MAX}</span></div>

      <label className="ru-field-label" htmlFor="tp-desc">Topic description / content</label>
      <textarea id="tp-desc" className={`ru-input ru-textarea${errors.desc ? " invalid" : ""}`} rows={4} value={desc} maxLength={DESC_MAX + 100}
        onChange={(e) => { setDesc(e.target.value); setErrors((x) => ({ ...x, desc: undefined })); }} />
      <div className="ru-field-meta"><span className="ru-field-error" style={{ marginTop: 0 }}>{errors.desc || ""}</span><span>{desc.length}/{DESC_MAX}</span></div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
        <button type="button" className="ru-btn ru-btn-primary" disabled={saving} onClick={saveTopic}>
          {saving ? <Loader2 size={16} className="ru-spin" /> : null} Save topic
        </button>
      </div>

      <div className="ru-divider" />
      <div className="ru-res-list-head">
        <b>Resources ({resources.length})</b>
        {!form && (
          <button type="button" className="ru-tool-btn" onClick={() => setForm({})}>
            <Plus size={14} /> Add resource
          </button>
        )}
      </div>

      {form && (
        <ResourceForm
          key={form.initial?.id ?? "new"}
          initial={form.initial}
          topicId={topic.id}
          showToast={showToast}
          onCancel={() => setForm(null)}
          onDone={(updated) => { setForm(null); onChanged(updated); }}
        />
      )}

      {resources.length === 0 && !form && <div className="ru-mh-sub" style={{ padding: "10px 0" }}>No resources yet. Add a video, PDF, article or link.</div>}
      {resources.map((r) => (
        <div key={r.id} className="ru-res-edit-row">
          <div style={{ minWidth: 0 }}>
            <div className="ru-res-title">{r.title}</div>
            <div className="ru-res-meta"><span className="ru-res-type">{r.type?.toLowerCase()}</span>{r.durationOrLength && <span>{r.durationOrLength}</span>}</div>
          </div>
          <div className="ru-row-actions">
            <button type="button" className="ru-tool-btn" onClick={() => setForm({ initial: r })}><Pencil size={13} /> Edit</button>
            <button type="button" className="ru-tool-btn ru-tool-danger" onClick={() => setDeleting(r)}><Trash2 size={13} /> Delete</button>
          </div>
        </div>
      ))}

      {deleting && (
        <ConfirmModal
          title="Delete resource?"
          message={`“${deleting.title}” will be removed from this topic. This can't be undone.`}
          confirmLabel="Delete"
          busy={delBusy}
          onConfirm={confirmDelete}
          onClose={() => !delBusy && setDeleting(null)}
        />
      )}
    </RuModal>
  );
}
