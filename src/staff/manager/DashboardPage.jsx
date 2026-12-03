"use client";

// Manager dashboard: cards and tables from GET /auth/sales/dashboard. No chart library (bars are CSS).
// The date range is two UTC days (the server counts in UTC); empty means the server default (last 30 days).
// A request counter makes sure a slow old answer never replaces a newer one.
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { SOURCE_ORDER, STAGE_ORDER, LOSS_REASON_ORDER, sourceLabel, stageLabel, lossReasonLabel } from "@/staff/leads/leadConstants";
import { getDashboard } from "./managerApi";
import styles from "./manager.module.css";

const MAX_RANGE_DAYS = 366; // sales.dashboard.max-range-days default in SalesDashboardController
const DAY_MS = 24 * 60 * 60 * 1000;

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const count = (v) => num(v).toLocaleString("en-IN");

function utcToday() {
  return new Date().toISOString().slice(0, 10);
}
function utcDaysAgo(days) {
  return new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);
}

// amountPaise -> "₹1,00,000". The server only sums INR quotes.
function rupees(paise) {
  const value = num(paise) / 100;
  return value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
}

function minutesText(minutes) {
  if (minutes === null || minutes === undefined || !Number.isFinite(Number(minutes))) return "No data";
  const m = Number(minutes);
  if (m < 60) return `${m.toLocaleString("en-IN", { maximumFractionDigits: 1 })} min`;
  const h = m / 60;
  if (h < 48) return `${h.toLocaleString("en-IN", { maximumFractionDigits: 1 })} hours`;
  return `${(h / 24).toLocaleString("en-IN", { maximumFractionDigits: 1 })} days`;
}

// generatedAt is an Instant (ends in Z), so it is shown in India time.
function generatedText(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function dayText(value) {
  const d = value ? new Date(`${value}T00:00:00Z`) : null;
  if (!d || Number.isNaN(d.getTime())) return value || "";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

function Stat({ label, value, note, warn }) {
  return (
    <div className={`${styles.stat} ${warn ? styles.statWarn : ""}`}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      {note ? <span className={styles.statNote}>{note}</span> : null}
    </div>
  );
}

// rows: [{ key, label, value, text? }]. Bars are scaled to the biggest value.
function Bars({ rows, fillClass = "" }) {
  const max = rows.reduce((m, r) => Math.max(m, r.value), 0);
  return (
    <ul className={styles.barList}>
      {rows.map((r) => (
        <li key={r.key} className={styles.barRow}>
          <span className={styles.barLabel}>{r.label}</span>
          <span className={styles.barTrack} aria-hidden="true">
            <span className={`${styles.barFill} ${fillClass}`} style={{ width: `${max > 0 ? Math.max((r.value / max) * 100, r.value > 0 ? 2 : 0) : 0}%` }} />
          </span>
          <span className={styles.barValue}>{r.text ?? count(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

// Keys in a preferred order first, then any other key the server sent.
function orderedEntries(map, preferred) {
  const source = map && typeof map === "object" ? map : {};
  const keys = preferred.filter((k) => Object.prototype.hasOwnProperty.call(source, k));
  Object.keys(source).forEach((k) => {
    if (!keys.includes(k)) keys.push(k);
  });
  return keys.map((k) => [k, num(source[k])]);
}

function DashboardSkeleton() {
  return (
    <div className={styles.skelWrap} aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className={styles.skelRow}>
          <div className={styles.skelLine} style={{ width: "30%" }} />
          <div className={styles.skelLine} style={{ width: "20%" }} />
          <div className={styles.skelLine} style={{ width: "16%" }} />
        </div>
      ))}
    </div>
  );
}

function OwnerTable({ rows, columns }) {
  return (
    <table className={styles.miniTable}>
      <thead>
        <tr>
          <th scope="col">Owner</th>
          {columns.map((c) => (
            <th key={c.key} scope="col" className={styles.numHead}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={`${r.ownerId ?? "none"}-${i}`}>
            <td>{r.ownerName || <span className={styles.unassigned}>Unassigned</span>}</td>
            {columns.map((c) => (
              <td key={c.key} className={styles.numCell}>
                {c.format(r[c.key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function DashboardPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState({ from: "", to: "" });
  const [rangeError, setRangeError] = useState("");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async (range) => {
    const id = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const raw = await getDashboard({ from: range.from, to: range.to });
      if (id !== requestRef.current) return;
      if (!raw || typeof raw !== "object") throw new Error("Unexpected dashboard response");
      setData(raw);
      // show the range the server really used
      if (raw.from) setFrom(String(raw.from));
      if (raw.to) setTo(String(raw.to));
    } catch (err) {
      if (id !== requestRef.current) return;
      setData(null);
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(applied);
    return () => {
      requestRef.current += 1; // the range changed or the screen closed: an answer still on the way is ignored
    };
  }, [load, applied]);

  const apply = (nextFrom, nextTo) => {
    const today = utcToday();
    if (nextFrom && nextTo && nextFrom > nextTo) return setRangeError("The start date must not be after the end date.");
    if ((nextTo && nextTo > today) || (nextFrom && nextFrom > today)) return setRangeError("Dates cannot be in the future (days are counted in UTC).");
    if (nextFrom && nextTo) {
      const days = Math.round((Date.parse(`${nextTo}T00:00:00Z`) - Date.parse(`${nextFrom}T00:00:00Z`)) / DAY_MS) + 1;
      if (days > MAX_RANGE_DAYS) return setRangeError(`Choose a range of at most ${MAX_RANGE_DAYS} days.`);
    }
    setRangeError("");
    setApplied({ from: nextFrom, to: nextTo });
    return undefined;
  };

  const preset = (days) => {
    const nextFrom = utcDaysAgo(days - 1);
    const nextTo = utcToday();
    setFrom(nextFrom);
    setTo(nextTo);
    apply(nextFrom, nextTo);
  };

  // ----- derived numbers (every part is read defensively) -----
  const d = data || {};
  const newLeads = d.newLeads || {};
  const resp = d.responseTime || {};
  const pipeline = d.pipeline || {};
  const wins = d.wins || {};
  const losses = d.losses || {};
  const overdue = d.overdue || {};
  const funnel = Array.isArray(d.funnel) ? d.funnel : [];
  const byStage = Array.isArray(pipeline.byStage) ? pipeline.byStage : [];
  const winOwners = Array.isArray(wins.byOwner) ? wins.byOwner : [];
  const overdueOwners = Array.isArray(overdue.byOwner) ? overdue.byOwner : [];
  const ownerLoad = Array.isArray(d.ownerLoad) ? d.ownerLoad : [];
  const winAmount = winOwners.reduce((sum, o) => sum + num(o.amountPaise), 0);
  const sources = orderedEntries(newLeads.bySource, SOURCE_ORDER);
  const lossRows = orderedEntries(losses.byReason, LOSS_REASON_ORDER).filter(([, n]) => n > 0);
  const allZero =
    data &&
    num(newLeads.total) === 0 &&
    num(d.unassignedOpen) === 0 &&
    num(wins.total) === 0 &&
    num(losses.total) === 0 &&
    num(overdue.total) === 0 &&
    ownerLoad.every((o) => num(o.openLeads) === 0) &&
    byStage.every((s) => num(s.leads) === 0);

  const stageOrderIndex = (stage) => {
    const i = STAGE_ORDER.indexOf(stage);
    return i < 0 ? STAGE_ORDER.length : i;
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Dashboard</h1>
          <p className={styles.subtitle}>
            {data
              ? `${dayText(d.from)} to ${dayText(d.to)}${d.generatedAt ? `. Updated ${generatedText(d.generatedAt)}` : ""}`
              : "Team numbers at a glance."}
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btnGhost} onClick={() => load(applied)} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <form
        className={styles.rangeBar}
        onSubmit={(e) => {
          e.preventDefault();
          apply(from, to);
        }}
      >
        <div className={styles.rangeField}>
          <label htmlFor="dash-from" className={styles.label}>
            From
          </label>
          <input id="dash-from" type="date" className={styles.input} value={from} max={utcToday()} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className={styles.rangeField}>
          <label htmlFor="dash-to" className={styles.label}>
            To
          </label>
          <input id="dash-to" type="date" className={styles.input} value={to} max={utcToday()} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button type="submit" className={styles.btnPrimary} disabled={loading}>
          Apply
        </button>
        <button type="button" className={styles.btnGhost} onClick={() => preset(7)} disabled={loading}>
          Last 7 days
        </button>
        <button type="button" className={styles.btnGhost} onClick={() => preset(30)} disabled={loading}>
          Last 30 days
        </button>
        <button type="button" className={styles.btnGhost} onClick={() => preset(90)} disabled={loading}>
          Last 90 days
        </button>
      </form>
      <p className={styles.hint}>
        Days are counted in UTC, up to {MAX_RANGE_DAYS} days. Open pipeline, overdue and owner workload always show the
        current state, not the range.
      </p>
      {rangeError ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{rangeError}</p>
        </div>
      ) : null}

      {error ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load(applied)}>
            Retry
          </button>
        </div>
      ) : loading && !data ? (
        <DashboardSkeleton />
      ) : data ? (
        <div className={loading ? styles.refreshing : ""} aria-busy={loading}>
          {allZero ? (
            <div className={styles.infoBox}>
              <p>Nothing to show for this range yet: no new leads, wins, losses or open leads.</p>
            </div>
          ) : null}

          <div className={styles.statGrid} style={{ marginTop: allZero ? 12 : 0 }}>
            <Stat label="New leads" value={count(newLeads.total)} note="Created in the range" />
            <Stat label="Unassigned open leads" value={count(d.unassignedOpen)} note="No owner yet" warn={num(d.unassignedOpen) > 0} />
            <Stat label="Overdue leads" value={count(overdue.total)} note="Past their stage due time" warn={num(overdue.total) > 0} />
            <Stat label="Deals won" value={count(wins.total)} note={winAmount > 0 ? `${rupees(winAmount)} quoted (INR)` : "In the range"} />
            <Stat label="Deals lost" value={count(losses.total)} note="Lost or disqualified in the range" />
            <Stat
              label="Median first response"
              value={minutesText(resp.medianMinutes)}
              note={`${count(resp.measuredLeads)} answered, ${count(resp.awaitingFirstContact)} waiting`}
            />
          </div>

          <div className={styles.panelGrid} style={{ marginTop: 14 }}>
            <section className={`${styles.panel} ${styles.panelWide}`}>
              <h2 className={styles.sectionTitle}>Funnel</h2>
              <p className={styles.hint} style={{ marginBottom: 10 }}>
                How many of the leads created in the range reached each stage.
              </p>
              {funnel.length === 0 ? (
                <p className={styles.muted}>No funnel data.</p>
              ) : (
                <Bars
                  rows={funnel.map((s) => ({
                    key: s.stage,
                    label: stageLabel(s.stage),
                    value: num(s.reached),
                    text: `${count(s.reached)} (${num(s.percentOfNew).toLocaleString("en-IN", { maximumFractionDigits: 1 })}%)`,
                  }))}
                />
              )}
            </section>

            <section className={styles.panel}>
              <h2 className={styles.sectionTitle}>Open pipeline</h2>
              {byStage.length === 0 ? (
                <p className={styles.muted}>No open proposals.</p>
              ) : (
                <table className={styles.miniTable}>
                  <thead>
                    <tr>
                      <th scope="col">Stage</th>
                      <th scope="col" className={styles.numHead}>
                        Leads
                      </th>
                      <th scope="col" className={styles.numHead}>
                        Quoted
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...byStage]
                      .sort((a, b) => stageOrderIndex(a.stage) - stageOrderIndex(b.stage))
                      .map((s) => (
                        <tr key={s.stage}>
                          <td>{stageLabel(s.stage)}</td>
                          <td className={styles.numCell}>{count(s.leads)}</td>
                          <td className={styles.numCell}>{rupees(s.amountPaise)}</td>
                        </tr>
                      ))}
                    <tr>
                      <td>
                        <strong>Total</strong>
                      </td>
                      <td className={styles.numCell}>
                        <strong>{count(byStage.reduce((s, r) => s + num(r.leads), 0))}</strong>
                      </td>
                      <td className={styles.numCell}>
                        <strong>{rupees(pipeline.totalAmountPaise)}</strong>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
              <p className={styles.hint} style={{ marginTop: 8 }}>
                {count(pipeline.leadsWithoutQuote)} open {num(pipeline.leadsWithoutQuote) === 1 ? "lead has" : "leads have"} no quote amount.
                Only INR quotes are added up.
              </p>
            </section>

            <section className={styles.panel}>
              <h2 className={styles.sectionTitle}>New leads by source</h2>
              {sources.length === 0 ? <p className={styles.muted}>No data.</p> : <Bars rows={sources.map(([k, n]) => ({ key: k, label: sourceLabel(k), value: n }))} />}
            </section>

            <section className={styles.panel}>
              <h2 className={styles.sectionTitle}>Wins by owner</h2>
              {winOwners.length === 0 ? (
                <p className={styles.muted}>No wins in this range.</p>
              ) : (
                <OwnerTable
                  rows={winOwners}
                  columns={[
                    { key: "count", label: "Won", format: count },
                    { key: "amountPaise", label: "Quoted", format: rupees },
                  ]}
                />
              )}
            </section>

            <section className={styles.panel}>
              <h2 className={styles.sectionTitle}>Overdue by owner</h2>
              {overdueOwners.length === 0 ? (
                <p className={styles.muted}>Nothing is overdue.</p>
              ) : (
                <OwnerTable rows={overdueOwners} columns={[{ key: "count", label: "Overdue", format: count }]} />
              )}
            </section>

            <section className={styles.panel}>
              <h2 className={styles.sectionTitle}>Open leads per owner</h2>
              {ownerLoad.length === 0 ? (
                <p className={styles.muted}>No eligible owners.</p>
              ) : (
                <Bars
                  fillClass={styles.barFillAmber}
                  rows={ownerLoad.map((o, i) => ({ key: `${o.ownerId ?? "x"}-${i}`, label: o.ownerName || `User ${o.ownerId}`, value: num(o.openLeads) }))}
                />
              )}
            </section>

            <section className={styles.panel}>
              <h2 className={styles.sectionTitle}>Lost by reason</h2>
              {lossRows.length === 0 ? (
                <p className={styles.muted}>No lost leads in this range.</p>
              ) : (
                <Bars fillClass={styles.barFillGreen} rows={lossRows.map(([k, n]) => ({ key: k, label: lossReasonLabel(k), value: n }))} />
              )}
              {num(losses.total) > lossRows.reduce((s, [, n]) => s + n, 0) ? (
                <p className={styles.hint} style={{ marginTop: 8 }}>
                  {count(num(losses.total) - lossRows.reduce((s, [, n]) => s + n, 0))} closed without a reason.
                </p>
              ) : null}
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
