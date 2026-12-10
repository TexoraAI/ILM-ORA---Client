"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/routerCompat";
import {
  Map as MapIcon,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  Plus,
  Route,
  Info,
  AlertCircle,
} from "lucide-react";
import roadmapService from "../../services/roadmapService";
import { getRoleConfig, STATUS_BADGE, formatPathType, clampPct } from "./constants";
import { ruAccentStyle, useRuToast, useRuDarkRef } from "./RuToast";
import StatsPanel from "./StatsPanel";
import StatCard from "./StatCard";
// ADJUST PATH if needed: same place the Events page imports UsageBadge from.
import UsageBadge from "../plan/UsageBadge";
import "./roadmapUpgraded.css";

// Adapts the --ru-* CSS variables into the color-token shape UsageBadge expects.
const RU_BADGE_COLORS = {
  cardBorder: "var(--ru-accent-soft)",
  cardBg: "transparent",
  textPrimary: "inherit",
  textSub: "inherit",
  divider: "var(--ru-accent-soft)",
  accent: "var(--ru-accent)",
  errorColor: "#ef4444",
};

/**
 * "My roadmaps" screen — GET /api/roadmap-upgraded/my (+ /usage for the
 * badge). Admin/super-admin roles also render the org usage stats panel.
 *
 * Props:
 *   role   - "student" | "trainer" | "admin" | "superadmin"
 *   isDark - optional boolean from the app theme; omit to auto-detect
 */
export default function RoadmapUpgradedDashboard({ role, isDark }) {
  const cfg = getRoleConfig(role);
  const scopeRef = useRuDarkRef(isDark);
  const navigate = useNavigate();
  const { ToastEl } = useRuToast();

  const [roadmaps, setRoadmaps] = useState(null); // null = loading
  const [error, setError] = useState("");
  const [usage, setUsage] = useState(null); // { tier, used, limit, period }

  useEffect(() => {
    let cancelled = false;
    roadmapService
      .getMyRoadmaps()
      // FIX: a non-array response (null / {}) used to crash .map/.reduce
      .then((data) => !cancelled && setRoadmaps(Array.isArray(data) ? data : []))
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || "Couldn't load your roadmaps.");
        setRoadmaps([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Non-critical: if this fails the badge just doesn't show.
    roadmapService
      .getUsageStatus()
      .then((data) => !cancelled && setUsage(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const list = roadmaps || [];
  const loading = roadmaps === null;
  const activeRoadmaps = list.length;
  const avgCompletion = list.length
    ? Math.round(list.reduce((s, r) => s + (r.completionPercent || 0), 0) / list.length)
    : 0;
  const completedCount = list.filter((r) => r.status === "COMPLETED").length;
  const inProgressCount = list.filter((r) => r.status === "IN_PROGRESS").length;

  const goNew = () => navigate(`${cfg.basePath}/new`);
  const openRoadmap = (id) => navigate(`${cfg.basePath}/${id}`);

  return (
    <div className="ru-scope" ref={scopeRef} style={ruAccentStyle(cfg)}>
      <div className="ru-stage">
        {/* Hero — same treatment as the Dashboard greeting card */}
        <section className="ru-hero">
          <div className="ru-hero-main">
            <span className="ru-eyebrow">
              <Route size={13} /> {cfg.eyebrow}
            </span>
            <h1>{cfg.title}</h1>
            <p className="ru-lede">{cfg.lede}</p>
          </div>
        </section>

        <div className="ru-stat-row">
          <StatCard icon={MapIcon} tone="purple" value={loading ? "…" : activeRoadmaps} label="Roadmaps" hint={`${inProgressCount} in progress`} hintTone="purple" />
          <StatCard icon={TrendingUp} tone="blue" value={loading ? "…" : `${avgCompletion}%`} label="Avg. completion" hint="Across all roadmaps" hintTone="blue" />
          <StatCard icon={CheckCircle2} tone="green" value={loading ? "…" : completedCount} label="Completed" hint="Finished paths" hintTone="green" />
        </div>

        <div className="ru-cta-generate">
          <div className="ru-cta-left">
            <span className="ru-tile ru-tone-purple"><Sparkles size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <h4>{cfg.ctaTitle}</h4>
              <p>{cfg.ctaSub}</p>
              {usage && (
                <div style={{ marginTop: 10 }}>
                  <UsageBadge
                    used={usage.used}
                    limit={usage.limit === "unlimited" ? null : usage.limit}
                    unlimited={usage.limit === "unlimited"}
                    period="month"
                    label="Roadmap generations"
                    c={RU_BADGE_COLORS}
                  />
                </div>
              )}
            </div>
          </div>
          <button type="button" className="ru-btn ru-btn-primary" onClick={goNew}>
            <Plus size={16} /> Generate roadmap
          </button>
        </div>

        {error && (
          <div className="ru-error" role="alert">
            <AlertCircle size={18} /> <span>{error}</span>
          </div>
        )}

        <section className="ru-card">
          <div className="ru-card-head">
            <div className="ru-card-title">Your roadmaps</div>
            {!loading && <span className="ru-count-pill">{activeRoadmaps}</span>}
          </div>

          {loading && (
            <div aria-busy="true" aria-label="Loading your roadmaps">
              <div className="ru-skel" />
              <div className="ru-skel" />
              <div className="ru-skel" />
            </div>
          )}

          {!loading && !error && list.length === 0 && (
            <div className="ru-empty-state">
              <MapIcon size={28} />
              <div>No roadmaps yet — generate your first one above.</div>
            </div>
          )}

          {list.length > 0 && (
            <div className="ru-roadmap-list">
              {list.map((rm) => {
                const pct = clampPct(rm.completionPercent);
                return (
                  <button
                    type="button"
                    key={rm.id}
                    className="ru-rm-item"
                    onClick={() => openRoadmap(rm.id)}
                  >
                    <span className="ru-tile sm ru-tone-purple"><Route size={17} /></span>
                    <div className="ru-rm-main" style={{ minWidth: 0 }}>
                      <div className="ru-rm-name">{rm.targetRole || "Untitled roadmap"}</div>
                      <div className="ru-rm-meta">
                        {formatPathType(rm.pathType)} · {rm.totalWeeks ?? "?"} weeks ·{" "}
                        {rm.totalModules ?? (rm.modules?.length || 0)} modules
                      </div>
                    </div>
                    <div className="ru-rm-progress" aria-label={`${pct}% complete`}>
                      <div className="ru-progress-bar">
                        <div className={`ru-progress-fill${pct >= 100 ? " full" : ""}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span>{pct}%</span>
                    </div>
                    <span className={`ru-badge st-${rm.status}`}>
                      {STATUS_BADGE[rm.status] || rm.status || "—"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="ru-note">
          <Info size={18} />
          <div dangerouslySetInnerHTML={{ __html: cfg.note }} />
        </div>

        {cfg.canSeeOrgStats && <StatsPanel role={role} />}
      </div>
      {ToastEl}
    </div>
  );
}

// Kept for backward compatibility with any other file importing it from here.
export { formatPathType };
