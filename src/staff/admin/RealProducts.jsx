"use client";
// Products on the real API (Step 11b): GET /auth/staff/products. The 8 products, who covers each, and a warning where nobody does.
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import Pill from "../shared/Pill";
import { Head, LoadError, Skel, productLabel, useLoad } from "../shared/apiUi";
import { getProductCover, staffEditHref } from "./adminViewApi";
import s from "../leads/leads.module.css";

// Blocked or removed people do not count as cover, so they are greyed and tagged.
function Person({ p }) {
  const tags = [p.removed ? "removed" : null, p.blocked && !p.removed ? "blocked" : null, p.away ? "away" : null].filter(Boolean);
  const inactive = p.removed || p.blocked;
  return (
    <span style={{ display: "inline-block", marginRight: 12, opacity: inactive ? 0.55 : 1 }}>
      <Link href={staffEditHref(p)} className={s.companyLink}>{p.name}</Link>
      {tags.length ? <small> ({tags.join(", ")})</small> : null}
    </span>
  );
}

export default function RealProducts() {
  const { data, loading, error, status, reload } = useLoad(getProductCover, []);
  const uncovered = (data || []).filter((r) => r.uncovered);
  return (
    <div className={s.page}>
      <Head title="Products" text="Who covers each product. Away staff still count; blocked and removed staff do not. Click a name to edit their products." />
      {error ? <LoadError error={error} status={status} onRetry={reload} />
        : loading && !data ? <Skel /> : (
          <>
            {uncovered.length ? (
              <div className={s.errorBox} role="alert">
                <p className={s.errorText}>
                  Nobody covers {uncovered.map((r) => productLabel(r.product)).join(", ")}. New leads for {uncovered.length === 1 ? "this product" : "these products"} cannot be routed to a person.
                </p>
              </div>
            ) : null}
            <ResponsiveTable rowKey="product" rows={data || []} empty="No products." columns={[
              { key: "product", label: "Product", primary: true, render: (r) => productLabel(r.product) },
              { key: "active", label: "Active cover", numeric: true, render: (r) => r.activeCount },
              { key: "status", label: "Status", render: (r) => (r.uncovered
                ? <Pill tone="red">Nobody covers this</Pill>
                : <Pill tone="green">Covered</Pill>) },
              { key: "all", label: "Tagged in total", numeric: true, render: (r) => r.coverCount },
              { key: "staff", label: "Covered by", render: (r) => ((r.staff || []).length
                ? (r.staff || []).map((p) => <Person key={p.id} p={p} />)
                : "Nobody") },
            ]} />
          </>
        )}
    </div>
  );
}
