"use client";
// Month and week view of booked demos. Days and times are India time.
import { useEffect, useState } from "react";
import { interestLabel } from "../leads/leadConstants";
import shared from "../leads/leads.module.css";

const ZONE = "Asia/Kolkata";
const dayKey = (value) => new Date(value).toLocaleDateString("en-CA", { timeZone: ZONE }); // YYYY-MM-DD
const timeOf = (value) => new Date(value).toLocaleTimeString("en-IN", { timeZone: ZONE, hour: "2-digit", minute: "2-digit" });
const DAY = 86400000;
const toDate = (key) => new Date(`${key}T00:00:00Z`);
const toKey = (date) => date.toISOString().slice(0, 10);
const label = (date, options) => date.toLocaleDateString("en-IN", { timeZone: "UTC", ...options });

export default function DemoCalendarGrid({ demos, date }) {
  const [view, setView] = useState("month");
  const [cursor, setCursor] = useState(() => date || dayKey(Date.now()));
  useEffect(() => {
    if (date) setCursor(date);
  }, [date]);

  const current = toDate(cursor);
  const month = view === "month";
  const first = month ? new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), 1)) : current;
  const start = first.getTime() - ((first.getUTCDay() + 6) % 7) * DAY; // Monday
  const monthDays = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 0)).getUTCDate();
  const count = month ? Math.ceil(((first.getTime() - start) / DAY + monthDays) / 7) * 7 : 7;
  const days = Array.from({ length: count }, (_, i) => new Date(start + i * DAY));
  const sorted = [...demos].sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));

  const move = (step) =>
    setCursor(
      toKey(
        month
          ? new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + step, 1))
          : new Date(current.getTime() + step * 7 * DAY),
      ),
    );
  const button = (text, onClick, pressed) => (
    <button type="button" className={pressed ? shared.btnPrimary : shared.btnGhost} onClick={onClick} aria-pressed={pressed}>
      {text}
    </button>
  );
  const row = { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" };

  return (
    <section aria-label="Demo calendar">
      <div style={row}>
        {button("Month", () => setView("month"), month)}
        {button("Week", () => setView("week"), !month)}
        {button("Previous", () => move(-1))}
        {button("Next", () => move(1))}
        <strong>
          {month
            ? label(current, { month: "long", year: "numeric" })
            : `${label(days[0], { day: "numeric", month: "short" })} to ${label(days[6], { day: "numeric", month: "short", year: "numeric" })}`}
        </strong>
      </div>
      <div style={{ overflowX: "auto", marginTop: 8 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(110px, 1fr))", gap: 4 }}>
          {days.map((d) => {
            const key = toKey(d);
            const outside = month && d.getUTCMonth() !== current.getUTCMonth();
            return (
              <div key={key} style={{ border: "1px solid rgba(128,128,128,0.35)", borderRadius: 6, padding: 6, minHeight: month ? 90 : 160, opacity: outside ? 0.45 : 1 }}>
                <div style={{ fontWeight: 600 }}>{label(d, { weekday: "short", day: "numeric" })}</div>
                {sorted
                  .filter((demo) => dayKey(demo.startsAt) === key)
                  .map((demo) => (
                    <div key={demo.id} style={{ fontSize: 12, marginTop: 6 }}>
                      <div>{timeOf(demo.startsAt)}</div>
                      <strong>{demo.company}</strong>
                      <div>{[demo.interest && interestLabel(demo.interest), demo.industry].filter(Boolean).join(", ")}</div>
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
