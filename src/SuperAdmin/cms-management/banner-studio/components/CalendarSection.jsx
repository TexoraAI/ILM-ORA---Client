"use client";

import React, { useMemo, useState } from 'react';
import { Icon } from './Icons.jsx';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const PRESETS = [
  { key: '7', label: 'Last 7 days', days: 7 },
  { key: '15', label: 'Last 15 days', days: 15 },
  { key: '30', label: 'Last 30 days', days: 30 },
];

const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const parseDay = (s) => {
  if (!s) return null;
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

export default function CalendarSection({ banners, onEdit }) {
  const today = new Date();
  // range: null (no filter) | { preset, from, to } as yyyy-mm-dd strings
  const [cursor, setCursor] = useState({ month: today.getMonth(), year: today.getFullYear() });
  const [range, setRange] = useState(null);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const applyPreset = (p) => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - (p.days - 1));
    setRange({ preset: p.key, from: toISO(from), to: toISO(to) });
    setCursor({ month: to.getMonth(), year: to.getFullYear() });
    setCustomFrom('');
    setCustomTo('');
  };

  const customInvalid = !!(customFrom && customTo && customTo < customFrom);
  const applyCustom = () => {
    if (!customFrom || !customTo || customInvalid) return;
    setRange({ preset: 'custom', from: customFrom, to: customTo });
    const d = parseDay(customFrom);
    if (d) setCursor({ month: d.getMonth(), year: d.getFullYear() });
  };

  const clearRange = () => {
    setRange(null);
    setCustomFrom('');
    setCustomTo('');
  };

  const eventsByDay = useMemo(() => {
    const map = {};
    banners.forEach((b) => {
      if (!b.startDate || (b.status !== 'active' && b.status !== 'scheduled')) return;
      const d = parseDay(b.startDate) || new Date(b.startDate);
      if (d.getMonth() !== cursor.month || d.getFullYear() !== cursor.year) return;
      if (range) {
        const iso = toISO(d);
        if (iso < range.from || iso > range.to) return;
      }
      const day = d.getDate();
      if (!map[day]) map[day] = [];
      map[day].push(b);
    });
    return map;
  }, [banners, cursor, range]);

  const firstDay = new Date(cursor.year, cursor.month, 1).getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const isCurMonth = today.getMonth() === cursor.month && today.getFullYear() === cursor.year;

  const goPrev = () =>
    setCursor((c) => (c.month === 0 ? { month: 11, year: c.year - 1 } : { month: c.month - 1, year: c.year }));
  const goNext = () =>
    setCursor((c) => (c.month === 11 ? { month: 0, year: c.year + 1 } : { month: c.month + 1, year: c.year }));

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(<div className="cal-cell empty" key={`e${i}`} />);
  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = isCurMonth && today.getDate() === day;
    const evts = eventsByDay[day] || [];
    const iso = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const inRange = !!range && iso >= range.from && iso <= range.to;
    cells.push(
      <div className={`cal-cell ${isToday ? 'today' : ''}${inRange ? ' in-range' : ''}`} key={day}>
        <div className="cal-daynum">{day}</div>
        {evts.slice(0, 1).map((b) => (
          <div
            className={`cal-event ${b.status}`}
            key={b.id}
            title={b.name}
            onClick={() => onEdit && onEdit(b)}
            style={{ cursor: onEdit ? 'pointer' : 'default' }}
          >
            {b.name}
          </div>
        ))}
        {evts.length > 1 && <div className="cal-event-more">+{evts.length - 1} more</div>}
      </div>
    );
  }

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <div className="eyebrow">
            <Icon.Calendar size={13} /> Planning
          </div>
          <h2>Banner calendar</h2>
          <div className="sub">Every scheduled and active banner start date, at a glance.</div>
        </div>
      </div>
      <div className="cal-card">
        <div className="cal-filter">
          <div className="cal-presets" role="group" aria-label="Quick date range">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`cal-chip${range && range.preset === p.key ? ' active' : ''}`}
                onClick={() => applyPreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="cal-custom">
            <label>
              <span>From</span>
              <input
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </label>
            <label>
              <span>To</span>
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </label>
            <button
              type="button"
              className={`cal-chip${range && range.preset === 'custom' ? ' active' : ''}`}
              onClick={applyCustom}
              disabled={!customFrom || !customTo || customInvalid}
            >
              Apply range
            </button>
            {range && (
              <button type="button" className="cal-chip cal-clear" onClick={clearRange}>
                Clear
              </button>
            )}
          </div>
          {customInvalid && (
            <div className="bs-field-error">“To” date can’t be before “From” date.</div>
          )}
          {range && (
            <div className="cal-range-note">
              Showing banners starting {range.from} → {range.to}
            </div>
          )}
        </div>
        <div className="cal-head">
          <div className="cal-month">{MONTH_NAMES[cursor.month]} {cursor.year}</div>
          <div className="cal-nav">
            <button className="bs-icon-btn" onClick={goPrev} aria-label="Previous month">
              <Icon.ChevronLeft size={16} />
            </button>
            <button className="bs-icon-btn" onClick={goNext} aria-label="Next month">
              <Icon.ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="cal-grid">
          {DOWS.map((d) => (
            <div className="cal-dow" key={d}>{d}</div>
          ))}
          {cells}
        </div>
        <div className="cal-legend">
          <div className="legend-item">
            <span className="legend-dot" style={{ background: 'var(--green)' }} /> Active
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ background: 'var(--orange)' }} /> Scheduled
          </div>
        </div>
      </div>
    </section>
  );
}
