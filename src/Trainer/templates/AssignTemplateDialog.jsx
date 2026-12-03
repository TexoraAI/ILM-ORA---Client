"use client";

// Assign a template to one or more of the trainer's batches.
// Per-batch result: done / already assigned / error. "Assign again" sends force:true.
// Mount it only while open (the parent renders it when a template is picked).
import React, { useCallback, useState } from "react";
import { RotateCcw } from "lucide-react";
import { FONT_SIZE, FONT_WEIGHT, Button } from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import { getTrainerBatches } from "@/services/batchService";
import { assignTemplate } from "@/services/templateService";
import { parsePlanError } from "@/services/planErrorHandler";
import { Chip, EmptyState, ErrorState, LoadingState, apiErrorMessage, cardStyle, modalVars, usePracticeTheme } from "@/Student/practice/practiceShared";
import { leftText, limitBlocked, useRequest } from "./templateShared";

const toBatch = (b) => ({ id: String(b?.id ?? b?.batchId), name: b?.batchName || b?.name || `Batch ${b?.id ?? b?.batchId}` });

export default function AssignTemplateDialog({ template, assignsLimit, onClose, onChanged, onPlanError }) {
  const { t } = usePracticeTheme();
  const fetchBatches = useCallback(async () => {
    const res = await getTrainerBatches();
    return (Array.isArray(res) ? res : res?.items || []).map(toBatch);
  }, []);
  const batches = useRequest(fetchBatches, "batches");

  const [selected, setSelected] = useState([]);
  const [results, setResults] = useState({}); // batchId -> { status, message }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const assignedIds = new Set(template.assignedBatches.map((a) => String(a.batchId)));
  const isAssigned = (id) => assignedIds.has(id) || results[id]?.status === "done" || results[id]?.status === "already";
  const blocked = limitBlocked(assignsLimit);
  const list = batches.data || [];

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const run = async (ids, force) => {
    setBusy(true);
    setError("");
    try {
      const out = await assignTemplate(template.id, { batchIds: ids, force });
      setResults((prev) => ({ ...prev, ...Object.fromEntries(out.map((r) => [String(r.batchId), r])) }));
      setSelected((s) => s.filter((id) => !ids.includes(id)));
      onChanged?.();
    } catch (err) {
      const plan = parsePlanError(err);
      if (plan) {
        onPlanError?.(plan);
      } else {
        const message = apiErrorMessage(err, "Could not assign this template.");
        setResults((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, { status: "error", message }])) }));
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const assignSelected = () => {
    const fresh = selected.filter((id) => !isAssigned(id));
    const stale = selected.filter((id) => isAssigned(id));
    if (stale.length) {
      setResults((prev) => ({
        ...prev,
        ...Object.fromEntries(stale.map((id) => [id, { status: "already", message: "" }])),
      }));
      setSelected((s) => s.filter((id) => !stale.includes(id)));
    }
    if (fresh.length) run(fresh, false);
  };

  const rowStatus = (id) => {
    const r = results[id];
    if (r) return r;
    return assignedIds.has(id) ? { status: "already", message: "" } : null;
  };

  return (
    <ResponsiveModal
      open
      onClose={busy ? undefined : onClose}
      title="Assign template"
      maxWidth={560}
      panelStyle={modalVars(t)}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Close</Button>
          <Button onClick={assignSelected} disabled={busy || blocked || selected.length === 0}>
            {busy ? "Assigning…" : `Assign${selected.length ? ` (${selected.length})` : ""}`}
          </Button>
        </>
      }
    >
      <div style={{ display: "grid", gap: 12 }}>
        <div>
          <p style={{ margin: 0, fontWeight: FONT_WEIGHT.semibold, color: t.text, overflowWrap: "anywhere" }}>{template.title}</p>
          <div style={{ marginTop: 8 }}>
            <Chip t={t} tone={blocked ? "danger" : "neutral"}>{leftText("Assigns left this month", assignsLimit)}</Chip>
          </div>
          {blocked ? (
            <p role="alert" style={{ margin: "8px 0 0", fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
              You have no assigns left this month. Upgrade your plan to assign more.
            </p>
          ) : null}
        </div>

        {error ? (
          <p role="alert" style={{ margin: 0, fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>{error}</p>
        ) : null}

        {batches.status === "loading" && !batches.data ? <LoadingState t={t} label="Loading your batches…" /> : null}
        {batches.status === "error" ? <ErrorState t={t} message={batches.error} onRetry={batches.reload} /> : null}
        {batches.status === "ready" && list.length === 0 ? (
          <EmptyState t={t} title="No batches yet" message="Batches assigned to you will show here." />
        ) : null}

        {list.length > 0 ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {list.map((b) => {
              const st = rowStatus(b.id);
              const checked = selected.includes(b.id);
              return (
                <li
                  key={b.id}
                  style={{ ...cardStyle(t), padding: "10px 12px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: 10, flex: "1 1 160px", minWidth: 0, cursor: busy ? "not-allowed" : "pointer" }}>
                    <input type="checkbox" checked={checked} disabled={busy} onChange={() => toggle(b.id)} />
                    <span style={{ color: t.text, fontSize: FONT_SIZE.body, overflowWrap: "anywhere" }}>{b.name}</span>
                  </label>
                  {st?.status === "done" ? <Chip t={t} tone="success">Assigned</Chip> : null}
                  {st?.status === "already" ? (
                    <>
                      <Chip t={t} tone="warning">Already assigned</Chip>
                      <Button size="sm" variant="secondary" icon={RotateCcw} disabled={busy || blocked} onClick={() => run([b.id], true)}>
                        Assign again
                      </Button>
                    </>
                  ) : null}
                  {st?.status === "error" ? (
                    <>
                      <Chip t={t} tone="danger">Error</Chip>
                      <Button size="sm" variant="secondary" disabled={busy || blocked} onClick={() => run([b.id], false)}>Retry</Button>
                      {st.message ? (
                        <span style={{ flexBasis: "100%", fontSize: FONT_SIZE.caption, color: t.overdueText, overflowWrap: "anywhere" }}>{st.message}</span>
                      ) : null}
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </ResponsiveModal>
  );
}
