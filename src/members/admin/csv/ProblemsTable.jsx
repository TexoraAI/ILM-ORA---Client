"use client";

// Problem rows of a check, a result or an import detail. Every text is rendered as plain text.
// Columns: Line (line number in the file, header = line 1), Status, Field, Message.
import m from "../members.module.css";
import s from "./csvImport.module.css";
import { statusLabel, statusTone } from "./csvHelpers";

export const TRUNCATED_MESSAGE =
  "Only the first 200 problems are shown. Download the full report after importing.";

const TONE_CLASS = { ok: m.chipOk, warn: m.chipWarn, bad: m.chipBad, neutral: "" };

export function StatusPill({ status }) {
  const tone = statusTone(status);
  return <span className={`${m.chip} ${TONE_CLASS[tone] || ""}`}>{statusLabel(status)}</span>;
}

export default function ProblemsTable({ problems, truncated = false, emptyText = "No problems found." }) {
  const rows = Array.isArray(problems) ? problems : [];
  return (
    <div className={s.problems}>
      {rows.length === 0 ? (
        <p className={s.mutedLine}>{emptyText}</p>
      ) : (
        <div className={s.problemsBox} tabIndex={0} role="region" aria-label="Problems (scrolls sideways on small screens)">
          <table className={s.problemsTable}>
            <thead>
              <tr>
                <th scope="col">Line</th>
                <th scope="col">Status</th>
                <th scope="col">Field</th>
                <th scope="col">Message</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={i}>
                  <td className={s.lineCell}>{p.line === null || p.line === undefined ? "—" : p.line}</td>
                  <td>
                    <StatusPill status={p.status} />
                  </td>
                  <td>{p.field || "—"}</td>
                  <td className={s.messageCell}>{p.message || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {truncated ? (
        <p className={s.truncNote} role="status">
          {TRUNCATED_MESSAGE}
        </p>
      ) : null}
    </div>
  );
}
