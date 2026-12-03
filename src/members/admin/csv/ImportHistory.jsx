"use client";

// Import history: paged list (10 per page). Only the fields that exist are shown.
// The item shape is not confirmed yet, so every field is read defensively.
import { useCallback, useEffect, useRef, useState } from "react";
import { listImports } from "@/members/membersApi";
import { Pager, describeError, formatDate } from "../ConfirmDialog";
import m from "../members.module.css";
import s from "./csvImport.module.css";
import { readCounts } from "./csvHelpers";
import ImportDetailDialog from "./ImportDetailDialog";
import { StatusPill } from "./ProblemsTable";

const PAGE_SIZE = 10;

const COUNT_LABELS = [
  ["created", "Created"],
  ["invited", "Invited"],
  ["skipped", "Skipped"],
  ["rejected", "Rejected"],
  ["invalid", "Invalid"],
  ["noSeats", "No seat"],
  ["failed", "Failed"],
  ["emailFailed", "Email failed"],
];

function str(v) {
  return typeof v === "string" && v.trim() !== "" ? v.trim().slice(0, 255) : "";
}

function readId(x) {
  const v = x.id !== undefined && x.id !== null ? x.id : x.importId;
  if (typeof v === "string" && v.trim() !== "") return v.trim().slice(0, 80);
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return null;
}

function readItem(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  return {
    id: readId(x),
    fileName: str(x.fileName) || str(x.filename) || str(x.name),
    createdAt: x.createdAt || x.created || x.startedAt || x.date || null,
    status: str(x.status),
    counts: readCounts(x, undefined),
  };
}

function readPage(data) {
  const raw = Array.isArray(data) ? data : data && Array.isArray(data.content) ? data.content : [];
  const items = raw.map(readItem).filter(Boolean);
  const totalPages = data && Number.isFinite(Number(data.totalPages)) ? Number(data.totalPages) : 1;
  const totalElements = data && Number.isFinite(Number(data.totalElements)) ? Number(data.totalElements) : items.length;
  return { items, totalPages, totalElements };
}

function countChips(counts) {
  const out = [];
  if (counts.totalRows !== undefined) out.push(`${counts.totalRows} ${counts.totalRows === 1 ? "row" : "rows"}`);
  COUNT_LABELS.forEach(([key, label]) => {
    if (counts[key] !== undefined && counts[key] > 0) out.push(`${label} ${counts[key]}`);
  });
  return out;
}

export default function ImportHistory({ reloadKey = 0 }) {
  const [page, setPage] = useState(0);
  const [load, setLoad] = useState({ status: "loading", items: [], totalPages: 1, totalElements: 0, message: "" });
  const [detail, setDetail] = useState(null); // { id, fileName }
  const reqId = useRef(0);
  const lastKey = useRef(reloadKey);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((st) => ({ ...st, status: "loading", message: "" }));
    listImports({ page, size: PAGE_SIZE })
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        const p = readPage(data);
        if (p.items.length === 0 && page > 0 && page >= p.totalPages) {
          setPage(Math.max(0, p.totalPages - 1));
          return;
        }
        setLoad({ status: "ready", ...p, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setLoad({ status: "error", items: [], totalPages: 1, totalElements: 0, message: describeError(err, "csv").message });
      });
  }, [page]);

  useEffect(() => {
    // After a real import: go back to the first page, then load.
    if (lastKey.current !== reloadKey) {
      lastKey.current = reloadKey;
      if (page !== 0) {
        setPage(0);
        return;
      }
    }
    fetchList();
  }, [fetchList, reloadKey, page]);

  useEffect(() => {
    return () => {
      reqId.current += 1;
    };
  }, []);

  return (
    <section className={s.history} aria-labelledby="csv-history-title">
      <div className={s.histHead}>
        <h2 id="csv-history-title" className={s.sectionTitle}>
          Import history
        </h2>
        <button
          type="button"
          className={`${m.btn} ${m.btnSecondary} ${m.btnSmall}`}
          onClick={fetchList}
          disabled={load.status === "loading"}
        >
          Refresh
        </button>
      </div>

      {load.status === "loading" ? (
        <div className={m.card} aria-busy="true" aria-label="Loading import history">
          <div className={m.skel} />
          <div className={m.skel} />
          <div className={`${m.skel} ${m.skelShort}`} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={m.errBox} role="alert">
          <p className={m.errText}>{load.message}</p>
          <button type="button" className={`${m.btn} ${m.btnSecondary} ${m.btnSmall}`} onClick={fetchList}>
            Retry
          </button>
        </div>
      ) : null}

      {load.status === "ready" && load.items.length === 0 ? <div className={m.empty}>No imports yet</div> : null}

      {load.status === "ready" && load.items.length > 0 ? (
        <>
          <div className={m.tableWrap}>
            <table className={m.table}>
              <thead>
                <tr>
                  <th scope="col">File</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  <th scope="col">Results</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {load.items.map((it, i) => {
                  const chips = countChips(it.counts);
                  return (
                    <tr key={it.id !== null ? String(it.id) : `row-${i}`}>
                      <td data-label="File">{it.fileName || "—"}</td>
                      <td data-label="Date">{formatDate(it.createdAt)}</td>
                      <td data-label="Status">{it.status ? <StatusPill status={it.status} /> : "—"}</td>
                      <td data-label="Results">
                        {chips.length > 0 ? (
                          <span className={m.chips}>
                            {chips.map((c) => (
                              <span key={c} className={m.chip}>
                                {c}
                              </span>
                            ))}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td data-label="Actions" className={m.cellActions}>
                        {it.id !== null ? (
                          <button
                            type="button"
                            className={`${m.btn} ${m.btnSecondary} ${m.btnSmall}`}
                            onClick={() => setDetail({ id: it.id, fileName: it.fileName })}
                          >
                            View
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager
            page={page}
            totalPages={load.totalPages}
            totalElements={load.totalElements}
            disabled={false}
            onPage={(p) => setPage(Math.max(0, p))}
          />
        </>
      ) : null}

      {detail ? (
        <ImportDetailDialog importId={detail.id} fileName={detail.fileName} onClose={() => setDetail(null)} />
      ) : null}
    </section>
  );
}
