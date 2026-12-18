"use client";
// "Pipeline" on the real API (Step 11a): GET /pipeline. Each stage button opens the leads list for that stage.
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Head, LoadError, Skel, rupeesFromPaise, useLoad } from "../shared/apiUi";
import { INTEREST_LABELS, INTEREST_ORDER, stageLabel } from "../leads/leadConstants";
import { getPipeline } from "./salesViewApi";
import s from "../leads/leads.module.css";

export default function RealPipeline() {
  const [product, setProduct] = useState("");
  const { data, loading, error, status, reload } = useLoad(() => getPipeline(product), [product]);
  const stages = (data && data.stages) || [];
  return (
    <div className={s.page}>
      <Head title="Pipeline" text="Team leads by stage. Click a stage to open its leads." />
      <div className={s.filters}>
        <select className={s.select} aria-label="Product" value={product} onChange={(e) => setProduct(e.target.value)}>
          <option value="">All products</option>
          {INTEREST_ORDER.map((p) => <option key={p} value={p}>{INTEREST_LABELS[p] || p}</option>)}
        </select>
      </div>
      {error ? <LoadError error={error} status={status} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <>
          <div className={s.tabs}>
            {stages.map((x) => (
              <Link key={x.stage} href={`/staff/leads?stage=${encodeURIComponent(x.stage)}`} className={s.tab}>
                {stageLabel(x.stage)}: {x.leads} ({rupeesFromPaise(x.amountPaise)})
              </Link>
            ))}
          </div>
          <ResponsiveTable rowKey="stage" rows={stages} empty="No leads in the pipeline." columns={[
            { key: "stage", label: "Stage", primary: true, render: (x) => <Link href={`/staff/leads?stage=${encodeURIComponent(x.stage)}`} className={s.companyLink}>{stageLabel(x.stage)}</Link> },
            { key: "leads", label: "Leads", numeric: true, render: (x) => x.leads },
            { key: "amount", label: "Quoted value", numeric: true, render: (x) => rupeesFromPaise(x.amountPaise) },
          ]} />
          <p className={s.subtitle}>Total: {data.totalLeads} leads, {rupeesFromPaise(data.totalAmountPaise)}.</p>
        </>
      )}
    </div>
  );
}
