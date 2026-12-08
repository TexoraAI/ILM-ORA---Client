"use client";

// Trainer applications queue: status tabs, search (debounced), paging, rows that open the detail.
// The URL query string is the single source of truth for status, q and page. Every change goes
// through apply(), which resets page to 0 unless the change is itself a page change.
// Pending is the default tab, so it is written to the URL as "no status".
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useSearchParams } from "@/lib/routerCompat";
import ApplicationDetail from "./ApplicationDetail";
import DockLayout from "@/staff/ui/DockLayout";

import { getApiErrorMessage } from "@/services/apiClient";
import {
  listApplications,
  listSkillNames,
  STATUS_ORDER,
  statusLabel,
  statusTone,
  formatDate,
} from "./trainerReviewApi";
import styles from "./trainers.module.css";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;
const SKELETON_ROWS = 6;
const MAX_CHIPS = 3;
const ALL = "ALL";
const TABS = [...STATUS_ORDER, ALL];

// Turns the URL into clean filters. Unknown values are ignored (never sent).
function readFilters(params) {
  const raw = params.get("status") || "";
  const pageNumber = Number.parseInt(params.get("page") || "0", 10);
  return {
    status: TABS.includes(raw) ? raw : "PENDING",
    q: (params.get("q") || "").trim(),
    page: Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 0,
  };
}

function normalizePage(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.content)) {
    throw new Error("Unexpected applications response");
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
          <div className={styles.skelLine} style={{ width: "22%" }} />
          <div className={styles.skelLine} style={{ width: "12%" }} />
          <div className={styles.skelLine} style={{ width: "12%" }} />
        </div>
      ))}
    </div>
  );
}

export default function ApplicationsQueue() {
  const [searchParams, setSearchParams] = useSearchParams();

  const spKey = searchParams ? searchParams.toString() : "";
  const filters = useMemo(() => readFilters(new URLSearchParams(spKey)), [spKey]);

  // ----- URL writing -----
  // expectedRef: the query string the URL has, or will have once our last push lands.
  // echoRef: our own pushes that have not shown up in the URL yet (so a late push is not mistaken
  // for back/forward and does not overwrite what the user typed).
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
        (key === "status" && value === "PENDING") ||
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

  useEffect(() => {
    const typed = searchText.trim();
    const current = (new URLSearchParams(expectedRef.current).get("q") || "").trim();
    if (typed === current) return undefined;
    const timer = setTimeout(() => apply({ q: typed, status: filters.status }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, apply, filters.status]);

  // ----- skill names (best effort: the list only carries codes) -----
  const [skillNames, setSkillNames] = useState({});
  useEffect(() => {
    let cancelled = false;
    listSkillNames()
      .then((list) => {
        if (cancelled || !Array.isArray(list)) return;
        const map = {};
        list.forEach((s) => {
          if (s && typeof s.code === "string") map[s.code] = s.name || s.code;
        });
        setSkillNames(map);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
      const raw = await listApplications({
        status: f.status === ALL ? "" : f.status,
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

  const clearSearch = () => {
    setSearchText("");
    apply({ q: "", status: filters.status });
  };

  const rows = data ? data.content : [];
  const countText =
    data && !loading && !error
      ? `${data.totalElements} ${data.totalElements === 1 ? "application" : "applications"}`
      : "";
  const currentPage = data ? data.page : filters.page;
  const totalPages = data ? Math.max(data.totalPages, 1) : 1;
  const hasPrev = currentPage > 0;
  const hasNext = data ? currentPage + 1 < data.totalPages : false;

  const [openId, setOpenId] = useState(""); // application shown in the docked panel
  const open = (id) => setOpenId(String(id));

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Trainer applications</h1>
          {countText ? <p className={styles.subtitle}>{countText}</p> : null}
        </div>
      </div>

      <DockLayout
        open={Boolean(openId)}
        title="Application details"
        fullHref={`/staff/trainer-applications/${encodeURIComponent(openId)}`}
        onClose={() => setOpenId("")}
        renderDock={() => <ApplicationDetail key={openId} id={openId} embedded />}
      >

      <nav className={styles.tabs} aria-label="Filter by status">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`${styles.tab} ${filters.status === tab ? styles.tabActive : ""}`}
            aria-pressed={filters.status === tab}
            onClick={() => apply({ status: tab, q: filters.q })}
          >
            {tab === ALL ? "All" : statusLabel(tab)}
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
            placeholder="Search by name or email"
            aria-label="Search applications"
            autoComplete="off"
          />
          {searchText ? (
            <button type="button" className={styles.searchClear} onClick={clearSearch} aria-label="Clear search">
              <X size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <section aria-busy={loading} aria-label="Application results">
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
                <p className={styles.emptyTitle}>There are no applications on this page</p>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={() => apply({ page: 0, status: filters.status, q: filters.q })}
                >
                  Go to first page
                </button>
              </>
            ) : (
              <p className={styles.emptyTitle}>No applications here</p>
            )}
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.srOnly}>Trainer applications</caption>
              <thead>
                <tr>
                  <th scope="col">Applicant</th>
                  <th scope="col">Skills</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Status</th>
                  <th scope="col">Reviewer</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const skills = Array.isArray(row.skills) ? row.skills : [];
                  const extra = skills.length - MAX_CHIPS;
                  return (
                    <tr key={row.id} className={styles.clickRow} onClick={() => open(row.id)}>
                      <td className={styles.cellMain} data-label="Applicant">
                        <Link
                          href={`/staff/trainer-applications/${encodeURIComponent(String(row.id))}`}
                          className={styles.rowLink}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                            e.preventDefault();
                            open(row.id);
                          }}
                        >
                          {row.applicantName || "Unnamed applicant"}
                        </Link>
                        <div className={styles.email}>{row.applicantEmail || ""}</div>
                        {row.grandfathered ? <span className={styles.existingTag}>Existing trainer</span> : null}
                      </td>
                      <td data-label="Skills">
                        {skills.length === 0 ? (
                          <span className={styles.muted}>—</span>
                        ) : (
                          <ul className={styles.chipList}>
                            {skills.slice(0, MAX_CHIPS).map((code) => (
                              <li key={code} className={styles.chip}>
                                {skillNames[code] || code}
                              </li>
                            ))}
                            {extra > 0 ? <li className={styles.chipMore}>+{extra}</li> : null}
                          </ul>
                        )}
                      </td>
                      <td data-label="Submitted" className={styles.cellDate}>
                        {formatDate(row.submittedAt)}
                      </td>
                      <td data-label="Status">
                        <Badge tone={statusTone(row.status)}>{statusLabel(row.status)}</Badge>
                      </td>
                      <td data-label="Reviewer">{row.reviewerName || <span className={styles.muted}>—</span>}</td>
                    </tr>
                  );
                })}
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
            onClick={() => apply({ page: currentPage - 1, status: filters.status, q: filters.q })}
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
            onClick={() => apply({ page: currentPage + 1, status: filters.status, q: filters.q })}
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
