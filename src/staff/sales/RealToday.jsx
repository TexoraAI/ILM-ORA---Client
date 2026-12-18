"use client";
// "Today" on the real API (Step 11a): GET /today. Leads that need attention today and today's demos.
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import Pill from "../shared/Pill";
import { Head, LoadError, PagedPager, Skel, productLabel, useLoad } from "../shared/apiUi";
import { asPaged, getToday } from "./salesViewApi";
import { leadRowColumns } from "./leadRowColumns";
import { formatWhenIst } from "../deal/quoteConstants";
import s from "../leads/leads.module.css";

export default function RealToday() {
  const [page, setPage] = useState(0);
  const { data, loading, error, status, reload } = useLoad(() => getToday(page, 20), [page]);
  const paged = data ? asPaged(data, "items") : null;
  const demos = (data && data.demos) || [];

  return (
    <div className={s.page}>
      <Head title="Today" text="What needs your attention today." />
      {error ? <LoadError error={error} status={status} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <>
          <h2 className={s.title} style={{ fontSize: "1.05rem" }}>Leads to work on ({data.total})</h2>
          <ResponsiveTable rowKey="id" rows={paged.content} columns={leadRowColumns({ showReason: true, showOwner: false })} empty="Nothing needs you today." />
          <PagedPager data={paged} onPage={setPage} />
          <h2 className={s.title} style={{ fontSize: "1.05rem" }}>Demos today ({data.demosTotal})</h2>
          <ResponsiveTable rowKey="id" rows={demos} empty="No demos today." columns={[
            { key: "company", label: "Company", primary: true, render: (r) => <Link href={`/staff/leads/${encodeURIComponent(r.leadId)}`} className={s.companyLink}>{r.company}</Link> },
            { key: "interest", label: "Interest", render: (r) => productLabel(r.interest) },
            { key: "startsAt", label: "Starts", render: (r) => formatWhenIst(r.startsAt) },
            { key: "person", label: "Demo person", render: (r) => r.demoUserName || <Pill tone="amber">No person</Pill> },
          ]} />
          {data.demosTotal > demos.length ? <p className={s.subtitle}>Showing {demos.length} of {data.demosTotal} demos. The rest are under Demos booked.</p> : null}
        </>
      )}
    </div>
  );
}
