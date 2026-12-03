"use client";

// Waitlist demand: which landing courses people are waiting for, most waited-for first.
// GET /course/v1/waitlist/demand?page&size. Rank = position in the whole list (page * size + row).
// A request counter makes sure a slow old answer never replaces a newer one. Plain text only.
// P4U: every row expands into the list of people who asked, with Grant access / Decline for open requests.
// P4W: open requests also get the "Add to batch" panel. The waitlist entry is marked GRANTED asynchronously (Kafka),
// so after adding, the list is refreshed at once and again after a short delay.
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { getWaitlistRequests, grantWaitlistAccess, declineWaitlistRequest } from "@/staff/manager/managerApi";
import AddToBatchPanel from "./AddToBatchPanel";
import styles from "./waitlistDemand.module.css";

const PAGE_SIZE = 20;
const SKELETON_ROWS = 6;
const REFRESH_DELAYS_MS = [1500, 4000]; // P4W: the batch assignment reaches course-service through Kafka

// GET /course/v1/waitlist/demand -> { content: [{ landingCourseId, title, waitingCount, lastJoinedAt }], page, size,
//   totalElements, totalPages }. Errors propagate; the screen turns them into a message.
async function getWaitlistDemand(params) {
  const res = await apiClient.get("/course/v1/waitlist/demand", { params });
  return res.data;
}

function normalizePage(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.content)) {
    throw new Error("Unexpected waitlist demand response");
  }
  const total = Number(raw.totalElements);
  return {
    content: raw.content.filter((r) => r && typeof r === "object"),
    page: Number.isInteger(raw.page) && raw.page >= 0 ? raw.page : 0,
    totalElements: Number.isFinite(total) ? total : raw.content.length,
    totalPages:
      Number.isInteger(raw.totalPages) && raw.totalPages >= 0 ? raw.totalPages : raw.content.length > 0 ? 1 : 0,
  };
}

const DATE_OPTIONS = { day: "2-digit", month: "short", year: "numeric" };
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", DATE_OPTIONS);
}

// Backend "message" first (short only), then the generic text.
function serverMessage(err) {
  const message = err?.response?.data?.message;
  return typeof message === "string" && message.trim() && message.length <= 600
    ? message.trim()
    : getApiErrorMessage(err);
}

const TABS = [
  { key: "REQUESTED", label: "Requested" },
  { key: "GRANTED", label: "Granted" },
  { key: "DECLINED", label: "Declined" },
];

const panelStyles = {
  box: { padding: "12px 4px 16px" },
  tabs: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 },
  tab: { padding: "6px 12px", borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", cursor: "pointer", fontSize: 13 },
  tabActive: { background: "#111827", color: "#fff", borderColor: "#111827" },
  row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 0", borderTop: "1px solid #e5e7eb" },
  who: { minWidth: 0, flex: "1 1 220px" },
  email: { fontWeight: 600, fontSize: 14, wordBreak: "break-all" },
  meta: { fontSize: 12, color: "#6b7280", marginTop: 2 },
  actions: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 },
  primary: { padding: "6px 12px", borderRadius: 8, border: "none", background: "#15803d", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  danger: { padding: "6px 12px", borderRadius: 8, border: "1px solid #fca5a5", background: "#fff", color: "#b91c1c", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  disabled: { opacity: 0.55, cursor: "not-allowed" },
  inline: { flexBasis: "100%", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 },
  input: { flex: "1 1 240px", padding: "6px 10px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13 },
  select: { padding: "6px 10px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13, maxWidth: "100%" },
  error: { margin: "8px 0", fontSize: 13, color: "#b91c1c" },
  addToBatch: { flexBasis: "100%", paddingTop: 4 },
  hint: { margin: "0 0 4px", fontSize: 12.5, color: "#6b7280", flexBasis: "100%" },
};

// People who asked for one landing course. Parent gets onChanged(message) after a grant or decline so it can
// show the notice and refresh the demand count.
function RequestersPanel({ landingCourseId, onChanged }) {
  const [tab, setTab] = useState("REQUESTED");
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [declineFor, setDeclineFor] = useState(null); // email with the open decline form
  const [note, setNote] = useState("");
  const [choose, setChoose] = useState(null); // { email, courses: [{ id, title }], selected, message }
  const requestRef = useRef(0);
  const timersRef = useRef([]);

  const load = useCallback(
    async (silent) => {
      const id = ++requestRef.current;
      if (!silent) setLoading(true);
      setError("");
      try {
        const raw = await getWaitlistRequests(landingCourseId, { status: tab, page, size: PAGE_SIZE });
        if (id !== requestRef.current) return;
        const content = Array.isArray(raw?.content) ? raw.content.filter((r) => r && typeof r === "object") : [];
        const totalPages = Number.isInteger(raw?.totalPages) ? raw.totalPages : content.length ? 1 : 0;
        if (content.length === 0 && page > 0) {
          setPage(page - 1); // the last row of this page was handled: step back
          return;
        }
        setData({ content, totalPages, totalElements: Number(raw?.totalElements) || content.length });
      } catch (err) {
        if (id !== requestRef.current) return;
        setData(null);
        setError(serverMessage(err));
      } finally {
        if (id === requestRef.current) setLoading(false);
      }
    },
    [landingCourseId, tab, page],
  );

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(
    () => () => {
      requestRef.current += 1;
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
    },
    [],
  );

  // P4W: a student was added to a batch. Refresh now, then again after ~1.5s and ~4s (silent, no skeleton), because
  // the waitlist entry only turns GRANTED ("Added to batch N") once the Kafka event has been processed.
  const handleAddedToBatch = (email, result) => {
    setActionError("");
    onChanged(
      result?.alreadyAssigned
        ? `${email} was already in the batch. Their request will show as Granted shortly.`
        : `${email} was added to the batch. Their request will move to Granted shortly.`,
    );
    load(true);
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = REFRESH_DELAYS_MS.map((ms) =>
      setTimeout(() => {
        load(true);
        onChanged(null); // refresh the demand count only, keep the notice
      }, ms),
    );
  };

  const changeTab = (key) => {
    if (busy || key === tab) return;
    setTab(key);
    setPage(0);
    setDeclineFor(null);
    setChoose(null);
    setActionError("");
  };

  const finish = async (message) => {
    setDeclineFor(null);
    setNote("");
    setChoose(null);
    onChanged(message); // parent shows the notice and refreshes the demand count
    await load(true);
  };

  const doGrant = async (email, catalogCourseId) => {
    setBusy(true);
    setActionError("");
    try {
      const res = await grantWaitlistAccess(landingCourseId, email, catalogCourseId);
      await finish(res?.alreadyGranted ? `${email} was already granted access.` : `Access granted to ${email}.`);
    } catch (err) {
      const body = err?.response?.data;
      if (err?.response?.status === 409 && body?.code === "CHOOSE_COURSE" && Array.isArray(body.courses) && body.courses.length > 0) {
        setChoose({ email, courses: body.courses, selected: String(body.courses[0].id), message: serverMessage(err) });
      } else {
        setActionError(serverMessage(err)); // includes 409 NO_CATALOG_COURSE: the server text
      }
    } finally {
      setBusy(false);
    }
  };

  const doDecline = async (email) => {
    setBusy(true);
    setActionError("");
    try {
      await declineWaitlistRequest(landingCourseId, email, note);
      await finish(`Request from ${email} declined.`);
    } catch (err) {
      setActionError(serverMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const rows = data ? data.content : [];
  const totalPages = data ? Math.max(data.totalPages, 1) : 1;
  const hasNext = data ? page + 1 < data.totalPages : false;

  return (
    <div style={panelStyles.box}>
      <div style={panelStyles.tabs} role="tablist" aria-label="Request status">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            disabled={busy}
            onClick={() => changeTab(t.key)}
            style={{ ...panelStyles.tab, ...(tab === t.key ? panelStyles.tabActive : null), ...(busy ? panelStyles.disabled : null) }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {actionError ? (
        <p role="alert" style={panelStyles.error}>
          {actionError}
        </p>
      ) : null}

      {loading ? (
        <p className={styles.muted}>Loading requests...</p>
      ) : error ? (
        <div role="alert">
          <p style={panelStyles.error}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load(false)}>
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <p className={styles.muted}>No {TABS.find((t) => t.key === tab).label.toLowerCase()} requests.</p>
      ) : (
        <div>
          {rows.map((r) => {
            const email = String(r.email || "");
            const isOpen = tab === "REQUESTED";
            const choosing = choose && choose.email === email;
            const declining = declineFor === email;
            return (
              <div key={email} style={panelStyles.row}>
                <div style={panelStyles.who}>
                  <div style={panelStyles.email}>{email}</div>
                  <div style={panelStyles.meta}>
                    Requested {formatDate(r.createdAt)}
                    {!isOpen && r.decidedAt ? ` · ${tab === "GRANTED" ? "Granted" : "Declined"} ${formatDate(r.decidedAt)}` : ""}
                    {!isOpen && r.decidedBy ? ` by ${r.decidedBy}` : ""}
                  </div>
                  {!isOpen && r.decisionNote ? <div style={panelStyles.meta}>{r.decisionNote}</div> : null}
                </div>

                {isOpen ? (
                  <div style={panelStyles.actions} data-slot="requester-actions">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => doGrant(email)}
                      style={{ ...panelStyles.primary, ...(busy ? panelStyles.disabled : null) }}
                    >
                      Grant access
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setDeclineFor(email);
                        setNote("");
                        setChoose(null);
                        setActionError("");
                      }}
                      style={{ ...panelStyles.danger, ...(busy ? panelStyles.disabled : null) }}
                    >
                      Decline
                    </button>
                    {/* EXTENSION SLOT (P4V -> P4W): "Add to batch" for this open request. Keep this div. */}
                    <div style={panelStyles.addToBatch}>
                      <AddToBatchPanel
                        landingCourseId={landingCourseId}
                        studentEmail={email}
                        onAdded={(result) => handleAddedToBatch(email, result)}
                      />
                    </div>
                  </div>
                ) : null}

                {isOpen && choosing ? (
                  <div style={panelStyles.inline}>
                    <p style={panelStyles.hint}>{choose.message}</p>
                    <select
                      aria-label="Catalog course"
                      value={choose.selected}
                      disabled={busy}
                      onChange={(e) => setChoose({ ...choose, selected: e.target.value })}
                      style={panelStyles.select}
                    >
                      {choose.courses.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.title || `Course ${c.id}`}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => doGrant(email, choose.selected)}
                      style={{ ...panelStyles.primary, ...(busy ? panelStyles.disabled : null) }}
                    >
                      Grant on this course
                    </button>
                    <button type="button" className={styles.btnGhost} disabled={busy} onClick={() => setChoose(null)}>
                      Cancel
                    </button>
                  </div>
                ) : null}

                {isOpen && declining ? (
                  <div style={panelStyles.inline}>
                    <input
                      type="text"
                      aria-label="Note for the student (optional)"
                      placeholder="Note for the student (optional)"
                      maxLength={500}
                      value={note}
                      disabled={busy}
                      onChange={(e) => setNote(e.target.value)}
                      style={panelStyles.input}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => doDecline(email)}
                      style={{ ...panelStyles.danger, ...(busy ? panelStyles.disabled : null) }}
                    >
                      Confirm
                    </button>
                    <button type="button" className={styles.btnGhost} disabled={busy} onClick={() => setDeclineFor(null)}>
                      Cancel
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}

          {page > 0 || hasNext ? (
            <div className={styles.pager}>
              <button type="button" className={styles.btnGhost} onClick={() => setPage(page - 1)} disabled={busy || page === 0}>
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </button>
              <span className={styles.pagerText}>
                Page {page + 1} of {totalPages}
              </span>
              <button type="button" className={styles.btnGhost} onClick={() => setPage(page + 1)} disabled={busy || !hasNext}>
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className={styles.skelWrap} aria-hidden="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <div key={i} className={styles.skelRow}>
          <div className={styles.skelLine} style={{ width: "6%" }} />
          <div className={styles.skelLine} style={{ width: "40%" }} />
          <div className={styles.skelLine} style={{ width: "14%" }} />
          <div className={styles.skelLine} style={{ width: "14%" }} />
        </div>
      ))}
    </div>
  );
}

export default function WaitlistDemand() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const [expandedId, setExpandedId] = useState(null); // landingCourseId whose requesters are open
  const [notice, setNotice] = useState("");
  const requestRef = useRef(0);

  // silent = refresh the numbers without the skeleton, so an open requesters panel stays open
  const load = useCallback(async (pageNumber, silent) => {
    const id = ++requestRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const raw = await getWaitlistDemand({ page: pageNumber, size: PAGE_SIZE });
      if (id !== requestRef.current) return;
      setData(normalizePage(raw));
    } catch (err) {
      if (id !== requestRef.current) return;
      setData(null);
      const message = err?.response?.data?.message;
      setError(
        typeof message === "string" && message.trim() && message.length <= 600
          ? message.trim()
          : getApiErrorMessage(err),
      );
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, false);
  }, [load, page, tick]);

  const handleChanged = useCallback(
    (message) => {
      if (message) setNotice(message); // null = refresh the counts only (P4W delayed refresh)
      load(page, true); // refresh the waiting counts
    },
    [load, page],
  );

  useEffect(
    () => () => {
      requestRef.current += 1; // leaving the screen: any answer still on the way is ignored
    },
    [],
  );

  const rows = data ? data.content : [];
  const currentPage = data ? data.page : page;
  const totalPages = data ? Math.max(data.totalPages, 1) : 1;
  const hasPrev = currentPage > 0;
  const hasNext = data ? currentPage + 1 < data.totalPages : false;
  const countText =
    data && !loading && !error
      ? `${data.totalElements} ${data.totalElements === 1 ? "course" : "courses"} with people waiting`
      : "";

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Waitlist demand</h1>
        {countText ? <p className={styles.subtitle}>{countText}</p> : null}
      </div>

      {notice ? (
        <div role="status" style={{ margin: "0 0 12px", padding: "8px 12px", borderRadius: 8, background: "#ecfdf5", color: "#166534", fontSize: 13.5, display: "flex", justifyContent: "space-between", gap: 12 }}>
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss" style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}>
            Dismiss
          </button>
        </div>
      ) : null}

      <section aria-busy={loading} aria-label="Waitlist demand results">
        {loading ? (
          <ResultsSkeleton />
        ) : error ? (
          <div className={styles.errorBox} role="alert">
            <p className={styles.errorText}>{error}</p>
            <button type="button" className={styles.btnGhost} onClick={() => setTick((t) => t + 1)}>
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className={styles.emptyBox}>
            {currentPage > 0 ? (
              <>
                <p className={styles.emptyTitle}>There is nothing on this page</p>
                <button type="button" className={styles.btnGhost} onClick={() => setPage(0)}>
                  Go to first page
                </button>
              </>
            ) : (
              <p className={styles.emptyTitle}>Nobody is waiting for a course yet</p>
            )}
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.srOnly}>Courses ranked by the number of people waiting</caption>
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Landing course</th>
                  <th scope="col">People waiting</th>
                  <th scope="col">Last joined</th>
                  <th scope="col">Requests</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const idText =
                    row.landingCourseId === null || row.landingCourseId === undefined ? "" : String(row.landingCourseId);
                  const title = typeof row.title === "string" && row.title.trim() ? row.title.trim() : idText;
                  const waiting = Number(row.waitingCount);
                  const isExpanded = idText !== "" && expandedId === idText;
                  return (
                    <Fragment key={`${idText}-${index}`}>
                      <tr>
                        <td className={styles.cellRank} data-label="Rank">
                          {currentPage * PAGE_SIZE + index + 1}
                        </td>
                        <td className={styles.cellMain} data-label="Landing course">
                          {title ? <span className={styles.courseName}>{title}</span> : <span className={styles.muted}>—</span>}
                          {title && idText && title !== idText ? <div className={styles.courseId}>{idText}</div> : null}
                        </td>
                        <td className={styles.cellCount} data-label="People waiting">
                          {Number.isFinite(waiting) ? waiting : <span className={styles.muted}>—</span>}
                        </td>
                        <td className={styles.cellDate} data-label="Last joined">
                          {formatDate(row.lastJoinedAt)}
                        </td>
                        <td data-label="Requests">
                          {idText ? (
                            <button
                              type="button"
                              className={styles.btnGhost}
                              aria-expanded={isExpanded}
                              onClick={() => setExpandedId(isExpanded ? null : idText)}
                            >
                              {isExpanded ? "Hide" : "View"}
                              <ChevronDown
                                size={16}
                                aria-hidden="true"
                                style={{ transform: isExpanded ? "rotate(180deg)" : "none" }}
                              />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                      {isExpanded ? (
                        <tr>
                          <td colSpan={5}>
                            <RequestersPanel landingCourseId={idText} onChanged={handleChanged} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!loading && !error && data && (rows.length > 0 || currentPage > 0) ? (
        <div className={styles.pager}>
          <button type="button" className={styles.btnGhost} onClick={() => setPage(currentPage - 1)} disabled={!hasPrev}>
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span className={styles.pagerText}>
            Page {currentPage + 1} of {totalPages}
          </span>
          <button type="button" className={styles.btnGhost} onClick={() => setPage(currentPage + 1)} disabled={!hasNext}>
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
