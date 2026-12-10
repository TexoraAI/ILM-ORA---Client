"use client";

// src/SuperAdmin/audit-monitoring/AuditSection.jsx
import React, { useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { AM_CSS, amVars, getTokens } from "./amTheme";

import AuditOverviewPage from "./AuditOverviewPage";
import AuditLogsPage from "./AuditLogsPage";
import ServiceHealthPage from "./ServiceHealthPage";
import AlertsPage from "./AlertsPage";
import GrafanaMetricsPage from "./GrafanaMetricsPage";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "logs", label: "Audit Logs" },
  { id: "health", label: "Service Health" },
  { id: "alerts", label: "Alerts", badge: 2 },
  { id: "metrics", label: "Metrics" },
];

function timeAgo(seconds) {
  if (seconds < 60) return "just now";
  const m = Math.floor(seconds / 60);
  return `${m} min ago`;
}

// Rendered inside SuperAdminLayout's <main> when "Audit & Monitoring" is active.
export default function AuditSection() {
  const { dark } = useTheme();
  const t = getTokens(dark);

  const [activeTab, setActiveTab] = useState("overview");
  const [logFilter, setLogFilter] = useState(null); // filter handed over from an alert
  const [updatedAt, setUpdatedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [spinning, setSpinning] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // remounts the page so it "reloads"

  // Keep the "Last updated" label ticking
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  const refresh = () => {
    if (spinning) return;
    setSpinning(true);
    setTimeout(() => {
      setUpdatedAt(Date.now());
      setNow(Date.now());
      setRefreshKey((k) => k + 1);
      setSpinning(false);
    }, 600);
  };

  const openLogsWithFilter = (filter) => {
    setLogFilter(filter);
    setActiveTab("logs");
  };

  const selectTab = (id) => {
    if (id !== "logs") setLogFilter(null); // only keep a filter for the jump from Alerts
    setActiveTab(id);
  };

  const renderPage = () => {
    switch (activeTab) {
      case "logs":
        return (
          <AuditLogsPage
            key={`logs-${refreshKey}-${JSON.stringify(logFilter)}`}
            embedded
            initialFilter={logFilter || undefined}
          />
        );
      case "health":
        return <ServiceHealthPage key={`health-${refreshKey}`} embedded />;
      case "alerts":
        return (
          <AlertsPage
            key={`alerts-${refreshKey}`}
            embedded
            onViewLogs={openLogsWithFilter}
          />
        );
      case "metrics":
        return <GrafanaMetricsPage key={`metrics-${refreshKey}`} embedded />;
      default:
        return <AuditOverviewPage key={`overview-${refreshKey}`} embedded />;
    }
  };

  return (
    <>
      <style>{AM_CSS}</style>

      <div
        className={`am-root ${dark ? "am-dark" : "am-light"}`}
        style={{ ...amVars(dark), "--am-shadow": t.cardShadow }}
      >
        {/* ── Hero (same as Analytics / SuperAdmin dashboards) ── */}
        <div
          className="am-hero"
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 12, flexWrap: "wrap", padding: "16px 20px", borderRadius: 14,
            background: t.heroBg, border: t.heroBorder,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h1
              style={{
                fontSize: "clamp(18px, 2.4vw, 26px)", fontWeight: 400, margin: 0,
                letterSpacing: "-0.01em", lineHeight: 1.25, color: t.textPrimary,
              }}
            >
              Audit &amp; Monitoring
            </h1>
            <p style={{ fontSize: "clamp(11px, 1.3vw, 13px)", margin: "4px 0 0", color: t.textSecond }}>
              Audit trail, service health and alerts across the platform
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, color: t.textSecond }}>
            <span style={{ fontSize: 11 }}>
              Last updated: {timeAgo(Math.floor((now - updatedAt) / 1000))}
            </span>
            <button
              onClick={refresh}
              aria-label="Refresh data"
              style={{
                display: "flex", alignItems: "center", justifyContent: "center",
                width: 30, height: 30, borderRadius: 8, cursor: "pointer",
                background: t.innerCardBg, border: t.innerBorder, color: t.textSecond,
              }}
            >
              <RefreshCw size={14} className={spinning ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* ── Tabs (same pill switcher as the 7d/30d/90d/1y control) ── */}
        <nav className="am-tabs" aria-label="Audit & Monitoring sections">
          {TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                onClick={() => selectTab(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`am-tab ${isActive ? "is-active" : ""}`}
              >
                {tab.label}
                {tab.badge && (
                  <span
                    style={{
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      minWidth: 16, height: 16, padding: "0 5px", borderRadius: 999,
                      fontSize: 10, fontWeight: 400, color: "#fff", background: "#ef4444",
                    }}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {renderPage()}
      </div>
    </>
  );
}
