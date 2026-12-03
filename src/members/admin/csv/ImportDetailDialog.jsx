"use client";

// Detail of one import: summary counts plus the problem rows (status filter, paging when the
// answer allows it) and a full report download. The answer shape is not confirmed yet:
// rows = first array found among problems, rows, content, items; counts = top-level numeric fields.
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { downloadImportReport, getImportDetail } from "@/members/membersApi";
import { ModalShell, Pager, describeError } from "../ConfirmDialog";
import m from "../members.module.css";
import s from "./csvImport.module.css";
import { CountCards } from "./DryRunResult";
import ProblemsTable from "./ProblemsTable";
import { FILTER_STATUSES, countItems, normalizeProblems, readCounts, saveDownload, statusLabel } from "./csvHelpers";

const PAGE_SIZE = 50;
const ROW_KEYS = ["problems", "rows", "content", "items"];

function isObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function finiteOr(v, fallback) {
  const n = Number(v);
  return v !== null && v !== "" && v !== undefined && Number.isFinite(n) ? n : fallback;
}

function readDetail(data) {
  const obj = isObj(data) ? data : {};
  let rows = Array.isArray(data) ? data : [];
  let holder = obj;
  if (!Array.isArray(data)) {
    for (let i = 0; i < ROW_KEYS.length; i += 1) {
      const v = obj[ROW_KEYS[i]];
      if (Array.isArray(v)) {
        rows = v;
        break;
      }
      if (isObj(v) && Array.isArray(v.content)) {
        rows = v.content;
        holder = v;
        break;
      }
    }
  }
  const top = readCounts(obj, undefined);
  const inner = isObj(obj.summary) ? readCounts(obj.summary, undefined) : {};
  const counts = {};
  Object.keys(top).forEach((k) => {
    counts[k] = top[k] !== undefined ? top[k] : inner[k];
  });
  const totalPages = finiteOr(obj.totalPages, finiteOr(holder.totalPages, null));
  const totalElements = finiteOr(obj.totalElements, finiteOr(holder.totalElements, null));
  return { counts, problems: normalizeProblems(rows), totalPages, totalElements };
}

export default function ImportDetailDialog({ importId, fileName, onClose }) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const [load, setLoad] = useState({ status: "loading", counts: {}, problems: [], totalPages: null, totalElements: null, message: "" });
  const [repBusy, setRepBusy] = useState(false);
  const [repError, setRepError] = useState("");
  const reqId = useRef(0);
  const mounted = useRef(true);

  const fetchDetail = useCallback(() => {
    const id = ++reqId.current;
    setLoad((st) => ({ ...st, status: "loading", message: "" }));
    getImportDetail(importId, { status: filter || undefined, page, size: PAGE_SIZE })
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        setLoad({ status: "ready", ...readDetail(data), message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setLoad({
          status: "error",
          counts: {},
          problems: [],
          totalPages: null,
          totalElements: null,
          message: describeError(err, "csv").message,
        });
      });
  }, [importId, filter, page]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      reqId.current += 1;
    };
  }, []);

  async function onReport() {
    if (repBusy) return;
    setRepBusy(true);
    setRepError("");
    try {
      const r = await downloadImportReport(importId, { all: true });
      if (!mounted.current) return;
      if (!saveDownload(r)) setRepError("The download could not be started");
    } catch (err) {
      if (mounted.current) setRepError(describeError(err, "csv").message);
    } finally {
      if (mounted.current) setRepBusy(false);
    }
  }

  const pagesKnown = load.totalPages !== null && load.totalPages > 1;
  const items = countItems(load.counts, "result");
  const small = `${m.btn} ${m.btnSecondary} ${m.btnSmall}`;

  return (
    <ModalShell labelledBy="csv-detail-title" onEscape={onClose} onBackdrop={onClose} wide>
      <h2 id="csv-detail-title" className={m.dialogTitle}>
        Import details
      </h2>
      {fileName ? <p className={m.dialogText}>{fileName}</p> : null}

      {load.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading import details">
          <div className={m.skel} />
          <div className={m.skel} />
          <div className={`${m.skel} ${m.skelShort}`} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={m.errBox} role="alert">
          <p className={m.errText}>{load.message}</p>
          <button type="button" className={small} onClick={fetchDetail}>
            Retry
          </button>
        </div>
      ) : null}

      {load.status === "ready" ? (
        <>
          <CountCards items={items} />

          <div className={s.filterRow}>
            <label className={m.label} htmlFor="csv-detail-filter">
              Show rows with status
            </label>
            <select
              id="csv-detail-filter"
              className={`${m.select} ${m.selectFull}`}
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All</option>
              {FILTER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {statusLabel(st)}
                </option>
              ))}
            </select>
          </div>

          <ProblemsTable problems={load.problems} emptyText={filter ? "No rows with this status." : "No problem rows."} />

          {pagesKnown ? (
            <Pager
              page={page}
              totalPages={load.totalPages}
              totalElements={load.totalElements === null ? undefined : load.totalElements}
              disabled={false}
              onPage={(p) => setPage(Math.max(0, p))}
            />
          ) : null}
        </>
      ) : null}

      {repError ? (
        <p className={m.inlineErr} role="alert">
          {repError}
        </p>
      ) : null}

      <div className={m.dialogActions}>
        <button type="button" className={`${m.btn} ${m.btnSecondary}`} onClick={onReport} disabled={repBusy}>
          {repBusy ? <Loader2 size={16} className={s.spin} aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
          {repBusy ? "Downloading…" : "Download full report"}
        </button>
        <button type="button" data-autofocus className={`${m.btn} ${m.btnPrimary}`} onClick={onClose}>
          Close
        </button>
      </div>
    </ModalShell>
  );
}
