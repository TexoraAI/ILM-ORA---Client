"use client";

// Leads list: stage tabs, filters, table (cards under 760px), paging, "New lead" dialog.
// The URL query string is the single source of truth for stage, ownerId, unassigned, source,
// priority, q and page. Every change goes through apply(), which resets page to 0 unless the
// change is itself a page change. The server decides which leads each role can see.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { useSearchParams } from "@/lib/routerCompat";
import { useStaff } from "@/staff/StaffContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { listLeads, listOwners } from "./leadsApi";
import {
  STAGE_ORDER,
  PRIORITY_ORDER,
  SOURCE_ORDER,
  isStage,
  isSource,
  isPriority,
  stageLabel,
  stageTone,
  sourceLabel,
  interestLabel,
  priorityLabel,
  priorityTone,
} from "./leadConstants";
import NewLeadDialog from "./NewLeadDialog";
import LeadDetail from "./LeadDetail";
import DockLayout from "@/staff/ui/DockLayout";
import styles from "./leads.module.css";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;
const NOTICE_MS = 6000;
const SKELETON_ROWS = 6;
const DATE_OPTIONS = { day: "2-digit", month: "short", year: "numeric" };

// The server sends LocalDateTime without a zone ("2026-11-20T10:30:00"): shown as it is.
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", DATE_OPTIONS);
}

// Turns the URL into clean filters. Values the screen does not know are ignored (never sent),
// and owner filters are ignored for non-managers.
function readFilters(params, isManager) {
  const stage = params.get("stage") || "";
  const source = params.get("source") || "";
  const priority = params.get("priority") || "";
  const pageNumber = Number.parseInt(params.get("page") || "0", 10);
  const unassigned = isManager && params.get("unassigned") === "true";
  const ownerRaw = params.get("ownerId") || "";
  return {
    stage: isStage(stage) ? stage : "",
    source: isSource(source) ? source : "",
    priority: isPriority(priority) ? priority : "",
    q: (params.get("q") || "").trim(),
    page: Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 0,
    unassigned,
    ownerId: isManager && !unassigned && /^\d+$/.test(ownerRaw) ? ownerRaw : "",
  };
}

function normalizePage(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.content)) {
    throw new Error("Unexpected leads response");
  }
  const total = Number(raw.totalElements);
  return {
    content: raw.content,
    page: Number.isInteger(raw.page) && raw.page >= 0 ? raw.page : 0,
    totalElements: Number.isFinite(total) ? total : raw.content.length,
    totalPages:
      Number.isInteger(raw.totalPages) && raw.totalPages >= 0
        ? raw.totalPages
        : raw.content.length > 0
          ? 1
          : 0,
  };
}

function Badge({ tone, children }) {
  return <span className={`${styles.badge} ${styles[`tone_${tone}`] || ""}`}>{children}</span>;
}

function ResultsSkeleton() {
  return (
    <div className={styles.skelWrap} aria-hidden="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <div key={i} className={styles.skelRow}>
          <div className={styles.skelLine} style={{ width: "26%" }} />
          <div className={styles.skelLine} style={{ width: "16%" }} />
          <div className={styles.skelLine} style={{ width: "10%" }} />
          <div className={styles.skelLine} style={{ width: "10%" }} />
          <div className={styles.skelLine} style={{ width: "14%" }} />
        </div>
      ))}
    </div>
  );
}

export default function LeadsList() {
  const { can, isManager, roleCodes } = useStaff();
  const [searchParams, setSearchParams] = useSearchParams();

  const spKey = searchParams ? searchParams.toString() : "";
  const filters = useMemo(
    () => readFilters(new URLSearchParams(spKey), isManager),
    [spKey, isManager],
  );

  // ----- URL writing -----
  // expectedRef: the query string the URL has, or will have once our last push lands.
  // echoRef: our own pushes that have not shown up in the URL yet. Without it a slow push
  // arriving late would be mistaken for a back/forward and overwrite what the user typed.
  const expectedRef = useRef(spKey);
  const echoRef = useRef([]);
  const setParamsRef = useRef(setSearchParams);
  setParamsRef.current = setSearchParams; // the shim creates a new function every render

  const apply = useCallback((changes) => {
    const next = new URLSearchParams(expectedRef.current);
    Object.keys(changes).forEach((key) => {
      const value = changes[key];
      const empty =
        value === undefined ||
        value === null ||
        value === "" ||
        value === false ||
        (key === "page" && !(value > 0));
      if (empty) next.delete(key);
      else next.set(key, String(value));
    });
    if (!Object.prototype.hasOwnProperty.call(changes, "page")) next.delete("page");
    const nextKey = next.toString();
    if (nextKey === expectedRef.current) return;
    expectedRef.current = nextKey;
    echoRef.current.push(nextKey);
    setParamsRef.current(next);
  }, []);

  // ----- search box (debounced into the URL) -----
  const [searchText, setSearchText] = useState(filters.q);

  // URL changed: our own push arriving is ignored; anything else (back/forward) updates the box.
  useEffect(() => {
    const index = echoRef.current.indexOf(spKey);
    if (index !== -1) {
      echoRef.current.splice(0, index + 1);
      return;
    }
    echoRef.current = [];
    expectedRef.current = spKey;
    setSearchText((new URLSearchParams(spKey).get("q") || "").trim());
  }, [spKey]);

  // Box changed: after 400 ms without typing, write q to the URL.
  useEffect(() => {
    const typed = searchText.trim();
    const current = (new URLSearchParams(expectedRef.current).get("q") || "").trim();
    if (typed === current) return undefined;
    const timer = setTimeout(() => apply({ q: typed }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, apply]);

  // ----- owners (managers only) -----
  const [owners, setOwners] = useState([]);
  const [ownersState, setOwnersState] = useState("idle"); // idle | loading | ready | failed
  useEffect(() => {
    if (!isManager) return undefined;
    let cancelled = false;
    setOwnersState("loading");
    listOwners()
      .then((data) => {
        if (cancelled) return;
        setOwners(Array.isArray(data) ? data.filter((o) => o && o.id !== null && o.id !== undefined) : []);
        setOwnersState("ready");
      })
      .catch(() => {
        if (!cancelled) setOwnersState("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [isManager]);

  // ----- list loading (a slow old answer never overwrites a newer one) -----
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const requestRef = useRef(0);

  const load = useCallback(async (f) => {
    const id = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const raw = await listLeads({
        stage: f.stage,
        ownerId: f.ownerId,
        source: f.source,
        priority: f.priority,
        unassigned: f.unassigned ? "true" : undefined,
        q: f.q,
        page: f.page,
        size: PAGE_SIZE,
      });
      if (id !== requestRef.current) return;
      setData(normalizePage(raw));
    } catch (err) {
      if (id !== requestRef.current) return;
      setData(null);
      setError(getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filters);
  }, [load, filters, reloadTick]);

  // Leaving the screen: any answer still on the way is ignored.
  useEffect(
    () => () => {
      requestRef.current += 1;
    },
    [],
  );

  const retry = () => setReloadTick((t) => t + 1);

  // ----- new lead dialog and success notice -----
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  const [openLeadId, setOpenLeadId] = useState(""); // lead shown in the docked panel
  const closeDialog = useCallback(() => setDialogOpen(false), []);
  const handleCreated = useCallback((lead) => {
    const name = lead && typeof lead.companyName === "string" ? lead.companyName.trim() : "";
    setDialogOpen(false);
    if (lead && lead.id) setOpenLeadId(String(lead.id)); // open the new lead at once
    setNotice({
      text: name ? `Lead "${name}" was created.` : "Lead was created.",
      id: lead && lead.id ? String(lead.id) : "",
    });
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // ----- actions -----
  const clearFilters = () => {
    if (expectedRef.current !== "") {
      expectedRef.current = "";
      echoRef.current.push("");
      setParamsRef.current(new URLSearchParams());
    }
    setSearchText("");
  };

  const hasFilters = Boolean(
    filters.stage ||
      filters.source ||
      filters.priority ||
      filters.q ||
      filters.ownerId ||
      filters.unassigned,
  );

  const isFinanceOnly =
    roleCodes.includes("FINANCE") && !isManager && !roleCodes.includes("SALES_EXECUTIVE");
  const title = isFinanceOnly ? "Won deals" : "Leads";

  // Owner select: always keep the chosen owner visible, even before the owner list arrives.
  const ownerOptions = useMemo(() => {
    const list = owners.map((o) => ({
      value: String(o.id),
      label: `${o.name || `User ${o.id}`}${Number.isFinite(Number(o.openLeadCount)) ? ` · ${o.openLeadCount} open` : ""}`,
    }));
    if (filters.ownerId && !list.some((o) => o.value === filters.ownerId)) {
      list.unshift({ value: filters.ownerId, label: `Owner #${filters.ownerId}` });
    }
    return list;
  }, [owners, filters.ownerId]);

  const rows = data ? data.content : [];
  const countText =
    data && !loading && !error
      ? `${data.totalElements} ${data.totalElements === 1 ? "lead" : "leads"}`
      : "";
  const currentPage = data ? data.page : filters.page;
  const totalPages = data ? Math.max(data.totalPages, 1) : 1;
  const hasPrev = currentPage > 0;
  const hasNext = data ? currentPage + 1 < data.totalPages : false;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{title}</h1>
          {countText ? <p className={styles.subtitle}>{countText}</p> : null}
        </div>
        {can("leads:create") ? (
          <button type="button" className={styles.btnPrimary} onClick={() => setDialogOpen(true)}>
            <Plus size={16} aria-hidden="true" />
            New lead
          </button>
        ) : null}
      </div>

      <DockLayout
        open={dialogOpen || Boolean(openLeadId)}
        title={dialogOpen ? "New lead" : "Lead details"}
        fullHref={dialogOpen ? undefined : `/staff/leads/${encodeURIComponent(openLeadId)}`}
        onClose={() => {
          setDialogOpen(false);
          setOpenLeadId("");
        }}
        renderDock={(expanded) =>
          dialogOpen ? (
            <NewLeadDialog onClose={closeDialog} onCreated={handleCreated} />
          ) : (
            <LeadDetail
              key={openLeadId}
              leadId={openLeadId}
              embedded
              compact={!expanded}
              onOpenLead={(id) => setOpenLeadId(String(id))}
            />
          )
        }
      >
      {notice ? (
        <div className={styles.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={styles.noticeText}>{notice.text}</span>
          {notice.id ? (
            <Link
              href={`/staff/leads/${encodeURIComponent(notice.id)}`}
              className={styles.noticeLink}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                setOpenLeadId(String(notice.id));
              }}
            >
              View lead
            </Link>
          ) : null}
          <button
            type="button"
            className={styles.noticeClose}
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <nav className={styles.tabs} aria-label="Filter by stage">
        <button
          type="button"
          className={`${styles.tab} ${!filters.stage ? styles.tabActive : ""}`}
          aria-pressed={!filters.stage}
          onClick={() => apply({ stage: "" })}
        >
          All
        </button>
        {STAGE_ORDER.map((stage) => (
          <button
            key={stage}
            type="button"
            className={`${styles.tab} ${filters.stage === stage ? styles.tabActive : ""}`}
            aria-pressed={filters.stage === stage}
            onClick={() => apply({ stage })}
          >
            {stageLabel(stage)}
          </button>
        ))}
      </nav>

      <div className={styles.filters}>
        <div className={styles.searchBox}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            className={styles.searchInput}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search leads"
            aria-label="Search leads"
            autoComplete="off"
          />
          {searchText ? (
            <button
              type="button"
              className={styles.searchClear}
              onClick={() => setSearchText("")}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <select
          className={styles.select}
          value={filters.source}
          onChange={(e) => apply({ source: e.target.value })}
          aria-label="Filter by source"
        >
          <option value="">All sources</option>
          {SOURCE_ORDER.map((s) => (
            <option key={s} value={s}>
              {sourceLabel(s)}
            </option>
          ))}
        </select>

        <select
          className={styles.select}
          value={filters.priority}
          onChange={(e) => apply({ priority: e.target.value })}
          aria-label="Filter by priority"
        >
          <option value="">All priorities</option>
          {PRIORITY_ORDER.map((p) => (
            <option key={p} value={p}>
              {priorityLabel(p)}
            </option>
          ))}
        </select>

        {isManager ? (
          <>
            <select
              className={styles.select}
              value={filters.ownerId}
              onChange={(e) => apply({ ownerId: e.target.value, unassigned: "" })}
              disabled={filters.unassigned || (ownersState === "failed" && !filters.ownerId)}
              aria-label="Filter by owner"
            >
              <option value="">
                {ownersState === "failed"
                  ? "Owners unavailable"
                  : ownersState === "loading"
                    ? "Loading owners…"
                    : "All owners"}
              </option>
              {ownerOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>

            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={filters.unassigned}
                onChange={(e) =>
                  apply({ unassigned: e.target.checked ? "true" : "", ownerId: "" })
                }
              />
              <span>Unassigned</span>
            </label>
          </>
        ) : null}
      </div>

      <section aria-busy={loading} aria-label="Lead results">
        {loading ? (
          <ResultsSkeleton />
        ) : error ? (
          <div className={styles.errorBox} role="alert">
            <p className={styles.errorText}>{error}</p>
            <button type="button" className={styles.btnGhost} onClick={retry}>
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className={styles.emptyBox}>
            {currentPage > 0 ? (
              <>
                <p className={styles.emptyTitle}>There are no leads on this page</p>
                <button type="button" className={styles.btnGhost} onClick={() => apply({ page: 0 })}>
                  Go to first page
                </button>
              </>
            ) : hasFilters ? (
              <>
                <p className={styles.emptyTitle}>No leads match these filters</p>
                <button type="button" className={styles.btnGhost} onClick={clearFilters}>
                  Clear filters
                </button>
              </>
            ) : (
              <p className={styles.emptyTitle}>No leads to show yet</p>
            )}
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.srOnly}>{title}</caption>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Stage</th>
                  <th scope="col">Priority</th>
                  <th scope="col">Source</th>
                  <th scope="col">Interest</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Attempts</th>
                  <th scope="col">Next follow-up</th>
                  <th scope="col">Created</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => setOpenLeadId(String(lead.id))}
                    style={{ cursor: "pointer", background: String(lead.id) === openLeadId ? "#eef2ff" : undefined }}
                  >
                    <td className={styles.cellCompany} data-label="Company">
                      <Link
                        href={`/staff/leads/${encodeURIComponent(lead.id)}`}
                        className={styles.companyLink}
                        onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                setOpenLeadId(String(lead.id));
              }}
                      >
                        {lead.companyName || "Untitled lead"}
                      </Link>
                    </td>
                    <td data-label="Contact">{lead.primaryContactName || "—"}</td>
                    <td data-label="Stage">
                      <Badge tone={stageTone(lead.stage)}>{stageLabel(lead.stage)}</Badge>
                    </td>
                    <td data-label="Priority">
                      <Badge tone={priorityTone(lead.priority)}>{priorityLabel(lead.priority)}</Badge>
                    </td>
                    <td data-label="Source">{sourceLabel(lead.source)}</td>
                    <td data-label="Interest">{lead.interest ? interestLabel(lead.interest) : "—"}</td>
                    <td data-label="Owner">
                      {lead.ownerName ? (
                        lead.ownerName
                      ) : (
                        <span className={styles.unassigned}>Unassigned</span>
                      )}
                    </td>
                    <td data-label="Attempts">{Number.isFinite(Number(lead.contactAttempts)) ? Number(lead.contactAttempts) : 0}</td>
                    <td data-label="Next follow-up" className={styles.cellDate}>
                      {formatDate(lead.nextFollowUpAt)}
                    </td>
                    <td data-label="Created" className={styles.cellDate}>
                      {formatDate(lead.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!loading && !error && data && (rows.length > 0 || currentPage > 0) ? (
        <div className={styles.pager}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => apply({ page: currentPage - 1 })}
            disabled={!hasPrev}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span className={styles.pagerText}>
            Page {currentPage + 1} of {totalPages}
          </span>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => apply({ page: currentPage + 1 })}
            disabled={!hasNext}
          >
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      </DockLayout>
    </div>
  );
}
