"use client";

// Landing course readiness report (staff).
// Shows a summary (Ready / Needs content / Display only), a min-free-items setting, and
// a table of all landing courses with their catalog mapping and actions.
// TODO 4c: restrict to catalog permission (today every STAFF user can use this screen).
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, RefreshCw, X } from "lucide-react";
import {
  getReadiness,
  saveReadinessSettings,
  createCatalogCourse,
  setDisplayOnly,
  errorText,
} from "./catalogApi";
import m from "@/staff/manager/manager.module.css";
import c from "./catalog.module.css";

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_LABEL = {
  READY: "Ready",
  NEEDS_CONTENT: "Needs content",
  DISPLAY_ONLY: "Display only",
};
const STATUS_TONE = {
  READY: m.tone_green,
  NEEDS_CONTENT: m.tone_amber,
  DISPLAY_ONLY: m.tone_gray,
};

function StatusBadge({ status }) {
  const tone = STATUS_TONE[status] ?? m.tone_gray;
  return <span className={`${m.badge} ${tone}`}>{STATUS_LABEL[status] ?? status}</span>;
}

// ── Summary card ──────────────────────────────────────────────────────────────
function SummaryCard({ label, count, tone, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${c.summaryCard} ${active ? c.summaryCardActive : ""}`}
      aria-pressed={active}
    >
      <span className={`${c.summaryCount} ${tone}`}>{count}</span>
      <span className={c.summaryLabel}>{label}</span>
    </button>
  );
}

// ── Display-only popover ──────────────────────────────────────────────────────
function DisplayOnlyPopover({ row, onConfirm, onCancel, saving }) {
  const [note, setNote] = useState(row.note || "");
  const turning = !row.displayOnly;
  return (
    <div className={c.popover} role="dialog" aria-modal="true" aria-label={turning ? "Mark display only" : "Undo display only"}>
      <p className={c.popoverTitle}>{turning ? "Mark as display only?" : "Undo display only?"}</p>
      {turning && (
        <div className={c.field}>
          <label className={c.label} htmlFor={`note-${row.landingCourseId}`}>Note (optional)</label>
          <input
            id={`note-${row.landingCourseId}`}
            className={c.input}
            value={note}
            maxLength={200}
            onChange={(e) => setNote(e.target.value)}
            autoFocus
          />
        </div>
      )}
      <div className={c.dialogActions}>
        <button type="button" className={m.btnGhost} onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="button" className={m.btnPrimary} disabled={saving} onClick={() => onConfirm(note)}>
          {saving ? "Saving…" : "Confirm"}
        </button>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ReadinessReport() {
  const router = useRouter();

  const [data, setData] = useState(null);       // full readiness response
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const reqRef = useRef(0);

  // Filter: null = all, "READY" | "NEEDS_CONTENT" | "DISPLAY_ONLY"
  const [filter, setFilter] = useState(null);

  // Search on landing title
  const [search, setSearch] = useState("");

  // Minimum free items setting
  const [minEdit, setMinEdit] = useState("");
  const [minSaving, setMinSaving] = useState(false);
  const [minError, setMinError] = useState("");

  // Display-only popover: landingCourseId or null
  const [popoverRow, setPopoverRow] = useState(null);
  const [popoverSaving, setPopoverSaving] = useState(false);

  // Creating catalog course: landingCourseId being created, or null
  const [creatingId, setCreatingId] = useState(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    const id = ++reqRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const result = await getReadiness();
      if (id !== reqRef.current) return;
      setData(result);
      setMinEdit(String(result.minFreeItems ?? ""));
    } catch (err) {
      if (id !== reqRef.current) return;
      setData(null);
      setError(errorText(err));
    } finally {
      if (id === reqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    return () => { reqRef.current += 1; };
  }, [load]);

  // Auto-clear notice
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  // ── Save min free items ──
  const saveMin = async () => {
    setMinError("");
    const val = parseInt(minEdit, 10);
    if (!Number.isInteger(val) || val < 1 || val > 50) {
      setMinError("Enter a whole number between 1 and 50.");
      return;
    }
    setMinSaving(true);
    try {
      await saveReadinessSettings(val);
      setNotice("Minimum free items updated.");
      load({ silent: true });
    } catch (err) {
      setMinError(errorText(err));
    } finally {
      setMinSaving(false);
    }
  };

  // ── Create catalog course from row ──
  const handleCreate = async (row) => {
    setCreatingId(row.landingCourseId);
    setActionError("");
    try {
      const created = await createCatalogCourse({
        title: row.landingTitle,
        landingCourseId: row.landingCourseId,
      });
      if (created?.id) {
        router.push(`/staff/catalog/${created.id}`);
      } else {
        load({ silent: true });
      }
    } catch (err) {
      setActionError(errorText(err));
      setCreatingId(null);
    }
  };

  // ── Display-only toggle ──
  const handleDisplayOnly = async (row, note) => {
    setPopoverSaving(true);
    const prev = row.displayOnly;
    // Optimistic update
    setData((d) => d ? {
      ...d,
      rows: d.rows.map((r) =>
        r.landingCourseId === row.landingCourseId
          ? { ...r, displayOnly: !prev, note: note || r.note }
          : r
      ),
    } : d);
    try {
      await setDisplayOnly(row.landingCourseId, !prev, note || undefined);
      setPopoverRow(null);
      setNotice(!prev ? "Marked as display only." : "Display only removed.");
      load({ silent: true });
    } catch (err) {
      // Rollback
      setData((d) => d ? {
        ...d,
        rows: d.rows.map((r) =>
          r.landingCourseId === row.landingCourseId ? { ...r, displayOnly: prev } : r
        ),
      } : d);
      setActionError(errorText(err));
    } finally {
      setPopoverSaving(false);
    }
  };

  // ── Derived display data ──
  const summary = data?.summary ?? { ready: 0, needsContent: 0, displayOnly: 0, total: 0 };

  const rows = (data?.rows ?? []).filter((r) => {
    if (filter && r.status !== filter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!r.landingTitle?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const toggleFilter = (status) => setFilter((f) => (f === status ? null : status));

  return (
    <div className={m.page}>
      {/* ── Header ── */}
      <Link href="/staff/catalog" className={c.backLink}>
        ← Catalog courses
      </Link>
      <div className={m.header}>
        <div className={m.headerText}>
          <h1 className={m.title}>Landing readiness</h1>
          <p className={m.subtitle}>
            {data && !loading
              ? `${summary.total} landing ${summary.total === 1 ? "course" : "courses"}`
              : "Catalog readiness by landing course."}
          </p>
        </div>
        <div className={m.headerActions}>
          <button
            type="button"
            className={m.btnGhost}
            onClick={() => load()}
            disabled={loading}
            aria-label="Refresh"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Notices ── */}
      {notice ? (
        <div className={m.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={m.noticeText}>{notice}</span>
          <button type="button" className={m.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {actionError ? (
        <div className={m.errorBox} role="alert">
          <p className={m.errorText}>{actionError}</p>
          <button type="button" className={m.btnGhost} onClick={() => setActionError("")}>Dismiss</button>
        </div>
      ) : null}

      {error ? (
        <div className={m.errorBox} role="alert">
          <p className={m.errorText}>{error}</p>
          <button type="button" className={m.btnGhost} onClick={() => load()}>Retry</button>
        </div>
      ) : null}

      {/* ── Summary cards ── */}
      {data || loading ? (
        <div className={c.summaryRow}>
          <SummaryCard
            label="Ready"
            count={summary.ready}
            tone={c.countGreen}
            active={filter === "READY"}
            onClick={() => toggleFilter("READY")}
          />
          <SummaryCard
            label="Needs content"
            count={summary.needsContent}
            tone={c.countAmber}
            active={filter === "NEEDS_CONTENT"}
            onClick={() => toggleFilter("NEEDS_CONTENT")}
          />
          <SummaryCard
            label="Display only"
            count={summary.displayOnly}
            tone={c.countGray}
            active={filter === "DISPLAY_ONLY"}
            onClick={() => toggleFilter("DISPLAY_ONLY")}
          />
          {filter ? (
            <button type="button" className={`${m.badge} ${m.tone_gray} ${c.allChip}`} onClick={() => setFilter(null)}>
              All <X size={12} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* ── Min free items setting ── */}
      {data || loading ? (
        <div className={c.card}>
          <p className={c.cardTitle}>Minimum free items for Ready</p>
          <div className={c.inlineRow}>
            <input
              className={c.input}
              style={{ width: 72 }}
              type="number"
              min={1}
              max={50}
              value={minEdit}
              onChange={(e) => { setMinEdit(e.target.value); setMinError(""); }}
              aria-label="Minimum free items"
              disabled={minSaving}
            />
            <button type="button" className={m.btnPrimary} onClick={saveMin} disabled={minSaving}>
              {minSaving ? "Saving…" : "Save"}
            </button>
          </div>
          {minError ? <p className={c.fieldError}>{minError}</p> : null}
        </div>
      ) : null}

      {/* ── Search ── */}
      {data ? (
        <div className={c.inlineRow} style={{ marginTop: 16 }}>
          <input
            className={c.input}
            style={{ flex: "1 1 220px", maxWidth: 360 }}
            placeholder="Search landing title…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search landing title"
          />
          {search ? (
            <button type="button" className={m.btnGhost} onClick={() => setSearch("")}>Clear</button>
          ) : null}
        </div>
      ) : null}

      {/* ── Loading skeleton ── */}
      {loading && !data ? (
        <div className={m.skelWrap} aria-hidden="true" style={{ marginTop: 16 }}>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className={m.skelRow}>
              <div className={m.skelLine} style={{ width: "25%" }} />
              <div className={m.skelLine} style={{ width: "14%" }} />
              <div className={m.skelLine} style={{ width: "30%" }} />
              <div className={m.skelLine} style={{ width: "10%" }} />
            </div>
          ))}
        </div>
      ) : null}

      {/* ── Empty / no results ── */}
      {!loading && data && rows.length === 0 && !error ? (
        <div className={m.emptyBox}>
          {filter || search ? (
            <>
              <p className={m.emptyTitle}>No matching courses</p>
              <p className={m.muted}>Try a different filter or clear the search.</p>
            </>
          ) : (
            <>
              <p className={m.emptyTitle}>No landing courses found</p>
              <p className={m.muted}>The backend returned an empty readiness list.</p>
            </>
          )}
        </div>
      ) : null}

      {/* ── Table ── */}
      {!loading && data && rows.length > 0 ? (
        <section className={`${m.tableWrap} ${m.stack}`} style={{ marginTop: 16 }} aria-busy={loading}>
          <table className={m.table}>
            <thead>
              <tr>
                <th scope="col">Landing course</th>
                <th scope="col">Status</th>
                <th scope="col">Reason</th>
                <th scope="col">Catalog course</th>
                <th scope="col">Free / Pro / Not set</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const busy = creatingId === row.landingCourseId;
                const showPopover = popoverRow?.landingCourseId === row.landingCourseId;
                return (
                  <tr key={row.landingCourseId}>
                    <td data-label="Landing course" className={m.cellMain}>
                      <span className={m.cellName}>{row.landingTitle}</span>
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={row.status} />
                    </td>
                    <td data-label="Reason" className={m.muted} style={{ fontSize: 13 }}>
                      {row.reason || "—"}
                    </td>
                    <td data-label="Catalog course">
                      {row.catalogCourseId ? (
                        <span className={m.stepRow}>
                          <Link href={`/staff/catalog/${row.catalogCourseId}`} className={m.cellName}>
                            {row.catalogTitle || `Course #${row.catalogCourseId}`}
                          </Link>
                          {row.catalogCourseCount > 1 ? (
                            <span className={`${m.badge} ${m.tone_amber}`} title="Multiple catalog courses mapped to this landing course">
                              {row.catalogCourseCount} mapped
                            </span>
                          ) : null}
                        </span>
                      ) : (
                        <span className={m.muted}>None</span>
                      )}
                    </td>
                    <td data-label="Free / Pro / Not set" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {row.freeItems} / {row.proItems} / {row.notSetItems}
                    </td>
                    <td data-label="Actions">
                      <div className={m.rowActions} style={{ position: "relative" }}>
                        {/* Create or Open */}
                        {!row.catalogCourseId ? (
                          <button
                            type="button"
                            className={m.btnPrimary}
                            style={{ fontSize: 13, padding: "4px 10px" }}
                            disabled={busy || creatingId !== null}
                            onClick={() => handleCreate(row)}
                          >
                            {busy ? "Creating…" : "Create catalog course"}
                          </button>
                        ) : (
                          <Link href={`/staff/catalog/${row.catalogCourseId}`} className={m.linkBtn}>
                            Open
                          </Link>
                        )}

                        {/* Display-only toggle */}
                        <button
                          type="button"
                          className={`${m.linkBtn} ${row.displayOnly ? m.linkBtnDanger : ""}`}
                          onClick={() => setPopoverRow(showPopover ? null : row)}
                        >
                          {row.displayOnly ? "Undo display only" : "Mark display only"}
                        </button>

                        {/* Inline popover */}
                        {showPopover ? (
                          <div className={c.popoverWrap}>
                            <DisplayOnlyPopover
                              row={row}
                              saving={popoverSaving}
                              onConfirm={(note) => handleDisplayOnly(row, note)}
                              onCancel={() => setPopoverRow(null)}
                            />
                          </div>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
