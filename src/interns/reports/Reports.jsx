"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { orgDay } from "../names";
import { numbersText } from "../ui/numbers";
import { peopleHref, roleHref } from "../routes";
import { Box, Loaded, Table } from "../ui/data";
import { FormGrid, SelectField, TextField } from "../ui/form";
import { col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";
import { Empty } from "../ui/states";

const PERIODS = [{ value: "DAY", label: "Day" }, { value: "WEEK", label: "Week" }, { value: "MONTH", label: "Month" }];
const orNa = (v, unit = "") => (v == null ? "n/a" : `${v}${unit}`);
const options = (list) => [{ value: "", label: "All" }, ...list.map((p) => ({ value: String(p.userId), label: p.name }))];

const ReportCard = ({ r }) => (
  <article className="border-t border-(--im-border) py-3 first:border-t-0">
    <h3 className="m-0 text-sm font-semibold">{r.type === "DAILY" ? "Daily" : "Weekly"} report, {r.date}, {r.observerName}</h3>
    {r.remark && <p className="my-1 break-words text-sm">{r.remark}</p>}
    <Table rowKey="internUserId" rows={r.rows} emptyTitle="No rows" columns={[
      col("internName", "Intern"), col("numbers", "System numbers", (x) => numbersText(x.numbers)), col("note", "Observer wrote"),
    ]} />
  </article>
);

function Results({ data, people, openIntern }) {
  return (
    <>
      <Box title="Observer reports">
        {data.missingDaily?.length > 0 && <p className="mt-0 text-sm font-semibold text-(--im-danger)">Daily report not sent: {data.missingDaily.map((m) => `${m.observerName}${m.date ? ` (${m.date})` : ""}`).join(", ")}</p>}
        {data.reports?.length ? data.reports.map((r) => <ReportCard key={r.id} r={r} />) : <Empty title="No reports for this filter." />}
      </Box>
      {!data.teams?.length ? <Empty title="No teams yet" /> : data.teams.map((t) => {
        const rows = (t.rows || []).map((r) => ({ ...r, ...r.numbers }));
        // Section 11C columns are shown only when the server sends them.
        const has = (key) => rows.some((r) => r[key] !== undefined);
        const extra = (key, label, render) => (has(key) ? [col(key, label, render)] : []);
        return (
          <Box key={t.teamId} title={`${people.find((p) => p.teamId === t.teamId)?.teamName || "Team"}, week ${t.week} of ${t.totalWeeks}`}>
            <Table rowKey="internUserId" rows={rows} emptyTitle="No active interns" columns={[
              col("internName", "Intern"), ...extra("competencyName", "Competency", (r) => r.competencyName || "-"),
              col("checkIns", "Check-ins"), col("hours", "Hours"), col("uploads", "Uploaded"), col("tasksDone", "Tasks done"),
              ...extra("approvedTotal", "Approved total", (r) => r.approvedTotal ?? "-"),
              ...extra("onPacePercent", "On pace", (r) => orNa(r.onPacePercent, "%")), col("kra", "KRA", (r) => orNa(r.kra)),
              col("open", "", (r) => <Button size="sm" variant="secondary" aria-label={`Open ${r.internName}`} onClick={() => openIntern(r.internUserId)}>Open</Button>),
            ]} />
          </Box>
        );
      })}
    </>
  );
}

// area: "admin" | "manager". onNavigate changes the page without a reload.
export default function Reports({ area, onNavigate }) {
  const [f, setF] = useState({ period: "DAY", date: orgDay(), observerUserId: "", internUserId: "" });
  const set = (key) => (v) => setF((x) => ({ ...x, [key]: v }));
  const openIntern = (uid) => onNavigate(area === "admin" ? peopleHref("interns", uid) : `${roleHref(area, "my-interns")}?intern=${encodeURIComponent(uid)}`);
  return (
    <>
      {area === "manager" && <PageHeader title="Reports" subtitle="Observer reports and team numbers." />}
      <Loaded k={`report-filters-${area}`} load={() => api.getReportFilters(area)}>
        {({ observers, people }) => (
          <>
            <Box>
              <FormGrid>
                <SelectField label="Period" value={f.period} onChange={set("period")} options={PERIODS} />
                <TextField label="Date" hint="Week = 7 days ending on this date." type="date" value={f.date} onChange={(v) => set("date")(v || orgDay())} />
                <SelectField label="Observer" value={f.observerUserId} onChange={set("observerUserId")} options={options(observers)} />
                <SelectField label="Intern" value={f.internUserId} onChange={set("internUserId")} options={options(people)} />
              </FormGrid>
            </Box>
            <Loaded k={`reports-${area}-${Object.values(f).join("-")}`} load={() => api.getReports(area, f)}>
              {(data) => <Results data={data} people={people} openIntern={openIntern} />}
            </Loaded>
          </>
        )}
      </Loaded>
    </>
  );
}
