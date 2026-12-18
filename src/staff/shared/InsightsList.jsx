"use client";
// One read-only, server-paged table for the Step 10b endpoints. No edit buttons on purpose.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { LoadError, PagedPager, Skel, useLoad } from "./apiUi";
import { getInsight } from "./insightsApi";
import s from "../leads/leads.module.css";

export const dash = (v) => (v === null || v === undefined || v === "" ? "-" : v);
export const when = (iso) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true }) : "-";

// Heading is optional (a page with two lists gives each its own small heading).
export default function InsightsList({ path, columns, rowKey, empty = "Nothing here yet.", size = 20, heading, note }) {
  const [page, setPage] = useState(0);
  const { data, loading, error, status, reload } = useLoad(() => getInsight(path, page, size), [path, page, size]);
  return (
    <section>
      {heading ? <h2>{heading}</h2> : null}
      {note ? <p className={s.subtitle}>{note}</p> : null}
      {error ? <LoadError error={error} status={status} onRetry={reload} />
        : !data ? <Skel />
          : (
            <div aria-busy={loading}>
              <ResponsiveTable rowKey="_k" rows={(data.content || []).map((r, i) => ({ ...r, _k: `${typeof rowKey === "function" ? rowKey(r) : r[rowKey]}-${i}` }))} empty={empty} columns={columns} />
              <PagedPager data={data} onPage={setPage} />
            </div>
          )}
    </section>
  );
}
