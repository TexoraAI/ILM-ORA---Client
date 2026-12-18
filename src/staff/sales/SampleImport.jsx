"use client";
// Sample CSV import: Industry and Interest are required. The real importer is unchanged.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { PI, areaCall, areaRead } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import PageHead from "./PageHead";
import s from "../leads/leads.module.css";

export default function SampleImport() {
  const actor = useActor();
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const { data: columns } = useData(() => areaRead("sales", "csvColumns"), []);

  const readFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setText(await file.text());
    setResult(null);
  };
  const run = async () => setResult(await areaCall("sales", "importCsv", actor, text));

  return (
    <div className={s.page}>
      <PageHead title="CSV import" description={PI["CSV import"]} />
      <ResponsiveTable rowKey="name" rows={columns || []} columns={[
        { key: "name", label: "Column", primary: true },
        { key: "needed", label: "Needed", render: (c) => (c.needed ? "Yes" : "No") },
      ]} />
      <div className={s.formGrid}>
        <label className={s.field}><span className={s.label}>CSV file</span><input className={s.input} type="file" accept=".csv,text/csv" onChange={readFile} /></label>
        <label className={`${s.field} ${s.fieldFull}`}><span className={s.label}>Or paste the rows, with the column names on the first line</span>
          <textarea className={s.textarea} rows={6} value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} />
        </label>
        <button type="button" className={s.btnPrimary} disabled={!text.trim()} onClick={run}>Import leads</button>
      </div>
      {result ? <p className={s.notice} role="status">{result.message}</p> : null}
      {result?.problems.length ? (
        <ResponsiveTable rowKey="row" rows={result.problems} columns={[
          { key: "row", label: "Row", primary: true },
          { key: "problem", label: "Problem" },
        ]} />
      ) : null}
    </div>
  );
}
