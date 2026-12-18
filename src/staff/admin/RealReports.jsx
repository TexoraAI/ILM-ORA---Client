"use client";
// Manager reports (Step 10b): by executive and by product. Super admin and Sales manager; others get 403.
import InsightsList, { dash } from "../shared/InsightsList";
import { Head, productLabel, rupeesFromPaise } from "../shared/apiUi";
import { PATHS } from "../shared/insightsApi";
import s from "../leads/leads.module.css";

const col = (key, label, render, extra) => ({ key, label, render, ...extra });

export default function RealReports() {
  return (
    <div className={s.page}>
      <Head title="Reports" text="Leads that are not archived, counted for their current owner. Money is from recorded payments." />
      <InsightsList heading="By executive" path={PATHS.executives} rowKey="userId" size={100} empty="No executives yet." columns={[
        col("name", "Executive", (r) => `${r.name}${r.removed ? " (removed)" : r.blocked ? " (blocked)" : ""}`, { primary: true }),
        col("leads", "Leads", (r) => r.leads, { numeric: true }),
        col("won", "Won", (r) => r.won, { numeric: true }),
        col("lost", "Lost", (r) => r.lost, { numeric: true }),
        col("wonPercent", "Won %", (r) => (r.wonPercent == null ? "-" : `${r.wonPercent}%`), { numeric: true }),
        col("late", "Late", (r) => r.late, { numeric: true }),
        col("wonValue", "Won value", (r) => rupeesFromPaise(r.wonValuePaise), { numeric: true }),
      ]} />
      <InsightsList heading="By product" path={PATHS.products} rowKey="interest" size={100} empty="No products yet." columns={[
        col("interest", "Product", (r) => (r.interest === "UNSPECIFIED" ? "Not specified" : dash(productLabel(r.interest))), { primary: true }),
        col("leads", "Leads", (r) => r.leads, { numeric: true }),
        col("won", "Won", (r) => r.won, { numeric: true }),
        col("wonValue", "Won value", (r) => rupeesFromPaise(r.wonValuePaise), { numeric: true }),
      ]} />
    </div>
  );
}
