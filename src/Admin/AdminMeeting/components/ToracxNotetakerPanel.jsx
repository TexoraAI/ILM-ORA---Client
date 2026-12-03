"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Copy, Check, KeyRound, RefreshCw, Trash2, ArrowLeft } from "lucide-react";
import PageHead from "./PageHead";
import {
  getToracxStatus,
  createToracxApiKey,
  revokeToracxApiKey,
  toracxErrorInfo,
} from "../../../services/toracxService";

const fmt = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString();
};

const rowStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: 12,
  padding: "8px 0",
  flexWrap: "wrap",
};

function ConfirmDialog({ title, text, confirmLabel, danger, busy, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={() => !busy && onCancel()}
    >
      <div
        className="section-card"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth: 420, width: "100%", margin: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <b style={{ display: "block", marginBottom: 8 }}>{title}</b>
        <p className="muted" style={{ margin: "0 0 16px" }}>
          {text}
        </p>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button
            ref={cancelRef}
            type="button"
            className="btn-ghost btn-sm"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={onConfirm}
            disabled={busy}
            style={danger ? { background: "#dc2626", borderColor: "#dc2626" } : undefined}
          >
            {busy ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ToracxNotetakerPanel({ onBack }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [blocked, setBlocked] = useState(false); // 403 / NO_ORGANIZATION
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [confirm, setConfirm] = useState(null); // "replace" | "remove" | null
  const [newKey, setNewKey] = useState(""); // shown once, state only
  const [copied, setCopied] = useState(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const keyInputRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadStatus = useCallback(() => {
    setLoading(true);
    setLoadError("");
    getToracxStatus()
      .then((res) => {
        if (!mountedRef.current) return;
        setStatus(res.data || { connected: false });
        setBlocked(false);
      })
      .catch((err) => {
        if (!mountedRef.current) return;
        const info = toracxErrorInfo(err);
        setLoadError(info.message);
        setBlocked(info.blocked);
      })
      .finally(() => mountedRef.current && setLoading(false));
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const run = async (fn) => {
    if (busyRef.current) return; // no double submit
    busyRef.current = true;
    setBusy(true);
    setActionError("");
    try {
      await fn();
    } catch (err) {
      if (!mountedRef.current) return;
      const info = toracxErrorInfo(err);
      setActionError(info.message);
      if (info.blocked) setBlocked(true);
    } finally {
      busyRef.current = false;
      if (mountedRef.current) {
        setBusy(false);
        setConfirm(null);
      }
    }
  };

  const doCreate = () =>
    run(async () => {
      const res = await createToracxApiKey();
      if (!mountedRef.current) return;
      setNewKey(res.data?.api_key || "");
      setCopied(false);
      setStatus({
        connected: true,
        key_prefix: res.data?.prefix || null,
        created_at: res.data?.created_at || null,
        last_used_at: null,
      });
    });

  const doRemove = () =>
    run(async () => {
      await revokeToracxApiKey();
      if (!mountedRef.current) return;
      setNewKey("");
      setStatus({ connected: false, key_prefix: null, created_at: null, last_used_at: null });
    });

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(newKey);
      setCopied(true);
    } catch {
      // Fallback: select the text so the user can press Ctrl/Cmd+C.
      keyInputRef.current?.select();
      setActionError("Could not copy automatically. The key is selected, press Ctrl+C to copy it.");
    }
  };

  const connected = !!status?.connected;

  return (
    <div className="ws-content">
      <PageHead
        title="ToRA CX Notetaker"
        subtitle="Let the ToRA CX AI notetaker write transcripts and notes for your meetings."
        actions={
          onBack ? (
            <button type="button" className="btn-ghost btn-sm" onClick={onBack}>
              <ArrowLeft size={14} /> Back to Integrations
            </button>
          ) : null
        }
      />

      {loading && (
        <section className="section-card">
          <span className="muted">Loading...</span>
        </section>
      )}

      {!loading && loadError && (
        <section className="section-card" role="alert">
          <b>Could not load the integration</b>
          <p className="muted" style={{ margin: "6px 0 12px" }}>
            {loadError}
          </p>
          {!blocked && (
            <button type="button" className="btn-ghost btn-sm" onClick={loadStatus}>
              Try again
            </button>
          )}
        </section>
      )}

      {!loading && !loadError && (
        <section className="section-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Bot size={20} />
            <b>API key</b>
            {connected ? (
              <span className="connected-tag">
                <span className="dot" /> Connected
              </span>
            ) : (
              <span className="muted">Not connected</span>
            )}
          </div>

          {connected ? (
            <div>
              <div style={rowStyle}>
                <span className="muted">Key prefix</span>
                <b>{status?.key_prefix || "-"}</b>
              </div>
              <div style={rowStyle}>
                <span className="muted">Created</span>
                <b>{fmt(status?.created_at) || "-"}</b>
              </div>
              <div style={rowStyle}>
                <span className="muted">Last used</span>
                <b>{fmt(status?.last_used_at) || "Never used"}</b>
              </div>
            </div>
          ) : (
            <p className="muted" style={{ margin: "4px 0 8px" }}>
              No key yet. Create one and paste it into ToRA CX.
            </p>
          )}

          {newKey && (
            <div
              role="status"
              style={{
                margin: "14px 0",
                padding: 12,
                borderRadius: 10,
                border: "1px solid var(--brand, #7c3aed)",
              }}
            >
              <b style={{ display: "block", marginBottom: 6 }}>
                Copy this key now. You will not be able to see it again.
              </b>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  ref={keyInputRef}
                  readOnly
                  value={newKey}
                  aria-label="New ToRA CX API key"
                  onFocus={(e) => e.target.select()}
                  autoComplete="off"
                  spellCheck={false}
                  style={{ flex: "1 1 240px", minWidth: 0, fontFamily: "monospace" }}
                />
                <button type="button" className="btn-primary btn-sm" onClick={copyKey}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => {
                    setNewKey("");
                    setCopied(false);
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {actionError && (
            <p role="alert" style={{ color: "#dc2626", margin: "10px 0" }}>
              {actionError}
            </p>
          )}

          {!blocked && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
              {connected ? (
                <>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => setConfirm("replace")}
                  >
                    <RefreshCw size={14} /> Replace key
                  </button>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() => setConfirm("remove")}
                  >
                    <Trash2 size={14} /> Remove key
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  disabled={busy}
                  onClick={doCreate}
                >
                  <KeyRound size={14} /> {busy ? "Creating..." : "Create key"}
                </button>
              )}
            </div>
          )}

          <p className="muted" style={{ margin: "16px 0 4px" }}>
            Paste this key in ToRA CX under Meetings → Settings → Notetaker.
          </p>
          <p className="muted" style={{ margin: 0 }}>
            The ToRA CX notetaker joins as a listen-only participant, and a red recording badge is
            shown to everyone in the meeting.
          </p>
        </section>
      )}

      {confirm === "replace" && (
        <ConfirmDialog
          title="Replace the key?"
          text="The current key stops working immediately. ToRA CX will need the new key."
          confirmLabel="Replace key"
          busy={busy}
          onConfirm={doCreate}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === "remove" && (
        <ConfirmDialog
          title="Remove the key?"
          text="ToRA CX will lose access to your meetings immediately."
          confirmLabel="Remove key"
          danger
          busy={busy}
          onConfirm={doRemove}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
