"use client";
// Columns for the lead lines of GET /today and GET /leads/late (LeadRow).
import Link from "next/link";
import Pill from "../shared/Pill";
import { productLabel } from "../shared/apiUi";
import { formatWhenIst } from "../deal/quoteConstants";
import { stageLabel, stageTone } from "../leads/leadConstants";
import s from "../leads/leads.module.css";

const REASONS = { OVERDUE: ["Overdue", "red"], NEW: ["New", "blue"], FOLLOW_UP: ["Follow-up", "amber"] };

export function leadRowColumns({ showReason = false, showOwner = true } = {}) {
  return [
    { key: "company", label: "Company", primary: true, render: (r) => <Link href={`/staff/leads/${encodeURIComponent(r.id)}`} className={s.companyLink}>{r.company}</Link> },
    { key: "contact", label: "Contact", render: (r) => r.contactName || "-" },
    { key: "interest", label: "Interest", render: (r) => productLabel(r.interest) },
    { key: "stage", label: "Stage", render: (r) => <Pill tone={stageTone(r.stage)}>{stageLabel(r.stage)}</Pill> },
    ...(showReason ? [{ key: "reason", label: "Why today", render: (r) => { const x = REASONS[r.reason]; return x ? <Pill tone={x[1]}>{x[0]}</Pill> : "-"; } }] : []),
    ...(showOwner ? [{ key: "owner", label: "Owner", render: (r) => r.ownerName || <Pill tone="amber">Unassigned</Pill> }] : []),
    { key: "due", label: "Stage due", render: (r) => formatWhenIst(r.stageDueAt) },
    { key: "next", label: "Next follow-up", render: (r) => formatWhenIst(r.nextFollowUpAt) },
    { key: "late", label: "Late", render: (r) => (r.late ? <Pill tone="red">Late</Pill> : "-") },
  ];
}
