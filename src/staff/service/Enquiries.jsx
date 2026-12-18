"use client";
// Enquiries from existing customers (Step 8c). Message, name and phone come from a public form: plain text only.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { STAFF_MOCK } from "../data/mockFlag";
import { useCrmFlags } from "../data/crmFlags";
import { ErrorBox, Head, PAGE_SIZE, Pager, Skel, Tabs, errText, fmt, productLabel, useLoad } from "../shared/apiUi";
import { closeEnquiry, listEnquiries } from "./issuesApi";
import s from "../leads/leads.module.css";

function List() {
  const [view, setView] = useState("open");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const { data, loading, error, reload } = useLoad(() => listEnquiries(view, page, PAGE_SIZE), [view, page]);
  const rows = data || [];

  const close = async (id) => {
    setBusy(true);
    setFailed("");
    try {
      await closeEnquiry(id);
    } catch (err) {
      setFailed(errText(err));
    } finally {
      setBusy(false);
      reload();
    }
  };

  return (
    <>
      <Tabs tabs={[["open", "Open"], ["closed", "Closed"]]} value={view} onChange={(v) => { setView(v); setPage(0); }} />
      {failed ? <ErrorBox message={failed} /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <ResponsiveTable rowKey="id" rows={rows} empty="No enquiries here." columns={[
          { key: "company", label: "Company", primary: true },
          { key: "contact", label: "Contact", render: (r) => [r.contactName, r.email, r.phone].filter(Boolean).join(", ") },
          { key: "product", label: "Product", render: (r) => productLabel(r.product) },
          { key: "message", label: "Message", render: (r) => <span style={{ whiteSpace: "pre-wrap" }}>{r.message}</span> },
          { key: "agentName", label: "Agent", render: (r) => r.agentName || "Unassigned" },
          { key: "createdAt", label: "Received", render: (r) => fmt(r.createdAt) },
          view === "open"
            ? { key: "close", label: "", render: (r) => <button type="button" className={s.btnGhost} disabled={busy} onClick={() => close(r.id)}>Close</button> }
            : { key: "closedAt", label: "Closed", render: (r) => fmt(r.closedAt) },
        ]} />
      )}
      <Pager page={page} count={rows.length} onPage={setPage} />
    </>
  );
}

export default function Enquiries() {
  const flags = useCrmFlags();
  return (
    <div className={s.page}>
      <Head title="Enquiries" text="New requests from existing customers." />
      {!flags.loaded ? <Skel /> : !STAFF_MOCK && flags.enquiries ? <List /> : <p className={s.muted}>Enquiries are not switched on.</p>}
    </div>
  );
}
