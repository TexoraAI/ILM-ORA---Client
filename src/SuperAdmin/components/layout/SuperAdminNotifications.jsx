"use client";

import React, { useState } from "react";

/**
 * SuperAdmin-only Notifications UI (presentation layer only).
 *
 * Two designs live in this file:
 *   "A" → lavender hero + stat cards + one list panel   (matches SuperAdmin Dashboard / Roadmap look)
 *   "B" → compact header + dense feed + sticky overview side panel
 *
 * Pick one:  change SUPERADMIN_UI below, OR preview quickly with  ?ui=A  /  ?ui=B  in the URL.
 *
 * Light / dark: pure CSS — follows html[data-theme="dark"] or html.dark (what your app sets).
 * No API / state logic here: everything comes in through props from NotificationsPage.
 */
const SUPERADMIN_UI = "A";

const pickVariant = () => {
  if (typeof window !== "undefined") {
    const v = new URLSearchParams(window.location.search).get("ui");
    if (v === "A" || v === "B") return v;
  }
  return SUPERADMIN_UI;
};

// ── helpers ──────────────────────────────────────────────────
const Svg = ({ children, size = 16, sw = 2 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const P = {
  bell: <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
  bellOff: <><path d="M13.73 21a2 2 0 0 1-3.46 0" /><path d="M18.63 13A17.89 17.89 0 0 1 18 8" /><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" /><path d="M18 8a6 6 0 0 0-9.33-5" /><path d="m1 1 22 22" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></>,
  checkCircle: <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m22 4-10 10-3-3" /></>,
  check: <path d="M20 6 9 17l-5-5" />,
  trash: <><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><path d="m1 1 22 22" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  video: <><polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" /></>,
  file: <><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M13 2v7h7" /></>,
  content: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>,
  quiz: <><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></>,
  course: <><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>,
  assignment: <><rect x="9" y="2" width="6" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01" /></>,
  batch: <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></>,
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  live: <><circle cx="12" cy="12" r="2" /><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" /></>,
  user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
  upload: <><path d="m16 16-4-4-4 4" /><path d="M12 12v9" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></>,
};

// [label, gradient, icon]
const TYPE_META = {
  NEW_VIDEO: ["Video", "#6366f1,#818cf8", "video"],
  NEW_FILE: ["File", "#10b981,#34d399", "file"],
  NEW_ASSESSMENT: ["Assessment", "#f59e0b,#fbbf24", "file"],
  NEW_CONTENT: ["Content", "#0ea5e9,#38bdf8", "content"],
  NEW_QUIZ: ["Quiz", "#8b5cf6,#a78bfa", "quiz"],
  NEW_COURSE: ["Course", "#ec4899,#f472b6", "course"],
  NEW_ASSIGNMENT: ["Assignment", "#f97316,#fb923c", "assignment"],
  ATTENDANCE: ["Attendance", "#14b8a6,#2dd4bf", "check"],
  BATCH_UPDATE: ["Batch", "#f43f5e,#fb7185", "batch"],
  CHAT_MESSAGE: ["Message", "#ec4899,#f472b6", "message"],
  LIVE_SESSION: ["Live", "#7c3aed,#8b5cf6", "live"],
  STUDENT_JOINED: ["Student", "#0ea5e9,#38bdf8", "user"],
  DOUBT_RAISED: ["Doubt", "#f59e0b,#fbbf24", "quiz"],
  ASSIGNMENT_SUBMIT: ["Submission", "#10b981,#34d399", "upload"],
  SESSION_REMINDER: ["Reminder", "#6366f1,#818cf8", "clock"],
  BATCH_ASSIGNED: ["Batch", "#f43f5e,#fb7185", "batch"],
  DEFAULT: ["Alert", "#64748b,#94a3b8", "bell"],
};

const getMeta = (type) => {
  if (!type) return TYPE_META.DEFAULT;
  const key = type
    .replace(/^NEW_MESSAGE$/i, "CHAT_MESSAGE")
    .replace(/^ATTENDANCE_MARKED$/i, "ATTENDANCE")
    .replace(/^NEW_COURSE_AVAILABLE$/i, "NEW_COURSE")
    .replace(/^NEW_QUIZ_AVAILABLE$/i, "NEW_QUIZ")
    .replace(/^NEW_ASSIGNMENT_POSTED$/i, "NEW_ASSIGNMENT")
    .toUpperCase();
  return TYPE_META[key] ?? TYPE_META.DEFAULT;
};

const formatTime = (createdAt) => {
  if (!createdAt) return "";
  const diff = Math.max(0, Math.floor((Date.now() - new Date(createdAt)) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

const groupByDay = (list) => {
  const groups = {};
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  list.forEach((n) => {
    const d = n.createdAt ? new Date(n.createdAt) : new Date();
    let label;
    if (d.toDateString() === today.toDateString()) label = "Today";
    else if (d.toDateString() === yesterday.toDateString()) label = "Yesterday";
    else label = d.toLocaleDateString("en-IN", { weekday: "long", month: "short", day: "numeric" });
    (groups[label] = groups[label] || []).push(n);
  });
  return groups;
};

// ── Item row (shared by both designs) ────────────────────────
const Item = ({ item, onRead }) => {
  const [label, grad, icon] = getMeta(item.type);
  const [g1, g2] = grad.split(",");
  const unread = !item.read;
  return (
    <div
      className={`san-item${unread ? " unread" : ""}`}
      onClick={() => unread && onRead(item.id)}
      role={unread ? "button" : undefined}
      tabIndex={unread ? 0 : undefined}
      onKeyDown={(e) => {
        if (unread && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onRead(item.id);
        }
      }}
    >
      <div className="san-ico" style={{ background: `linear-gradient(135deg, ${g1}, ${g2})` }}>
        <Svg size={18}>{P[icon]}</Svg>
      </div>
      <div className="san-body">
        <div className="san-row">
          <span className="san-t">{item.title}</span>
          <span className="san-time">
            {unread && <span className="san-dot" aria-label="Unread" />}
            {formatTime(item.createdAt)}
          </span>
        </div>
        {item.message && <p className="san-m">{item.message}</p>}
        <div className="san-meta">
          <span className="san-chip">{label}</span>
          {unread && (
            <button
              type="button"
              className="san-mark"
              onClick={(e) => {
                e.stopPropagation();
                onRead(item.id);
              }}
            >
              <Svg size={12} sw={2.6}>{P.check}</Svg> Mark read
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Skeletons = () => (
  <>
    {[1, 2, 3].map((i) => (
      <div className="san-skel" key={i}>
        <span className="san-skel-ico" />
        <span className="san-skel-lines">
          <i style={{ width: "42%" }} />
          <i style={{ width: "78%" }} />
        </span>
      </div>
    ))}
  </>
);

// ── Main ─────────────────────────────────────────────────────
const SuperAdminNotifications = ({
  notifications = [],
  loading = false,
  filter,
  setFilter,
  hidden,
  setHidden,
  onRead,
  onMarkAll,
  onClearAll,
  toastMsg,
}) => {
  const [variant] = useState(pickVariant);
  const [confirm, setConfirm] = useState(false);
  const B = variant === "B";

  const total = notifications.length;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const readCount = total - unreadCount;
  const filtered = filter === "unread" ? notifications.filter((n) => !n.read) : notifications;
  const grouped = groupByDay(filtered);

  const pct = total ? Math.round((readCount / total) * 100) : 0;
  const C = 2 * Math.PI * 42;

  const typeCounts = {};
  notifications.forEach((n) => {
    const l = getMeta(n.type)[0];
    typeCounts[l] = (typeCounts[l] || 0) + 1;
  });
  const topTypes = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // ── shared pieces ──
  const actions = (
    <div className="san-actions">
      {unreadCount > 0 && (
        <button type="button" className="san-btn primary" onClick={onMarkAll}>
          <Svg size={15}>{P.check}</Svg> Mark all read
        </button>
      )}
      {total > 0 && (
        <button type="button" className="san-btn danger" onClick={() => setConfirm(true)}>
          <Svg size={15}>{P.trash}</Svg> Clear all
        </button>
      )}
      <button type="button" className="san-btn" onClick={() => setHidden((h) => !h)} aria-pressed={hidden}>
        <Svg size={15}>{hidden ? P.eye : P.eyeOff}</Svg> {hidden ? "Show" : "Hide"}
      </button>
    </div>
  );

  const tabs = (
    <div className="san-tabs" role="tablist" aria-label="Filter notifications">
      {[
        ["all", "All", total],
        ["unread", "Unread", unreadCount],
      ].map(([key, label, n]) => (
        <button key={key} type="button" role="tab" aria-selected={filter === key} className={`san-tab${filter === key ? " on" : ""}`} onClick={() => setFilter(key)}>
          {label}
          <span className="cnt">{n}</span>
        </button>
      ))}
    </div>
  );

  const emptyTitle = total === 0 ? "Inbox is clear!" : filter === "unread" ? "All caught up!" : "No notifications yet";
  const emptyText =
    total === 0
      ? "New onboarding requests, audit alerts and platform activity will appear here in real time."
      : "You've read everything. Great job!";

  const body = loading ? (
    <Skeletons />
  ) : filtered.length === 0 ? (
    <div className="san-empty">
      <span className="san-empty-ico">
        <Svg size={30} sw={1.6}>{filter === "unread" && total > 0 ? P.checkCircle : P.bellOff}</Svg>
      </span>
      <h3>{emptyTitle}</h3>
      <p>{emptyText}</p>
    </div>
  ) : (
    Object.entries(grouped).map(([day, items]) => (
      <section key={day} className="san-group">
        <div className="san-day">
          <span>{day}</span>
          <i />
          <span className="san-day-n">
            {items.length} alert{items.length !== 1 ? "s" : ""}
          </span>
        </div>
        {items.map((it) => (
          <Item key={it.id} item={it} onRead={onRead} />
        ))}
      </section>
    ))
  );

  const hiddenBox = (
    <div className="san-empty">
      <span className="san-empty-ico">
        <Svg size={30} sw={1.6}>{P.eyeOff}</Svg>
      </span>
      <h3>Notifications hidden</h3>
      <p>Press “Show” to view them again.</p>
    </div>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className={`san-scope ${B ? "san-b" : "san-a"}`}>
        {!B ? (
          /* ════════ DESIGN A ════════ */
          <>
            <section className="san-hero">
              <div>
                <span className="san-eyebrow">
                  <Svg size={13}>{P.bell}</Svg> Super Admin · Notifications
                </span>
                <h1 className="san-title">Notifications</h1>
                <p className="san-lede">Onboarding requests, audit alerts &amp; platform activity</p>
              </div>
              {actions}
            </section>

            <div className="san-stats">
              {[
                ["Total", total, "All alerts received", P.bell, "purple"],
                ["Unread", unreadCount, unreadCount ? "Needs your attention" : "Nothing pending", P.mail, "blue"],
                ["Read", readCount, "Already handled", P.checkCircle, "green"],
              ].map(([label, value, hint, icon, tone]) => (
                <div className="san-stat" key={label}>
                  <span className={`san-tile t-${tone}`}>
                    <Svg size={20}>{icon}</Svg>
                  </span>
                  <div>
                    <div className="san-num">{loading ? "…" : value}</div>
                    <div className="san-lbl">{label}</div>
                    <div className={`san-hint t-${tone}-txt`}>{hint}</div>
                  </div>
                </div>
              ))}
            </div>

            <section className="san-panel">
              <div className="san-toolbar">{tabs}</div>
              {hidden ? hiddenBox : body}
            </section>
          </>
        ) : (
          /* ════════ DESIGN B ════════ */
          <>
            <header className="san-bhead">
              <div>
                <span className="san-eyebrow plain">
                  <Svg size={13}>{P.bell}</Svg> Super Admin
                </span>
                <h1 className="san-title">Notifications</h1>
                <p className="san-lede">Onboarding requests, audit alerts &amp; platform activity</p>
              </div>
              {actions}
            </header>

            <div className="san-grid">
              <main className="san-main">
                <div className="san-toolbar">{tabs}</div>
                <div className="san-feed">{hidden ? hiddenBox : body}</div>
              </main>

              <aside className="san-aside">
                <div className="san-card">
                  <h4>Overview</h4>
                  <div className="san-ring-wrap">
                    <svg viewBox="0 0 100 100" className="san-ring" aria-hidden="true">
                      <circle cx="50" cy="50" r="42" className="san-ring-bg" />
                      <circle cx="50" cy="50" r="42" className="san-ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 50 50)" />
                    </svg>
                    <div className="san-ring-txt">
                      <b>{loading ? "…" : `${pct}%`}</b>
                      <span>read</span>
                    </div>
                  </div>
                  <ul className="san-kv">
                    <li><span>Total</span><b>{loading ? "…" : total}</b></li>
                    <li><span><i className="dot unread" />Unread</span><b>{loading ? "…" : unreadCount}</b></li>
                    <li><span><i className="dot read" />Read</span><b>{loading ? "…" : readCount}</b></li>
                  </ul>
                </div>

                {topTypes.length > 0 && (
                  <div className="san-card">
                    <h4>By type</h4>
                    <ul className="san-types">
                      {topTypes.map(([label, n]) => (
                        <li key={label}>
                          <div className="san-types-top"><span>{label}</span><b>{n}</b></div>
                          <div className="san-bar"><i style={{ width: `${(n / total) * 100}%` }} /></div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </>
        )}
      </div>

      {confirm && (
        <div className="san-overlay" role="dialog" aria-modal="true" aria-labelledby="san-confirm-t" onClick={() => setConfirm(false)}>
          <div className="san-dialog" onClick={(e) => e.stopPropagation()}>
            <span className="san-dialog-ico">
              <Svg size={26} sw={1.8}>{P.trash}</Svg>
            </span>
            <h3 id="san-confirm-t">Clear all notifications?</h3>
            <p>This removes every notification from your inbox. This action cannot be undone.</p>
            <div className="san-dialog-btns">
              <button type="button" className="san-btn" onClick={() => setConfirm(false)}>Cancel</button>
              <button
                type="button"
                className="san-btn solid-danger"
                onClick={() => {
                  setConfirm(false);
                  onClearAll();
                }}
              >
                Yes, clear all
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="san-toast san-scope" role="status" aria-live="polite">
          <Svg size={14} sw={2.6}>{P.check}</Svg> {toastMsg}
        </div>
      )}
    </>
  );
};

export default SuperAdminNotifications;

// ── Styles (scoped under .san-scope; dark via html[data-theme="dark"] / html.dark) ──
const CSS = `
.san-scope{
  --san-ink:#1f2430;--san-ink2:#3b4150;--san-muted:#6b7280;
  --san-line:#e7e8ee;--san-line2:#f0f1f5;--san-card:#fff;--san-paper:#f8f9fc;--san-paper2:#f3f4f8;
  --san-accent:#7c3aed;--san-accent-ink:#6d28d9;--san-accent-soft:#f3effe;--san-glow:rgba(124,58,237,.16);
  --san-unread:#faf7ff;--san-unread-line:rgba(124,58,237,.32);
  --san-green:#16a34a;--san-green-soft:#e8f8ee;--san-blue:#0ea5e9;--san-blue-soft:#e7f6fd;
  --san-red:#dc2626;--san-red-soft:#fdeded;
  --san-shadow:0 1px 2px rgba(17,24,39,.04);--san-shadow-lg:0 24px 60px -20px rgba(17,24,39,.35);
  --san-hero:linear-gradient(120deg,#f3f0ff 0%,#eef1ff 60%,#f4f6ff 100%);--san-hero-line:#e6e4fb;
  color:var(--san-ink);width:100%;max-width:1400px;margin:0 auto;padding:0 clamp(6px,1.6vw,20px) 24px;
  box-sizing:border-box;font-family:inherit;
}
html[data-theme="dark"] .san-scope,html.dark .san-scope,html[data-theme="dark"] .san-toast,html.dark .san-toast,
html[data-theme="dark"] .san-overlay,html.dark .san-overlay{
  --san-ink:#ececf1;--san-ink2:#c5c7d2;--san-muted:#9a9dad;
  --san-line:#2a2c38;--san-line2:#23242e;--san-card:#15161e;--san-paper:#1b1c25;--san-paper2:#22232e;
  --san-accent:#8b5cf6;--san-accent-ink:#c4b5fd;--san-accent-soft:rgba(139,92,246,.16);--san-glow:rgba(139,92,246,.3);
  --san-unread:rgba(139,92,246,.09);--san-unread-line:rgba(139,92,246,.4);
  --san-green:#4ade80;--san-green-soft:rgba(74,222,128,.13);--san-blue:#38bdf8;--san-blue-soft:rgba(56,189,248,.13);
  --san-red:#f87171;--san-red-soft:rgba(248,113,113,.13);
  --san-shadow:0 1px 2px rgba(0,0,0,.4);--san-shadow-lg:0 24px 60px -16px rgba(0,0,0,.75);
  --san-hero:linear-gradient(120deg,#1e1a36 0%,#171b31 60%,#161a2b 100%);--san-hero-line:#2f2a4d;
  color-scheme:dark;
}
.san-scope *,.san-scope *::before,.san-scope *::after{box-sizing:border-box}
.san-scope h1,.san-scope h3,.san-scope h4,.san-scope p{margin:0}
.san-scope :focus-visible{outline:2px solid var(--san-accent);outline-offset:2px}

/* hero / header */
.san-hero{background:var(--san-hero);border:1px solid var(--san-hero-line);border-radius:16px;padding:24px 26px;
  display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:16px}
.san-eyebrow{display:inline-flex;align-items:center;gap:6px;font-size:.7rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;
  color:var(--san-accent-ink);background:rgba(124,58,237,.1);padding:4px 11px;border-radius:999px}
.san-eyebrow.plain{background:var(--san-accent-soft)}
.san-title{font-size:clamp(1.45rem,2.4vw,1.85rem);font-weight:700;letter-spacing:-.02em;margin:10px 0 4px!important;color:var(--san-ink)}
.san-lede{color:var(--san-muted);font-size:.9rem;line-height:1.5}

/* buttons */
.san-actions{display:flex;gap:8px;flex-wrap:wrap}
.san-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--san-line);background:var(--san-card);color:var(--san-ink);
  font:inherit;font-size:.82rem;font-weight:600;padding:9px 14px;min-height:38px;border-radius:10px;cursor:pointer;transition:border-color .15s,color .15s,background .15s,filter .15s;white-space:nowrap}
@media (hover:hover){
  .san-btn:hover{border-color:var(--san-accent);color:var(--san-accent-ink)}
  .san-btn.primary:hover{color:#fff;filter:brightness(1.08)}
  .san-btn.danger:hover{border-color:var(--san-red);color:var(--san-red)}
  .san-btn.solid-danger:hover{color:#fff;filter:brightness(1.08)}
}
.san-btn.primary{background:var(--san-accent);border-color:var(--san-accent);color:#fff;box-shadow:0 6px 16px -8px var(--san-accent)}
.san-btn.solid-danger{background:#e11d48;border-color:#e11d48;color:#fff}

/* stats (A) */
.san-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:16px}
.san-stat{background:var(--san-card);border:1px solid var(--san-line);border-radius:14px;padding:16px;display:flex;align-items:center;gap:14px;box-shadow:var(--san-shadow);min-width:0}
.san-tile{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;flex-shrink:0}
.t-purple{background:var(--san-accent-soft);color:var(--san-accent)}
.t-blue{background:var(--san-blue-soft);color:var(--san-blue)}
.t-green{background:var(--san-green-soft);color:var(--san-green)}
.san-num{font-size:1.5rem;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums}
.san-lbl{font-size:.84rem;color:var(--san-ink2);margin-top:2px}
.san-hint{font-size:.74rem;font-weight:500;margin-top:2px}
.t-purple-txt{color:var(--san-accent)}.t-blue-txt{color:var(--san-blue)}.t-green-txt{color:var(--san-green)}

/* panel + tabs */
.san-panel{background:var(--san-card);border:1px solid var(--san-line);border-radius:16px;padding:18px;box-shadow:var(--san-shadow)}
.san-toolbar{margin-bottom:6px}
.san-tabs{display:inline-flex;gap:2px;background:var(--san-paper2);padding:4px;border-radius:12px}
.san-tab{border:0;background:transparent;font:inherit;font-size:.82rem;font-weight:600;color:var(--san-muted);padding:7px 14px;border-radius:9px;cursor:pointer;display:inline-flex;align-items:center;gap:7px}
.san-tab.on{background:var(--san-card);color:var(--san-ink);box-shadow:0 1px 3px rgba(0,0,0,.14)}
.san-tab .cnt{font-size:.7rem;background:var(--san-accent-soft);color:var(--san-accent-ink);padding:1px 8px;border-radius:99px;font-variant-numeric:tabular-nums}

/* day groups + items */
.san-day{display:flex;align-items:center;gap:10px;margin:16px 0 8px;font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--san-muted)}
.san-day i{flex:1;height:1px;background:var(--san-line2)}
.san-day-n{text-transform:none;letter-spacing:0;font-weight:500}
.san-item{display:flex;gap:12px;align-items:flex-start;padding:13px 14px;border:1px solid var(--san-line);border-radius:14px;background:var(--san-card);margin-bottom:8px;position:relative;
  transition:border-color .15s,background .15s,transform .15s}
.san-item.unread{background:var(--san-unread);border-color:var(--san-unread-line);cursor:pointer}
@media (hover:hover){.san-item:hover{border-color:var(--san-accent)}}
.san-ico{width:40px;height:40px;border-radius:11px;display:grid;place-items:center;flex-shrink:0;color:#fff}
.san-body{flex:1;min-width:0}
.san-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.san-t{font-size:.9rem;font-weight:500;color:var(--san-ink2);overflow-wrap:anywhere;line-height:1.35}
.san-item.unread .san-t{font-weight:700;color:var(--san-ink)}
.san-time{font-size:.74rem;color:var(--san-muted);white-space:nowrap;display:inline-flex;align-items:center;gap:6px;flex-shrink:0;padding-top:2px}
.san-dot{width:8px;height:8px;border-radius:50%;background:var(--san-accent);box-shadow:0 0 0 3px var(--san-glow);flex-shrink:0}
.san-m{font-size:.84rem;color:var(--san-muted);line-height:1.5;margin-top:3px!important;overflow-wrap:anywhere}
.san-item.unread .san-m{color:var(--san-ink2)}
.san-meta{display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap}
.san-chip{font-size:.68rem;font-weight:600;padding:2px 9px;border-radius:99px;background:var(--san-paper2);color:var(--san-muted)}
.san-mark{display:inline-flex;align-items:center;gap:4px;border:0;background:none;padding:2px 0;font:inherit;font-size:.76rem;font-weight:600;color:var(--san-accent-ink);cursor:pointer}
@media (hover:hover){.san-mark:hover{text-decoration:underline}}

/* skeleton + empty */
.san-skel{display:flex;gap:12px;padding:14px;border:1px solid var(--san-line);border-radius:14px;margin-bottom:8px;animation:san-pulse 1.4s ease-in-out infinite}
.san-skel-ico{width:40px;height:40px;border-radius:11px;background:var(--san-paper2);flex-shrink:0}
.san-skel-lines{flex:1;display:flex;flex-direction:column;gap:9px;padding-top:4px}
.san-skel-lines i{height:11px;border-radius:6px;background:var(--san-paper2);display:block}
@keyframes san-pulse{0%,100%{opacity:1}50%{opacity:.5}}
.san-empty{text-align:center;padding:44px 18px;border:1.5px dashed var(--san-line);border-radius:14px;margin-top:10px}
.san-empty-ico{display:inline-grid;place-items:center;width:58px;height:58px;border-radius:16px;background:var(--san-accent-soft);color:var(--san-accent);margin-bottom:12px}
.san-empty h3{font-size:1rem;font-weight:700;margin-bottom:4px!important}
.san-empty p{font-size:.86rem;color:var(--san-muted);max-width:42ch;margin:0 auto!important;line-height:1.5}

/* ═══ DESIGN B ═══ */
.san-bhead{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:6px 0 18px;margin-bottom:18px;border-bottom:1px solid var(--san-line)}
.san-grid{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:18px;align-items:start}
.san-main{min-width:0}
.san-feed{background:var(--san-card);border:1px solid var(--san-line);border-radius:16px;overflow:hidden;box-shadow:var(--san-shadow)}
.san-b .san-day{margin:0;padding:9px 16px;background:var(--san-paper);border-bottom:1px solid var(--san-line2);position:sticky;top:0;z-index:1}
.san-b .san-day i{display:none}
.san-b .san-day span:first-child{flex:1}
.san-b .san-item{border:0;border-bottom:1px solid var(--san-line2);border-radius:0;margin:0;padding:14px 16px;background:transparent;box-shadow:inset 3px 0 0 transparent}
.san-b .san-item.unread{background:var(--san-unread);box-shadow:inset 3px 0 0 var(--san-accent)}
.san-b .san-ico{width:36px;height:36px;border-radius:10px}
@media (hover:hover){.san-b .san-item:hover{background:var(--san-paper)}.san-b .san-item.unread:hover{background:var(--san-unread);filter:brightness(.98)}}
.san-b .san-empty{border:0;margin:0;padding:56px 18px}
.san-aside{position:sticky;top:12px;display:flex;flex-direction:column;gap:14px;min-width:0}
.san-card{background:var(--san-card);border:1px solid var(--san-line);border-radius:16px;padding:18px;box-shadow:var(--san-shadow)}
.san-card h4{font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--san-muted);margin-bottom:14px!important}
.san-ring-wrap{position:relative;width:132px;height:132px;margin:0 auto 14px}
.san-ring{width:100%;height:100%;display:block}
.san-ring-bg{fill:none;stroke:var(--san-paper2);stroke-width:9}
.san-ring-fg{fill:none;stroke:var(--san-accent);stroke-width:9;stroke-linecap:round;transition:stroke-dashoffset .5s ease}
.san-ring-txt{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.san-ring-txt b{font-size:1.5rem;font-weight:700;font-variant-numeric:tabular-nums}
.san-ring-txt span{font-size:.74rem;color:var(--san-muted)}
.san-kv,.san-types{list-style:none;margin:0;padding:0}
.san-kv li{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-top:1px solid var(--san-line2);font-size:.86rem;color:var(--san-ink2)}
.san-kv li span{display:inline-flex;align-items:center;gap:8px}
.san-kv b{font-variant-numeric:tabular-nums;color:var(--san-ink)}
.san-kv .dot{width:8px;height:8px;border-radius:50%;display:inline-block}
.san-kv .dot.unread{background:var(--san-accent)}.san-kv .dot.read{background:var(--san-green)}
.san-types li+li{margin-top:12px}
.san-types-top{display:flex;justify-content:space-between;font-size:.84rem;color:var(--san-ink2);margin-bottom:6px}
.san-types-top b{color:var(--san-ink);font-variant-numeric:tabular-nums}
.san-bar{height:6px;background:var(--san-paper2);border-radius:6px;overflow:hidden}
.san-bar i{display:block;height:100%;background:var(--san-accent);border-radius:6px}

/* dialog + toast */
.san-overlay{position:fixed;inset:0;z-index:9998;background:rgba(15,23,42,.5);backdrop-filter:blur(4px);display:grid;place-items:center;padding:16px}
.san-dialog{background:var(--san-card);color:var(--san-ink);border:1px solid var(--san-line);border-radius:16px;padding:24px 22px;max-width:340px;width:100%;text-align:center;box-shadow:var(--san-shadow-lg);font-family:inherit}
.san-dialog-ico{display:inline-grid;place-items:center;width:52px;height:52px;border-radius:14px;background:var(--san-red-soft);color:var(--san-red);margin-bottom:12px}
.san-dialog h3{font-size:1.05rem;font-weight:700;margin:0 0 6px}
.san-dialog p{font-size:.86rem;color:var(--san-muted);line-height:1.5;margin:0 0 18px}
.san-dialog-btns{display:flex;gap:8px}.san-dialog-btns .san-btn{flex:1}
.san-toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 32px);
  width:auto!important;margin:0!important;padding:10px 16px!important;background:var(--san-card);color:var(--san-ink);border:1px solid var(--san-line);border-radius:12px;
  font-size:.84rem;font-weight:600;box-shadow:var(--san-shadow-lg);animation:san-toast .28s ease both}
.san-toast svg{color:var(--san-green);flex-shrink:0}
@keyframes san-toast{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}

/* responsive */
@media (max-width:1024px){
  .san-grid{grid-template-columns:1fr}
  .san-aside{position:static;order:-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
}
@media (max-width:640px){
  .san-hero{padding:18px 16px;border-radius:14px}
  .san-actions{width:100%}.san-actions .san-btn{flex:1 1 auto}
  .san-stats{gap:8px}
  .san-stat{flex-direction:column;align-items:flex-start;gap:8px;padding:12px}
  .san-tile{width:36px;height:36px}.san-num{font-size:1.2rem}
  .san-hint{display:none}
  .san-panel{padding:12px;border-radius:14px}
  .san-item{padding:11px 10px;gap:10px}
  .san-ico{width:36px;height:36px}
  .san-tabs{width:100%}.san-tab{flex:1;justify-content:center}
  .san-b .san-item{padding:12px}
  .san-b .san-day{padding:8px 12px}
}
@media (prefers-reduced-motion:reduce){.san-scope *,.san-toast,.san-skel{animation:none!important;transition:none!important}}
`;
