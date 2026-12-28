"use client";
import { useEffect, useRef, useState } from "react";
import * as api from "../api/internApi";
import { FormDialog } from "../ui/dialog";
import { Field, TextAreaField, TextField } from "../ui/form";
import { fileProblem, rulesFor } from "../ui/fileRules";

// One upload for all kinds. meta = { assignmentId, moduleId, topicId, kind }.
export default function UploadDialog({ meta, label, draft, onClose, onDone }) {
  const [title, setTitle] = useState(draft?.title || "");
  const [file, setFile] = useState(null);
  const [percent, setPercent] = useState(null);
  const draftId = useRef(draft?.id); // a retry reuses the same draft
  const [note, setNote] = useState(draft?.note || "");
  const uploading = percent !== null;
  useEffect(() => {
    if (!uploading) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);
  return (
    <FormDialog title={`Upload: ${label}`} submitLabel="Submit to manager" onClose={() => !uploading && onClose()}
      validate={() => (!title.trim() ? "Write a title." : fileProblem(meta.kind, file))}
      onError={() => setPercent(null)}
      onSubmit={async () => {
        setPercent(0);
        await api.uploadContent({ meta: { ...meta, title: title.trim(), note: note.trim() }, file, draftId: draftId.current, onDraft: (id) => { draftId.current = id; }, onProgress: setPercent });
        setPercent(null);
        onDone();
      }}>
      <TextField label="Title" value={title} onChange={setTitle} />
      <TextAreaField label="Note for your manager (optional)" value={note} onChange={setNote} />
      <Field label="File" hint={`${rulesFor(meta.kind).ext.join(" or ")}, up to ${rulesFor(meta.kind).max / 1048576} MB`}>
        <input type="file" accept={rulesFor(meta.kind).ext.map((e) => `.${e}`).join(",")} onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full text-sm" />
      </Field>
      {percent !== null && <p role="status" className="m-0 text-sm"><progress value={percent} max="100" className="w-full" /> {percent}%</p>}
    </FormDialog>
  );
}
