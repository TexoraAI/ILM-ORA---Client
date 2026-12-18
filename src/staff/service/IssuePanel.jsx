"use client";
// One issue: full text, resolve or reopen and, for managers, assign.
import { useRef, useState } from "react";
import { useStaff } from "@/staff/StaffContext";
import { DialogShell } from "../leads/StageDialog";
import { ErrorBox, Reassign, Skel, errText, fmt, productLabel, useLoad } from "../shared/apiUi";
import * as api from "./issuesApi";
import s from "../leads/leads.module.css";

export default function IssuePanel({ id, onClose, onChanged }) {
  const { can } = useStaff();
  const { data: item, error, reload } = useLoad(() => api.getIssue(id), [id]);
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const act = async (call) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailed("");
    try {
      await call();
      reload();
      onChanged();
    } catch (err) {
      setFailed(errText(err));
      if (err?.response?.status === 409) reload();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const open = item?.status === "OPEN";
  return (
    <DialogShell title={item?.organizationName || "Issue"} onClose={onClose} busy={busy} wide
      footer={<>
        <button type="button" className={s.btnGhost} onClick={onClose} disabled={busy}>Close</button>
        {item ? (
          <button type="button" className={s.btnPrimary} disabled={busy} onClick={() => act(() => (open ? api.resolveIssue(id) : api.reopenIssue(id)))}>
            {open ? "Resolve" : "Reopen"}
          </button>
        ) : null}
      </>}>
      {failed ? <ErrorBox message={failed} /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : !item ? <Skel /> : (
        <>
          <p className={s.muted}>
            {productLabel(item.product)}, {item.priority.toLowerCase()} priority, from {item.source.toLowerCase()}.
            {" "}Raised {fmt(item.createdAt)}. {item.resolvedAt ? `Resolved ${fmt(item.resolvedAt)}.` : `Due ${fmt(item.dueAt)}.${item.late ? " Late." : ""}`}
          </p>
          <p style={{ whiteSpace: "pre-wrap" }}>{item.text}</p>
          <p className={s.muted}>Agent: {item.agentName || "Unassigned"}</p>
          {can("issues:manage") && open ? (
            <Reassign role="SERVICE_AGENT" product={item.product} current={item.agentId} busy={busy}
              note="This also moves the customer’s other open issues for this product."
              onReassign={(agentId) => act(() => api.reassignIssue(id, agentId))} />
          ) : null}
        </>
      )}
    </DialogShell>
  );
}
