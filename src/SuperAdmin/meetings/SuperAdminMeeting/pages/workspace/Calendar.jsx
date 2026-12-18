"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import PageHead from "../../components/PageHead";
import { useToast } from "../../components/Toast";
import { useWorkspaceModal } from "../../components/modals/ModalProvider";
import {
  getEventsCalendar,
  deleteEvent,
} from "../../../../../services/eventService";
import { getMySchedules } from "../../../../../services/scheduleService";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const VIEWS = ["Month", "Week", "Day"];

const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const monthKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfWeek = (d) => addDays(d, -d.getDay());
const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

function fmtTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${m} ${ampm}`;
}

export default function Calendar() {
  const today = new Date();
  const [view, setView] = useState("Month");
  // The one source of truth for "where am I": month grid, week strip and day
  // list are all derived from this date, so switching views keeps the same day.
  const [selected, setSelected] = useState(() => new Date());
  const [eventsByMonth, setEventsByMonth] = useState({});
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const showToast = useToast();
  const { openEventForm } = useWorkspaceModal();

  const year = selected.getFullYear();
  const month = selected.getMonth();

  const weekStart = startOfWeek(selected);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ymd(weekStart)],
  );

  const monthLabel = selected.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const weekLabel = `${weekDays[0].toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })} – ${weekDays[6].toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
  const dayLabel = selected.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const navLabel =
    view === "Month" ? monthLabel : view === "Week" ? weekLabel : dayLabel;

  // Which months of event data the current view needs (a week can straddle two)
  const neededMonths = useMemo(() => {
    if (view === "Week") return [...new Set([monthKey(weekDays[0]), monthKey(weekDays[6])])];
    return [monthKey(selected)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, ymd(selected), weekDays]);
  const neededKey = neededMonths.join(",");

  useEffect(() => {
    getMySchedules()
      .then((res) => setSchedules(res.data || []))
      .catch((err) => console.error("Failed to load schedules:", err));
  }, [reloadKey]);

  useEffect(() => {
    // reload() empties the cache, so after a create/edit/cancel everything needed is refetched
    const todo = neededKey.split(",").filter((m) => !(m in eventsByMonth));
    if (todo.length === 0) {
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    Promise.allSettled(todo.map((m) => getEventsCalendar(m)))
      .then((results) => {
        if (!alive) return;
        setEventsByMonth((prev) => {
          const next = { ...prev };
          results.forEach((r, i) => {
            if (r.status === "fulfilled") next[todo[i]] = r.value.data || {};
          });
          return next;
        });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [neededKey, reloadKey]);

  const reload = () => {
    setEventsByMonth({});
    setReloadKey((k) => k + 1);
  };

  const events = useMemo(
    () => Object.assign({}, ...Object.values(eventsByMonth)),
    [eventsByMonth],
  );

  const itemsFor = (d) => {
    const key = ymd(d);
    const out = [];
    (events[key] || []).forEach((e) =>
      out.push({
        id: e.id,
        title: e.title,
        time: fmtTime(e.startTime),
        sort: e.startTime || "",
        kind: e.mode === "ONLINE" ? "Online session" : "Event",
        raw: e,
      }),
    );
    schedules.forEach((s) => {
      if (s.date === key)
        out.push({
          title: s.title,
          time: fmtTime(s.startTime),
          sort: s.startTime || "",
          kind: s.type || "Schedule",
        });
    });
    return out.sort((a, b) => a.sort.localeCompare(b.sort));
  };

  const cells = useMemo(() => {
    const startWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const arr = [];
    for (let i = 0; i < startWeekday; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    return arr;
  }, [year, month]);

  // ◀ ▶ move by a month / week / day depending on the active view
  const step = (dir) => {
    if (view === "Month") {
      const dim = new Date(year, month + dir + 1, 0).getDate();
      setSelected(new Date(year, month + dir, Math.min(selected.getDate(), dim)));
    } else {
      setSelected(addDays(selected, dir * (view === "Week" ? 7 : 1)));
    }
  };
  const unit = view.toLowerCase();

  const selectedItems = itemsFor(selected);

  const cancelEvent = (raw) =>
    deleteEvent(raw.id)
      .then(() => {
        showToast(`Cancelled "${raw.title}"`);
        reload();
      })
      .catch((err) => {
        console.error("Failed to delete event:", err);
        showToast("Failed to cancel event");
      });

  const renderRow = (it, idx) => (
    <div className="list-row" key={`${it.id || "s"}-${idx}`}>
      <div className="list-row-main">
        <div className="title">{it.title}</div>
        <div className="meta">
          {it.time ? `${it.time} · ` : ""}
          {it.kind}
        </div>
      </div>
      {it.raw && (
        <div style={{ display: "flex", gap: 6 }}>
          <button
            className="btn-ghost btn-sm"
            onClick={() => openEventForm(it.raw, reload)}
          >
            Edit
          </button>
          <button className="btn-ghost btn-sm" onClick={() => cancelEvent(it.raw)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="ws-content">
      <PageHead
        title="Calendar"
        subtitle="View and manage your schedule."
        actions={
          <button className="btn-primary" onClick={() => openEventForm(null, reload)}>
            <Plus size={15} /> Create Event
          </button>
        }
      />

      <div className="cal-toolbar">
        <div className="cal-nav">
          <button
            className="icon-btn"
            aria-label={`Previous ${unit}`}
            onClick={() => step(-1)}
          >
            <ChevronLeft size={15} />
          </button>
          {navLabel}
          <button
            className="icon-btn"
            aria-label={`Next ${unit}`}
            onClick={() => step(1)}
          >
            <ChevronRight size={15} />
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => setSelected(new Date())}
          >
            Today
          </button>
        </div>
        <div className="pill-tabs">
          {VIEWS.map((v) => (
            <button
              key={v}
              className={`pill-tab ${view === v ? "is-active" : ""}`}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "Month" && (
        <div className="content-grid-2">
          <section className="section-card">
            <div className="full-month-grid">
              {DOW.map((d) => (
                <div className="dow" key={d}>
                  {d}
                </div>
              ))}
              {cells.map((d, i) => {
                if (d === null)
                  return <div className="full-month-cell is-empty" key={i} />;
                const date = new Date(year, month, d);
                const isToday = sameDay(date, today);
                const isSelected = sameDay(date, selected);
                const evts = itemsFor(date);
                return (
                  <button
                    key={i}
                    type="button"
                    className={`full-month-cell ${isToday ? "is-today" : ""} ${
                      isSelected ? "is-selected" : ""
                    }`}
                    onClick={() => setSelected(date)}
                  >
                    <span className="num">{d}</span>
                    {evts.slice(0, 2).map((it, idx) => (
                      <span className="mini-evt" key={idx}>
                        {it.title}
                      </span>
                    ))}
                    {evts.length > 2 && (
                      <span className="muted" style={{ fontSize: 9.5 }}>
                        +{evts.length - 2} more
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="section-card cal-day-panel">
            <div className="section-card-head">
              <h2>
                {selected.toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </h2>
            </div>
            {loading ? (
              <p className="muted">Loading…</p>
            ) : selectedItems.length === 0 ? (
              <p className="muted">No events scheduled on this day.</p>
            ) : (
              selectedItems.map(renderRow)
            )}
            <button
              className="section-link"
              style={{ marginTop: 8 }}
              onClick={() => setView("Day")}
            >
              View full day →
            </button>
          </section>
        </div>
      )}

      {view === "Week" && (
        <section className="section-card">
          <div className="cal-week-scroll">
            <div className="cal-week">
              {weekDays.map((d) => {
                const items = itemsFor(d);
                const isToday = sameDay(d, today);
                const isSelected = sameDay(d, selected);
                return (
                  <div
                    key={ymd(d)}
                    className={`cal-week-col${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`}
                  >
                    <button
                      type="button"
                      className="cal-week-head"
                      onClick={() => {
                        setSelected(d);
                        setView("Day");
                      }}
                      title="Open this day"
                    >
                      <span>{DOW[d.getDay()]}</span>
                      <b>{d.getDate()}</b>
                    </button>
                    {loading ? null : items.length === 0 ? (
                      <span className="cal-week-empty">No events</span>
                    ) : (
                      items.map((it, idx) => (
                        <button
                          type="button"
                          key={`${it.id || "s"}-${idx}`}
                          className="cal-week-item"
                          onClick={() => (it.raw ? openEventForm(it.raw, reload) : setSelected(d))}
                          title={it.title}
                        >
                          <span className="t">{it.time || "All day"}</span>
                          <span className="n">{it.title}</span>
                        </button>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {view === "Day" && (
        <section className="section-card cal-day-panel">
          <div className="section-card-head">
            <h2>{dayLabel}</h2>
            <button type="button" className="section-link" onClick={() => setView("Month")}>
              ← Back to month
            </button>
          </div>
          {loading ? (
            <p className="muted">Loading…</p>
          ) : selectedItems.length === 0 ? (
            <p className="muted">No events scheduled on this day.</p>
          ) : (
            selectedItems.map(renderRow)
          )}
        </section>
      )}
    </div>
  );
}
