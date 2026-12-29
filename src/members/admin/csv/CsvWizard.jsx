"use client";

// Five-step import wizard: 1 Template, 2 File, 3 Check (dry run), 4 Import, 5 Result.
// Privacy: the CSV text lives only in this component's React state. It is never written to storage,
// the URL or the console, it is dropped after a real import, on reset and when the tab unmounts.
// Nothing here logs arguments or answers.
import { useEffect, useRef, useState } from "react";
import { Check, Download, FileText, Loader2 } from "lucide-react";
import { downloadImportReport, downloadImportTemplate, importCsv } from "@/members/membersApi";
import { describeError } from "../ConfirmDialog";
import m from "../members.module.css";
import s from "./csvImport.module.css";
import DryRunResult from "./DryRunResult";
import useBatchOptions from "../useBatchOptions";
import {
  checkFile,
  countDataRows,
  formatBytes,
  normalizeImportAnswer,
  readFileText,
  refineCsvError,
  saveDownload,
} from "./csvHelpers";

const STEPS = ["Template", "File", "Check", "Import", "Result"];

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

function roleText(role) {
  return role === "TRAINER" ? "Trainer" : "Employee";
}

function Spinner() {
  return <Loader2 size={16} className={s.spin} aria-hidden="true" />;
}

export default function CsvWizard({ onImported }) {
  const batchOpts = useBatchOptions();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState("STUDENT");
  const [file, setFile] = useState(null); // { name, size, rows, text }
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const [check, setCheck] = useState(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [result, setResult] = useState(null);
  const [tplBusy, setTplBusy] = useState(false);
  const [tplError, setTplError] = useState("");
  const [repBusy, setRepBusy] = useState(false);
  const [repError, setRepError] = useState("");

  const mounted = useRef(true);
  const run = useRef(0); // answers of an older action are ignored
  const busyRef = useRef(false); // blocks a double submit

  useEffect(() => {
    mounted.current = true;
    return () => {
      // The text is React state: it is released with the component. Late answers are ignored.
      mounted.current = false;
      run.current += 1;
    };
  }, []);

  function discardCheck() {
    setCheck(null);
    setCheckError("");
    setConfirmed(false);
    setImportError("");
  }

  /* ───────── step 1 ───────── */

  function onRoleChange(value) {
    if (busyRef.current) return;
    const next = value === "TRAINER" ? "TRAINER" : "STUDENT";
    if (next === role) return;
    run.current += 1;
    setRole(next);
    discardCheck(); // a new default role means the check must be done again
  }

  async function onTemplate() {
    if (tplBusy) return;
    setTplBusy(true);
    setTplError("");
    try {
      const r = await downloadImportTemplate();
      if (!mounted.current) return;
      if (!saveDownload(r)) setTplError("The download could not be started");
    } catch (err) {
      if (mounted.current) setTplError(describeError(err, "csv").message);
    } finally {
      if (mounted.current) setTplBusy(false);
    }
  }

  /* ───────── step 2 ───────── */

  async function onPickFile(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = ""; // the same file can be chosen again
    if (!f || busyRef.current) return;
    const id = ++run.current;
    discardCheck(); // a new file means the check must be done again
    setFile(null);
    setFileError("");

    const c = checkFile(f);
    if (!c.ok) {
      setFileError(c.message);
      return;
    }
    setReading(true);
    const r = await readFileText(f);
    if (!mounted.current || id !== run.current) return;
    setReading(false);
    if (!r.ok) {
      setFileError(r.message);
      return;
    }
    const n = countDataRows(r.text);
    if (!n.ok) {
      setFileError(n.message);
      return;
    }
    setFile({ name: String(f.name).slice(0, 255), size: f.size, rows: n.rows, text: r.text });
  }

  /* ───────── step 3 ───────── */

  async function runCheck() {
    if (busyRef.current || !file) return;
    busyRef.current = true;
    const id = ++run.current;
    setChecking(true);
    setCheck(null);
    setCheckError("");
    setConfirmed(false);
    try {
      const data = await importCsv(file.text, { dryRun: true, fileName: file.name, defaultRole: role });
      if (!mounted.current || id !== run.current) return;
      setCheck(normalizeImportAnswer(data));
    } catch (err) {
      if (!mounted.current || id !== run.current) return;
      setCheckError(refineCsvError(err, describeError(err, "csv"), true));
    } finally {
      busyRef.current = false;
      if (mounted.current) setChecking(false);
    }
  }

  /* ───────── step 4 ───────── */

  const toImport = check ? check.created + check.invited : 0;

  async function runImport() {
    if (busyRef.current || !file || !check || !confirmed || toImport < 1) return;
    busyRef.current = true;
    const id = ++run.current;
    setImporting(true);
    setImportError("");
    try {
      // The SAME text that was checked.
      const data = await importCsv(file.text, { dryRun: false, fileName: file.name, defaultRole: role });
      if (!mounted.current || id !== run.current) return;
      const answer = normalizeImportAnswer(data);
      if (answer.dryRun === true) {
        setImportError("The server did not run the import. Please check the import history before trying again.");
        return;
      }
      setResult(answer);
      setFile((f) => (f ? { ...f, text: "" } : f)); // the text is no longer needed
      setStep(5);
      if (typeof onImported === "function") onImported();
    } catch (err) {
      if (!mounted.current || id !== run.current) return;
      const text = refineCsvError(err, describeError(err, "csv"), true);
      const unsure = !err || !err.response || err.response.status >= 500 || text === "Something went wrong, please try again";
      setImportError(
        unsure ? `${text}. If you are not sure whether it worked, look at the import history below before trying again.` : text,
      );
    } finally {
      busyRef.current = false;
      if (mounted.current) setImporting(false);
    }
  }

  /* ───────── step 5 ───────── */

  async function onReport() {
    if (repBusy || !result || result.importId === null) return;
    setRepBusy(true);
    setRepError("");
    try {
      const r = await downloadImportReport(result.importId, { all: true });
      if (!mounted.current) return;
      if (!saveDownload(r)) setRepError("The download could not be started");
    } catch (err) {
      if (mounted.current) setRepError(describeError(err, "csv").message);
    } finally {
      if (mounted.current) setRepBusy(false);
    }
  }

  function startOver() {
    if (busyRef.current) return;
    run.current += 1;
    setStep(1);
    setRole("STUDENT");
    setFile(null);
    setFileError("");
    setReading(false);
    discardCheck();
    setResult(null);
    setTplError("");
    setRepError("");
  }

  /* ───────── view ───────── */

  const btn = `${m.btn} ${m.btnSecondary}`;
  const primary = `${m.btn} ${m.btnPrimary}`;
  const working = checking || importing;

  return (
    <section className={s.wizard} aria-labelledby="csv-wizard-title">
      <h2 id="csv-wizard-title" className={s.sectionTitle}>
        Import members from a CSV file
      </h2>
      <p className={s.sectionIntro}>Follow the steps in order. Nothing is saved until step 4.</p>

      <ol className={s.steps} aria-label="Import steps">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const state = n < step ? "done" : n === step ? "current" : "todo";
          return (
            <li
              key={label}
              className={`${s.step} ${state === "done" ? s.stepDone : ""} ${state === "current" ? s.stepCurrent : ""}`}
              aria-current={state === "current" ? "step" : undefined}
            >
              <span className={s.stepNum} aria-hidden="true">
                {state === "done" ? <Check size={14} /> : n}
              </span>
              <span className={s.stepLabel}>{label}</span>
              <span className={s.srOnly}>{state === "done" ? " (done)" : state === "current" ? " (current step)" : " (not yet)"}</span>
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <div>
          <h3 className={s.stepTitle}>1. Template</h3>
          <p className={s.text}>Use a CSV file with a header row and one person per line.</p>
          <ul className={s.list}>
            <li>
              Columns: <strong>email</strong>, <strong>name</strong>, <strong>role</strong> and <strong>batch</strong>.
              Email and name are required. Role is optional (STUDENT or TRAINER).
            </li>
            <li>
              Batch is optional: the batch code. A blank batch means none.
              {batchOpts.options.length > 0 ? (
                <ul className={m.batchCodes} aria-label="Valid batch codes">
                  {batchOpts.options.map((o) => (
                    <li key={o.code}>
                      {o.name}: <strong>{o.code}</strong>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
            <li>A blank role uses the default role chosen below.</li>
            <li>Other columns are ignored and listed in the check.</li>
            <li>At most 500 data rows and 512 KB, UTF-8 text only.</li>
            <li>Each field up to 255 characters, a name up to 150.</li>
          </ul>

          <div className={s.actions}>
            <button type="button" className={btn} onClick={onTemplate} disabled={tplBusy}>
              {tplBusy ? <Spinner /> : <Download size={16} aria-hidden="true" />}
              {tplBusy ? "Downloading…" : "Download template"}
            </button>
          </div>
          {tplError ? (
            <p className={m.inlineErr} role="alert">
              {tplError}
            </p>
          ) : null}

          <div className={s.fieldBlock}>
            <label className={m.label} htmlFor="csv-default-role">
              Default role
            </label>
            <select
              id="csv-default-role"
              className={`${m.select} ${m.selectFull}`}
              value={role}
              onChange={(e) => onRoleChange(e.target.value)}
            >
              <option value="STUDENT">Employee</option>
              <option value="TRAINER">Trainer</option>
            </select>
            <p className={m.help}>Used for every row whose role is blank.</p>
          </div>

          <div className={s.actions}>
            <button type="button" className={primary} onClick={() => setStep(2)}>
              Next: choose a file
            </button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div>
          <h3 className={s.stepTitle}>2. File</h3>
          <label className={m.label} htmlFor="csv-file-input">
            CSV file
          </label>
          <input
            id="csv-file-input"
            type="file"
            accept=".csv,text/csv"
            className={s.fileInput}
            onChange={onPickFile}
            disabled={reading}
          />
          <p className={m.help}>A .csv file up to 512 KB with at most 500 data rows.</p>

          {reading ? (
            <p className={s.busyLine} role="status">
              <Spinner /> Reading the file…
            </p>
          ) : null}
          {fileError ? (
            <p className={m.inlineErr} role="alert">
              {fileError}. You can choose another file.
            </p>
          ) : null}

          {file ? (
            <dl className={s.fileInfo}>
              <div>
                <dt>File</dt>
                <dd>
                  <FileText size={14} aria-hidden="true" /> {file.name}
                </dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{formatBytes(file.size)}</dd>
              </div>
              <div>
                <dt>Data rows</dt>
                <dd>{file.rows}</dd>
              </div>
            </dl>
          ) : null}

          <div className={s.actions}>
            <button type="button" className={btn} onClick={() => setStep(1)} disabled={reading}>
              Back
            </button>
            <button type="button" className={primary} onClick={() => setStep(3)} disabled={!file || reading}>
              Next: check the file
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 && file ? (
        <div>
          <h3 className={s.stepTitle}>3. Check</h3>
          <p className={s.text}>
            This is only a check. No account is created and no email is sent.
          </p>
          <p className={s.summaryLine}>
            {file.name} · {plural(file.rows, "data row", "data rows")} · default role: {roleText(role)}
          </p>

          <div className={s.actions}>
            <button type="button" className={btn} onClick={() => setStep(2)} disabled={checking}>
              Choose another file
            </button>
            <button type="button" className={primary} onClick={runCheck} disabled={checking}>
              {checking ? <Spinner /> : null}
              {checking ? "Checking…" : check ? "Check again" : "Check the file"}
            </button>
          </div>

          {checkError ? (
            <p className={m.inlineErr} role="alert">
              {checkError}
            </p>
          ) : null}
          {checking ? (
            <p className={s.busyLine} role="status">
              <Spinner /> Checking the file…
            </p>
          ) : null}

          {check ? (
            <>
              {!check.hasSummary ? (
                <p className={m.inlineErr} role="alert">
                  The server did not return a summary. Please check the file again.
                </p>
              ) : null}
              <DryRunResult result={check} mode="check" />
              <div className={s.actions}>
                <button type="button" className={primary} onClick={() => setStep(4)} disabled={checking || !check.hasSummary}>
                  Continue to import
                </button>
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {step === 4 && file && check ? (
        <div>
          <h3 className={s.stepTitle}>4. Import</h3>
          <p className={s.summaryLine}>
            {file.name} · default role: {roleText(role)}
          </p>
          <p className={s.bigLine}>
            {plural(check.created, "account", "accounts")} will be created and{" "}
            {plural(check.invited, "invitation", "invitations")} sent.
          </p>
          {check.noSeats > 0 ? (
            <p className={s.seatsWarn} role="status">
              Rows without a free seat will not be imported.
            </p>
          ) : null}

          {toImport < 1 ? (
            <p className={m.inlineErr} role="status">
              Nothing to import. Fix the file and check it again.
            </p>
          ) : null}

          <label className={`${s.checkRow} ${toImport < 1 ? m.disabledRow : ""}`}>
            <input
              type="checkbox"
              checked={confirmed}
              disabled={importing || toImport < 1}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            <span>I checked the results above</span>
          </label>
          <p className={m.help}>Only one import can run at a time. Please wait a few minutes before the next one.</p>

          {importError ? (
            <p className={m.inlineErr} role="alert">
              {importError}
            </p>
          ) : null}

          <div className={s.actions}>
            <button type="button" className={btn} onClick={() => setStep(toImport < 1 ? 2 : 3)} disabled={importing}>
              {toImport < 1 ? "Choose another file" : "Back to the check"}
            </button>
            <button
              type="button"
              className={primary}
              onClick={runImport}
              disabled={!confirmed || importing || toImport < 1}
            >
              {importing ? <Spinner /> : null}
              {importing ? "Importing…" : "Import now"}
            </button>
          </div>
        </div>
      ) : null}

      {step === 5 && result ? (
        <div>
          <h3 className={s.stepTitle}>5. Result</h3>
          {result.hasSummary ? (
            <p className={s.okLine} role="status">
              The import finished.
            </p>
          ) : (
            <p className={m.inlineErr} role="status">
              The import was sent, but the server did not return a summary. Look at the import history below.
            </p>
          )}
          <DryRunResult result={result} mode="result" />

          {repError ? (
            <p className={m.inlineErr} role="alert">
              {repError}
            </p>
          ) : null}
          <div className={s.actions}>
            {result.importId !== null ? (
              <button type="button" className={btn} onClick={onReport} disabled={repBusy}>
                {repBusy ? <Spinner /> : <Download size={16} aria-hidden="true" />}
                {repBusy ? "Downloading…" : "Download full report"}
              </button>
            ) : null}
            <button type="button" className={primary} onClick={startOver} disabled={working}>
              Start another import
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
