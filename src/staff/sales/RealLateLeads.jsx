"use client";
// "Late" on the real API (Step 11a): GET /leads/late. Managers only (the server answers 403 otherwise).
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Head, LoadError, PagedPager, Skel, useLoad } from "../shared/apiUi";
import { INTEREST_LABELS, INTEREST_ORDER } from "../leads/leadConstants";
import { asPaged, listLateLeads } from "./salesViewApi";
import { leadRowColumns } from "./leadRowColumns";
import s from "../leads/leads.module.css";

export default function RealLateLeads() {
  const [page, setPage] = useState(0);
  const [product, setProduct] = useState("");
  const { data, loading, error, status, reload } = useLoad(() => listLateLeads({ product, page, size: 20 }), [page, product]);
  const paged = data ? asPaged(data) : null;
  return (
    <div className={s.page}>
      <Head title="Late" text="Leads whose stage time or follow-up is overdue." />
      <div className={s.filters}>
        <select className={s.select} aria-label="Product" value={product} onChange={(e) => { setProduct(e.target.value); setPage(0); }}>
          <option value="">All products</option>
          {INTEREST_ORDER.map((p) => <option key={p} value={p}>{INTEREST_LABELS[p] || p}</option>)}
        </select>
      </div>
      {error ? <LoadError error={error} status={status} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <ResponsiveTable rowKey="id" rows={paged.content} columns={leadRowColumns()} empty="No late leads." />
      )}
      {paged ? <PagedPager data={paged} onPage={setPage} /> : null}
    </div>
  );
}
