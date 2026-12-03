"use client";

// CSV import tab of the Members hub: the wizard on top, the import history below.
// Takes no props. The history reloads after a real import finishes.
import { useCallback, useState } from "react";
import CsvWizard from "./csv/CsvWizard";
import ImportHistory from "./csv/ImportHistory";
import m from "./members.module.css";
import s from "./csv/csvImport.module.css";

export default function CsvImportTab() {
  const [historyKey, setHistoryKey] = useState(0);
  const onImported = useCallback(() => setHistoryKey((k) => k + 1), []);

  return (
    <div className={`${m.themed} ${s.root}`}>
      <CsvWizard onImported={onImported} />
      <ImportHistory reloadKey={historyKey} />
    </div>
  );
}
