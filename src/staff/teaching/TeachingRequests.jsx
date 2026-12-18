"use client";

// Teaching requests for the trainer reviewer: a read-only list (GET /auth/sales/teaching-leads).
// A 404 means product routing is not switched on, so the screen says so instead of showing an error.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { getErrorStatus, getServerMessage } from "@/staff/leads/leadsApi";
import { stageLabel, stageTone } from "@/staff/leads/leadConstants";
import { listTeachingLeads } from "./teachingApi";
import styles from "@/staff/leads/leads.module.css";

const PAGE_SIZE = 20;

export const NOT_SWITCHED_ON = "Teaching requests are not switched on yet. Ask a super admin to turn on product routing.";

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function TeachingRequests() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [off, setOff] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async (p) => {
    const id = ++requestRef.current;
    setLoading(true);
    setError("");
    setOff(false);
    try {
      const raw = await listTeachingLeads({ page: p, size: PAGE_SIZE });
      if (id !== requestRef.current) return;
      setData({
        content: Array.isArray(raw?.content) ? raw.content : [],
        page: Number(raw?.page) || 0,
        totalPages: Math.max(Number(raw?.totalPages) || 1, 1),
        totalElements: Number(raw?.totalElements) || 0,
      });
    } catch (err) {
      if (id !== requestRef.current) return;
      setData(null);
      if (getErrorStatus(err) === 404) setOff(true);
      else setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
    return () => {
      requestRef.current += 1;
    };
  }, [load, page]);

  const rows = data ? data.content : [];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Teaching requests</h1>
          {data && !loading ? (
            <p className={styles.subtitle}>
              {data.totalElements} {data.totalElements === 1 ? "request" : "requests"} (read only)
            </p>
          ) : null}
        </div>
      </div>

      {off ? (
        <div className={styles.emptyBox} role="status">
          <p className={styles.emptyTitle}>{NOT_SWITCHED_ON}</p>
        </div>
      ) : error ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load(page)}>
            Retry
          </button>
        </div>
      ) : loading && !data ? (
        <div className={styles.skelWrap} aria-busy="true" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={styles.skelRow}>
              <div className={styles.skelLine} style={{ width: "40%" }} />
              <div className={styles.skelLine} style={{ width: "20%" }} />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyTitle}>No teaching requests yet</p>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className={styles.srOnly}>Teaching requests</caption>
            <thead>
              <tr>
                <th scope="col">Company</th>
                <th scope="col">Contact</th>
                <th scope="col">Stage</th>
                <th scope="col">Owner</th>
                <th scope="col">Attempts</th>
                <th scope="col">Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((lead) => (
                <tr key={lead.id}>
                  <td className={styles.cellCompany} data-label="Company">
                    <Link href={`/staff/teaching-requests/${encodeURIComponent(String(lead.id))}`} className={styles.companyLink}>
                      {lead.companyName || "Untitled request"}
                    </Link>
                  </td>
                  <td data-label="Contact">{lead.primaryContactName || "—"}</td>
                  <td data-label="Stage">
                    <span className={`${styles.badge} ${styles[`tone_${stageTone(lead.stage)}`] || ""}`}>{stageLabel(lead.stage)}</span>
                  </td>
                  <td data-label="Owner">
                    {lead.ownerName ? lead.ownerName : <span className={styles.unassigned}>Unassigned</span>}
                  </td>
                  <td data-label="Attempts">{Number.isFinite(Number(lead.contactAttempts)) ? Number(lead.contactAttempts) : 0}</td>
                  <td data-label="Created" className={styles.cellDate}>{formatDate(lead.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && !off && !error && (rows.length > 0 || page > 0) ? (
        <div className={styles.pager}>
          <button type="button" className={styles.btnGhost} onClick={() => setPage((p) => Math.max(p - 1, 0))} disabled={loading || page <= 0}>
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span className={styles.pagerText}>
            Page {data.page + 1} of {data.totalPages}
          </span>
          <button type="button" className={styles.btnGhost} onClick={() => setPage((p) => p + 1)} disabled={loading || data.page + 1 >= data.totalPages}>
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
