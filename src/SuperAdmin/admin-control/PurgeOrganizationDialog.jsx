"use client";

// PurgeOrganizationDialog.jsx
// "Delete permanently" dialog for a CLOSED organization (super admin only).
// Used by OrganizationPage.jsx and OrganizationDetailsPage.jsx.
//
// Backend (see TASK_FE_PURGE_REPORT.md):
//   GET  /organizations/{id}/purge-preview  -> when the dialog opens
//   POST /organizations/{id}/purge          -> { confirmName, password }
//
// Safety: the password lives only in this component's state. It is never
// stored, never logged, and is cleared on submit, on error and on close
// (this component is unmounted when the dialog closes).

import React, { useEffect, useRef, useState } from "react";
import authService from "../../services/authService";
import { PURGE_BUTTON, purgeTitle, purgeErrorMessage } from "./orgClosed";

// Red outline "Delete permanently" button (shared look for both pages).
// compact = icon-less small button for table rows.
export const PurgeButton = ({ onClick, disabled, orgName, compact = false, fullWidth = false }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={PURGE_BUTTON}
    aria-label={`${PURGE_BUTTON}: ${orgName || ""}`}
    style={{
      width: fullWidth ? "100%" : undefined,
      height: compact ? 28 : undefined,
      padding: compact ? "0 10px" : fullWidth ? "9px 0" : "6px 14px",
      borderRadius: compact ? 6 : 8,
      border: "1px solid #dc2626",
      background: "transparent",
      color: "#dc2626",
      fontSize: compact ? 11 : 12,
      fontWeight: 700,
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.6 : 1,
      whiteSpace: "nowrap",
      flexShrink: 0,
    }}
  >
    {compact ? "Delete" : PURGE_BUTTON}
  </button>
);

// Missing / non-numeric count -> 0
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

const PurgeOrganizationDialog = ({ org, dark = false, onClose, onPurged }) => {
  const orgId = org?.id;
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState("");
  const [typedName, setTypedName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Read the preview every time the dialog opens (and on "Try again").
  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError("");
    authService
      .getOrganizationPurgePreview(orgId)
      .then((data) => {
        if (!cancelled) setPreview(data || {});
      })
      .catch((err) => {
        // log only the status: never the whole error object
        console.error("Purge preview failed:", err?.response?.status);
        if (!cancelled) setPreviewError(purgeErrorMessage(err, "preview"));
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orgId, reloadKey]);

  // Escape closes the dialog (not while the delete is running)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submitting, onClose]);

  const orgName = org?.name ?? "";
  const counts = preview?.counts || {};
  const switchedOff = preview?.enabled === false;
  const blocked = preview?.canPurge === false;
  const alreadyPurged = !!preview?.purgedAt;
  const nameOk = orgName !== "" && typedName === orgName; // exact match
  const canConfirm =
    !!preview &&
    !previewLoading &&
    !previewError &&
    !switchedOff &&
    !blocked &&
    !alreadyPurged &&
    nameOk &&
    password !== "" &&
    !submitting;

  const submit = async () => {
    if (!canConfirm) return;
    setSubmitting(true);
    setError("");
    try {
      await authService.purgeOrganization(orgId, { confirmName: typedName, password });
    } catch (err) {
      // log only the status: the axios error object holds the request body (password)
      console.error("Permanent delete failed:", err?.response?.status);
      if (alive.current) {
        setPassword(""); // never keep the password after a failed try
        setError(purgeErrorMessage(err, "purge"));
        setSubmitting(false);
      }
      return;
    }
    if (alive.current) {
      setPassword("");
      setSubmitting(false);
    }
    onPurged(orgName);
  };

  // ── look (same style as the Close/Restore dialogs) ──
  const cardBg = dark ? "#14141a" : "#ffffff";
  const border = dark ? "rgba(255,255,255,0.08)" : "#e2e8f0";
  const txtMain = dark ? "#e5e7eb" : "#1e293b";
  const txtSub = dark ? "#94a3b8" : "#64748b";
  const inputBg = dark ? "rgba(255,255,255,0.05)" : "#f8fafc";
  const errBox = {
    marginTop: 12,
    fontSize: 12,
    color: "#dc2626",
    background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: 8,
    padding: "8px 10px",
    textAlign: "left",
  };
  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "8px 10px",
    borderRadius: 8,
    border: `1px solid ${border}`,
    background: inputBg,
    color: txtMain,
    fontSize: 13,
  };
  const label = { display: "block", fontSize: 12, fontWeight: 600, color: txtMain, margin: "12px 0 4px" };
  const line = { fontSize: 13, color: txtMain, lineHeight: 1.5, margin: "0 0 6px" };

  return (
    <div
      onClick={() => !submitting && onClose()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 300,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="purge-org-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: cardBg,
          borderRadius: 14,
          padding: "24px 28px",
          width: "100%",
          maxWidth: 460,
          maxHeight: "90vh",
          overflowY: "auto",
          border: `1px solid ${border}`,
        }}
      >
        <div id="purge-org-title" style={{ fontSize: 16, fontWeight: 800, color: "#dc2626", marginBottom: 12 }}>
          {purgeTitle(orgName)}
        </div>

        {previewLoading && <div style={{ fontSize: 13, color: txtSub }}>Loading…</div>}

        {!previewLoading && previewError && (
          <div role="alert" style={errBox}>
            {previewError}{" "}
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              style={{ background: "none", border: "none", color: "#dc2626", fontWeight: 700, textDecoration: "underline", cursor: "pointer", fontSize: 12, padding: 0 }}
            >
              Try again
            </button>
          </div>
        )}

        {!previewLoading && !previewError && preview && (
          <>
            <p style={line}>{num(counts.adminsToDelete)} admin accounts will be deleted and their emails freed</p>
            <p style={line}>
              {num(counts.membersToRelease)} members become free personal accounts (their own learning history stays with them)
            </p>
            <p style={line}>All courses, files, videos, batches, assessments and live sessions of this organization are deleted</p>
            <p style={{ ...line, fontWeight: 700 }}>This cannot be undone</p>

            {switchedOff && (
              <div role="alert" style={errBox}>
                Permanent delete is switched off on the server
              </div>
            )}
            {blocked && (
              <div role="alert" style={errBox}>
                {preview.reason || "This organization cannot be deleted permanently right now."}
              </div>
            )}
            {alreadyPurged && !blocked && (
              <div role="alert" style={errBox}>
                This organization was already permanently deleted.
              </div>
            )}
          </>
        )}

        <label htmlFor="purge-org-name" style={label}>
          Type the organization name to confirm
        </label>
        <input
          id="purge-org-name"
          type="text"
          value={typedName}
          onChange={(e) => setTypedName(e.target.value)}
          disabled={submitting}
          autoComplete="off"
          style={inputStyle}
        />

        <label htmlFor="purge-org-password" style={label}>
          Your password
        </label>
        <input
          id="purge-org-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={submitting}
          autoComplete="off"
          style={inputStyle}
        />

        {error && (
          <div role="alert" style={errBox}>
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            style={{
              flex: 1,
              padding: "9px 0",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              background: inputBg,
              color: txtMain,
              border: `1px solid ${border}`,
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!canConfirm}
            style={{
              flex: 1,
              padding: "9px 0",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              background: "#dc2626",
              color: "#fff",
              border: "none",
              cursor: canConfirm ? "pointer" : "not-allowed",
              opacity: canConfirm ? 1 : 0.5,
            }}
          >
            {submitting ? "Deleting…" : PURGE_BUTTON}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PurgeOrganizationDialog;
