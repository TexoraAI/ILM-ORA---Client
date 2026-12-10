"use client";

// CleanupStatusPanel.jsx
// "Cleanup status" panel for a PURGED organization (details page).
// Reads GET /organizations/{id}/purge-preview and shows preview.acks:
// one line per service {service, status "OK"|"ERROR", s3Failed, error}.
// Missing fields are treated as null/0.

import React, { useCallback, useEffect, useState } from "react";
import authService from "../../services/authService";
import { purgeErrorMessage } from "./orgClosed";

const CleanupStatusPanel = ({ orgId, dark = false }) => {
  const [acks, setAcks] = useState(null); // null = not loaded yet
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!orgId) return Promise.resolve();
    setLoading(true);
    setError("");
    return authService
      .getOrganizationPurgePreview(orgId)
      .then((data) => setAcks(Array.isArray(data?.acks) ? data.acks : []))
      .catch((err) => {
        console.error("Cleanup status failed:", err?.response?.status);
        setError(purgeErrorMessage(err, "preview"));
      })
      .finally(() => setLoading(false));
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const border = dark ? "rgba(255,255,255,0.08)" : "#e2e8f0";
  const txtMain = dark ? "#e5e7eb" : "#1e293b";
  const txtSub = dark ? "#94a3b8" : "#64748b";

  return (
    <div
      style={{
        marginTop: 10,
        padding: "10px 12px",
        borderRadius: 10,
        border: `1px solid ${border}`,
        maxWidth: 420,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: txtMain }}>Cleanup status</div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: "3px 10px",
            borderRadius: 6,
            border: `1px solid ${border}`,
            background: "transparent",
            color: txtMain,
            cursor: loading ? "not-allowed" : "pointer",
            opacity: loading ? 0.6 : 1,
          }}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" style={{ marginTop: 6, fontSize: 12, color: "#dc2626" }}>
          {error}
        </div>
      )}

      {!error && acks === null && loading && (
        <div style={{ marginTop: 6, fontSize: 12, color: txtSub }}>Loading…</div>
      )}

      {!error && acks !== null && acks.length === 0 && (
        <div style={{ marginTop: 6, fontSize: 12, color: txtSub }}>Waiting for services...</div>
      )}

      {!error &&
        acks !== null &&
        acks.map((a, i) => {
          const ok = String(a?.status ?? "").toUpperCase() === "OK";
          const s3Failed = typeof a?.s3Failed === "number" ? a.s3Failed : 0;
          return (
            <div key={`${a?.service ?? "service"}-${i}`} style={{ marginTop: 6, fontSize: 12, color: txtMain }}>
              <span style={{ fontWeight: 600 }}>{a?.service ?? "—"}</span>
              {": "}
              <span style={{ fontWeight: 700, color: ok ? "#16a34a" : "#dc2626" }}>
                {a?.status ? String(a.status).toUpperCase() : "—"}
              </span>
              {s3Failed > 0 && <span style={{ color: "#dc2626" }}>{`, s3Failed: ${s3Failed}`}</span>}
              {!ok && a?.error && (
                <div style={{ fontSize: 11, color: txtSub, marginTop: 2 }}>{String(a.error)}</div>
              )}
            </div>
          );
        })}
    </div>
  );
};

export default CleanupStatusPanel;
