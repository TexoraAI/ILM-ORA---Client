"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Route, GraduationCap, Presentation, AlertCircle, Loader2, Search } from "lucide-react";
import roadmapService from "../../services/roadmapService";
import { formatPathType, clampPct } from "./constants";
import StatCard from "./StatCard";

/**
 * Renders GET /admin/stats (role="admin") or GET /super-admin/stats
 * (role="superadmin"). Visibility only — no approval controls.
 */
export default function StatsPanel({ role }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setStats(null);
    setError("");
    const fetcher = role === "superadmin" ? roadmapService.getSuperAdminStats : roadmapService.getAdminStats;
    // FIX: call through the service object so `this` stays bound if the
    // service methods use it.
    fetcher
      .call(roadmapService)
      .then((data) => !cancelled && setStats(data || {}))
      .catch((err) => !cancelled && setError(err?.message || "Couldn't load usage stats."));
    return () => {
      cancelled = true;
    };
  }, [role]);

  if (error)
    return (
      <div className="ru-error" role="alert">
        <AlertCircle size={18} /> <span>{error}</span>
      </div>
    );
  if (!stats)
    return (
      <div className="ru-loading">
        <Loader2 size={18} className="ru-spin" /> Loading usage stats…
      </div>
    );

  return role === "superadmin" ? <SuperAdminStats stats={stats} /> : <AdminStats stats={stats} />;
}

function AdminStats({ stats, nested = false }) {
  const breakdown = stats.pathTypeBreakdown || {};
  const maxBreakdown = Math.max(1, ...Object.values(breakdown).map((v) => Number(v) || 0));
  // nested = SuperAdmin's per-organization breakdown, which keeps "Students".
  const learners = nested ? "Students" : "Employees";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {!nested && <h2 className="ru-section-title">Organization usage</h2>}
      <div className="ru-stat-row">
        <StatCard icon={Route} tone="purple" value={stats.totalRoadmapsInOrg ?? 0} label="Org-wide roadmaps" />
        <StatCard icon={GraduationCap} tone="blue" value={stats.totalStudentsInOrg ?? 0} label={`${learners} generating`} />
        <StatCard icon={Presentation} tone="orange" value={stats.totalTrainersInOrg ?? 0} label="Trainers generating" />
      </div>
      <div className="ru-admin-panel-row">
        <PathTypeBreakdownCard breakdown={breakdown} maxVal={maxBreakdown} />
        <UsageTableCard title={`Top ${learners.toLowerCase()} by usage`} rows={stats.topStudentsByUsage} />
        <UsageTableCard title="Top trainers by usage" rows={stats.topTrainersByUsage} />
      </div>
    </div>
  );
}

function SuperAdminStats({ stats }) {
  const orgs = stats.perOrgBreakdown || [];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 className="ru-section-title">Platform usage</h2>
      <div className="ru-stat-row">
        <StatCard icon={Building2} tone="teal" value={stats.totalOrganizations ?? 0} label="Organizations" />
        <StatCard icon={Route} tone="purple" value={stats.totalRoadmapsPlatformWide ?? 0} label="Roadmaps platform-wide" />
      </div>

      <div className="ru-admin-panel-row">
        <UsageTableCard title="Top users platform-wide" rows={stats.topUsersPlatformWide} showOrg />
        <UsageTableCard title="Top students (no org)" rows={stats.nullOrgStudents} />
        <UsageTableCard title="Top trainers (no org)" rows={stats.nullOrgTrainers} />
      </div>

      <h2 className="ru-section-title">Per-organization breakdown</h2>
      {orgs.length === 0 && <div className="ru-empty-state">No organizations with roadmap activity yet.</div>}
      {orgs.map((org, i) => (
        <section key={org.organizationId ?? i} className="ru-card ru-org-card">
          <div className="ru-org-head">
            <span className="ru-tile sm ru-tone-teal"><Building2 size={17} /></span>
            <div style={{ minWidth: 0 }}>
              <h3>{org.organizationId ?? "Unknown organization"}</h3>
              <div className="ru-mh-sub">
                {org.totalRoadmapsInOrg ?? 0} roadmaps · {org.totalStudentsInOrg ?? 0} students · {org.totalTrainersInOrg ?? 0} trainers
              </div>
            </div>
          </div>
          <AdminStats stats={org} nested />
        </section>
      ))}
    </div>
  );
}

function PathTypeBreakdownCard({ breakdown, maxVal }) {
  const entries = Object.entries(breakdown || {});
  return (
    <div className="ru-admin-stat">
      <h4>Path type breakdown</h4>
      {entries.length === 0 && <div className="ru-mh-sub">No data yet.</div>}
      {entries.map(([pathType, count]) => (
        <div className="ru-bar-row" key={pathType}>
          <div className="ru-bar-label" title={formatPathType(pathType)}>{formatPathType(pathType)}</div>
          <div className="ru-bar-track">
            <div className="ru-bar-fill" style={{ width: `${clampPct(((Number(count) || 0) / maxVal) * 100)}%` }} />
          </div>
          <div className="ru-bar-val">{count}</div>
        </div>
      ))}
    </div>
  );
}

// Best available display name for a leaderboard row.
function displayName(u) {
  const n = u.userName || u.name || u.fullName || u.username || u.email;
  return n ? String(n) : `User #${u.userId ?? "?"}`;
}

function UsageTableCard({ title, rows, showOrg = false }) {
  const list = Array.isArray(rows) ? rows : [];
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = useMemo(
    () =>
      !needle
        ? list
        : list.filter((u) =>
            [displayName(u), u.email, u.role, u.organizationId, u.userId]
              .filter((v) => v != null && v !== "")
              .some((v) => String(v).toLowerCase().includes(needle)),
          ),
    [list, needle],
  );
  return (
    <div className="ru-admin-stat">
      <h4>{title}</h4>
      {list.length === 0 ? (
        <div className="ru-mh-sub">No data yet.</div>
      ) : (
        <>
          <div className="ru-search ru-search-sm">
            <Search size={14} />
            <input
              type="search"
              value={q}
              maxLength={60}
              placeholder="Search user…"
              aria-label={`Search ${title}`}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="ru-table-wrap">
            <table className="ru-usage-table">
              <thead>
                <tr>
                  <th className="ru-num-cell">#</th>
                  <th>User name</th>
                  <th>Role</th>
                  {showOrg && <th>Org</th>}
                  <th className="ru-num-cell">Roadmaps</th>
                  <th className="ru-num-cell">Avg %</th>
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 ? (
                  <tr>
                    <td colSpan={showOrg ? 6 : 5} className="ru-empty-cell">No users match “{q}”.</td>
                  </tr>
                ) : (
                  shown.map((u, i) => (
                    // key falls back to index — the same user can appear twice in
                    // platform-wide lists (one row per role/org).
                    <tr key={`${u.userId ?? "u"}-${u.role ?? ""}-${u.organizationId ?? ""}-${i}`}>
                      <td className="ru-num-cell">{i + 1}</td>
                      <td title={displayName(u)}>{displayName(u)}</td>
                      <td>{u.role || "—"}</td>
                      {showOrg && <td>{u.organizationId || "—"}</td>}
                      <td className="ru-num-cell">{u.roadmapsGenerated ?? 0}</td>
                      <td className="ru-num-cell">{Math.round(u.avgCompletionPercent || 0)}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
