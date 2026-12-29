// Columns for each paged work list. A cell is [heading, render(row)]. leadCell opens the view-only lead page.
import Link from "next/link";
import s from "@/staff/leads/leads.module.css";
import { fmt, productLabel } from "@/staff/shared/apiUi";
import { stageLabel, sourceLabel, interestLabel } from "@/staff/leads/leadConstants";

export const words = (v) => (v ? String(v).charAt(0) + String(v).slice(1).toLowerCase().replace(/_/g, " ") : "-");
const yes = (v) => (v ? "Yes" : "No");
const day = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "-");
const money = (paise, currency) =>
  paise == null ? "-" : (paise / 100).toLocaleString("en-IN", { style: "currency", currency: currency || "INR" });

const leadCell = (label = "company") => ["Lead", (r) => {
  const text = r[label] || r.contactName || (r.leadId ? "Open lead" : "-");
  if (!r.leadId || r.leadArchived) return r.leadArchived ? `${text} (archived)` : text;
  return <Link className={s.companyLink} href={`/staff/sales/all-leads/${r.leadId}`}>{text}</Link>;
}];

const demos = [
  leadCell(), ["Interest", (r) => interestLabel(r.interest) || "-"], ["Starts", (r) => fmt(r.startsAt)],
  ["Status", (r) => words(r.status)], ["Demo person", (r) => r.demoUserName || "-"], ["Booked by", (r) => r.bookedByName || "-"],
];

export const LISTS = {
  leads: { label: "Leads", columns: [leadCell(), ["Contact", (r) => r.contactName || "-"], ["Stage", (r) => stageLabel(r.stage)],
    ["Source", (r) => sourceLabel(r.source)], ["Open", (r) => yes(r.open)], ["Assigned", (r) => fmt(r.assignedAt)]] },
  calls: { label: "Calls", columns: [leadCell(), ["Outcome", (r) => words(r.outcome)], ["Two way", (r) => yes(r.twoWay)],
    ["Note", (r) => r.note || "-"], ["When", (r) => fmt(r.occurredAt)]] },
  emails: { label: "Emails", columns: [leadCell(), ["Subject", (r) => r.subject || "-"], ["Status", (r) => words(r.status)],
    ["Sent", (r) => fmt(r.sentAt)]] },
  "demos-booked": { label: "Demos booked", columns: demos },
  demos: { label: "Demos", columns: demos },
  quotes: { label: "Quotes", columns: [["Quote", (r) => r.quoteNumber || "-"], leadCell(), ["Status", (r) => words(r.status)],
    ["Plan", (r) => r.planCode || "-"], ["Seats", (r) => r.seats ?? "-"], ["Amount", (r) => money(r.finalAmountPaise, r.currency)],
    ["Their part", (r) => [r.createdByPerson && "Created", r.approvedByPerson && "Approved"].filter(Boolean).join(", ") || "-"],
    ["Created", (r) => fmt(r.createdAt)]] },
  customers: { label: "Customers", columns: [leadCell(), ["Status", (r) => words(r.status)], ["Assigned to them", (r) => yes(r.assignedToPerson)],
    ["Steps done", (r) => `${r.stepsDone} of ${r.stepsTotal}`], ["Ticked by them", (r) => r.stepsTickedByPerson], ["Due", (r) => fmt(r.dueAt)]] },
  issues: { label: "Issues", columns: [["Customer", (r) => r.customer || "-"], ["Product", (r) => productLabel(r.product)],
    ["Priority", (r) => words(r.priority)], ["Status", (r) => words(r.status)], ["Text", (r) => r.text || "-"],
    ["Their part", (r) => [r.assignedToPerson && "Assigned", r.createdByPerson && "Created", r.resolvedByPerson && "Resolved"].filter(Boolean).join(", ") || "-"],
    ["Created", (r) => fmt(r.createdAt)]] },
  "tasks-given": { label: "Tasks given", columns: [["Task", (r) => r.title], ["Note", (r) => r.note || "-"], ["Given to", (r) => r.assigneeName || "-"],
    ["Status", (r) => words(r.status)], ["Due", (r) => day(r.dueOn)], leadCell("leadName")] },
  "teaching-leads": { label: "Teaching leads", columns: [leadCell(), ["Stage", (r) => stageLabel(r.stage)],
    ["Owner", (r) => r.ownerName || "Unassigned"], ["Worked by them", (r) => yes(r.workedByPerson)], ["Created", (r) => fmt(r.createdAt)]] },
};
