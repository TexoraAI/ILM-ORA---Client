"use client";
// Manager: logins that are still held, or handed over but not fully sent. Release asks for a second click.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { ErrorBox, Head, Skel, errText, fmt, useLoad } from "../shared/apiUi";
import { listHolds, releaseHold } from "./onboardingApi";
import s from "../leads/leads.module.css";

export default function HeldLogins({ version }) {
  const { data, loading, error, reload } = useLoad(listHolds, [version]);
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");

  const release = async (row) => {
    setBusy(true);
    setFailed("");
    try {
      await releaseHold(row.organizationId);
      setConfirmId(null);
      reload();
    } catch (err) {
      setFailed(errText(err));
    } finally {
      setBusy(false);
    }
  };

  const action = (r) => {
    if (!r.held) return "Not fully sent";
    if (confirmId !== r.organizationId) {
      return <button type="button" className={s.btnGhost} onClick={() => setConfirmId(r.organizationId)}>Release</button>;
    }
    return (
      <span className={s.filters}>
        <span>Let {r.adminEmail} sign in? The plan does not start.</span>
        <button type="button" className={s.btnPrimary} disabled={busy} onClick={() => release(r)}>Yes, release</button>
        <button type="button" className={s.btnGhost} disabled={busy} onClick={() => setConfirmId(null)}>Cancel</button>
      </span>
    );
  };

  return (
    <>
      <Head title="Held logins" text="Paid customers whose admin cannot sign in yet, or whose hand over was not fully sent." />
      {failed ? <ErrorBox message={failed} /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <ResponsiveTable rowKey="organizationId" rows={data || []} empty="No held logins." columns={[
          { key: "company", label: "Company", primary: true },
          { key: "adminName", label: "Admin" },
          { key: "adminEmail", label: "Email" },
          { key: "heldAt", label: "Held since", render: (r) => fmt(r.heldAt) },
          { key: "action", label: "Login", render: action },
        ]} />
      )}
    </>
  );
}
