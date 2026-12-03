"use client";

// Add item to a catalog course. Order: upload file -> POST /content -> link (3 retries on 409) -> set Free/Pro.
// If the link (or the Free/Pro step) fails, the item is kept and a Retry button repeats only the missing step.
import { useRef, useState } from "react";
import videoService from "@/services/videoService";
import fileService from "@/services/fileService";
import { createItem, setAccessType, errorText } from "./catalogApi";
import m from "@/staff/manager/manager.module.css";
import c from "./catalog.module.css";

const LINK_RETRIES = 3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Reads the video length in the browser. Resolves to whole seconds, or null if the browser cannot read it.
function readDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    const done = (val) => { URL.revokeObjectURL(url); resolve(val); };
    v.preload = "metadata";
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? Math.round(v.duration) : null);
    v.onerror = () => done(null);
    v.src = url;
  });
}

export default function AddItemForm({ courseId, onItemAdded }) {
  const [kind, setKind] = useState("VIDEO");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [thumb, setThumb] = useState(null);
  const [accessType, setAccess] = useState("FREE");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [pending, setPending] = useState(null); // { stage: "link" | "access", uploadId, contentId, kind, accessType }
  const fileRef = useRef(null);
  const thumbRef = useRef(null);

  const reset = () => {
    setTitle(""); setDescription(""); setFile(null); setThumb(null); setTouched(false); setAccess("FREE");
    if (fileRef.current) fileRef.current.value = "";
    if (thumbRef.current) thumbRef.current.value = "";
  };

  // Runs the steps that are still missing for one uploaded item.
  const finish = async (p) => {
    let cur = p;
    if (cur.stage === "link") {
      setStep("Linking the file…");
      const link = cur.kind === "VIDEO" ? videoService.linkVideo : fileService.linkFile;
      let res = null;
      for (let attempt = 0; attempt <= LINK_RETRIES; attempt += 1) {
        res = await link(cur.uploadId, { contentItemId: cur.contentId, courseId: Number(courseId) });
        if (res.ok || res.status !== 409) break;
        await sleep(700 * (attempt + 1));
      }
      if (!res.ok) {
        setPending(cur);
        setError(`The item was created, but the file link failed: ${res.status === 403 ? "You do not have permission" : res.message}`);
        return false;
      }
      cur = { ...cur, stage: "access" };
    }
    setStep("Setting Free / Pro…");
    try {
      await setAccessType(cur.contentId, cur.accessType);
    } catch (err) {
      setPending(cur);
      setError(`The item was created and linked, but Free / Pro was not saved: ${errorText(err)}`);
      return false;
    }
    setPending(null);
    return true;
  };

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (busy || !title.trim() || !file) return;
    setBusy(true); setError(""); setOk(""); setPending(null);
    let created = false;
    try {
      setStep("Uploading the file…");
      let up;
      if (kind === "VIDEO") {
        setStep("Reading the video…");
        const durationSeconds = await readDuration(file);
        setStep("Uploading the file…");
        // batchId: catalog courses have no batch; "" is sent so the helper does not write the text "null". [confirm]
        up = await videoService.uploadCourseVideo(file, courseId, null, "", {
          title: title.trim(),
          description: description.trim(),
          durationSeconds,
          thumbnail: thumb || undefined,
        });
      } else {
        up = await fileService.uploadCourseFile(file, courseId, null, "", {
          title: title.trim(),
          description: description.trim(),
        });
      }
      const uploadId = up?.data?.id;
      const url = up?.data?.url; // [confirm] upload answer field names
      if (uploadId == null || !url) throw new Error("The upload answer has no id or url.");

      setStep("Creating the item…");
      const item = await createItem({
        courseId: Number(courseId),
        title: title.trim(),
        description: description.trim(),
        contentType: kind,
        url,
      });
      created = true;
      onItemAdded();
      const done = await finish({ stage: "link", uploadId, contentId: item.id, kind, accessType });
      if (done) { setOk("Item added."); reset(); }
    } catch (err) {
      setError(
        created
          ? errorText(err)
          : `Nothing was added. ${err?.response ? errorText(err) : err?.message || "Upload failed."}`
      );
    } finally {
      setBusy(false); setStep("");
    }
  };

  const retry = async () => {
    if (!pending || busy) return;
    setBusy(true); setError(""); setOk("");
    try {
      const done = await finish(pending);
      if (done) { setOk("Item added."); reset(); }
    } finally {
      setBusy(false); setStep("");
      onItemAdded();
    }
  };

  return (
    <form className={c.card} onSubmit={submit} noValidate>
      <h2 className={c.cardTitle}>Add item</h2>
      <div className={c.radioRow} role="radiogroup" aria-label="Item type">
        <label><input type="radio" name="kind" checked={kind === "VIDEO"} disabled={busy} onChange={() => { setKind("VIDEO"); setFile(null); if (fileRef.current) fileRef.current.value = ""; }} /> Video</label>
        <label><input type="radio" name="kind" checked={kind === "PDF"} disabled={busy} onChange={() => { setKind("PDF"); setFile(null); setThumb(null); if (fileRef.current) fileRef.current.value = ""; }} /> PDF</label>
      </div>
      <div className={c.field}>
        <label className={c.label} htmlFor="ai-title">Title *</label>
        <input id="ai-title" className={c.input} value={title} maxLength={200} disabled={busy} onChange={(e) => setTitle(e.target.value)} />
        {touched && !title.trim() ? <span className={c.fieldError}>Title is required.</span> : null}
      </div>
      <div className={c.field}>
        <label className={c.label} htmlFor="ai-desc">Description</label>
        <textarea id="ai-desc" className={c.textarea} value={description} disabled={busy} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className={c.field}>
        <label className={c.label} htmlFor="ai-file">{kind === "VIDEO" ? "Video file *" : "PDF file *"}</label>
        <input id="ai-file" ref={fileRef} type="file" accept={kind === "VIDEO" ? "video/*" : "application/pdf"} disabled={busy} onChange={(e) => setFile(e.target.files?.[0] || null)} />
        {touched && !file ? <span className={c.fieldError}>Choose a file.</span> : null}
      </div>
      {kind === "VIDEO" ? (
        <div className={c.field}>
          <label className={c.label} htmlFor="ai-thumb">Thumbnail (optional)</label>
          <input id="ai-thumb" ref={thumbRef} type="file" accept="image/*" disabled={busy} onChange={(e) => setThumb(e.target.files?.[0] || null)} />
          <span className={c.hint}>The video length is read from the file in your browser.</span>
        </div>
      ) : null}
      <div className={c.field}>
        <span className={c.label}>Access</span>
        <div className={c.switch} role="group" aria-label="Free or Pro">
          <button type="button" disabled={busy} className={`${c.switchBtn} ${accessType === "FREE" ? c.switchOnFree : ""}`} onClick={() => setAccess("FREE")}>Free</button>
          <button type="button" disabled={busy} className={`${c.switchBtn} ${accessType === "PRO" ? c.switchOnPro : ""}`} onClick={() => setAccess("PRO")}>Pro</button>
        </div>
      </div>

      {error ? (
        <div className={m.errorBox} role="alert">
          <p className={m.errorText}>{error}</p>
          {pending ? <button type="button" className={m.btnGhost} onClick={retry} disabled={busy}>Retry</button> : null}
        </div>
      ) : null}
      {ok ? <p className={m.muted} role="status">{ok}</p> : null}
      {busy && step ? <p className={m.muted} role="status">{step}</p> : null}

      <div className={c.dialogActions}>
        <button type="submit" className={m.btnPrimary} disabled={busy}>{busy ? "Working…" : "Add item"}</button>
      </div>
    </form>
  );
}
