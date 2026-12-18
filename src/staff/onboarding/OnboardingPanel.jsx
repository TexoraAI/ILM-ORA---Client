"use client";
// One onboarding: contact, demo notes, setup steps, features, hand over (with Retry) and, for managers, reassign.
import { useCallback, useEffect, useRef, useState } from "react";
import { useStaff } from "@/staff/StaffContext";
import { DialogShell } from "../leads/StageDialog";
import { ErrorBox, Reassign, Skel, errText, fmt, productLabel } from "../shared/apiUi";
import * as api from "./onboardingApi";
import s from "../leads/leads.module.css";

const SENDS = [["inviteSent", "Set password invite"], ["guideSent", "Guide email"], ["featuresSent", "Features"]];

export default function OnboardingPanel({ id, onClose, onChanged }) {
  const { can } = useStaff();
  const [item, setItem] = useState(null);
  const [hold, setHold] = useState(null); // null: no hand over record for this onboarding (404)
  const [holdReady, setHoldReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setItem(await api.getOne(id));
    } catch (err) {
      setError(errText(err));
      return;
    }
    try {
      setHold(await api.getHandover(id));
    } catch (err) {
      setHold(null);
      if (err?.response?.status !== 404) setError(errText(err));
    }
    setHoldReady(true);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Runs one change. A 409 (complete, or edited by someone else) reloads and keeps the server message.
  const act = async (call, apply) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      apply(await call());
      onChanged();
    } catch (err) {
      const message = errText(err);
      if (err?.response?.status === 409) await load();
      setError(message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const open = item?.status === "OPEN";
  const toggleFeature = (code, on) => {
    const codes = item.features.filter((f) => (f.code === code ? on : f.selected)).map((f) => f.code);
    act(() => api.setFeatures(id, codes), setItem);
  };
  const unsent = hold?.handedOverAt ? SENDS.filter(([key]) => !hold[key]) : [];
  const allDone = Boolean(item?.steps?.length) && item.steps.every((step) => step.done);
  const mayHandOver = can("onboarding:view") || can("onboarding:manage");
  const afterHandOver = (result) => (result?.handedOverAt ? setHold(result) : load());
  const handOverNow = () => {
    if (!window.confirm(`Hand over ${item.company} to service? This sends the login and guide to the customer.`)) return;
    act(() => api.handOver(id), afterHandOver);
  };

  return (
    <DialogShell title={item?.company || "Onboarding"} onClose={onClose} busy={busy} wide
      footer={<button type="button" className={s.btnGhost} onClick={onClose} disabled={busy}>Close</button>}>
      {error ? <ErrorBox message={error} onRetry={load} /> : null}
      {!item ? (error ? null : <Skel />) : (
        <>
          <p className={s.muted}>
            {productLabel(item.interest)}{item.planCode ? `, plan ${item.planCode}` : ""}{item.seats ? `, ${item.seats} seats` : ""}.
            {" "}Paid {fmt(item.paidAt)}. Due {fmt(item.dueAt)}.{item.delayed ? " Delayed." : ""}
            {item.completedAt ? ` Completed ${fmt(item.completedAt)}.` : ""}
          </p>
          <p>{[item.contactName, item.contactEmail, item.contactPhone, item.industry].filter(Boolean).join(", ")}</p>
          <p className={s.muted}>Agent: {item.agentName || "Unassigned"}</p>

          {item.demo ? (
            <section>
              <h3 className={s.label}>From the demo</h3>
              {item.demo.interestLevel ? <p>Interest level: {String(item.demo.interestLevel).toLowerCase()}</p> : null}
              {item.demo.notes ? <p>{item.demo.notes}</p> : null}
              {item.demo.promisedFeatures ? <p>Promised: {item.demo.promisedFeatures}</p> : null}
            </section>
          ) : null}

          <section>
            <h3 className={s.label}>Setup steps</h3>
            {item.steps.map((step) => (
              <label key={step.id} className={s.toggle}>
                <input type="checkbox" checked={step.done} disabled={busy} onChange={(e) => act(() => api.setStep(id, step.id, e.target.checked), setItem)} />
                <span>{step.title}</span>
              </label>
            ))}
          </section>

          {item.features.length ? (
            <section>
              <h3 className={s.label}>Features</h3>
              {!open ? <p className={s.subtitle}>Untick a step to reopen this onboarding and change features.</p> : null}
              {item.features.map((f) => (
                <label key={f.code} className={s.toggle}>
                  <input type="checkbox" checked={f.selected} disabled={busy || !open} onChange={(e) => toggleFeature(f.code, e.target.checked)} />
                  <span>{f.label}</span>
                </label>
              ))}
            </section>
          ) : null}

          {holdReady && (hold || allDone) ? (
            <section>
              <h3 className={s.label}>Hand over</h3>
              {hold?.handedOverAt ? (
                <p role="status">Handed over to service {fmt(hold.handedOverAt)}. Plan ends {hold.termEndsOn || "-"}.
                  {unsent.length ? ` Not sent yet: ${unsent.map(([, label]) => label.toLowerCase()).join(", ")}.` : " Everything was sent."}
                </p>
              ) : (
                <p>
                  {hold ? (hold.held ? "The customer’s admin cannot sign in yet." : "The login has been released. The plan has not started.") : "All setup steps are done."}
                  {!allDone ? " Tick every step first." : ""}
                </p>
              )}
              {!hold?.handedOverAt && allDone && mayHandOver ? (
                <button type="button" className={s.btnPrimary} disabled={busy} onClick={handOverNow}>Hand over to service</button>
              ) : null}
              {unsent.length ? (
                <button type="button" className={s.btnPrimary} disabled={busy} onClick={() => act(() => api.handOver(id), afterHandOver)}>Retry</button>
              ) : null}
            </section>
          ) : null}

          {can("onboarding:manage") && open ? (
            <Reassign role="ONBOARDING_AGENT" product={item.interest === "CUSTOM" ? null : item.interest} current={item.agentId} busy={busy}
              onReassign={(agentId) => act(() => api.reassign(id, agentId), setItem)} />
          ) : null}
        </>
      )}
    </DialogShell>
  );
}
