"use client";
// Routing rules on the real API (Step 11b): GET /auth/sales/routing/rules.
// Per product: the rotation order, the next person highlighted, people who cannot take a lead greyed with the reason.
// 404: product routing is switched off.
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import Pill from "../shared/Pill";
import { Head, LoadError, Skel, productLabel, useLoad } from "../shared/apiUi";
import { getRoutingRules } from "./adminViewApi";
import s from "../leads/leads.module.css";

const OFF_TEXT = "Product routing is switched off, so there are no routing rules to show. Turn it on in CRM settings.";

// Why this person is skipped for a new lead.
const reasons = (p) => [p.away ? "Away" : null, p.atLimit ? `At limit (${p.openLeads} of ${p.maxWorkload} open leads)` : null].filter(Boolean);

function ProductBlock({ product }) {
  const next = (product.staff || []).find((p) => p.id === product.nextUserId);
  const dim = (p, node) => (p.eligible ? node : <span style={{ opacity: 0.55 }}>{node}</span>);
  return (
    <section style={{ marginBottom: 24 }}>
      <h2>{productLabel(product.product)}</h2>
      <p className={s.subtitle}>
        {product.nobodyAvailable
          ? <Pill tone="red">Nobody can take a lead now</Pill>
          : <>Next: <strong>{next ? next.name : "-"}</strong>. {product.eligibleCount} can take a lead now.</>}
      </p>
      <ResponsiveTable rowKey="id" rows={product.staff || []} empty="Nobody is tagged for this product." columns={[
        { key: "order", label: "Order", numeric: true, render: (p) => dim(p, p.turnOrder ?? "-") },
        { key: "name", label: "Person", primary: true, render: (p) => dim(p, (
          <span style={p.id === product.nextUserId ? { fontWeight: 700 } : undefined}>
            {p.name}{p.id === product.nextUserId ? " " : ""}{p.id === product.nextUserId ? <Pill tone="green">Next</Pill> : null}
          </span>
        )) },
        { key: "load", label: "Open leads", numeric: true, render: (p) => dim(p, `${p.openLeads} of ${p.maxWorkload}`) },
        { key: "state", label: "Status", render: (p) => (p.eligible
          ? <Pill tone="green">Can take a lead</Pill>
          : <Pill tone="amber">{reasons(p).join(", ") || "Cannot take a lead"}</Pill>) },
      ]} />
    </section>
  );
}

export default function RealRouting() {
  const { data, loading, error, status, reload } = useLoad(getRoutingRules, []);
  return (
    <div className={s.page}>
      <Head title="Routing rules" text={data ? `Leads go round each product's sales executives in this order. Default limit: ${data.defaultWorkload} open leads.` : "Who gets the next lead, per product. Read only."} />
      {error ? <LoadError error={error} status={status} onRetry={reload} offText={OFF_TEXT} />
        : loading && !data ? <Skel /> : (
          data.routingEnabled === false
            ? <div className={s.emptyBox} role="status"><p className={s.emptyTitle}>{OFF_TEXT}</p></div>
            : (data.products || []).map((p) => <ProductBlock key={p.product} product={p} />)
        )}
    </div>
  );
}
