"use client";
import { getKra } from "../api/internApi";
import { Loaded, Table } from "./data";
import { col } from "./InternSections";

export const MEASURES = {
  COURSE_COMPLETION: ["Course completion", "Approved items compared with items expected by today"],
  QUALITY: ["Quality of work", "Average score on approved content (needs 2+ items)"],
  ON_TIME: ["On-time delivery", "Items on time (a returned item must be fixed within 2 days)"],
  CHECK_INS: ["Daily check-ins", "Days checked in out of working days since joining"],
  MANAGER_REVIEW: ["Manager weekly review", "Average weekly rating x 20"],
};
const LEVELS = { ROLE_MODEL: "5 Role Model", EXCEEDS: "4 Exceeds", MEETS: "3 Meets Expectations", DEVELOPING: "2 Developing", NEEDS_COACHING: "1 Needs Coaching" };

// Shows what the server sent. Nothing is calculated here.
export function KraView({ kra }) {
  const weeks = kra.weeks || [];
  const last = weeks[weeks.length - 1]?.week;
  return (
    <div className="space-y-3">
      <Table rowKey="key" rows={kra.measures || []} emptyTitle="No measures" columns={[
        col("measure", "Measure", (m) => MEASURES[m.key]?.[0] || m.key), col("what", "What it measures", (m) => MEASURES[m.key]?.[1] || "-"),
        col("weight", "Weight", (m) => `${m.weight}%`), col("value", "Value", (m) => (m.value == null ? "n/a" : `${Math.round(m.value)}%`)),
      ]} />
      {kra.score == null ? <p className="m-0 text-sm">Not enough data yet.{kra.measuresUsed != null && ` ${kra.measuresUsed} of 5 measures have data.`}{kra.enoughData !== undefined && " KRA starts after 3 measures and 10 working days."}</p>
        : <p className="m-0 text-sm">KRA today <strong>{kra.score}/100</strong> - {LEVELS[kra.level] || "-"}</p>}
      <h3 className="m-0 text-sm font-semibold">Week by week</h3>
      <Table rowKey="week" pageSize={24} rows={weeks} emptyTitle="No weeks yet" columns={[
        col("week", "Week"), col("score", "KRA at week end", (w) => w.score ?? (w.week === last ? "running" : "-")),
        col("rating", "Manager rating", (w) => w.rating ?? "-"), col("note", "Manager note", (w) => w.note || "-"),
      ]} />
    </div>
  );
}

export const KraBox = ({ internId }) => (
  <Loaded k={`kra-${internId}`} load={() => getKra(internId)}>{(kra) => <KraView kra={kra} />}</Loaded>
);
