"use client";

// Count cards, seats line, ignored columns and the problems table.
// Used for the check (mode "check") and for the finished import (mode "result").
import { AlertTriangle } from "lucide-react";
import s from "./csvImport.module.css";
import { countItems } from "./csvHelpers";
import ProblemsTable from "./ProblemsTable";

const TONE_CLASS = { ok: s.toneOk, warn: s.toneWarn, bad: s.toneBad, neutral: "" };

// items: [{ key, label, value, tone }]
export function CountCards({ items }) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return null;
  return (
    <ul className={s.counts}>
      {list.map((i) => (
        <li key={i.key} className={`${s.countCard} ${TONE_CLASS[i.tone] || ""}`}>
          <span className={s.countValue}>{i.value}</span>
          <span className={s.countLabel}>{i.label}</span>
        </li>
      ))}
    </ul>
  );
}

function seatPart(label, seat) {
  if (!seat) return null;
  const b = seat.remainingBefore === null || seat.remainingBefore === undefined ? "—" : seat.remainingBefore;
  const a = seat.remainingAfter === null || seat.remainingAfter === undefined ? "—" : seat.remainingAfter;
  return `${label} ${b} to ${a}`;
}

export default function DryRunResult({ result, mode = "check" }) {
  if (!result) return null;
  const isResult = mode === "result";
  const parts = [
    seatPart("students", result.seats && result.seats.students),
    seatPart("trainers", result.seats && result.seats.trainers),
  ].filter(Boolean);
  const seatWarn = result.noSeats > 0;
  const ignored = Array.isArray(result.ignoredColumns) ? result.ignoredColumns : [];

  return (
    <div className={s.resultBlock}>
      <CountCards items={countItems(result, mode)} />

      <p className={s.legend}>
        {isResult ? "Created" : "Will be created"}: new accounts inside your organization (a set-password email is
        sent). Invitations: existing individual accounts get a pending invitation and accept it themselves.
        Skipped: already a member, already invited, or repeated in the file.
      </p>

      {parts.length > 0 ? (
        <p className={`${s.seatsLine} ${seatWarn ? s.seatsWarn : ""}`} role={seatWarn ? "status" : undefined}>
          {seatWarn ? <AlertTriangle size={16} aria-hidden="true" /> : null}
          <span>
            Seats: {parts.join(", ")}
            {seatWarn ? ". Some rows have no free seat." : ""}
          </span>
        </p>
      ) : null}

      {ignored.length > 0 ? <p className={s.ignored}>Ignored columns: {ignored.join(", ")}</p> : null}

      <h3 className={s.subTitle}>Problems</h3>
      <ProblemsTable problems={result.problems} truncated={result.problemsTruncated} />
    </div>
  );
}
