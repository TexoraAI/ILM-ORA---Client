"use client";

// CSV import (managers only). The backend does NOT use multipart: the CSV is the raw request body with
// Content-Type text/csv (see LeadImportController). Two calls to the same endpoint:
//   1) POST /auth/sales/imports?dryRun=true  -> checks every row, writes nothing (the "preview").
//   2) POST /auth/sales/imports?dryRun=false&confirmLawfulBasis=true -> really creates the leads. Rows with problems are
//      skipped, the good rows are created. The file is sent a second time (the browser re-reads it); nothing is parsed
//      on the client.
// Limits shown on screen come from LeadImportService / CsvParser: 512 KB, 1000 data rows, 40 columns, 2000 characters per
// cell, UTF-8, comma separated. Only the first 200 problems are returned by the server and rendered here.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, Download, FileText, Upload } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { DialogShell } from "@/staff/leads/StageDialog";
import { formatWhen } from "@/staff/work/workConstants";
import { checkImport, downloadCsv, getImportDetail, listImports, runImport } from "./managerApi";
import shared from "@/staff/leads/leads.module.css";
import styles from "./manager.module.css";

const MAX_BYTES = 512 * 1024; // LeadImportService.MAX_BODY_BYTES
const MAX_ROWS = 1000; // CsvParser.MAX_DATA_ROWS
const MAX_COLUMNS = 40;
const MAX_FIELD = 2000;
const RENDER_CAP = 200; // problems drawn on screen (the server also stops at 200)
const REQUIRED_COLUMNS = ["company_name", "contact_name", "email"];
const OPTIONAL_COLUMNS = [
  "phone",
  "role_title",
  "website",
  "industry",
  "company_size",
  "country",
  "need_summary",
  "learners_count",
  "trainers_count",
  "current_tool",
  "timeline",
  "budget_range",
  "campaign",
  "referrer_name",
  "owner_email",
];
const HISTORY_SIZE = 10;
const DETAIL_SIZE = 50;

const ROW_STATUS = {
  CREATED: { label: "Created", tone: "green" },
  SKIPPED_DUPLICATE: { label: "Skipped: already a lead", tone: "amber" },
  SKIPPED_DUPLICATE_IN_FILE: { label: "Skipped: repeated in file", tone: "amber" },
  INVALID: { label: "Invalid", tone: "red" },
  FAILED: { label: "Could not save", tone: "red" },
};
const IMPORT_STATUS = {
  RUNNING: { label: "Running", tone: "amber" },
  DONE: { label: "Done", tone: "green" },
  FAILED: { label: "Failed", tone: "red" },
};

const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const count = (v) => n(v).toLocaleString("en-IN");

function Badge({ map, value }) {
  const entry = map[value] || { label: value ? String(value).replace(/_/g, " ").toLowerCase() : "-", tone: "gray" };
  return <span className={`${styles.badge} ${styles[`tone_${entry.tone}`] || ""}`}>{entry.label}</span>;
}

function sizeText(bytes) {
  if (bytes < 1024) return `${bytes} bytes`;
  return `${(bytes / 1024).toLocaleString("en-IN", { maximumFractionDigits: 1 })} KB`;
}

// Hands a blob to the browser as a file download.
function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ProblemsTable({ problems, totalProblems }) {
  const shown = problems.slice(0, RENDER_CAP);
  const more = Math.max(totalProblems - shown.length, 0);
  if (shown.length === 0) return null;
  return (
    <div>
      <section className={`${styles.tableWrap} ${styles.stack}`}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.numHead}>
                Row
              </th>
              <th scope="col">Result</th>
              <th scope="col">Column</th>
              <th scope="col">Problem</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p, i) => (
              <tr key={`${p.row}-${i}`}>
                <td data-label="Row" className={styles.numCell}>
                  {p.row}
                </td>
                <td data-label="Result">
                  <Badge map={ROW_STATUS} value={p.status} />
                </td>
                <td data-label="Column" className={styles.mono}>
                  {p.field || "-"}
                </td>
                <td data-label="Problem" className={styles.wrapText}>
                  {p.message || "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {more > 0 ? (
        <p className={styles.muted} style={{ marginTop: 8 }}>
          and {count(more)} more
        </p>
      ) : null}
    </div>
  );
}

function SummaryGrid({ items }) {
  return (
    <div className={styles.summaryGrid}>
      {items.map((it) => (
        <div key={it.label} className={`${styles.summaryItem} ${it.good ? styles.summaryItemGood : ""} ${it.bad ? styles.summaryItemBad : ""}`}>
          <span className={styles.summaryNum}>{count(it.value)}</span>
          <span className={styles.summaryLabel}>{it.label}</span>
        </div>
      ))}
    </div>
  );
}

// Past import: its summary and the rows that were not created (page by page).
function DetailDialog({ importId, onClose }) {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const requestRef = useRef(0);

  const load = useCallback(async (p) => {
    const id = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const raw = await getImportDetail(importId, { page: p, size: DETAIL_SIZE });
      if (id !== requestRef.current) return;
      if (!raw || typeof raw !== "object" || !raw.rows || !Array.isArray(raw.rows.content)) throw new Error("Unexpected import response");
      setData(raw);
    } catch (err) {
      if (id !== requestRef.current) return;
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, [importId]);

  useEffect(() => {
    load(page);
    return () => {
      requestRef.current += 1;
    };
  }, [load, page]);

  const rows = data?.rows?.content || [];
  const totalPages = n(data?.rows?.totalPages);

  return (
    <DialogShell
      title="Import details"
      wide
      onClose={onClose}
      footer={
        <button type="button" className={shared.btnGhost} onClick={onClose}>
          Close
        </button>
      }
    >
      {error ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load(page)}>
            Retry
          </button>
        </div>
      ) : !data ? (
        <div className={styles.skelWrap} aria-hidden="true">
          <div className={styles.skelRow}>
            <div className={styles.skelLine} style={{ width: "40%" }} />
          </div>
        </div>
      ) : (
        <div className={`${styles.formStack} ${loading ? styles.refreshing : ""}`}>
          <p className={`${styles.dialogLead} ${styles.wrapText}`} style={{ margin: 0 }}>
            <strong>{data.fileName || "Unnamed file"}</strong> · <Badge map={IMPORT_STATUS} value={data.status} /> · {formatWhen(data.createdAt)}
            {data.createdByName ? ` · ${data.createdByName}` : ""}
          </p>
          <SummaryGrid
            items={[
              { label: "Rows in file", value: data.totalRows },
              { label: "Leads created", value: data.createdCount, good: true },
              { label: "Skipped", value: data.skippedCount },
              { label: "Invalid", value: data.invalidCount, bad: n(data.invalidCount) > 0 },
              { label: "Could not save", value: data.failedCount, bad: n(data.failedCount) > 0 },
            ]}
          />
          {rows.length === 0 ? (
            <p className={styles.muted}>No rows with problems.</p>
          ) : (
            <section className={`${styles.tableWrap} ${styles.stack}`}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col" className={styles.numHead}>
                      Row
                    </th>
                    <th scope="col">Result</th>
                    <th scope="col">Column</th>
                    <th scope="col">Problem</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={`${r.rowNumber}-${i}`}>
                      <td data-label="Row" className={styles.numCell}>
                        {r.rowNumber}
                      </td>
                      <td data-label="Result">
                        <Badge map={ROW_STATUS} value={r.status} />
                      </td>
                      <td data-label="Column" className={styles.mono}>
                        {r.field || "-"}
                      </td>
                      <td data-label="Problem" className={styles.wrapText}>
                        {r.message || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          {totalPages > 1 ? (
            <div className={styles.pager}>
              <button type="button" className={styles.btnGhost} disabled={page === 0 || loading} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
                Previous
              </button>
              <span className={styles.pagerText}>
                Page {page + 1} of {totalPages}
              </span>
              <button type="button" className={styles.btnGhost} disabled={page + 1 >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          ) : null}
        </div>
      )}
    </DialogShell>
  );
}

export default function ImportPage() {
  const fileInputId = useId();
  const inputRef = useRef(null);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ----- the file and the two steps -----
  const [file, setFile] = useState(null); // the File object (never read by this code)
  const [fileMeta, setFileMeta] = useState(null); // { size, lastModified } at the time of the check
  const [fileError, setFileError] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | checking | checked | importing | done
  const [checkResult, setCheckResult] = useState(null);
  const [doneResult, setDoneResult] = useState(null);
  const [runError, setRunError] = useState("");
  const [lawful, setLawful] = useState(false);
  const busyRef = useRef(false);

  const reset = () => {
    setFile(null);
    setFileMeta(null);
    setFileError("");
    setPhase("idle");
    setCheckResult(null);
    setDoneResult(null);
    setRunError("");
    setLawful(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const onPick = (e) => {
    if (busyRef.current) return;
    const picked = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setCheckResult(null);
    setDoneResult(null);
    setRunError("");
    setLawful(false);
    setPhase("idle");
    if (!picked) {
      setFile(null);
      setFileError("");
      return;
    }
    // Client checks only: extension and size. The file is not read here.
    if (!/\.csv$/i.test(picked.name)) {
      setFile(null);
      setFileError("Choose a file that ends in .csv.");
      return;
    }
    if (picked.size === 0) {
      setFile(null);
      setFileError("This file is empty.");
      return;
    }
    if (picked.size > MAX_BYTES) {
      setFile(null);
      setFileError(`This file is ${sizeText(picked.size)}. The limit is ${sizeText(MAX_BYTES)}. Split it into smaller files.`);
      return;
    }
    setFileError("");
    setFile(picked);
  };

  const check = async () => {
    if (!file || busyRef.current) return;
    busyRef.current = true;
    setPhase("checking");
    setRunError("");
    setCheckResult(null);
    setLawful(false);
    try {
      const raw = await checkImport(file);
      if (!mountedRef.current) return;
      if (!raw || typeof raw !== "object") throw new Error("Unexpected import response");
      setCheckResult(raw);
      setFileMeta({ size: file.size, lastModified: file.lastModified });
      setPhase("checked");
    } catch (err) {
      if (!mountedRef.current) return;
      setRunError(getServerMessage(err) || getApiErrorMessage(err));
      setPhase("idle");
    } finally {
      busyRef.current = false;
    }
  };

  const confirm = async () => {
    if (!file || busyRef.current) return;
    if (!lawful) {
      setRunError("Tick the box to confirm you may contact these people.");
      return;
    }
    // The file is read again by the browser for this second upload: refuse if it changed after the check.
    if (fileMeta && (file.size !== fileMeta.size || file.lastModified !== fileMeta.lastModified)) {
      setRunError("The file changed after it was checked. Choose it again and check it once more.");
      return;
    }
    busyRef.current = true;
    setPhase("importing");
    setRunError("");
    try {
      const raw = await runImport(file);
      if (!mountedRef.current) return;
      if (!raw || typeof raw !== "object") throw new Error("Unexpected import response");
      setDoneResult(raw);
      setPhase("done");
      loadHistory(0, { silent: true });
    } catch (err) {
      if (!mountedRef.current) return;
      setRunError(getServerMessage(err) || getApiErrorMessage(err));
      setPhase("checked");
      // a 5xx can leave a partly saved import: refresh the list so the manager can see it
      if (err?.response?.status >= 500) loadHistory(0, { silent: true });
    } finally {
      busyRef.current = false;
    }
  };

  // ----- downloads -----
  const [downloading, setDownloading] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const download = async (key, path, params) => {
    if (downloading) return;
    setDownloading(key);
    setDownloadError("");
    try {
      const { blob, fileName } = await downloadCsv(path, params);
      if (!mountedRef.current) return;
      saveBlob(blob, fileName);
    } catch (err) {
      if (!mountedRef.current) return;
      setDownloadError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (mountedRef.current) setDownloading("");
    }
  };

  // ----- past imports -----
  const [history, setHistory] = useState(null);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [detailId, setDetailId] = useState(null);
  const historyReqRef = useRef(0);

  const loadHistory = useCallback(async (p, { silent = false } = {}) => {
    const id = ++historyReqRef.current;
    if (!silent) setHistoryLoading(true);
    setHistoryError("");
    try {
      const raw = await listImports({ page: p, size: HISTORY_SIZE });
      if (id !== historyReqRef.current) return;
      if (!raw || !Array.isArray(raw.content)) throw new Error("Unexpected imports response");
      setHistory(raw);
      setHistoryPage(p);
    } catch (err) {
      if (id !== historyReqRef.current) return;
      setHistory(null);
      setHistoryError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === historyReqRef.current) setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory(0);
    return () => {
      historyReqRef.current += 1;
    };
  }, [loadHistory]);

  // ----- derived -----
  const wouldCreate = n(checkResult?.wouldCreate);
  const checkProblems = Array.isArray(checkResult?.problems) ? checkResult.problems : [];
  const checkProblemTotal = n(checkResult?.skippedDuplicates) + n(checkResult?.invalid) + n(checkResult?.failed);
  const ignored = Array.isArray(checkResult?.ignoredColumns) ? checkResult.ignoredColumns : [];
  const doneProblems = Array.isArray(doneResult?.problems) ? doneResult.problems : [];
  const doneProblemTotal = n(doneResult?.skippedDuplicates) + n(doneResult?.invalid) + n(doneResult?.failed);
  const busy = phase === "checking" || phase === "importing";

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>CSV import</h1>
          <p className={styles.subtitle}>Bring in leads from a CSV file. You see every problem before anything is saved.</p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => download("template", "/imports/template.csv")}
            disabled={Boolean(downloading)}
          >
            <Download size={16} aria-hidden="true" />
            {downloading === "template" ? "Downloading…" : "Download template"}
          </button>
        </div>
      </div>

      {downloadError ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{downloadError}</p>
          <button type="button" className={styles.btnGhost} onClick={() => setDownloadError("")}>
            Dismiss
          </button>
        </div>
      ) : null}

      <div className={styles.infoBox}>
        <p>
          <strong>File rules</strong>
        </p>
        <ul className={styles.limitsList}>
          <li>
            A .csv file up to {sizeText(MAX_BYTES)}, with up to {count(MAX_ROWS)} data rows and {MAX_COLUMNS} columns, saved as UTF-8 and separated by commas.
          </li>
          <li>The first row is the header. A cell can hold up to {count(MAX_FIELD)} characters.</li>
          <li>
            Required columns: <span className={styles.mono}>{REQUIRED_COLUMNS.join(", ")}</span>.
          </li>
          <li>
            Optional columns: <span className={styles.mono}>{OPTIONAL_COLUMNS.join(", ")}</span>. Other columns are ignored.
          </li>
          <li>Rows whose email already belongs to an open lead, or repeats earlier in the file, are skipped.</li>
        </ul>
      </div>

      {/* ---------- step 1: choose and check ---------- */}
      {phase !== "done" ? (
        <section className={styles.dropzone}>
          <Upload size={28} aria-hidden="true" />
          <label htmlFor={fileInputId} className={styles.label}>
            Choose a CSV file
          </label>
          <input
            id={fileInputId}
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className={styles.fileInput}
            onChange={onPick}
            disabled={busy}
          />
          {file ? (
            <p className={styles.fileName}>
              <FileText size={14} aria-hidden="true" /> {file.name} ({sizeText(file.size)})
            </p>
          ) : null}
          {fileError ? (
            <p className={styles.fieldError} role="alert">
              {fileError}
            </p>
          ) : null}
          <button type="button" className={styles.btnPrimary} onClick={check} disabled={!file || busy}>
            {phase === "checking" ? "Checking…" : phase === "checked" ? "Check again" : "Check file"}
          </button>
          <p className={styles.hint}>Checking does not save anything.</p>
        </section>
      ) : null}

      {runError ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{runError}</p>
          <button type="button" className={styles.btnGhost} onClick={() => setRunError("")}>
            Dismiss
          </button>
        </div>
      ) : null}

      {/* ---------- step 2: the check result and the confirm ---------- */}
      {phase === "checked" || phase === "importing" ? (
        <div className={styles.formStack}>
          <h2 className={styles.sectionTitle} style={{ margin: 0 }}>
            Check result for {file?.name}
          </h2>
          <SummaryGrid
            items={[
              { label: "Rows in file", value: checkResult?.totalRows },
              { label: "Would be created", value: wouldCreate, good: wouldCreate > 0 },
              { label: "Skipped (duplicates)", value: checkResult?.skippedDuplicates },
              { label: "Invalid", value: checkResult?.invalid, bad: n(checkResult?.invalid) > 0 },
              { label: "Could not check", value: checkResult?.failed, bad: n(checkResult?.failed) > 0 },
            ]}
          />
          {ignored.length > 0 ? (
            <div className={styles.warnBox}>
              <p>
                These columns are not known and will be ignored: <span className={styles.mono}>{ignored.join(", ")}</span>
              </p>
            </div>
          ) : null}

          {checkProblems.length > 0 ? (
            <>
              <h3 className={styles.sectionTitle} style={{ margin: 0 }}>
                Rows with problems
              </h3>
              <ProblemsTable problems={checkProblems} totalProblems={checkProblemTotal} />
              {checkResult?.problemsTruncated ? <p className={styles.hint}>The server lists only the first {RENDER_CAP} problems.</p> : null}
            </>
          ) : null}

          <div className={styles.confirmBox}>
            {wouldCreate > 0 ? (
              <>
                <p className={styles.muted} style={{ color: "#374151" }}>
                  {checkProblemTotal > 0
                    ? `Nothing has been saved yet. If you import now, ${count(wouldCreate)} ${wouldCreate === 1 ? "lead is" : "leads are"} created and the ${count(checkProblemTotal)} rows above are skipped. Fix the file and check again if you want those rows too.`
                    : `Nothing has been saved yet. If you import now, ${count(wouldCreate)} ${wouldCreate === 1 ? "lead is" : "leads are"} created.`}
                </p>
                <label className={styles.checkRow}>
                  <input type="checkbox" checked={lawful} onChange={(e) => setLawful(e.target.checked)} disabled={phase === "importing"} />
                  <span>I confirm that we have a lawful basis to contact these people.</span>
                </label>
                <div className={styles.stepRow}>
                  <button type="button" className={styles.btnPrimary} onClick={confirm} disabled={phase === "importing" || !lawful}>
                    {phase === "importing" ? "Importing… please wait" : `Import ${count(wouldCreate)} ${wouldCreate === 1 ? "lead" : "leads"}`}
                  </button>
                  <button type="button" className={styles.btnGhost} onClick={reset} disabled={phase === "importing"}>
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className={styles.muted} style={{ color: "#374151" }}>
                  No row can be imported from this file. Fix the problems and choose the file again.
                </p>
                <div className={styles.stepRow}>
                  <button type="button" className={styles.btnGhost} onClick={reset}>
                    Start over
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* ---------- step 3: the final summary ---------- */}
      {phase === "done" && doneResult ? (
        <div className={styles.formStack}>
          <div className={styles.notice} role="status">
            <Check size={16} aria-hidden="true" />
            <span className={styles.noticeText}>
              Import finished: {count(doneResult.created)} {n(doneResult.created) === 1 ? "lead" : "leads"} created.
            </span>
          </div>
          <SummaryGrid
            items={[
              { label: "Rows in file", value: doneResult.totalRows },
              { label: "Leads created", value: doneResult.created, good: true },
              { label: "Skipped (duplicates)", value: doneResult.skippedDuplicates },
              { label: "Invalid", value: doneResult.invalid, bad: n(doneResult.invalid) > 0 },
              { label: "Could not save", value: doneResult.failed, bad: n(doneResult.failed) > 0 },
            ]}
          />
          {doneProblems.length > 0 ? (
            <>
              <h3 className={styles.sectionTitle} style={{ margin: 0 }}>
                Rows that were not created
              </h3>
              <ProblemsTable problems={doneProblems} totalProblems={doneProblemTotal} />
            </>
          ) : null}
          <div className={styles.stepRow}>
            {doneResult.importId ? (
              <button
                type="button"
                className={styles.btnGhost}
                disabled={Boolean(downloading)}
                onClick={() => download(`report-${doneResult.importId}`, `/imports/${encodeURIComponent(String(doneResult.importId))}/report.csv`)}
              >
                <Download size={16} aria-hidden="true" />
                Download problem report
              </button>
            ) : null}
            <button type="button" className={styles.btnPrimary} onClick={reset}>
              Import another file
            </button>
          </div>
        </div>
      ) : null}

      {/* ---------- past imports ---------- */}
      <div className={styles.formStack}>
        <h2 className={styles.sectionTitle} style={{ margin: 0 }}>
          Past imports
        </h2>
        {historyError ? (
          <div className={styles.errorBox} role="alert">
            <p className={styles.errorText}>{historyError}</p>
            <button type="button" className={styles.btnGhost} onClick={() => loadHistory(historyPage)}>
              Retry
            </button>
          </div>
        ) : historyLoading && !history ? (
          <div className={styles.skelWrap} aria-hidden="true">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className={styles.skelRow}>
                <div className={styles.skelLine} style={{ width: "30%" }} />
                <div className={styles.skelLine} style={{ width: "20%" }} />
                <div className={styles.skelLine} style={{ width: "14%" }} />
              </div>
            ))}
          </div>
        ) : !history || history.content.length === 0 ? (
          <div className={styles.emptyBox}>
            <p className={styles.emptyTitle}>No imports yet</p>
          </div>
        ) : (
          <>
            <section className={`${styles.tableWrap} ${styles.stack} ${historyLoading ? styles.refreshing : ""}`} aria-busy={historyLoading}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">File</th>
                    <th scope="col">Status</th>
                    <th scope="col" className={styles.numHead}>
                      Rows
                    </th>
                    <th scope="col" className={styles.numHead}>
                      Created
                    </th>
                    <th scope="col" className={styles.numHead}>
                      Skipped
                    </th>
                    <th scope="col" className={styles.numHead}>
                      Invalid
                    </th>
                    <th scope="col" className={styles.numHead}>
                      Failed
                    </th>
                    <th scope="col">When</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {history.content.map((imp) => (
                    <tr key={imp.id}>
                      <td data-label="File" className={styles.cellMain}>
                        <span className={styles.cellName}>{imp.fileName || "Unnamed file"}</span>
                        {imp.createdByName ? <span className={styles.cellSub}>{imp.createdByName}</span> : null}
                      </td>
                      <td data-label="Status">
                        <Badge map={IMPORT_STATUS} value={imp.status} />
                      </td>
                      <td data-label="Rows" className={styles.numCell}>
                        {count(imp.totalRows)}
                      </td>
                      <td data-label="Created" className={styles.numCell}>
                        {count(imp.createdCount)}
                      </td>
                      <td data-label="Skipped" className={styles.numCell}>
                        {count(imp.skippedCount)}
                      </td>
                      <td data-label="Invalid" className={styles.numCell}>
                        {count(imp.invalidCount)}
                      </td>
                      <td data-label="Failed" className={styles.numCell}>
                        {count(imp.failedCount)}
                      </td>
                      <td data-label="When" className={styles.cellDate}>
                        {formatWhen(imp.createdAt)}
                      </td>
                      <td data-label="Actions">
                        <div className={styles.rowActions}>
                          <button type="button" className={styles.linkBtn} onClick={() => setDetailId(imp.id)}>
                            Details
                          </button>
                          <button
                            type="button"
                            className={styles.linkBtn}
                            disabled={Boolean(downloading)}
                            onClick={() => download(`report-${imp.id}`, `/imports/${encodeURIComponent(String(imp.id))}/report.csv`)}
                          >
                            <Download size={14} aria-hidden="true" />
                            {downloading === `report-${imp.id}` ? "Downloading…" : "Report"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            {n(history.totalPages) > 1 ? (
              <div className={styles.pager}>
                <button type="button" className={styles.btnGhost} disabled={historyPage === 0 || historyLoading} onClick={() => loadHistory(historyPage - 1)}>
                  Previous
                </button>
                <span className={styles.pagerText}>
                  Page {historyPage + 1} of {n(history.totalPages)}
                </span>
                <button
                  type="button"
                  className={styles.btnGhost}
                  disabled={historyPage + 1 >= n(history.totalPages) || historyLoading}
                  onClick={() => loadHistory(historyPage + 1)}
                >
                  Next
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>

      {detailId ? <DetailDialog importId={detailId} onClose={() => setDetailId(null)} /> : null}
    </div>
  );
}
