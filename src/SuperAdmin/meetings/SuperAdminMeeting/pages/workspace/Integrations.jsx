"use client";

import React, { useEffect, useState } from "react";
import { CalendarDays, MailCheck, Bot } from "lucide-react";
import PageHead from "../../components/PageHead";
import ToracxNotetakerPanel from "../../../../../Admin/AdminMeeting/components/ToracxNotetakerPanel";
import { getSyncStatus } from "../../../../../services/calendarSyncService";
import { canManageToracx } from "../../../../../services/toracxService";

export default function Integrations({ onNavigate }) {
  const [googleConnected, setGoogleConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("list"); // "list" | "toracx"
  const [isOrgAdmin, setIsOrgAdmin] = useState(false);

  const loadStatus = () => {
    setLoading(true);
    getSyncStatus()
      .then((res) => setGoogleConnected(!!res.data?.connected))
      .catch((err) => {
        console.error("Failed to load calendar sync status:", err);
        setGoogleConnected(false);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStatus();
    setIsOrgAdmin(canManageToracx());
  }, []);

  if (view === "toracx" && isOrgAdmin) {
    return <ToracxNotetakerPanel onBack={() => setView("list")} />;
  }

  const items = [
    {
      id: "google-calendar",
      name: "Google Calendar",
      desc: "Sync events and reminders",
      icon: CalendarDays,
      connected: googleConnected,
    },
    {
      id: "outlook-calendar",
      name: "Outlook Calendar",
      desc: "Sync with Outlook",
      icon: MailCheck,
      connected: false, // not implemented yet
    },
  ];

  return (
    <div className="ws-content">
      <PageHead
        title="Integrations"
        subtitle="Connect your favorite tools and services."
      />

      <div className="integrations-grid">
        {items.map((i) => {
          const Icon = i.icon;
          return (
            <div className="integration-card" key={i.id}>
              <div className="integration-top">
                <div className="integration-icon">
                  <Icon size={19} />
                </div>
                <div>
                  <b>{i.name}</b>
                  {loading ? (
                    <span className="muted">Checking...</span>
                  ) : i.connected ? (
                    <span className="connected-tag">
                      <span className="dot" /> Connected
                    </span>
                  ) : (
                    <span className="muted">Not connected</span>
                  )}
                </div>
              </div>
              <p className="muted" style={{ margin: 0 }}>
                {i.desc}
              </p>
              <button
                className={
                  i.connected ? "btn-ghost btn-sm" : "btn-primary btn-sm"
                }
                onClick={() => onNavigate?.("calendar-sync")}
              >
                {i.connected ? "Manage" : "Connect"}
              </button>
            </div>
          );
        })}

        {isOrgAdmin && (
          <div className="integration-card" key="toracx">
            <div className="integration-top">
              <div className="integration-icon">
                <Bot size={19} />
              </div>
              <div>
                <b>ToRA CX Notetaker</b>
                <span className="muted">AI transcripts and notes</span>
              </div>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              Create an API key for the ToRA CX notetaker
            </p>
            <button className="btn-primary btn-sm" onClick={() => setView("toracx")}>
              Manage
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
