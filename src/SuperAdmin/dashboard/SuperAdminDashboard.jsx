"use client";

// src/SuperAdmin/dashboard/SuperAdminDashboard.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "@/lib/routerCompat";
import { useTheme } from "../context/ThemeContext";

let useUserManagement;
try {
  useUserManagement = require("../context/UserManagementContext").useUserManagement;
} catch {
  useUserManagement = () => ({});
}

// ============================================================
// COLOR PALETTE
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

// ============================================================
// THEME TOKENS
// ============================================================
const getTokens = (dark) => ({
  pageBg:       "transparent",
  cardBg:       dark ? "rgba(255,255,255,0.03)"           : "#ffffff",
  cardBorder:   dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #eef0f3",
  innerCardBg:  dark ? "rgba(255,255,255,0.03)"           : "#f8fafc",
  innerBorder:  dark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #eef0f3",
  activityLine: dark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #f1f5f9",
  textPrimary:  dark ? "#e5e7eb"  : "#1e293b",
  textSecond:   dark ? "#94a3b8"  : "#64748b",
  textMuted:    dark ? "#64748b"  : "#94a3b8",
  textAxisMth:  dark ? "#475569"  : "#a0aec0",
  cardShadow:   dark ? "0 6px 20px rgba(0,0,0,0.25)" : "0 6px 20px rgba(15,23,42,0.06)",
  heroBg:       dark
    ? "linear-gradient(120deg, rgba(139,92,246,0.14) 0%, rgba(56,189,248,0.08) 100%)"
    : "linear-gradient(120deg, #f5f3ff 0%, #f0f9ff 100%)",
  heroBorder:   dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #ece9fb",
});

const FONT = "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// ============================================================
// STAT CARD
// ============================================================
const StatCard = ({ label, value = 0, sub, icon, color, trend, onClick, dark }) => {
  const th = cardThemes[color] || cardThemes.blue;
  const t  = getTokens(dark);

  const accent = dark ? th.accentDark : th.accent;
  const tint   = dark ? th.tintDark : th.tint;
  const trendStyle = trend >= 0
    ? { bg: tint, color: dark ? th.posDark : th.pos }
    : (dark ? NEG.dark : NEG.light);

  return (
    <button
      onClick={onClick}
      className="sd-stat"
      style={{
        display: "flex", alignItems: "center", gap: 12,
        textAlign: "left", width: "100%", minWidth: 0,
        cursor: "pointer", fontFamily: FONT,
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
      <div style={{
        width: 38, height: 38, borderRadius: 10, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: tint, color: accent,
      }}>
        {icon}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={{
            fontSize: 18, fontWeight: 500, lineHeight: 1.2,
            color: t.textPrimary, letterSpacing: "-0.01em",
          }}>
            {Number(value).toLocaleString()}
          </span>
          {trend !== undefined && (
            <span style={{
              fontSize: 10, fontWeight: 400,
              padding: "1px 6px", borderRadius: 999,
              background: trendStyle.bg, color: trendStyle.color,
            }}>
              {trend >= 0 ? "+" : ""}{trend}%
            </span>
          )}
        </div>

        <div style={{ fontSize: 12, fontWeight: 400, color: t.textSecond, marginTop: 1 }}>
          {label}
        </div>

        {sub && (
          <div style={{
            fontSize: 11, fontWeight: 400, marginTop: 1, color: accent, opacity: 0.85,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {sub}
          </div>
        )}
      </div>
    </button>
  );
};

// ============================================================
// MINI BAR CHART
// ============================================================
const colorMap = {
  blue: "#22d3ee", violet: "#a78bfa", indigo: "#818cf8",
  emerald: "#34d399", amber: "#fbbf24", red: "#f87171",
  pink: "#f472b6", cyan: "#22d3ee",
};

const MiniBarChart = ({ data = [], color = "violet" }) => {
  const max = Math.max(...data, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 56 }}>
      {data.map((v, i) => (
        <div key={i} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%" }}>
          <div style={{
            height: `${(v / max) * 100}%`, minHeight: 2,
            background: `${colorMap[color]}88`,
            borderRadius: "2px 2px 0 0",
            transition: "height 0.7s",
          }} />
        </div>
      ))}
    </div>
  );
};

// ============================================================
// ACTIVITY ITEM
// ============================================================
const ActivityItem = ({ user = "", action, time, status, dark }) => {
  const t = getTokens(dark);
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "9px 0",
      borderBottom: t.activityLine,
    }}>
      <div style={{
        width: 30, height: 30, borderRadius: "50%", flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontSize: 12, fontWeight: 400,
        background: "linear-gradient(135deg,rgba(139,92,246,0.7),rgba(99,102,241,0.7))",
      }}>
        {user[0] || "?"}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, color: t.textPrimary, fontWeight: 400, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user}</p>
        <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{action}</p>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: 0 }}>{time}</p>
        <span style={{
          fontSize: 10, fontWeight: 400, padding: "1px 6px", borderRadius: 999,
          marginTop: 2, display: "inline-block",
          background:
            status === "active"  ? "rgba(52,211,153,0.12)" :
            status === "pending" ? "rgba(251,191,36,0.12)"  :
                                   "rgba(148,163,184,0.12)",
          color:
            status === "active"  ? "#10b981" :
            status === "pending" ? "#d97706"  :
                                   "#94a3b8",
        }}>
          {status}
        </span>
      </div>
    </div>
  );
};

// ============================================================
// PANEL
// ============================================================
const Panel = ({ children, style = {}, dark }) => {
  const t = getTokens(dark);
  return (
    <div className="sd-panel" style={{
      background: t.cardBg,
      border: t.cardBorder,
      borderRadius: 12, padding: 16,
      minWidth: 0,
      ...style,
    }}>
      {children}
    </div>
  );
};

// ============================================================
// GREETING (local device time, updates every minute)
// ============================================================
const getGreeting = (d) => {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
};

// ============================================================
// MAIN DASHBOARD
// ============================================================
const SuperAdminDashboard = () => {
  const navigate  = useNavigate();
  const { dark }  = useTheme();
  const t         = getTokens(dark);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  let ctxData = {};
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    ctxData = useUserManagement() || {};
  } catch {
    ctxData = {};
  }

  const { getStats, trainers = [], pendingApprovals = [] } = ctxData;

  const adminName =
    ctxData?.currentUser?.name ||
    ctxData?.user?.name ||
    ctxData?.profile?.name ||
    "Super Admin";

  const stats = (() => {
    try { return getStats?.() || {}; } catch { return {}; }
  })();

  const {
    totalStudents  = 0,
    totalTrainers  = 0,
    totalAdmins    = 0,
    activeUsers    = 0,
    suspendedUsers = 0,
  } = stats;

  const [userGrowth]  = useState([42, 56, 48, 65, 72, 58, 80, 75, 90, 85, 98, 110]);
  const [revenueData] = useState([28, 35, 30, 45, 42, 55, 50, 62, 58, 70, 65, 82]);

  const recentActivity = [
    { user: "Aarav Sharma", action: "Enrolled in React Masterclass",  time: "2m ago",  status: "active"   },
    { user: "Rajesh Kumar", action: "Applied as Trainer",             time: "8m ago",  status: "pending"  },
    { user: "Priya Singh",  action: "Completed Python Bootcamp",      time: "25m ago", status: "active"   },
    { user: "Admin Kiran",  action: "Updated course categories",      time: "1h ago",  status: "active"   },
    { user: "Mohit Verma",  action: "Account suspended",              time: "2h ago",  status: "inactive" },
    { user: "Sneha Iyer",   action: "Downloaded certificate",         time: "3h ago",  status: "active"   },
  ];

  const pendingTrainers = (() => {
    try { return Array.isArray(trainers) ? trainers.filter(tr => tr?.status === "pending").length : 0; }
    catch { return 0; }
  })();

  const safePendingApprovals = Array.isArray(pendingApprovals) ? pendingApprovals : [];

  const svgProps = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6 };

  const cardData = [
    {
      label: "Total Students", value: totalStudents, color: "blue", trend: 12,
      sub: `${activeUsers} currently active`,
      icon: (
        <svg {...svgProps}>
          <path d="M12 14l9-5-9-5-9 5 9 5z"/>
          <path d="M12 14l6.16-3.422a12 12 0 01.665 6.479A11.952 11.952 0 0012 20.055"/>
        </svg>
      ),
      onClick: () => navigate("/superadmin/students"),
    },
    {
      label: "Total Trainers", value: totalTrainers, color: "violet", trend: 5,
      sub: `${pendingTrainers} pending approval`,
      icon: (
        <svg {...svgProps}>
          <path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/>
          <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/>
        </svg>
      ),
      onClick: () => navigate("/superadmin/trainers"),
    },
    {
      label: "Total Admins", value: totalAdmins, color: "indigo", trend: 0,
      sub: `${totalAdmins} admin accounts`,
      icon: (
        <svg {...svgProps}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      ),
      onClick: () => navigate("/superadmin/admins"),
    },
    {
      label: "Active Users", value: activeUsers, color: "emerald", trend: 8,
      sub: "Online right now",
      icon: (
        <svg {...svgProps}>
          <circle cx={12} cy={12} r={10}/>
          <path d="M12 6v6l4 2"/>
        </svg>
      ),
      onClick: () => navigate("/superadmin/users"),
    },
    {
      label: "Pending Approvals", value: safePendingApprovals.length, color: "amber", trend: -3,
      sub: "Awaiting review",
      icon: (
        <svg {...svgProps}>
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
      ),
      onClick: () => navigate("/superadmin/approvals"),
    },
    {
      label: "Suspended", value: suspendedUsers, color: "red", trend: -2,
      sub: "Blocked accounts",
      icon: (
        <svg {...svgProps}>
          <circle cx={12} cy={12} r={10}/>
          <path d="M4.93 4.93l14.14 14.14"/>
        </svg>
      ),
      onClick: () => navigate("/superadmin/users"),
    },
    {
      label: "Live Classes", value: 4, color: "pink", trend: 25,
      sub: "Sessions happening now",
      icon: (
        <svg {...svgProps}>
          <polygon points="23 7 16 12 23 17 23 7"/>
          <rect x={1} y={5} width={15} height={14} rx={2}/>
        </svg>
      ),
      onClick: () => {},
    },
    {
      label: "Total Courses", value: 87, color: "cyan", trend: 7,
      sub: "Across all categories",
      icon: (
        <svg {...svgProps}>
          <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/>
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
        </svg>
      ),
      onClick: () => {},
    },
  ];

  const months = ["J","F","M","A","M","J","J","A","S","O","N","D"];

  const dateStr = now.toLocaleDateString("en-IN", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
  const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

  return (
    <>
      <style>{`
        .sd-root { font-family: ${FONT}; width: 100%; max-width: 1600px; margin: 0 auto; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; }
        .sd-root *, .sd-root *::before, .sd-root *::after { box-sizing: border-box; }
        .sd-root h1, .sd-root h3, .sd-root p, .sd-root span, .sd-root button { font-weight: 400; }

        .sd-hero { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 16px 20px; border-radius: 14px; }
        .sd-hero-title { font-size: clamp(18px, 2.4vw, 26px); font-weight: 400; margin: 0; letter-spacing: -0.01em; line-height: 1.25; word-break: break-word; }
        .sd-hero-sub { font-size: clamp(11px, 1.3vw, 13px); margin: 4px 0 0; }
        .sd-hero-time { font-size: clamp(16px, 2vw, 22px); font-weight: 400; text-align: right; line-height: 1.2; }

        /* Stats: auto-fit keeps cards tidy from phones to ultra-wide screens */
        .sd-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .sd-charts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .sd-bottom { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 12px; }

        /* Laptop / small desktop */
        @media (max-width: 1280px) { .sd-stats { gap: 10px; } }
        /* iPad landscape, tablets, iPad mini */
        @media (max-width: 1024px) {
          .sd-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .sd-bottom { grid-template-columns: minmax(0, 1fr); }
        }
        @media (max-width: 768px) {
          .sd-charts { grid-template-columns: minmax(0, 1fr); }
          .sd-hero { padding: 14px 16px; }
        }
        /* Phones: iPhone, Pixel, small Android */
        @media (max-width: 520px) {
          .sd-root { gap: 12px; }
          .sd-stats { grid-template-columns: minmax(0, 1fr); gap: 8px; }
          .sd-hero-time { text-align: left; }
          .sd-panel { padding: 12px !important; }
        }
        /* Very small phones (iPhone SE, Galaxy Fold) */
        @media (max-width: 360px) {
          .sd-stat { padding: 10px 12px !important; }
        }
        /* Large / retina / ultra-wide screens */
        @media (min-width: 1920px) {
          .sd-root { max-width: 1800px; gap: 20px; }
          .sd-stats, .sd-charts, .sd-bottom { gap: 16px; }
        }
        @media (hover: none) { .sd-stat:hover { transform: none !important; box-shadow: none !important; } }
      `}</style>

      <div className="sd-root">

        {/* ── Hero greeting ── */}
        <div className="sd-hero" style={{ background: t.heroBg, border: t.heroBorder }}>
          <div style={{ minWidth: 0 }}>
            <h1 className="sd-hero-title" style={{ color: t.textPrimary }}>
              {getGreeting(now)}, {adminName}
            </h1>
            <p className="sd-hero-sub" style={{ color: t.textSecond }}>
              {dateStr} · Platform overview
            </p>
          </div>
          <div className="sd-hero-time" style={{ color: t.textSecond }}>
            {timeStr}
          </div>
        </div>

        {/* ── Stats Grid ── */}
        <div className="sd-stats">
          {cardData.map((c, i) => (
            <StatCard key={i} {...c} dark={dark} />
          ))}
        </div>

        {/* ── Charts Row ── */}
        <div className="sd-charts">
          <Panel dark={dark}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ fontSize: 13, fontWeight: 400, color: t.textPrimary, margin: 0 }}>User Growth</h3>
                <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: "2px 0 0" }}>Monthly registrations</p>
              </div>
              <span style={{
                fontSize: 11, fontWeight: 400, padding: "2px 8px", borderRadius: 999,
                background: "rgba(167,139,250,0.12)", color: dark ? "#c4b5fd" : "#7c3aed",
              }}>
                +18% this month
              </span>
            </div>
            <MiniBarChart data={userGrowth} color="violet" />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              {months.map((m, i) => (
                <span key={i} style={{ fontSize: 10, fontWeight: 400, color: t.textAxisMth, flex: 1, textAlign: "center" }}>{m}</span>
              ))}
            </div>
          </Panel>

          <Panel dark={dark}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
              <div>
                <h3 style={{ fontSize: 13, fontWeight: 400, color: t.textPrimary, margin: 0 }}>Revenue</h3>
                <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: "2px 0 0" }}>Monthly earnings (₹ thousands)</p>
              </div>
              <span style={{
                fontSize: 11, fontWeight: 400, padding: "2px 8px", borderRadius: 999,
                background: "rgba(52,211,153,0.12)", color: dark ? "#6ee7b7" : "#059669",
              }}>
                +24% YoY
              </span>
            </div>
            <MiniBarChart data={revenueData} color="emerald" />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              {months.map((m, i) => (
                <span key={i} style={{ fontSize: 10, fontWeight: 400, color: t.textAxisMth, flex: 1, textAlign: "center" }}>{m}</span>
              ))}
            </div>
          </Panel>
        </div>

        {/* ── Bottom Row ── */}
        <div className="sd-bottom">

          <Panel dark={dark}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
              <h3 style={{ fontSize: 13, fontWeight: 400, color: t.textPrimary, margin: 0 }}>Recent Activity</h3>
              <button style={{ fontSize: 11, fontWeight: 400, color: dark ? "#c4b5fd" : "#7c3aed", background: "none", border: "none", cursor: "pointer", fontFamily: FONT }}>
                View all
              </button>
            </div>
            {recentActivity.map((item, i) => (
              <ActivityItem key={i} {...item} dark={dark} />
            ))}
          </Panel>

          <Panel dark={dark}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <h3 style={{ fontSize: 13, fontWeight: 400, color: t.textPrimary, margin: 0 }}>Pending Approvals</h3>
              <span style={{
                fontSize: 11, fontWeight: 400, padding: "1px 8px", borderRadius: 999,
                background: "rgba(251,191,36,0.15)", color: dark ? "#fcd34d" : "#b45309",
              }}>
                {safePendingApprovals.length}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {safePendingApprovals.slice(0, 5).map((u, i) => (
                <div key={u?.id ?? i} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: 10, borderRadius: 8,
                  background: t.innerCardBg,
                  border: t.innerBorder,
                }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: "50%", flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#fff", fontSize: 12, fontWeight: 400,
                    background: "linear-gradient(135deg,rgba(245,158,11,0.7),rgba(234,88,12,0.7))",
                  }}>
                    {u?.name?.[0] || "?"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: 13, color: t.textPrimary, fontWeight: 400,
                      margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {u?.name || "Unknown"}
                    </p>
                    <p style={{ fontSize: 11, fontWeight: 400, color: t.textMuted, margin: 0, textTransform: "capitalize" }}>
                      {u?.role || ""}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("/superadmin/approvals")}
                    style={{ fontSize: 11, fontWeight: 400, color: dark ? "#c4b5fd" : "#7c3aed", background: "none", border: "none", cursor: "pointer", flexShrink: 0, fontFamily: FONT }}
                  >
                    Review →
                  </button>
                </div>
              ))}

              {safePendingApprovals.length === 0 && (
                <div style={{ textAlign: "center", padding: "24px 0", color: t.textMuted, fontSize: 13, fontWeight: 400 }}>
                  No pending approvals
                </div>
              )}

              {safePendingApprovals.length > 5 && (
                <button
                  onClick={() => navigate("/superadmin/approvals")}
                  style={{
                    width: "100%", textAlign: "center", fontSize: 11, fontWeight: 400,
                    color: dark ? "#c4b5fd" : "#7c3aed", background: "none", border: "none",
                    cursor: "pointer", padding: "6px 0", fontFamily: FONT,
                  }}
                >
                  View {safePendingApprovals.length - 5} more →
                </button>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
};

export default SuperAdminDashboard;