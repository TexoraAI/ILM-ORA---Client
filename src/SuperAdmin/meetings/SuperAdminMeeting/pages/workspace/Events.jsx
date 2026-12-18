"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Filter,
  Plus,
  Search,
  MoreVertical,
  CalendarX2,
} from "lucide-react";
import PageHead from "../../components/PageHead";
import { useToast } from "../../components/Toast";
import { useWorkspaceModal } from "../../components/modals/ModalProvider";
// import { getMyEvents, deleteEvent } from "../../../../../services/eventService";
import {
  getMyEvents,
  deleteEvent,
  restoreEvent,
} from "../../../../../services/eventService";
const TABS = ["All Events", "Upcoming", "Ongoing", "Completed", "Cancelled"];
const MODE_FILTERS = [
  ["ALL", "All"],
  ["ONLINE", "Online"],
  ["IN_PERSON", "In person"],
];
const NO_FILTERS = { mode: "ALL", from: "", to: "" };

function formatTimeRange(startTime, endTime) {
  const fmt = (t) => {
    if (!t) return "";
    const [h, m] = t.split(":");
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${h12}:${m} ${ampm}`;
  };
  return `${fmt(startTime)} - ${fmt(endTime)}`;
}

function formatDateParts(dateStr) {
  if (!dateStr) return { mon: "", day: "" };
  const d = new Date(dateStr);
  const mon = d.toLocaleString("en-US", { month: "short" }).toUpperCase();
  const day = d.getDate();
  return { mon, day };
}

function deriveStatus(event) {
  if (event.status === "CANCELLED") return "cancelled";
  if (!event.date || !event.endTime) return "upcoming";
  const end = new Date(`${event.date}T${event.endTime}`);
  const now = new Date();
  if (end < now) return "completed";
  const start = new Date(`${event.date}T${event.startTime}`);
  if (start <= now && now <= end) return "ongoing";
  return "upcoming";
}
function getEventWindow(e) {
  if (!e.date || !e.startTime || !e.endTime) return null;
  const start = new Date(`${e.date}T${e.startTime}`);
  const end = new Date(`${e.date}T${e.endTime}`);
  return { start, end };
}

function renderEventJoinControl(e) {
  if (e.mode !== "ONLINE" || !e.meetingUrl) return null;

  const window = getEventWindow(e);
  const now = new Date();

  if (!window) {
    return (
      <a
        href={e.meetingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="badge info"
        onClick={(ev) => ev.stopPropagation()}
      >
        Join
      </a>
    );
  }

  const { start, end } = window;

  if (now < start) {
    const dateLabel = start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const timeLabel = start.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    return (
      <span className="badge" onClick={(ev) => ev.stopPropagation()}>
        Starts {dateLabel}, {timeLabel}
      </span>
    );
  }

  if (now >= start && now <= end) {
    return (
      <a
        href={e.meetingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="badge info"
        onClick={(ev) => ev.stopPropagation()}
      >
        Join now
      </a>
    );
  }

  return (
    <span className="badge" onClick={(ev) => ev.stopPropagation()}>
      Meeting ended
    </span>
  );
}
export default function Events() {
  const [tab, setTab] = useState("Upcoming");
  const [query, setQuery] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(NO_FILTERS);
  const filterRef = useRef(null);
  const showToast = useToast();
  const { openEventForm } = useWorkspaceModal();

  const loadEvents = () => {
    setLoading(true);
    setError(null);
    getMyEvents()
      .then((res) => setEvents(res.data || []))
      .catch((err) => {
        console.error("Failed to load events:", err);
        setError("Could not load events. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEvents();
  }, []);

  // Close the Filters panel on outside click / Escape
  useEffect(() => {
    if (!filtersOpen) return undefined;
    const onDown = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target))
        setFiltersOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [filtersOpen]);

  const rangeInvalid =
    Boolean(filters.from) && Boolean(filters.to) && filters.from > filters.to;
  const activeFilterCount =
    (filters.mode !== "ALL" ? 1 : 0) +
    (filters.from ? 1 : 0) +
    (filters.to ? 1 : 0);
  const hasQuery = query.trim().length > 0;

  const list = useMemo(() => {
    let source = events.map((e) => ({
      ...e,
      status: deriveStatus(e),
    }));
    if (tab !== "All Events") {
      source = source.filter((e) => e.status === tab.toLowerCase());
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      source = source.filter((e) => (e.title || "").toLowerCase().includes(q));
    }
    if (filters.mode !== "ALL") {
      source = source.filter((e) => e.mode === filters.mode);
    }
    if (!rangeInvalid) {
      if (filters.from) source = source.filter((e) => e.date >= filters.from);
      if (filters.to) source = source.filter((e) => e.date <= filters.to);
    }
    return source;
  }, [events, tab, query, filters, rangeInvalid]);

  const handleDelete = (id, title) => {
    setOpenMenuId(null);
    deleteEvent(id)
      .then(() => {
        showToast(`Cancelled "${title}"`);
        loadEvents();
      })
      .catch((err) => {
        console.error("Failed to delete event:", err);
        showToast("Failed to cancel event");
      });
  };

  return (
    <div className="ws-content">
      <PageHead
        title="Events"
        subtitle="Create, manage and organize all your events in one place."
        actions={
          <button
            className="btn-primary"
            onClick={() => openEventForm(null, loadEvents)}
          >
            <Plus size={15} /> Create Event
          </button>
        }
      />

      <div className="tab-strip">
        {TABS.map((t) => (
          <button
            key={t}
            className={`tab ${tab === t ? "is-active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="toolbar-row">
        <div className="search-box">
          <Search size={14} />
          <input
            placeholder="Search events..."
            maxLength={100}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="ev-filter-wrap" ref={filterRef}>
          <button
            type="button"
            className="btn-ghost btn-sm"
            aria-haspopup="dialog"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <Filter size={13} /> Filters
            {activeFilterCount > 0 && (
              <span className="ev-filter-count">{activeFilterCount}</span>
            )}
          </button>
          {filtersOpen && (
            <div className="ev-filter-panel" role="dialog" aria-label="Filter events">
              <div className="ev-filter-group">
                <div className="ev-filter-label">Event type</div>
                <div className="ev-filter-chips">
                  {MODE_FILTERS.map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`ev-chip${filters.mode === val ? " is-active" : ""}`}
                      onClick={() => setFilters((p) => ({ ...p, mode: val }))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ev-filter-group">
                <div className="ev-filter-label">Date range</div>
                <div className="ev-filter-dates">
                  <label>
                    <span>From</span>
                    <input
                      type="date"
                      className="wm-input"
                      value={filters.from}
                      max={filters.to || undefined}
                      onChange={(e) =>
                        setFilters((p) => ({ ...p, from: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span>To</span>
                    <input
                      type="date"
                      className="wm-input"
                      value={filters.to}
                      min={filters.from || undefined}
                      onChange={(e) =>
                        setFilters((p) => ({ ...p, to: e.target.value }))
                      }
                    />
                  </label>
                </div>
                {rangeInvalid && (
                  <p className="wm-field-error" role="alert">
                    "From" date must be on or before the "To" date.
                  </p>
                )}
              </div>
              <div className="ev-filter-actions">
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  disabled={activeFilterCount === 0}
                  onClick={() => setFilters(NO_FILTERS)}
                >
                  Clear all
                </button>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => setFiltersOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="section-card">
        {loading ? (
          <div className="empty-state">
            <p>Loading events...</p>
          </div>
        ) : error ? (
          <div className="empty-state">
            <CalendarX2 size={30} />
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button className="btn-ghost btn-sm" onClick={loadEvents}>
              Retry
            </button>
          </div>
        ) : list.length === 0 && (hasQuery || activeFilterCount > 0) ? (
          <div className="empty-state">
            <Search size={30} />
            <h3>No matching events found</h3>
            <p>
              {hasQuery
                ? `No events match "${query.trim().length > 40 ? `${query.trim().slice(0, 40)}…` : query.trim()}"`
                : "No events match the selected filters"}
              {tab !== "All Events" ? ` in ${tab}` : ""}. Try a different
              keyword{tab !== "All Events" ? ", another tab" : ""} or clear the
              {activeFilterCount > 0 ? " filters" : " search"}.
            </p>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ marginTop: 12 }}
              onClick={() => {
                setQuery("");
                setFilters(NO_FILTERS);
              }}
            >
              Clear {hasQuery && activeFilterCount > 0 ? "search & filters" : hasQuery ? "search" : "filters"}
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="empty-state">
            <CalendarX2 size={30} />
            <h3>No events here yet</h3>
            <p>
              Events in this category will show up once they're created or
              scheduled.
            </p>
          </div>
        ) : (
          list.map((e) => {
            const { mon, day } = formatDateParts(e.date);
            return (
              <div
                className={`list-row type-${(e.mode || "").toLowerCase()}`}
                key={e.id}
              >
                <div className="list-row-date">
                  <div className="mon">{mon}</div>
                  <div className="day">{day}</div>
                </div>
                <div className="list-row-main">
                  <div className="title">{e.title}</div>
                  <div className="meta">
                    {formatTimeRange(e.startTime, e.endTime)} ·{" "}
                    {e.mode === "ONLINE" ? "Online" : "In Person"} ·{" "}
                    {e.attendees ? e.attendees.length : 0} attendees
                  </div>
                </div>
                <span className="badge">
                  {e.mode === "ONLINE" ? "Online" : "In Person"}
                </span>
                <span
                  className={`badge ${e.status === "completed" ? "muted" : "info"}`}
                >
                  {e.status === "completed" ? "Ended" : e.status}
                </span>
                {renderEventJoinControl(e)}
                <div className="row-menu-wrap">
                  <button
                    className="row-menu-btn"
                    onClick={() =>
                      setOpenMenuId(openMenuId === e.id ? null : e.id)
                    }
                  >
                    <MoreVertical size={15} />
                  </button>
                  {openMenuId === e.id && (
                    <div className="row-menu-dropdown">
                      {e.status !== "cancelled" && (
                        <button
                          onClick={() => {
                            setOpenMenuId(null);
                            openEventForm(e, loadEvents);
                          }}
                        >
                          Edit
                        </button>
                      )}
                      {e.status === "cancelled" ? (
                        <button
                          onClick={() => {
                            setOpenMenuId(null);
                            restoreEvent(e.id)
                              .then(() => {
                                showToast(`Restored "${e.title}"`);
                                loadEvents();
                              })
                              .catch((err) => {
                                console.error("Failed to restore event:", err);
                                showToast("Failed to restore event");
                              });
                          }}
                        >
                          Restore Event
                        </button>
                      ) : (
                        <button onClick={() => handleDelete(e.id, e.title)}>
                          Cancel Event
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
