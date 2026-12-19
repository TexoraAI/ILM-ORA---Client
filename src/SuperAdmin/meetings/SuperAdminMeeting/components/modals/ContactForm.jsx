"use client";

import React, { useState } from "react";
import WorkspaceModal from "./WorkspaceModal";
import { Field, Row, EMAIL_RE } from "./FormControls";

const ROLE_OPTIONS = ["Mentor", "Student", "Team", "Other"];
const KNOWN_ROLES = ["Mentor", "Student", "Team"];

// Max lengths (also enforced with maxLength on each input)
const LIMITS = {
  name: 60,
  email: 254,
  phone: 20,
  role: 30,
  organization: 100,
  notes: 500,
};

const digitCount = (v) => v.replace(/\D/g, "").length;
// "+", digits, spaces, dashes and brackets only
const cleanPhone = (v) => v.replace(/[^0-9+\-()\s]/g, "");

export default function ContactForm({ onClose, onSubmit, contactToEdit }) {
  const isEdit = Boolean(contactToEdit);
  const savedRole = contactToEdit?.role || ROLE_OPTIONS[0];
  const roleIsCustom = isEdit && !KNOWN_ROLES.includes(savedRole);

  const [initial] = useState(() => ({
    name: contactToEdit
      ? `${contactToEdit.firstName || ""} ${contactToEdit.lastName || ""}`.trim()
      : "",
    email: contactToEdit?.email || "",
    phone: contactToEdit?.phone || "",
    role: roleIsCustom ? "Other" : savedRole,
    customRole: roleIsCustom ? savedRole : "",
    organization: contactToEdit?.organization || "",
    notes: contactToEdit?.notes || "",
  }));

  const [name, setName] = useState(initial.name);
  const [email, setEmail] = useState(initial.email);
  const [phone, setPhone] = useState(initial.phone);
  const [role, setRole] = useState(initial.role);
  const [customRole, setCustomRole] = useState(initial.customRole);
  const [organization, setOrganization] = useState(initial.organization);
  const [notes, setNotes] = useState(initial.notes);
  const [errors, setErrors] = useState({});

  const clearErr = (k) => setErrors((p) => (p[k] ? { ...p, [k]: undefined } : p));

  // "Update Contact" stays disabled until something actually changed
  const dirty =
    name.trim() !== initial.name.trim() ||
    email.trim() !== initial.email.trim() ||
    phone.trim() !== initial.phone.trim() ||
    role !== initial.role ||
    (role === "Other" && customRole.trim() !== initial.customRole.trim()) ||
    organization.trim() !== initial.organization.trim() ||
    notes.trim() !== initial.notes.trim();

  // Browser autofill can fill a field without firing React's onChange, so the
  // value is also read straight from the input when saving.
  const fromDom = (id, fallback) => {
    const el = typeof document !== "undefined" ? document.getElementById(id) : null;
    return el && typeof el.value === "string" ? el.value : fallback;
  };

  const handleSave = () => {
    const nameV = fromDom("ct-name", name).trim();
    const emailV = fromDom("ct-email", email).trim();
    const phoneV = fromDom("ct-phone", phone).trim();
    const customV = (role === "Other" ? fromDom("ct-role-other", customRole) : "").trim();

    const e = {};
    if (!nameV) e.name = "Enter the contact's name.";
    if (!emailV) e.email = "Enter the contact's email address.";
    else if (!EMAIL_RE.test(emailV))
      e.email = "Enter a valid email address (e.g. name@example.com).";
    if (phoneV && (digitCount(phoneV) < 7 || digitCount(phoneV) > 15))
      e.phone = "Enter a valid phone number (7 to 15 digits).";
    if (role === "Other" && !customV) e.customRole = "Specify the role.";
    setErrors(e);
    const ids = {
      name: "ct-name",
      email: "ct-email",
      phone: "ct-phone",
      customRole: "ct-role-other",
    };
    const first = Object.keys(ids).find((k) => e[k]);
    if (first) {
      document.getElementById(ids[first])?.focus();
      return;
    }
    if (nameV !== name) setName(nameV);
    if (emailV !== email) setEmail(emailV);
    onSubmit({
      name: nameV,
      email: emailV,
      phone: phoneV,
      role: role === "Other" ? customV : role,
      organization: organization.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <WorkspaceModal
      title={isEdit ? "Edit Contact" : "Add Contact"}
      subtitle={
        isEdit
          ? "Update this contact's details."
          : "Save a new contact to your workspace."
      }
      onClose={onClose}
      width={560}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleSave}
            disabled={isEdit && !dirty}
            title={isEdit && !dirty ? "Make a change to enable" : undefined}
          >
            {isEdit ? "Update Contact" : "Save Contact"}
          </button>
        </>
      }
    >
      <Field
        label="Name"
        required
        id="ct-name"
        error={errors.name}
        count={name.length}
        max={LIMITS.name}
      >
        <input
          id="ct-name"
          className={`wm-input${errors.name ? " is-invalid" : ""}`}
          placeholder="Full name"
          maxLength={LIMITS.name}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearErr("name");
          }}
        />
      </Field>

      <Row cols={2}>
        <Field
          label="Email"
          required
          id="ct-email"
          error={errors.email}
          count={email.length}
          max={LIMITS.email}
        >
          <input
            id="ct-email"
            type="email"
            className={`wm-input${errors.email ? " is-invalid" : ""}`}
            placeholder="name@example.com"
            maxLength={LIMITS.email}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearErr("email");
            }}
          />
        </Field>
        <Field
          label="Phone"
          id="ct-phone"
          error={errors.phone}
          count={phone.length}
          max={LIMITS.phone}
        >
          <input
            id="ct-phone"
            type="tel"
            inputMode="tel"
            className={`wm-input${errors.phone ? " is-invalid" : ""}`}
            placeholder="+91 98765 43210"
            maxLength={LIMITS.phone}
            value={phone}
            onChange={(e) => {
              setPhone(cleanPhone(e.target.value));
              clearErr("phone");
            }}
          />
        </Field>
      </Row>

      <Row cols={2}>
        <Field label="Role" id="ct-role">
          <select
            id="ct-role"
            className="wm-input"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              clearErr("customRole");
            }}
          >
            {ROLE_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Organization"
          id="ct-org"
          count={organization.length}
          max={LIMITS.organization}
        >
          <input
            id="ct-org"
            className="wm-input"
            placeholder="e.g. ILM ORA"
            maxLength={LIMITS.organization}
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
          />
        </Field>
      </Row>

      {role === "Other" && (
        <Field
          label="Specify Role"
          required
          id="ct-role-other"
          error={errors.customRole}
          count={customRole.length}
          max={LIMITS.role}
        >
          <input
            id="ct-role-other"
            className={`wm-input${errors.customRole ? " is-invalid" : ""}`}
            placeholder="e.g. Vendor, Parent, Guest speaker"
            maxLength={LIMITS.role}
            value={customRole}
            onChange={(e) => {
              setCustomRole(e.target.value);
              clearErr("customRole");
            }}
          />
        </Field>
      )}

      <Field
        label="Notes"
        id="ct-notes"
        count={notes.length}
        max={LIMITS.notes}
      >
        <textarea
          id="ct-notes"
          className="wm-textarea"
          rows={3}
          placeholder="Anything worth remembering about this contact..."
          maxLength={LIMITS.notes}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>

      {Object.values(errors).some(Boolean) && (
        <p className="wm-error">Please fix the highlighted fields.</p>
      )}
    </WorkspaceModal>
  );
}
