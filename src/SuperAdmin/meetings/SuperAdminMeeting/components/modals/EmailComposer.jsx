"use client";

import React, { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link2,
  Paperclip,
  X as XIcon,
} from "lucide-react";
import WorkspaceModal from "./WorkspaceModal";
import { Field, Row, TagInput, Switch, EMAIL_RE } from "./FormControls";
import { contacts, currentUser } from "../../data/mockData";
import auth from "../../../../../auth";

const contactEmails = contacts.map((c) => c.email);

// Max lengths (also enforced with maxLength on each input)
const LIMITS = { subject: 150, recipients: 50, from: 254 };

// Default sender = the logged-in account (falls back to the demo user)
const defaultFrom = () => {
  try {
    return auth.getCurrentUser()?.email || currentUser.email;
  } catch (e) {
    return currentUser.email;
  }
};

export default function EmailComposer({ onClose, onSubmit, initialTo }) {
  const [to, setTo] = useState(() => (Array.isArray(initialTo) ? initialTo.filter(Boolean) : []));
  const [cc, setCc] = useState([]);
  const [bcc, setBcc] = useState([]);
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [subject, setSubject] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [scheduleSend, setScheduleSend] = useState(false);
  const [sendAt, setSendAt] = useState("");
  const [from, setFrom] = useState(defaultFrom);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);

  const applyFormat = (command) => {
    editorRef.current?.focus();
    document.execCommand(command, false, undefined);
  };
  const handleAttach = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) setAttachments((prev) => [...prev, ...files]);
    e.target.value = "";
  };

  const removeAttachment = (name) =>
    setAttachments((prev) => prev.filter((a) => a.name !== name));

  const clearErr = (k) => setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));

  const collect = () => ({
    from: from.trim(),
    to,
    cc,
    bcc,
    subject: subject.trim(),
    message: editorRef.current ? editorRef.current.innerHTML : "",
    attachments,
    scheduleSend,
    sendAt: scheduleSend ? sendAt : null,
  });

  // Run the request; the composer closes itself on success, otherwise re-enable
  const submitWith = async (payload) => {
    setBusy(true);
    let ok = false;
    try {
      ok = await onSubmit(payload);
    } catch (e) {
      ok = false;
    }
    if (ok === false) setBusy(false);
  };

  const handleSend = () => {
    if (busy) return;
    const e = {};
    if (!from.trim()) e.from = "Enter the From address.";
    else if (!EMAIL_RE.test(from.trim())) e.from = "Enter a valid From email address.";
    if (!to.length) e.to = "Add at least one recipient in To.";
    if (!subject.trim()) e.subject = "Add a subject before sending.";
    if (scheduleSend && !sendAt) e.sendAt = "Pick a date & time to schedule this email.";
    setErrors(e);
    const firstKey = ["from", "to", "subject", "sendAt"].find((k) => e[k]);
    if (firstKey) {
      const ids = { from: "em-from", subject: "em-subject", sendAt: "em-schedule" };
      (ids[firstKey]
        ? document.getElementById(ids[firstKey])
        : document.querySelector(".wm-taginput input")
      )?.focus();
      return;
    }
    submitWith({ action: "send", ...collect() });
  };

  const handleSaveDraft = () => {
    if (busy) return;
    const body = (editorRef.current?.textContent || "").trim();
    if (!to.length && !cc.length && !bcc.length && !subject.trim() && !body) {
      setErrors({ draft: "Nothing to save yet. Add a recipient, subject or message first." });
      return;
    }
    if (from.trim() && !EMAIL_RE.test(from.trim())) {
      setErrors({ from: "Enter a valid From email address." });
      document.getElementById("em-from")?.focus();
      return;
    }
    setErrors({});
    submitWith({ action: "draft", ...collect() });
  };

  return (
    <WorkspaceModal
      title="Compose Email"
      subtitle="Write and send an email to contacts, mentors or students."
      onClose={onClose}
      width={680}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={handleSaveDraft}
            disabled={busy}
          >
            {busy ? "Saving…" : "Save Draft"}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleSend}
            disabled={busy}
          >
            {scheduleSend ? "Schedule Send" : "Send"}
          </button>
        </>
      }
    >
      <Field label="From" required id="em-from" error={errors.from}>
        <input
          id="em-from"
          type="email"
          className={`wm-input${errors.from ? " is-invalid" : ""}`}
          maxLength={LIMITS.from}
          placeholder="you@example.com"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            clearErr("from");
          }}
        />
      </Field>

      <Field
        label="To"
        required
        error={errors.to}
        count={to.length}
        max={LIMITS.recipients}
      >
        <TagInput
          value={to}
          onChange={(v) => {
            setTo(v);
            clearErr("to");
          }}
          placeholder="Add recipient email"
          suggestions={contactEmails}
          validateEmail
          maxItems={LIMITS.recipients}
        />
      </Field>

      {!showCcBcc ? (
        <button
          type="button"
          className="wm-inline-link"
          onClick={() => setShowCcBcc(true)}
        >
          + Add Cc / Bcc
        </button>
      ) : (
        <Row cols={2}>
          <Field label="Cc" count={cc.length} max={LIMITS.recipients}>
            <TagInput
              value={cc}
              onChange={setCc}
              placeholder="Add Cc email"
              suggestions={contactEmails}
              validateEmail
              maxItems={LIMITS.recipients}
            />
          </Field>
          <Field label="Bcc" count={bcc.length} max={LIMITS.recipients}>
            <TagInput
              value={bcc}
              onChange={setBcc}
              placeholder="Add Bcc email"
              suggestions={contactEmails}
              validateEmail
              maxItems={LIMITS.recipients}
            />
          </Field>
        </Row>
      )}

      <Field
        label="Subject"
        required
        id="em-subject"
        error={errors.subject}
        count={subject.length}
        max={LIMITS.subject}
      >
        <input
          id="em-subject"
          className={`wm-input${errors.subject ? " is-invalid" : ""}`}
          placeholder="Email subject"
          maxLength={LIMITS.subject}
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            clearErr("subject");
          }}
        />
      </Field>

      <Field label="Message">
        <div className="wm-richtext">
          <div className="wm-richtext-toolbar">
            <button
              type="button"
              title="Bold"
              onClick={() => applyFormat("bold")}
            >
              <Bold size={14} />
            </button>
            <button
              type="button"
              title="Italic"
              onClick={() => applyFormat("italic")}
            >
              <Italic size={14} />
            </button>
            <button
              type="button"
              title="Underline"
              onClick={() => applyFormat("underline")}
            >
              <Underline size={14} />
            </button>
            <button
              type="button"
              title="Bulleted list"
              onClick={() => applyFormat("insertUnorderedList")}
            >
              <List size={14} />
            </button>
            <button
              type="button"
              title="Numbered list"
              onClick={() => applyFormat("insertOrderedList")}
            >
              <ListOrdered size={14} />
            </button>
            <button
              type="button"
              title="Insert link"
              onClick={() => {
                const url = window.prompt("Link URL");
                if (url) {
                  editorRef.current?.focus();
                  document.execCommand("createLink", false, url);
                }
              }}
            >
              <Link2 size={14} />
            </button>
          </div>
          <div
            ref={editorRef}
            className="wm-richtext-area"
            contentEditable
            suppressContentEditableWarning
            data-placeholder="Write your message..."
          />
        </div>
      </Field>

      <Field label="Attachment">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: "none" }}
          onChange={handleAttach}
        />
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip size={13} /> Attach files
        </button>
        {attachments.length > 0 && (
          <div className="wm-attachment-list">
            {attachments.map((file) => (
              <span className="wm-attachment-chip" key={file.name}>
                {file.name}
                <button
                  type="button"
                  onClick={() => removeAttachment(file.name)}
                  aria-label={`Remove ${file.name}`}
                >
                  <XIcon size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
      </Field>

      <Switch
        checked={scheduleSend}
        onChange={setScheduleSend}
        label="Schedule Send"
        hint="Send this email automatically at a later time."
      />
      {scheduleSend && (
        <Field label="Send at" id="em-schedule" error={errors.sendAt}>
          <input
            id="em-schedule"
            type="datetime-local"
            className={`wm-input${errors.sendAt ? " is-invalid" : ""}`}
            value={sendAt}
            onChange={(e) => {
              setSendAt(e.target.value);
              clearErr("sendAt");
            }}
          />
        </Field>
      )}

      {errors.draft && <p className="wm-error">{errors.draft}</p>}
    </WorkspaceModal>
  );
}
