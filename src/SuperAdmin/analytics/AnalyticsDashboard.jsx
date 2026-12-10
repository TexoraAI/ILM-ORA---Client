"use client";

// src/SuperAdmin/dashboard/AnalyticsDashboard.jsx
import React, { useState } from "react";
import { useUserManagement } from "../context/UserManagementContext";
import { useTheme } from "../context/ThemeContext";

// ============================================================
// COLOR PALETTE (same as SuperAdminDashboard)
// ============================================================
const cardThemes = {
  blue:    { accent: "#0284c7", accentDark: "#7dd3fc", tint: "rgba(14,165,233,0.10)",  tintDark: "rgba(56,189,248,0.12)",  pos: "#0369a1", posDark: "#7dd3fc" },
  violet:  { accent: "#7c3aed", accentDark: "#c4b5fd", tint: "rgba(124,58,237,0.09)",  tintDark: "rgba(167,139,250,0.12)", pos: "#6d28d9", posDark: "#c4b5fd" },
  indigo:  { accent: "#4f46e5", accentDark: "#a5b4fc", tint: "rgba(79,70,229,0.09)",   tintDark: "rgba(129,140,248,0.12)", pos: "#4338ca", posDark: "#a5b4fc" },
  emerald: { accent: "#059669", accentDark: "#6ee7b7", tint: "rgba(5,150,105,0.09)",   tintDark: "rgba(52,211,153,0.12)",  pos: "#047857", posDark: "#6ee7b7" },
  amber:   { accent: "#b45309", accentDark: "#fcd34d", tint: "rgba(217,119,6,0.10)",   tintDark: "rgba(251,191,36,0.12)",  pos: "#b45309", posDark: "#fcd34d" },
  red:     { accent: "#dc2626", accentDark: "#fca5a5", tint: "rgba(239,68,68,0.09)",   tintDark: "rgba(248,113,113,0.12)", pos: "#b91c1c", posDark: "#fca5a5" },
  pink:    { accent: "#db2777", accentDark: "#f9a8d4", tint: "rgba(219,39,119,0.09)",  tintDark: "rgba(244,114,182,0.12)", pos: "#be185d", posDark: "#f9a8d4" },
  cyan:    { accent: "#0891b2", accentDark: "#67e8f9", tint: "rgba(8,145,178,0.09)",   tintDark: "rgba(34,211,238,0.12)",  pos: "#0e7490", posDark: "#67e8f9" },
};

const NEG = { light: { bg: "rgba(239,68,68,0.10)", color: "#dc2626" }, dark: { bg: "rgba(248,113,113,0.12)", color: "#fca5a5" } };

const colorMap = {
  blue: "#22d3ee", violet: "#a78bfa", indigo: "#818cf8",
  emerald: "#34d399", amber: "#fbbf24", red: "#f87171",
  pink: "#f472b6", cyan: "#22d3ee",
};

// ============================================================
// THEME TOKENS (same as SuperAdminDashboard)
// ============================================================
const getTokens = (dark) => ({
  cardBg:       dark ? "rgba(255,255,255,0.03)"           : "#ffffff",
  cardBorder:   dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #eef0f3",
  innerCardBg:  dark ? "rgba(255,255,255,0.03)"           : "#f8fafc",
  innerBorder:  dark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #eef0f3",
  divider:      dark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #f1f5f9",
  barTrack:     dark ? "rgba(255,255,255,0.06)"           : "#e5e7eb",
  textPrimary:  dark ? "#e5e7eb"  : "#1e293b",
  textSecond:   dark ? "#94a3b8"  : "#64748b",
  textMuted:    dark ? "#64748b"  : "#94a3b8",
  textAxisMth:  dark ? "#475569"  : "#a0aec0",
  cardShadow:   dark ? "0 6px 20px rgba(0,0,0,0.25)" : "0 6px 20px rgba(15,23,42,0.06)",
  tooltipBg:    dark ? "#1a1a2e" : "#1f2937",
  heroBg:       dark
    ? "linear-gradient(120deg, rgba(139,92,246,0.14) 0%, rgba(56,189,248,0.08) 100%)"
    : "linear-gradient(120deg, #f5f3ff 0%, #f0f9ff 100%)",
  heroBorder:   dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #ece9fb",
});

const FONT = "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// ============================================================
// SPARKLINE
// ============================================================
const SparkLine = ({ values, color = "#8b5cf6", height = 32 }) => {
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const w = 120, h = height, pad = 4;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height, display: "block" }} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      <polygon points={`${pts} ${w - pad},${h} ${pad},${h}`} fill={color} opacity={0.12} />
    </svg>
  );
};

// ============================================================
// STAT CARD (SuperAdmin StatCard style + sparkline)
// ============================================================
const StatCard = ({ label, value, sub, icon, color, trend, spark, dark }) => {
  const th = cardThemes[color] || cardThemes.blue;
  const t  = getTokens(dark);

  const accent = dark ? th.accentDark : th.accent;
  const tint   = dark ? th.tintDark : th.tint;
  const trendStyle = trend >= 0
    ? { bg: tint, color: dark ? th.posDark : th.pos }
    : (dark ? NEG.dark : NEG.light);

  return (
    <div
      className="an-stat"
      style={{
        display: "flex", flexDirection: "column", gap: 8,
        width: "100%", minWidth: 0, fontFamily: FONT,
        background: t.cardBg, border: t.cardBorder,
        borderRadius: 12, padding: "12px 14px",
        transition: "transform 0.2s, box-shadow 0.2s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = t.cardShadow;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "none";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10, flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: tint, color: accent,
        }}>
          {icon}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.2, color: t.textPrimary, letterSpacing: "-0.01em" }}>
              {typeof value === "number" ? value.toLocaleString() : value}
            </span>
            {trend !== undefined && (
              <span style={{
                fontSize: 10, fontWeight: 400, padding: "1px 6px", borderRadius: 999,
                background: trendStyle.bg, color: trendStyle.color,
              }}>
                {trend >= 0 ? "+" : ""}{trend}%
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, fontWeight: 400, color: t.textSecond, marginTop: 1 }}>{label}</div>
          {sub && (
            <div style={{
              fontSize: 11, fontWeight: 400, marginTop: 1, color: accent, opacity: 0.85,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {sub}
            </div>
          )}
        </div>
      </div>

      {spark && <SparkLine values={spark} color={colorMap[color] || accent} height={32} />}
    </div>
  );
};

// ============================================================
// PANEL
// ============================================================
const Panel = ({ children, style = {}, className = "", dark }) => {
  const t = getTokens(dark);
  return (
    <div className={`an-panel ${className}`} style={{
      background: t.cardBg, border: t.cardBorder,
      borderRadius: 12, padding: 16, minWidth: 0,
      ...style,
    }}>
      {children}
    </div>
  );
};

// ============================================================
// SECTION HEADER
// ============================================================
const SectionHeader = ({ title, sub, right, dark }) => {
  const t = getTokens(dark);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
      <div>
        <h3 style={{ fontSize: 13, fontWeight: 400, color: t.textPrimary, margin: 0 }}>{title}</h3>
        {sub && <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: "2px 0 0" }}>{sub}</p>}
      </div>
      {right}
    </div>
  );
};

const Badge = ({ children, color = "violet", dark }) => {
  const th = cardThemes[color];
  return (
    <span style={{
      fontSize: 11, fontWeight: 400, padding: "2px 8px", borderRadius: 999,
      background: dark ? th.tintDark : th.tint,
      color: dark ? th.posDark : th.pos,
    }}>
      {children}
    </span>
  );
};

// ============================================================
// BAR CHART (SuperAdmin MiniBarChart style, taller + tooltip)
// ============================================================
const BarChart = ({ data = [], color = "violet", prefix = "", suffix = "", height = 120, dark }) => {
  const t = getTokens(dark);
  const max = Math.max(...data, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height }}>
      {data.map((v, i) => (
        <div key={i} className="an-bar" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%", position: "relative" }}>
          <div className="an-bar-tip" style={{
            position: "absolute", bottom: `calc(${(v / max) * 100}% + 4px)`, left: "50%", transform: "translateX(-50%)",
            fontSize: 10, fontWeight: 400, padding: "1px 6px", borderRadius: 4,
            color: "#fff", background: t.tooltipBg, whiteSpace: "nowrap",
            opacity: 0, pointerEvents: "none", transition: "opacity 0.15s", zIndex: 2,
          }}>
            {prefix}{v}{suffix}
          </div>
          <div className="an-bar-fill" style={{
            height: `${(v / max) * 100}%`, minHeight: 2,
            background: `${colorMap[color]}88`,
            borderRadius: "2px 2px 0 0",
            transition: "height 0.7s, background 0.2s",
          }} />
        </div>
      ))}
    </div>
  );
};

// ============================================================
// PROGRESS BAR
// ============================================================
const ProgressBar = ({ pct, color, height = 6, dark }) => {
  const t = getTokens(dark);
  return (
    <div style={{ borderRadius: 999, height, background: t.barTrack, overflow: "hidden" }}>
      <div style={{ height, borderRadius: 999, width: `${Math.min(pct, 100)}%`, background: color, transition: "width 0.7s" }} />
    </div>
  );
};

const svgProps = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6 };

const icons = {
  users: (
    <svg {...svgProps}>
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx={9} cy={7} r={4} />
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
  active: (
    <svg {...svgProps}>
      <circle cx={12} cy={12} r={10} />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
  revenue: (
    <svg {...svgProps}>
      <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
    </svg>
  ),
  video: (
    <svg {...svgProps}>
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x={1} y={5} width={15} height={14} rx={2} />
    </svg>
  ),
  cert: (
    <svg {...svgProps}>
      <circle cx={12} cy={8} r={6} />
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  ),
  star: (
    <svg {...svgProps}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
};

// ============================================================
// MAIN
// ============================================================
const AnalyticsDashboard = () => {
  const { getStats } = useUserManagement();
  const { dark } = useTheme();
  const t = getTokens(dark);
  const stats = getStats();
  const [range, setRange] = useState("30d");

  const MONTHS = ["J","F","M","A","M","J","J","A","S","O","N","D"];
  const userGrowth  = [22,31,26,38,42,35,50,48,62,58,74,88];
  const revenueData = [18,24,21,30,28,36,33,42,40,52,48,65];
  const sessionData = [8,12,10,15,14,18,16,20,19,23,21,26];
  const certData    = [4,6,5,8,9,11,10,13,12,15,14,17];
  const engageData  = [55,62,58,70,68,75,72,80,78,84,82,88];
  const satisfData  = [3.8,4.0,3.9,4.1,4.0,4.2,4.1,4.3,4.2,4.4,4.3,4.5];

  const safeTotal = stats.totalUsers || 1;

  const funnelData = [
    { label: "Registered",           value: stats.totalUsers,                       pct: 100, color: "#8b5cf6" },
    { label: "Active",               value: stats.activeUsers,                      pct: Math.round((stats.activeUsers / safeTotal) * 100), color: "#3b82f6" },
    { label: "Enrolled in a Course", value: Math.round(stats.totalStudents * 0.88), pct: 88,  color: "#10b981" },
    { label: "Completed ≥ 1 Course", value: Math.round(stats.totalStudents * 0.52), pct: 52,  color: "#f59e0b" },
    { label: "Certified",            value: Math.round(stats.totalStudents * 0.28), pct: 28,  color: "#ef4444" },
  ];

  const topCourses = [
    { name: "React.js Masterclass", students: 312, completion: 78 },
    { name: "Python Bootcamp",      students: 287, completion: 82 },
    { name: "Data Science Pro",     students: 245, completion: 70 },
    { name: "UI/UX Design",         students: 198, completion: 85 },
    { name: "Node.js Advanced",     students: 176, completion: 74 },
  ];
  const maxStudents = Math.max(...topCourses.map((c) => c.students));

  const platformHealth = [
    { label: "Server Uptime",        value: "99.97%",         status: "good"    },
    { label: "API Latency",          value: "142ms",          status: "good"    },
    { label: "CDN Response",         value: "48ms",           status: "good"    },
    { label: "Video Stream Quality", value: "1080p 98.2%",    status: "good"    },
    { label: "Storage Used",         value: "2.4 TB / 10 TB", status: "warning" },
    { label: "Active Sessions",      value: "284",            status: "good"    },
  ];

  const kpis = [
    { label: "Total Users",      value: stats.totalUsers,  trend: 14, spark: userGrowth,  color: "violet",  sub: "All roles",    icon: icons.users },
    { label: "Active Users",     value: stats.activeUsers, trend: 8,  spark: engageData,  color: "emerald", sub: "Online today", icon: icons.active },
    { label: "Revenue",          value: "₹18.4L",          trend: 22, spark: revenueData, color: "amber",   sub: "This month",   icon: icons.revenue },
    { label: "Live Sessions",    value: 284,               trend: 30, spark: sessionData, color: "blue",    sub: "This month",   icon: icons.video },
    { label: "Certificates",     value: 147,               trend: 18, spark: certData,    color: "pink",    sub: "Issued",       icon: icons.cert },
    { label: "Avg Satisfaction", value: "4.3★",            trend: 2,  spark: satisfData,  color: "cyan",    sub: "Out of 5",     icon: icons.star },
  ];

  const roleRows = [
    { label: "Students", value: stats.totalStudents, color: "#3b82f6" },
    { label: "Trainers", value: stats.totalTrainers, color: "#8b5cf6" },
    { label: "Admins",   value: stats.totalAdmins,   color: "#10b981" },
  ];

  const statusRows = [
    { label: "Active",    value: stats.activeUsers,    color: dark ? "#6ee7b7" : "#059669" },
    { label: "Inactive",  value: stats.inactiveUsers,  color: t.textSecond },
    { label: "Suspended", value: stats.suspendedUsers, color: dark ? "#fca5a5" : "#dc2626" },
    { label: "Pending",   value: stats.pendingUsers,   color: dark ? "#fcd34d" : "#b45309" },
  ];

  const axis = (
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
      {MONTHS.map((m, i) => (
        <span key={i} style={{ fontSize: 10, fontWeight: 400, color: t.textAxisMth, flex: 1, textAlign: "center" }}>{m}</span>
      ))}
    </div>
  );

  return (
    <>
      <style>{`
        .an-root { font-family: ${FONT}; width: 100%; max-width: 1600px; margin: 0 auto; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; }
        .an-root *, .an-root *::before, .an-root *::after { box-sizing: border-box; }
        .an-root h1, .an-root h3, .an-root p, .an-root span, .an-root button { font-weight: 400; }

        .an-hero { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 16px 20px; border-radius: 14px; }
        .an-hero-title { font-size: clamp(18px, 2.4vw, 26px); font-weight: 400; margin: 0; letter-spacing: -0.01em; line-height: 1.25; word-break: break-word; }
        .an-hero-sub { font-size: clamp(11px, 1.3vw, 13px); margin: 4px 0 0; }

        .an-stats  { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
        .an-two    { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .an-bottom { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 12px; }
        .an-health { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }

        .an-bar:hover .an-bar-tip { opacity: 1 !important; }
        .an-bar:hover .an-bar-fill { filter: brightness(1.25); }

        @media (max-width: 1280px) { .an-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; } }
        @media (max-width: 1024px) {
          .an-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .an-bottom { grid-template-columns: minmax(0, 1fr); }
        }
        @media (max-width: 768px) {
          .an-two { grid-template-columns: minmax(0, 1fr); }
          .an-health { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .an-hero { padding: 14px 16px; }
        }
        @media (max-width: 520px) {
          .an-root { gap: 12px; }
          .an-stats { grid-template-columns: minmax(0, 1fr); gap: 8px; }
          .an-panel { padding: 12px !important; }
        }
        @media (max-width: 360px) {
          .an-stat { padding: 10px 12px !important; }
        }
        @media (min-width: 1920px) {
          .an-root { max-width: 1800px; gap: 20px; }
          .an-stats, .an-two, .an-bottom { gap: 16px; }
        }
        @media (hover: none) { .an-stat:hover { transform: none !important; box-shadow: none !important; } }
      `}</style>

      <div className="an-root">

        {/* ── Header ── */}
        <div className="an-hero" style={{ background: t.heroBg, border: t.heroBorder }}>
          <div style={{ minWidth: 0 }}>
            <h1 className="an-hero-title" style={{ color: t.textPrimary }}>Analytics Dashboard</h1>
            <p className="an-hero-sub" style={{ color: t.textSecond }}>Platform-wide performance and insights</p>
          </div>

          <div style={{
            display: "flex", alignItems: "center", gap: 2, padding: 3, borderRadius: 10,
            background: t.innerCardBg, border: t.innerBorder,
          }}>
            {["7d", "30d", "90d", "1y"].map((r) => {
              const active = range === r;
              return (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  style={{
                    fontFamily: FONT, fontSize: 11, fontWeight: 400,
                    padding: "5px 12px", borderRadius: 8, border: "none", cursor: "pointer",
                    transition: "all 0.2s",
                    background: active ? (dark ? "rgba(167,139,250,0.2)" : "#7c3aed") : "transparent",
                    color: active ? (dark ? "#c4b5fd" : "#ffffff") : t.textSecond,
                  }}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── KPI Grid ── */}
        <div className="an-stats">
          {kpis.map((m) => <StatCard key={m.label} {...m} dark={dark} />)}
        </div>

        {/* ── Charts Row ── */}
        <div className="an-two">
          <Panel dark={dark}>
            <SectionHeader dark={dark} title="User Growth" sub="Monthly new registrations"
              right={<Badge color="violet" dark={dark}>+18% vs last year</Badge>} />
            <BarChart data={userGrowth} color="violet" dark={dark} />
            {axis}
          </Panel>

          <Panel dark={dark}>
            <SectionHeader dark={dark} title="Monthly Revenue" sub="In ₹ lakhs"
              right={<Badge color="emerald" dark={dark}>+24% YoY</Badge>} />
            <BarChart data={revenueData} color="emerald" prefix="₹" suffix="L" dark={dark} />
            {axis}
          </Panel>
        </div>

        {/* ── Funnel + Top Courses ── */}
        <div className="an-two">
          <Panel dark={dark}>
            <SectionHeader dark={dark} title="Student Journey Funnel" sub="From registration to certification" />
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {funnelData.map(({ label, value, pct, color }) => (
                <div key={label}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 12, fontWeight: 400, color: t.textSecond }}>{label}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: t.textPrimary }}>{(value || 0).toLocaleString()}</span>
                      <span style={{ fontSize: 10, fontWeight: 400, color: t.textMuted }}>{pct}%</span>
                    </div>
                  </div>
                  <ProgressBar pct={pct} color={color} height={6} dark={dark} />
                </div>
              ))}
            </div>
          </Panel>

          <Panel dark={dark}>
            <SectionHeader dark={dark} title="Top Courses by Enrollment" sub="Students enrolled · completion rate" />
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {topCourses.map((course, i) => (
                <div key={course.name} style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "9px 0",
                  borderBottom: i === topCourses.length - 1 ? "none" : t.divider,
                }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: "50%", flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#fff", fontSize: 12, fontWeight: 400,
                    background: "linear-gradient(135deg,rgba(139,92,246,0.7),rgba(99,102,241,0.7))",
                  }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5, gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 400, color: t.textPrimary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {course.name}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, flexShrink: 0 }}>{course.students}</span>
                    </div>
                    <ProgressBar pct={(course.students / maxStudents) * 100} color="rgba(139,92,246,0.7)" height={5} dark={dark} />
                  </div>
                  <span style={{
                    fontSize: 10, fontWeight: 400, padding: "1px 6px", borderRadius: 999, flexShrink: 0,
                    background: "rgba(52,211,153,0.12)", color: dark ? "#6ee7b7" : "#059669",
                  }}>
                    {course.completion}%
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* ── Distribution + Platform Health ── */}
        <div className="an-bottom">
          <Panel dark={dark}>
            <SectionHeader dark={dark} title="User Distribution" />
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {roleRows.map(({ label, value, color }) => (
                <div key={label}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 12, fontWeight: 400, color: t.textSecond }}>{label}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: t.textPrimary }}>
                      {value}{" "}
                      <span style={{ fontSize: 11, fontWeight: 400, color: t.textMuted }}>({Math.round((value / safeTotal) * 100)}%)</span>
                    </span>
                  </div>
                  <ProgressBar pct={(value / safeTotal) * 100} color={color} height={6} dark={dark} />
                </div>
              ))}
            </div>

            <div style={{
              marginTop: 16, paddingTop: 14, borderTop: t.divider,
              display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10,
            }}>
              {statusRows.map(({ label, value, color }) => (
                <div key={label}>
                  <p style={{ fontSize: 18, fontWeight: 500, color, margin: 0, lineHeight: 1.2 }}>{value}</p>
                  <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: "1px 0 0" }}>{label}</p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel dark={dark}>
            <SectionHeader dark={dark} title="Platform Health" sub="Real-time system metrics"
              right={
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 400, color: dark ? "#6ee7b7" : "#059669" }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#34d399", display: "inline-block" }} />
                  All Systems Operational
                </span>
              }
            />

            <div className="an-health">
              {platformHealth.map(({ label, value, status }) => {
                const good = status === "good";
                const dot = good ? "#34d399" : "#fbbf24";
                const val = good ? (dark ? "#6ee7b7" : "#059669") : (dark ? "#fcd34d" : "#b45309");
                return (
                  <div key={label} style={{
                    padding: "10px 12px", borderRadius: 8, minWidth: 0,
                    background: t.innerCardBg, border: t.innerBorder,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: dot, flexShrink: 0 }} />
                      <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {label}
                      </p>
                    </div>
                    <p style={{ fontSize: 13, fontWeight: 500, color: val, margin: 0 }}>{value}</p>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 16, paddingTop: 14, borderTop: t.divider }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 400, color: t.textSecond }}>Bandwidth Usage</span>
                <span style={{ fontSize: 13, fontWeight: 500, color: t.textPrimary }}>68%</span>
              </div>
              <ProgressBar pct={68} color="linear-gradient(90deg,#3b82f6,#8b5cf6)" height={8} dark={dark} />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 5 }}>
                <span style={{ fontSize: 10, fontWeight: 400, color: t.textMuted }}>Current: 6.8 Gbps</span>
                <span style={{ fontSize: 10, fontWeight: 400, color: t.textMuted }}>Capacity: 10 Gbps</span>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
};

export default AnalyticsDashboard;