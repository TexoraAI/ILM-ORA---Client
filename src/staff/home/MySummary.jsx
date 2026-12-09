"use client";

// "My summary" card for the staff home. GET /auth/sales/dashboard/me
// -> { openLeadsByStage: {STAGE: n}, newUnworked, overdueLeads, followUpsDueToday,
//      myOpenTasks, myOverdueTasks, unreadAlerts }
// 403 means this user has no summary: the card hides itself silently.
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, CalendarClock, Clock, Inbox, ListChecks, Users } from "lucide-react";
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { useStaff } from "@/staff/StaffContext";
import styles from "./mySummary.module.css";

const PATH = "/auth/sales/dashboard/me"; // no "/api" prefix

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function stageText(code) {
  const t = String(code || "").replace(/_/g, " ").toLowerCase().trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Unknown";
}

function normalize(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const by = r.openLeadsByStage && typeof r.openLeadsByStage === "object" ? r.openLeadsByStage : {};
  const stages = Object.keys(by).map((k) => ({ code: k, count: num(by[k]) }));
  return {
    stages,
    openTotal: stages.reduce((sum, s) => sum + s.count, 0),
    newUnworked: num(r.newUnworked),
    overdueLeads: num(r.overdueLeads),
    followUpsDueToday: num(r.followUpsDueToday),
    myOpenTasks: num(r.myOpenTasks),
    myOverdueTasks: num(r.myOverdueTasks),
    unreadAlerts: num(r.unreadAlerts),
  };
}

function Tile({ label, value, red, icon: Icon, tone = "violet" }) {
  return (
    <div className={styles.tile}>
      {Icon ? (
        <span className={`${styles.icon} ${styles[`icon_${tone}`] || ""}`} aria-hidden="true">
          <Icon size={20} />
        </span>
      ) : null}
      <div className={styles.tileText}>
        <div className={`${styles.value} ${red && value > 0 ? styles.valueRed : ""}`}>{value}</div>
        <div className={styles.label}>{label}</div>
      </div>
    </div>
  );
}

export default function MySummary() {
  const { loading: staffLoading, isManager, roleCodes } = useStaff();
  const allowed = isManager || roleCodes.includes("SALES_EXECUTIVE");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState(false);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current; // stale-answer guard: only the latest call may write state
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.get(PATH);
      if (seq !== seqRef.current) return;
      setData(normalize(res?.data));
      setHidden(false);
    } catch (err) {
      if (seq !== seqRef.current) return;
      if (err?.response?.status === 403) {
        setHidden(true);
      } else {
        setError(getApiErrorMessage(err));
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (staffLoading || !allowed) return undefined;
    load();
    return () => {
      seqRef.current += 1; // unmount or role change: drop any answer still on its way
    };
  }, [staffLoading, allowed, load]);

  if (staffLoading || !allowed || hidden) return null;

  return (
    <section className={styles.card} aria-label="My summary">
      <h2 className={styles.title}>My summary</h2>

      {loading && !data ? (
        <div className={styles.tiles} aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={styles.skel} />
          ))}
        </div>
      ) : error && !data ? (
        <div className={styles.errorBox} role="alert">
          <span>{error}</span>
          <button type="button" className={styles.retry} onClick={load}>
            Retry
          </button>
        </div>
      ) : data ? (
        <>
          {error ? (
            <div className={styles.errorBox} role="alert" style={{ marginBottom: 12 }}>
              <span>{error}</span>
              <button type="button" className={styles.retry} onClick={load}>
                Retry
              </button>
            </div>
          ) : null}
          <div className={styles.tiles}>
            <div className={`${styles.tile} ${styles.tileWide}`}>
              <span className={`${styles.icon} ${styles.icon_violet}`} aria-hidden="true">
                <Users size={20} />
              </span>
              <div className={styles.tileText}>
                <div className={styles.value}>{data.openTotal}</div>
                <div className={styles.label}>Open leads</div>
                {data.stages.length > 0 ? (
                  <ul className={styles.stages}>
                    {data.stages.map((s) => (
                      <li key={s.code} className={styles.stage}>
                        {stageText(s.code)}: {s.count}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
            <Tile label="New, not yet worked" value={data.newUnworked} icon={Inbox} tone="blue" />
            <Tile label="Overdue leads" value={data.overdueLeads} red icon={AlertTriangle} tone="red" />
            <Tile label="Follow-ups due today" value={data.followUpsDueToday} icon={CalendarClock} tone="amber" />
            <Tile label="My open tasks" value={data.myOpenTasks} icon={ListChecks} tone="green" />
            <Tile label="My overdue tasks" value={data.myOverdueTasks} red icon={Clock} tone="red" />
            <Tile label="Unread alerts" value={data.unreadAlerts} icon={Bell} tone="violet" />
          </div>
        </>
      ) : null}
    </section>
  );
}
