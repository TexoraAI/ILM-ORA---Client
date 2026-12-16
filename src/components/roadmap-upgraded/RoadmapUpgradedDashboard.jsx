"use client";

import { useEffect, useMemo, useState } from "react";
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
  Search,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";
import roadmapService from "../../services/roadmapService";
import { getRoleConfig, STATUS_BADGE, formatPathType, formatDuration, clampPct } from "./constants";
import RoadmapEditModal from "./RoadmapEditModal";
import { ConfirmModal } from "./RuDialogs";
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
  const { showToast, ToastEl } = useRuToast();

  const [roadmaps, setRoadmaps] = useState(null); // null = loading
  const [error, setError] = useState("");
  const [usage, setUsage] = useState(null); // { tier, used, limit, period }
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // roadmap being edited
  const [deleting, setDeleting] = useState(null); // roadmap pending delete confirm
  const [delBusy, setDelBusy] = useState(false);
  const [statusTab, setStatusTab] = useState("ALL"); // ALL | READY | IN_PROGRESS | COMPLETED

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

  const tabs = [
    { key: "ALL", label: "All", count: list.length },
    { key: "READY", label: "Not started", count: list.filter((r) => r.status === "READY").length },
    { key: "IN_PROGRESS", label: "In progress", count: inProgressCount },
    { key: "COMPLETED", label: "Done", count: completedCount },
  ];
  const q = search.trim().toLowerCase();
  const shown = useMemo(
    () =>
      list.filter((r) => {
        if (statusTab !== "ALL" && r.status !== statusTab) return false;
        if (!q) return true;
        return [r.targetRole, r.domain, formatPathType(r.pathType)]
          .filter(Boolean)
          .some((s) => String(s).toLowerCase().includes(q));
      }),
    [list, statusTab, q],
  );

  async function confirmDelete() {
    if (!deleting || delBusy) return;
    setDelBusy(true);
    try {
      await roadmapService.deleteRoadmap(deleting.id);
      setRoadmaps((prev) => (prev || []).filter((r) => r.id !== deleting.id));
      showToast("Roadmap deleted");
      setDeleting(null);
    } catch (err) {
      showToast(err?.message || "Couldn't delete this roadmap.");
    } finally {
      setDelBusy(false);
    }
  }

    // Inside the shell only the URL changes (same as sidebar items);
  // superadmin keeps the real router.
  const go = (path) =>
    role === "superadmin" ? navigate(path) : window.history.pushState(null, "", path);
  const goNew = () => go(`${cfg.basePath}/new`);
  const openRoadmap = (id) => go(`${cfg.basePath}/${id}`);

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
            <>
              <div className="ru-list-toolbar">
                <div className="ru-search">
                  <Search size={15} />
                  <input
                    type="search"
                    value={search}
                    maxLength={80}
                    placeholder="Search roadmaps…"
                    aria-label="Search roadmaps"
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="ru-tabs" role="tablist" aria-label="Filter by status">
                  {tabs.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={statusTab === t.key}
                      className={`ru-tab${statusTab === t.key ? " active" : ""}`}
                      onClick={() => setStatusTab(t.key)}
                    >
                      {t.label} <span className="ru-tab-count">{t.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ru-table-wrap">
                <table className="ru-rm-table">
                  <thead>
                    <tr>
                      <th className="ru-num-cell">#</th>
                      <th>Roadmap</th>
                      <th>Progress</th>
                      <th>Status</th>
                      <th className="ru-actions-cell">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="ru-empty-cell">
                          No roadmaps match your search or filter.
                        </td>
                      </tr>
                    ) : (
                      shown.map((rm, i) => {
                        const pct = clampPct(rm.completionPercent);
                        return (
                          <tr key={rm.id}>
                            <td className="ru-num-cell">{i + 1}</td>
                            <td>
                              <div className="ru-rm-name">{rm.targetRole || "Untitled roadmap"}</div>
                              <div className="ru-rm-meta">
                                {formatPathType(rm.pathType)} · {formatDuration(rm)} ·{" "}
                                {rm.totalModules ?? (rm.modules?.length || 0)} modules
                              </div>
                            </td>
                            <td>
                              <div className="ru-rm-progress" aria-label={`${pct}% complete`}>
                                <div className={`ru-progress-bar${pct === 0 ? " is-zero" : ""}`}>
                                  <div className={`ru-progress-fill${pct >= 100 ? " full" : ""}`} style={{ width: `${pct}%` }} />
                                </div>
                                <span>{pct}%</span>
                              </div>
                            </td>
                            <td>
                              <span className={`ru-badge st-${rm.status}`}>
                                {STATUS_BADGE[rm.status] || rm.status || "—"}
                              </span>
                            </td>
                            <td className="ru-actions-cell">
                              <div className="ru-row-actions">
                                <button type="button" className="ru-tool-btn" onClick={() => openRoadmap(rm.id)}>
                                  <Eye size={14} /> View
                                </button>
                                <button type="button" className="ru-tool-btn" onClick={() => setEditing(rm)}>
                                  <Pencil size={14} /> Edit
                                </button>
                                <button type="button" className="ru-tool-btn ru-tool-danger" onClick={() => setDeleting(rm)}>
                                  <Trash2 size={14} /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <div className="ru-note">
          <Info size={18} />
          <div dangerouslySetInnerHTML={{ __html: cfg.note }} />
        </div>

        {cfg.canSeeOrgStats && <StatsPanel role={role} />}
      </div>
      {editing && (
        <RoadmapEditModal
          roadmap={editing}
          showToast={showToast}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setRoadmaps((prev) => (prev || []).map((r) => (r.id === editing.id ? { ...r, ...updated } : r)));
            setEditing(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmModal
          title="Delete roadmap?"
          message={`“${deleting.targetRole || "Untitled roadmap"}” and all of its modules, topics and progress will be permanently deleted. This can't be undone.`}
          confirmLabel="Delete roadmap"
          busy={delBusy}
          onConfirm={confirmDelete}
          onClose={() => !delBusy && setDeleting(null)}
        />
      )}
      {ToastEl}
    </div>
  );
}

// Kept for backward compatibility with any other file importing it from here.
export { formatPathType };
