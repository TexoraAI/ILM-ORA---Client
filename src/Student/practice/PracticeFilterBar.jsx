"use client";

// Filter bar for the Practice history tab. Exam-type chips, Mode / Difficulty / Result dropdowns,
// search (debounced 400 ms), date range (collapsed by default), Clear filters.
import React, { useEffect, useRef, useState } from "react";
import { CalendarDays, Search, X } from "lucide-react";
import { Button, FONT_FAMILY, FONT_SIZE, FONT_WEIGHT, RADIUS, CLAUDE_ACCENT } from "@/design-system";
import { DIFFICULTIES, EXAM_TYPES, MODE_LABEL, inputStyle, labelStyle } from "./practiceShared";

export const EMPTY_FILTERS = { examType: "ALL", mode: "ALL", difficulty: "ALL", result: "ALL", q: "", from: "", to: "" };

export const hasActiveFilters = (f) =>
  f.examType !== "ALL" || f.mode !== "ALL" || f.difficulty !== "ALL" || f.result !== "ALL" || !!f.q || !!f.from || !!f.to;

const RESULTS = [
  { value: "PASSED", label: "Passed" },
  { value: "FAILED", label: "Not passed" },
  { value: "IN_PROGRESS", label: "In progress" },
];

const SEARCH_DEBOUNCE_MS = 400;

function Select({ t, id, label, value, onChange, options, allLabel }) {
  return (
    <div style={{ flex: "1 1 140px", minWidth: 0 }}>
      <label htmlFor={id} style={labelStyle(t)}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle(t), marginTop: 4 }}>
        <option value="ALL">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

export default function PracticeFilterBar({ t, filters, onChange, onClear }) {
  const [qText, setQText] = useState(filters.q);
  const [showDates, setShowDates] = useState(!!(filters.from || filters.to));
  const lastSent = useRef(filters.q);

  // Debounce typing -> filter.
  useEffect(() => {
    if (qText.trim() === filters.q) return undefined;
    const id = setTimeout(() => {
      lastSent.current = qText.trim();
      onChange({ q: qText.trim() });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [qText, filters.q, onChange]);

  // "Clear filters" (or a card click) changed q from outside -> update the box.
  useEffect(() => {
    if (filters.q !== lastSent.current) {
      lastSent.current = filters.q;
      setQText(filters.q);
    }
  }, [filters.q]);

  const active = hasActiveFilters(filters);
  const dateInvalid = !!(filters.from && filters.to && filters.from > filters.to);

  return (
    <div role="search" aria-label="Filter practice history" style={{ marginBottom: 16, fontFamily: FONT_FAMILY }}>
      <div role="group" aria-label="Exam type" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        {[{ value: "ALL", label: "All" }, ...EXAM_TYPES].map((e) => {
          const on = filters.examType === e.value;
          return (
            <button
              key={e.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ examType: e.value })}
              style={{
                padding: "6px 14px",
                minHeight: 34,
                borderRadius: RADIUS.pill,
                cursor: "pointer",
                fontFamily: FONT_FAMILY,
                fontSize: FONT_SIZE.bodySmall,
                fontWeight: FONT_WEIGHT.semibold,
                color: on ? "#fff" : t.text,
                background: on ? CLAUDE_ACCENT : t.pillBg,
                border: `1px solid ${on ? CLAUDE_ACCENT : t.pillBorder}`,
              }}
            >
              {e.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
        <Select t={t} id="pq-f-mode" label="Mode" value={filters.mode} onChange={(v) => onChange({ mode: v })}
          allLabel="All modes" options={Object.entries(MODE_LABEL).map(([value, label]) => ({ value, label }))} />
        <Select t={t} id="pq-f-diff" label="Difficulty" value={filters.difficulty} onChange={(v) => onChange({ difficulty: v })}
          allLabel="All levels" options={DIFFICULTIES} />
        <Select t={t} id="pq-f-result" label="Result" value={filters.result} onChange={(v) => onChange({ result: v })}
          allLabel="Any result" options={RESULTS} />
        <div style={{ flex: "2 1 200px", minWidth: 0 }}>
          <label htmlFor="pq-f-q" style={labelStyle(t)}>Search</label>
          <div style={{ position: "relative", marginTop: 4 }}>
            <Search size={14} aria-hidden="true" style={{ position: "absolute", left: 12, top: 13, color: t.textMuted }} />
            <input
              id="pq-f-q"
              type="search"
              value={qText}
              maxLength={100}
              placeholder="Subject or topic"
              onChange={(e) => setQText(e.target.value)}
              style={{ ...inputStyle(t), paddingLeft: 34 }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 10 }}>
        <Button variant="ghost" size="sm" icon={CalendarDays} aria-expanded={showDates} onClick={() => setShowDates((v) => !v)}>
          {showDates ? "Hide dates" : "Date range"}
        </Button>
        {active ? (
          <Button variant="ghost" size="sm" icon={X} onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {showDates ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
          <div style={{ flex: "1 1 150px", minWidth: 0 }}>
            <label htmlFor="pq-f-from" style={labelStyle(t)}>From</label>
            <input id="pq-f-from" type="date" value={filters.from} max={filters.to || undefined}
              onChange={(e) => onChange({ from: e.target.value })} style={{ ...inputStyle(t, dateInvalid), marginTop: 4 }} />
          </div>
          <div style={{ flex: "1 1 150px", minWidth: 0 }}>
            <label htmlFor="pq-f-to" style={labelStyle(t)}>To</label>
            <input id="pq-f-to" type="date" value={filters.to} min={filters.from || undefined}
              onChange={(e) => onChange({ to: e.target.value })} style={{ ...inputStyle(t, dateInvalid), marginTop: 4 }} />
          </div>
          {dateInvalid ? (
            <p role="alert" style={{ flexBasis: "100%", margin: 0, fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
              "From" must not be after "To".
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
