"use client";

// "Practice" tab content for Student/MyQuizHistory.jsx (course quizzes stay as they are).
// Rows open the result page (or resume an unfinished attempt). "Remove" hides
// the attempt from this list (soft hide on the backend).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Play, Plus, Trash2 } from "lucide-react";
import { Badge, Button, FONT_FAMILY, FONT_SIZE, FONT_WEIGHT } from "@/design-system";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import ScrollTabs from "@/design-system/responsive/ScrollTabs";
import { useNavigate } from "@/lib/routerCompat";
import { getMyPracticeAttempts, getMyPracticeSummary, hidePracticeAttempt } from "@/services/practiceService";
import PracticeFilterBar, { EMPTY_FILTERS, hasActiveFilters } from "./PracticeFilterBar";
import PracticeSummaryCards from "./PracticeSummaryCards";
import {
  DIFFICULTIES,
  EXAM_TYPES,
  MODE_LABEL,
  PRACTICE_PATH,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHero,
  PracticeStyles,
  apiErrorMessage,
  cardStyle,
  formatDate,
  isPassed,
  modalVars,
  routeTo,
  tableVars,
} from "./practiceShared";

const PAGE_SIZE = 10;

/** Course / Practice switch. Used in both views of MyQuizHistory. */
export function HistoryTabBar({ value, onChange }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <ScrollTabs
        ariaLabel="Quiz history type"
        value={value}
        onChange={onChange}
        tabs={[
          { id: "course", label: "Course quizzes" },
          { id: "practice", label: "Practice" },
        ]}
      />
    </div>
  );
}

export default function PracticeHistoryTab({ t, tabBar }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");
  const [removeRow, setRemoveRow] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [summary, setSummary] = useState(null);
  const reqId = useRef(0);

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await getMyPracticeSummary());
    } catch {
      setSummary(null); // cards are optional; the list still works
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const load = useCallback(async (p, f) => {
    const id = ++reqId.current; // ignore answers of older requests
    setState("loading");
    try {
      const badDates = f.from && f.to && f.from > f.to;
      const res = await getMyPracticeAttempts({
        page: p,
        size: PAGE_SIZE,
        ...f,
        from: badDates ? "" : f.from,
        to: badDates ? "" : f.to,
      });
      if (id !== reqId.current) return;
      setData(res);
      setState("ready");
    } catch (err) {
      if (id !== reqId.current) return;
      setError(apiErrorMessage(err, "We couldn't load your practice history. Try again."));
      setState("error");
    }
  }, []);

  useEffect(() => {
    load(page, filters);
  }, [load, page, filters]);

  // Any filter change goes back to page 0.
  const changeFilters = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(0);
  }, []);
  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    setPage(0);
  }, []);
  const filtered = hasActiveFilters(filters);

  const open = (row) =>
    navigate(routeTo(row.status === "SUBMITTED" ? PRACTICE_PATH.result(row.id) : PRACTICE_PATH.attempt(row.id)));

  const confirmRemove = async () => {
    if (!removeRow) return;
    setRemoving(true);
    setRemoveError("");
    try {
      await hidePracticeAttempt(removeRow.id);
      setRemoveRow(null);
      // If that was the last row on this page, step back one page.
      if (data && data.items.length === 1 && page > 0) setPage(page - 1);
      else load(page, filters);
      loadSummary();
    } catch (err) {
      setRemoveError(apiErrorMessage(err, "We couldn't remove this attempt. Try again."));
    } finally {
      setRemoving(false);
    }
  };

  const columns = [
    {
      key: "topic",
      label: "Topic",
      primary: true,
      render: (r) => (
        <span style={{ fontWeight: FONT_WEIGHT.semibold, overflowWrap: "anywhere" }}>
          {r.topic || "Untitled"}
          {r.subject ? <span style={{ color: t.textMuted, fontWeight: FONT_WEIGHT.regular }}>{`, ${r.subject}`}</span> : null}
          {r.examType || r.difficulty ? (
            <span style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              {r.examType ? <Badge tone="info">{EXAM_TYPES.find((e) => e.value === r.examType)?.label || r.examType}</Badge> : null}
              {r.difficulty ? <Badge tone="neutral">{DIFFICULTIES.find((d) => d.value === r.difficulty)?.label || r.difficulty}</Badge> : null}
            </span>
          ) : null}
        </span>
      ),
    },
    { key: "mode", label: "Mode", render: (r) => MODE_LABEL[r.mode] || r.mode },
    {
      key: "score",
      label: "Score",
      numeric: true,
      render: (r) => (r.status === "SUBMITTED" && r.score !== null ? `${r.score}/${r.total ?? "—"}` : "—"),
    },
    {
      key: "result",
      label: "Result",
      render: (r) =>
        r.status !== "SUBMITTED" ? (
          <Badge tone="warning">In progress</Badge>
        ) : (
          <Badge tone={isPassed(r.percentage) ? "success" : "danger"}>
            {r.percentage !== null ? `${Math.round(r.percentage)}%` : "—"} {isPassed(r.percentage) ? "Passed" : "Not passed"}
          </Badge>
        ),
    },
    { key: "date", label: "Date", render: (r) => formatDate(r.submittedAt || r.startedAt) },
    {
      key: "actions",
      label: "",
      render: (r) => (
        <span style={{ display: "inline-flex", gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <Button variant="secondary" size="sm" icon={r.status === "SUBMITTED" ? Eye : Play} onClick={() => open(r)}>
            {r.status === "SUBMITTED" ? "Review" : "Resume"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            aria-label={`Remove practice attempt ${r.topic || r.id} from history`}
            onClick={() => {
              setRemoveError("");
              setRemoveRow(r);
            }}
          />
        </span>
      ),
    },
  ];

  return (
    <>
      <PracticeStyles />
      <div className="pq-root">
        <PageHero
          t={t}
          title="Practice history"
          subtitle="Quizzes you took on your own. Course quizzes are in the other tab."
          right={
            <Button variant="primary" icon={Plus} onClick={() => navigate(routeTo(PRACTICE_PATH.hub))}>
              New practice quiz
            </Button>
          }
        />
        {tabBar}

        <PracticeSummaryCards t={t} summary={summary} activeExamType={filters.examType} onPickExamType={(v) => changeFilters({ examType: v })} />
        <PracticeFilterBar t={t} filters={filters} onChange={changeFilters} onClear={clearFilters} />

        {state === "loading" && !data ? (
          <LoadingState t={t} label="Loading your practice history…" />
        ) : state === "error" ? (
          <ErrorState t={t} title="We couldn't load your history" message={error} onRetry={() => load(page, filters)} retryLabel="Try again" />
        ) : data && data.items.length === 0 && filtered ? (
          <EmptyState
            t={t}
            title="No attempts match these filters"
            message="Try a different filter or clear them to see everything."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            t={t}
            title="No practice quizzes yet"
            message="Start one and it will show up here."
            action={
              <Button variant="primary" icon={Plus} onClick={() => navigate(routeTo(PRACTICE_PATH.hub))}>
                Start practicing
              </Button>
            }
          />
        ) : (
          <div style={{ ...cardStyle(t), padding: 12, opacity: state === "loading" ? 0.6 : 1 }} aria-busy={state === "loading"}>
            <ResponsiveTable
              rowKey="id"
              columns={columns}
              rows={data.items}
              onRowClick={open}
              style={{ ...tableVars(t), color: t.text, fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.body }}
            />
            {data.totalPages > 1 ? (
              <nav
                aria-label="Practice history pages"
                style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, padding: "12px 6px 2px", fontSize: FONT_SIZE.bodySmall, color: t.textSub, fontFamily: FONT_FAMILY }}
              >
                <span>
                  Page {data.page + 1} of {data.totalPages}
                </span>
                <Button variant="secondary" size="sm" icon={ChevronLeft} disabled={page === 0 || state === "loading"} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page + 1 >= data.totalPages || state === "loading"}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                  <ChevronRight size={14} aria-hidden="true" />
                </Button>
              </nav>
            ) : null}
          </div>
        )}

        <ResponsiveModal
          open={!!removeRow}
          onClose={removing ? undefined : () => setRemoveRow(null)}
          title="Remove from history?"
          maxWidth={440}
          panelStyle={modalVars(t)}
          footer={
            <>
              <Button variant="secondary" disabled={removing} onClick={() => setRemoveRow(null)}>
                Keep it
              </Button>
              <Button variant="danger" icon={Trash2} disabled={removing} onClick={confirmRemove}>
                {removing ? "Removing…" : "Remove"}
              </Button>
            </>
          }
        >
          <p style={{ margin: 0, fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.body, color: t.text }}>
            This attempt will no longer show in your history.
          </p>
          {removeError ? (
            <p role="alert" style={{ margin: "10px 0 0", fontFamily: FONT_FAMILY, fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
              {removeError}
            </p>
          ) : null}
        </ResponsiveModal>
      </div>
    </>
  );
}
