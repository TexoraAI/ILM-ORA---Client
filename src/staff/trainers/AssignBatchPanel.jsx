"use client";

// "Assign to a batch" card for an APPROVED trainer application (rendered by ApplicationDetail).
// It lists the recent assignment commands and the batches this trainer could be assigned to. Assigning is
// asynchronous: POST /assign-batch answers { commandId, status: "PENDING" }, then the command list is polled
// every 5 seconds (at most 2 minutes, no request while the tab is hidden) until the command is no longer
// PENDING. A missing skill is only a warning; the server decides. Everything is shown as plain text, nothing
// is stored in the browser and nothing is logged.
// The three calls live in this file because trainerReviewApi.js is not part of this task.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, RefreshCw, Search, X } from "lucide-react";
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getServerMessage } from "@/staff/leads/leadsApi";
import styles from "./assignBatchPanel.module.css";

const OPTIONS_PAGE_SIZE = 10;
const COMMANDS_LIMIT = 10;
const SEARCH_DEBOUNCE_MS = 400;
const POLL_EVERY_MS = 5000;
const POLL_MAX_MS = 2 * 60 * 1000;
const TIMED_OUT_TEXT = "No answer from the batch service. Please try again.";

// ----- API (apiClient adds the "/api" base and the token) -----

const basePath = (id) => `/auth/sales/trainer-applications/${encodeURIComponent(String(id))}`;

function cleanParams(params) {
  const out = {};
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value === undefined || value === null) return;
    if (typeof value === "number" && Number.isNaN(value)) return;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) out[key] = trimmed;
      return;
    }
    out[key] = value;
  });
  return out;
}

// GET .../batch-options?q&page&size -> { content: [{ batchId, batchCode, batchName, landingCourseId, startDate,
//   endDate, capacity, mode, requiredSkills, matchesSkills, missingSkills }], page, size, totalElements, totalPages }
async function listBatchOptions(id, params) {
  const res = await apiClient.get(`${basePath(id)}/batch-options`, { params: cleanParams(params) });
  return res.data;
}

// POST .../assign-batch { batchId } -> { commandId, status: "PENDING" }
async function assignBatch(id, batchId) {
  const res = await apiClient.post(`${basePath(id)}/assign-batch`, { batchId });
  return res.data;
}

// GET .../batch-commands?limit=10 -> [{ commandId, batchId, batchName, status, code, message, createdAt, resultAt }]
async function listBatchCommands(id, limit) {
  const res = await apiClient.get(`${basePath(id)}/batch-commands`, { params: { limit } });
  return res.data;
}

// ----- helpers -----

const STATUS_META = {
  PENDING: { label: "Pending", tone: "amber" },
  SUCCEEDED: { label: "Succeeded", tone: "green" },
  REJECTED: { label: "Rejected", tone: "red" },
  FAILED: { label: "Failed", tone: "red" },
  TIMED_OUT: { label: "Timed out", tone: "gray" },
};

function statusMeta(status) {
  if (STATUS_META[status]) return STATUS_META[status];
  const t = String(status || "").replace(/_/g, " ").toLowerCase().trim();
  return { label: t ? t.charAt(0).toUpperCase() + t.slice(1) : "Unknown", tone: "gray" };
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function codeList(value) {
  return Array.isArray(value) ? value.filter((c) => typeof c === "string" && c.trim()).map((c) => c.trim()) : [];
}

function normalizeCommands(raw) {
  const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.content) ? raw.content : [];
  return list
    .filter((c) => c && typeof c === "object" && c.commandId !== undefined && c.commandId !== null)
    .map((c) => ({
      commandId: String(c.commandId),
      batchId: c.batchId ?? null,
      batchName: text(c.batchName),
      status: typeof c.status === "string" ? c.status : "",
      code: text(c.code),
      message: text(c.message),
      createdAt: c.createdAt || null,
      resultAt: c.resultAt || null,
    }));
}

function normalizeOptions(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.content)) {
    throw new Error("Unexpected batch options response");
  }
  const total = Number(raw.totalElements);
  return {
    content: raw.content.filter((b) => b && typeof b === "object" && b.batchId !== undefined && b.batchId !== null),
    page: Number.isInteger(raw.page) && raw.page >= 0 ? raw.page : 0,
    totalElements: Number.isFinite(total) ? total : raw.content.length,
    totalPages:
      Number.isInteger(raw.totalPages) && raw.totalPages >= 0 ? raw.totalPages : raw.content.length > 0 ? 1 : 0,
  };
}

const DATE_OPTIONS = { day: "2-digit", month: "short", year: "numeric" };
const DATE_TIME_OPTIONS = { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };

// "yyyy-MM-dd" is read as a calendar date (not as UTC), anything else as a date-time.
function formatDay(value) {
  if (!value) return "—";
  let d;
  const m = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  else d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", DATE_OPTIONS);
}

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", DATE_TIME_OPTIONS);
}

function modeText(mode) {
  const t = String(mode || "").replace(/_/g, " ").toLowerCase().trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

function Chip({ tone, children }) {
  return <span className={`${styles.chip} ${styles[`tone_${tone}`] || ""}`}>{children}</span>;
}

function ListSkeleton({ rows = 3 }) {
  return (
    <div className={styles.skelWrap} aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={styles.skelRow}>
          <div className={styles.skelLine} style={{ width: "34%" }} />
          <div className={styles.skelLine} style={{ width: "20%" }} />
        </div>
      ))}
    </div>
  );
}

// applicationId: the application. canEdit: may assign (otherwise the lists are read only).
// onAssigned(): called once when an assignment comes back SUCCEEDED.
export default function AssignBatchPanel({ applicationId, canEdit = false, onAssigned }) {
  const uid = useId();
  const onAssignedRef = useRef(onAssigned);
  onAssignedRef.current = onAssigned;
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ----- commands -----
  const [commands, setCommands] = useState([]);
  const [commandsLoading, setCommandsLoading] = useState(true);
  const [commandsError, setCommandsError] = useState("");
  const [awaitingId, setAwaitingId] = useState(""); // the command we just posted, until the list shows its answer
  const [gaveUp, setGaveUp] = useState(false); // two minutes passed and a command is still PENDING
  const [pollRound, setPollRound] = useState(0);
  const [outcome, setOutcome] = useState(null); // { tone: "ok" | "error", text }
  const [optionsTick, setOptionsTick] = useState(0);
  const commandsReq = useRef(0);
  const prevStatusRef = useRef({});
  const awaitingRef = useRef("");
  awaitingRef.current = awaitingId;

  const refreshCommands = useCallback(
    async (silent) => {
      if (!applicationId) return;
      const seq = ++commandsReq.current;
      if (!silent) {
        setCommandsLoading(true);
        setCommandsError("");
      }
      try {
        const raw = await listBatchCommands(applicationId, COMMANDS_LIMIT);
        if (seq !== commandsReq.current || !mountedRef.current) return;
        const list = normalizeCommands(raw);

        // A command that was PENDING and is not any more has just been answered.
        const before = prevStatusRef.current;
        const answered = list.filter((c) => before[c.commandId] === "PENDING" && c.status !== "PENDING");
        const next = {};
        list.forEach((c) => {
          next[c.commandId] = c.status;
        });
        const waiting = awaitingRef.current;
        if (waiting && !(waiting in next)) next[waiting] = "PENDING"; // posted, but not in the list yet
        prevStatusRef.current = next;

        setCommands(list);
        setCommandsError("");
        if (waiting && next[waiting] !== "PENDING") setAwaitingId("");

        if (answered.length > 0) {
          const last = answered[0]; // the list is newest first
          if (last.status === "SUCCEEDED") {
            setOutcome({ tone: "ok", text: last.batchName ? `Assigned to ${last.batchName}.` : "Batch assigned." });
          } else if (last.status === "TIMED_OUT") {
            setOutcome({ tone: "error", text: TIMED_OUT_TEXT });
          } else {
            setOutcome({ tone: "error", text: last.message || "The assignment could not be completed." });
          }
          if (answered.some((c) => c.status === "SUCCEEDED")) {
            setOptionsTick((t) => t + 1);
            if (typeof onAssignedRef.current === "function") onAssignedRef.current();
          }
        }
      } catch (err) {
        if (seq !== commandsReq.current || !mountedRef.current) return;
        // A failed background check keeps what is on screen; only the first load shows an error.
        if (!silent) setCommandsError(getServerMessage(err) || getApiErrorMessage(err));
      } finally {
        if (seq === commandsReq.current && mountedRef.current) setCommandsLoading(false);
      }
    },
    [applicationId],
  );

  useEffect(() => {
    prevStatusRef.current = {};
    setCommands([]);
    setOutcome(null);
    setAwaitingId("");
    refreshCommands(false);
    return () => {
      commandsReq.current += 1;
    };
  }, [refreshCommands]);

  const hasPending = commands.some((c) => c.status === "PENDING");
  const wantPoll = hasPending || Boolean(awaitingId);

  // Poll while something is PENDING: every 5 seconds, at most 2 minutes, nothing while the tab is hidden.
  useEffect(() => {
    if (!wantPoll) {
      setGaveUp(false);
      return undefined;
    }
    setGaveUp(false);
    const deadline = Date.now() + POLL_MAX_MS;
    let stopped = false;
    let timer = null;
    const stop = () => {
      stopped = true;
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
    const tick = () => {
      if (stopped) return;
      if (document.hidden) return;
      if (Date.now() >= deadline) {
        stop();
        setAwaitingId("");
        setGaveUp(true);
        return;
      }
      refreshCommands(true);
    };
    function onVisible() {
      if (!document.hidden) tick();
    }
    timer = setInterval(tick, POLL_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);
    return stop;
  }, [wantPoll, pollRound, refreshCommands]);

  const checkAgain = () => {
    setGaveUp(false);
    setPollRound((r) => r + 1);
    refreshCommands(true);
  };

  // ----- batch options -----
  const [searchText, setSearchText] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [options, setOptions] = useState(null);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [optionsRetry, setOptionsRetry] = useState(0);
  const optionsReq = useRef(0);

  useEffect(() => {
    const typed = searchText.trim();
    if (typed === q) return undefined;
    const timer = setTimeout(() => {
      setQ(typed);
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, q]);

  useEffect(() => {
    if (!applicationId) return undefined;
    const seq = ++optionsReq.current;
    setOptionsLoading(true);
    setOptionsError("");
    listBatchOptions(applicationId, { q, page, size: OPTIONS_PAGE_SIZE })
      .then((raw) => {
        if (seq !== optionsReq.current) return;
        setOptions(normalizeOptions(raw));
      })
      .catch((err) => {
        if (seq !== optionsReq.current) return;
        setOptions(null);
        setOptionsError(getServerMessage(err) || getApiErrorMessage(err));
      })
      .finally(() => {
        if (seq === optionsReq.current) setOptionsLoading(false);
      });
    return () => {
      optionsReq.current += 1;
    };
  }, [applicationId, q, page, optionsTick, optionsRetry]);

  // ----- assigning -----
  const [pending, setPending] = useState(null); // the batch waiting in the confirm dialog
  const [sending, setSending] = useState(false);
  const [assignError, setAssignError] = useState("");
  const [requested, setRequested] = useState(false);
  const sendingRef = useRef(false);

  const busy = sending || Boolean(awaitingId) || hasPending;

  const ask = (batch) => {
    if (sendingRef.current || busy) return;
    setAssignError("");
    setRequested(false);
    setOutcome(null);
    setPending(batch);
  };

  const confirm = async () => {
    if (sendingRef.current || !pending) return;
    const batch = pending;
    sendingRef.current = true;
    setSending(true);
    setAssignError("");
    try {
      const answer = await assignBatch(applicationId, batch.batchId);
      if (!mountedRef.current) return;
      const commandId = answer && answer.commandId !== undefined && answer.commandId !== null ? String(answer.commandId) : "";
      setPending(null);
      setRequested(true);
      if (commandId) {
        prevStatusRef.current = { ...prevStatusRef.current, [commandId]: "PENDING" };
        setAwaitingId(commandId);
      }
      refreshCommands(true);
    } catch (err) {
      if (!mountedRef.current) return;
      setPending(null);
      setAssignError(getServerMessage(err) || getApiErrorMessage(err)); // 409 messages are shown as they are
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const closeConfirm = () => {
    if (sendingRef.current) return;
    setPending(null);
  };

  // ----- render -----
  const rows = options ? options.content : [];
  const currentPage = options ? options.page : page;
  const totalPages = options ? Math.max(options.totalPages, 1) : 1;
  const hasPrev = currentPage > 0;
  const hasNext = options ? currentPage + 1 < options.totalPages : false;
  const pendingMissing = pending ? codeList(pending.missingSkills) : [];
  const searchId = `${uid}-search`;

  const commandRows = commands;

  return (
    <section className={styles.card} aria-label="Assign to a batch">
      <h2 className={styles.cardTitle}>Assign to a batch</h2>

      {!canEdit ? <p className={styles.muted}>You can see the batches, but you cannot assign this trainer.</p> : null}

      {outcome ? (
        <div className={outcome.tone === "ok" ? styles.notice : styles.errorBox} role={outcome.tone === "ok" ? "status" : "alert"}>
          {outcome.tone === "ok" ? <Check size={16} aria-hidden="true" /> : null}
          <span className={styles.plain}>{outcome.text}</span>
        </div>
      ) : null}

      {requested && !outcome ? (
        <div className={styles.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span>Assignment requested</span>
        </div>
      ) : null}

      {assignError ? (
        <div className={styles.errorBox} role="alert">
          <span className={styles.plain}>{assignError}</span>
        </div>
      ) : null}

      {/* Recent commands */}
      <div className={styles.block}>
        <div className={styles.blockHead}>
          <h3 className={styles.subTitle}>Recent assignments</h3>
          <button
            type="button"
            className={styles.btnIcon}
            onClick={() => refreshCommands(false)}
            disabled={commandsLoading}
            aria-label="Refresh recent assignments"
          >
            <RefreshCw size={14} aria-hidden="true" />
          </button>
        </div>
        {commandsLoading && commandRows.length === 0 ? (
          <ListSkeleton rows={2} />
        ) : commandsError && commandRows.length === 0 ? (
          <div className={styles.errorBox} role="alert">
            <span className={styles.plain}>{commandsError}</span>
            <button type="button" className={styles.btnGhost} onClick={() => refreshCommands(false)}>
              Retry
            </button>
          </div>
        ) : commandRows.length === 0 ? (
          <p className={styles.muted}>No assignments requested yet.</p>
        ) : (
          <ul className={styles.commandList}>
            {commandRows.map((c) => {
              const meta = statusMeta(c.status);
              return (
                <li key={c.commandId} className={styles.commandItem}>
                  <div className={styles.commandHead}>
                    <Chip tone={meta.tone}>{meta.label}</Chip>
                    <span className={styles.commandName}>{c.batchName || (c.batchId !== null ? `Batch ${c.batchId}` : "Batch")}</span>
                  </div>
                  {c.code || c.message ? (
                    <p className={styles.commandMessage}>
                      {c.code ? <span className={styles.code}>{c.code}</span> : null}
                      {c.message ? <span className={styles.plain}> {c.message}</span> : null}
                    </p>
                  ) : null}
                  <p className={styles.commandTimes}>
                    Requested {formatDateTime(c.createdAt)}
                    {c.resultAt ? ` · Answered ${formatDateTime(c.resultAt)}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        {gaveUp ? (
          <div className={styles.inlineNote} role="status">
            <span>Still waiting for an answer from the batch service.</span>
            <button type="button" className={styles.btnGhost} onClick={checkAgain}>
              Check again
            </button>
          </div>
        ) : null}
      </div>

      {/* Batch options */}
      <div className={styles.block}>
        <h3 className={styles.subTitle}>Batches</h3>
        <div className={styles.searchBox}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            className={styles.searchInput}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by batch name or code"
            aria-label="Search batches"
            autoComplete="off"
          />
          {searchText ? (
            <button
              type="button"
              className={styles.searchClear}
              onClick={() => {
                setSearchText("");
                setQ("");
                setPage(0);
              }}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div aria-busy={optionsLoading}>
          {optionsLoading ? (
            <ListSkeleton rows={3} />
          ) : optionsError ? (
            <div className={styles.errorBox} role="alert">
              <span className={styles.plain}>{optionsError}</span>
              <button type="button" className={styles.btnGhost} onClick={() => setOptionsRetry((t) => t + 1)}>
                Retry
              </button>
            </div>
          ) : rows.length === 0 ? (
            <div className={styles.emptyBox}>
              {currentPage > 0 ? (
                <>
                  <p className={styles.emptyTitle}>There are no batches on this page</p>
                  <button type="button" className={styles.btnGhost} onClick={() => setPage(0)}>
                    Go to first page
                  </button>
                </>
              ) : (
                <p className={styles.emptyTitle}>{q ? "No batches match your search" : "No batches are available"}</p>
              )}
            </div>
          ) : (
            <ul className={styles.optionList}>
              {rows.map((b) => {
                const missing = codeList(b.missingSkills);
                const mode = modeText(b.mode);
                return (
                  <li key={String(b.batchId)} className={styles.optionItem}>
                    <div className={styles.optionMain}>
                      <div className={styles.optionTitle}>
                        <span className={styles.optionName}>{text(b.batchName) || `Batch ${b.batchId}`}</span>
                        {text(b.batchCode) ? <span className={styles.code}>{text(b.batchCode)}</span> : null}
                      </div>
                      <p className={styles.optionMeta}>
                        {formatDay(b.startDate)} – {formatDay(b.endDate)}
                        {b.capacity !== undefined && b.capacity !== null ? ` · Capacity ${b.capacity}` : ""}
                      </p>
                      <div className={styles.optionChips}>
                        {mode ? <Chip tone="gray">{mode}</Chip> : null}
                        {b.matchesSkills === true ? (
                          <Chip tone="green">Matches skills</Chip>
                        ) : missing.length > 0 ? (
                          <Chip tone="amber">Missing: {missing.join(", ")}</Chip>
                        ) : null}
                      </div>
                    </div>
                    {canEdit ? (
                      <button type="button" className={styles.btnPrimary} onClick={() => ask(b)} disabled={busy}>
                        Assign
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!optionsLoading && !optionsError && options && (rows.length > 0 || currentPage > 0) ? (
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

      {pending ? (
        <DialogShell
          title="Assign this trainer to the batch?"
          onClose={closeConfirm}
          busy={sending}
          footer={
            <>
              <button type="button" className={styles.btnGhost} onClick={closeConfirm} disabled={sending}>
                Cancel
              </button>
              <button type="button" className={styles.btnPrimary} onClick={confirm} disabled={sending}>
                {sending ? "Sending…" : "Yes, assign"}
              </button>
            </>
          }
        >
          <p className={styles.dialogText}>
            <strong className={styles.plain}>{text(pending.batchName) || `Batch ${pending.batchId}`}</strong>
            {text(pending.batchCode) ? <span className={styles.plain}> ({text(pending.batchCode)})</span> : null}
          </p>
          {pendingMissing.length > 0 ? (
            <p className={styles.dialogWarn}>
              This trainer is missing: {pendingMissing.join(", ")}. You can still assign them.
            </p>
          ) : null}
        </DialogShell>
      ) : null}
    </section>
  );
}
