"use client";
// Finance on the real API (Step 10b, 10C): won deals, mismatches, discounts. Read only. Amounts arrive in paise.
import InsightsList, { dash, when } from "../shared/InsightsList";
import { Head, productLabel, rupeesFromPaise } from "../shared/apiUi";
import { PATHS } from "../shared/insightsApi";
import s from "../leads/leads.module.css";

const col = (key, label, render, extra) => ({ key, label, render, ...extra });
const money = (key) => (r) => rupeesFromPaise(r[key]);
const rowId = (r) => `${r.leadId || r.quoteId || "row"}-${r.quoteNumber || ""}-${r.occurredAt || r.paidAt || r.createdAt || ""}-${r.type || ""}`;

function Page({ title, text, children }) {
  return <div className={s.page}><Head title={title} text={text} />{children}</div>;
}

export function RealWonDeals() {
  return (
    <Page title="Won deals" text="Deals that were won or paid. Read only.">
      <InsightsList path={PATHS.wonDeals} rowKey={rowId} empty="No won deals yet." columns={[
        col("companyName", "Company", (r) => dash(r.companyName), { primary: true }),
        col("interest", "Product", (r) => (r.interest ? productLabel(r.interest) : "-")),
        col("ownerName", "Owner", (r) => dash(r.ownerName)),
        col("quoteNumber", "Quote", (r) => dash(r.quoteNumber)),
        col("planCode", "Plan", (r) => dash(r.planCode)),
        col("seats", "Seats", (r) => dash(r.seats), { numeric: true }),
        col("quoted", "Quoted", money("quotedAmountPaise"), { numeric: true }),
        col("paid", "Paid", money("paidAmountPaise"), { numeric: true }),
        col("paidAt", "Paid on", (r) => when(r.paidAt)),
        col("wonAt", "Won on", (r) => when(r.wonAt)),
      ]} />
    </Page>
  );
}

const MISMATCH_LABELS = {
  WRONG_AMOUNT: "Payment rejected (wrong amount or currency)",
  NEEDS_REVIEW: "Needs review",
  STORED_DIFFERENCE: "Saved amount differs from the quote",
};

export function RealMismatches() {
  return (
    <Page title="Mismatches" text="Payments that do not match the deal. Older rejected payments show no amounts.">
      <InsightsList path={PATHS.mismatches} rowKey={rowId} empty="No mismatches." columns={[
        col("companyName", "Company", (r) => dash(r.companyName), { primary: true }),
        col("type", "What happened", (r) => MISMATCH_LABELS[r.type] || dash(r.type)),
        col("quoteNumber", "Quote", (r) => dash(r.quoteNumber)),
        col("quoted", "Quoted", money("quotedAmountPaise"), { numeric: true }),
        col("paid", "Paid", money("paidAmountPaise"), { numeric: true }),
        col("diff", "Difference", money("differencePaise"), { numeric: true }),
        col("occurredAt", "When", (r) => when(r.occurredAt)),
        col("note", "Note", (r) => dash(r.note)),
      ]} />
    </Page>
  );
}

const APPROVAL_LABELS = {
  PENDING: "Waiting for approval",
  APPROVED: "Approved",
  NOT_REQUIRED: "Not needed",
  NOT_APPROVED: "Not approved",
  NOT_RECORDED: "No approver saved",
};

export function RealDiscounts() {
  return (
    <Page title="Discounts" text="Every quote with a discount, in any status. Read only.">
      <InsightsList path={PATHS.discounts} rowKey={(r) => r.quoteId} empty="No discounts given." columns={[
        col("companyName", "Company", (r) => dash(r.companyName), { primary: true }),
        col("quoteNumber", "Quote", (r) => dash(r.quoteNumber)),
        col("quoteStatus", "Quote status", (r) => dash(r.quoteStatus)),
        col("list", "List price", money("listPricePaise"), { numeric: true }),
        col("discountPercent", "Discount", (r) => (r.discountPercent == null ? "-" : `${Number(r.discountPercent)}%`), { numeric: true }),
        col("final", "Final amount", money("finalAmountPaise"), { numeric: true }),
        col("approval", "Approval", (r) => APPROVAL_LABELS[r.approval] || dash(r.approval)),
        col("approvedByName", "Approved by", (r) => dash(r.approvedByName)),
        col("createdByName", "Made by", (r) => dash(r.createdByName)),
        col("createdAt", "Made on", (r) => when(r.createdAt)),
      ]} />
    </Page>
  );
}
