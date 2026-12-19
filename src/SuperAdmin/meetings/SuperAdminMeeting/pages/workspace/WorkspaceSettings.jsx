"use client";

import React, { useMemo, useState } from "react";
import PageHead from "../../components/PageHead";
import { useToast } from "../../components/Toast";

const TABS = ["General", "Notifications", "Privacy", "Security"];

const NOTIF_TOGGLES = [
  { key: "email", label: "Email notifications", desc: "Receive updates about your events by email." },
  { key: "push", label: "Push notifications", desc: "Get real-time alerts on this device." },
  { key: "reminders", label: "Reminder alerts", desc: "Get notified before your events start." },
];
const PRIVACY_TOGGLES = [
  { key: "showAvailability", label: "Show my availability to others", desc: "Let mentors and students see your free/busy status." },
  { key: "allowRequests", label: "Allow contact requests", desc: "Let other users on the platform request to connect." },
];

const NAME_MAX = 50;
const STORE_KEY = "ws-settings-v1";
const DEFAULTS = {
  workspaceName: "ILM ORA Super Admin Workspace",
  timezone: "(GMT+05:30) Asia/Kolkata",
  language: "English",
  dateFormat: "MM/DD/YYYY",
  timeFormat: "12 Hour",
  defaultView: "Overview",
  email: true,
  push: true,
  reminders: true,
  showAvailability: true,
  allowRequests: true,
};

function loadSettings() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch (e) {
    /* storage unavailable - fall back to defaults */
  }
  return { ...DEFAULTS };
}

export default function WorkspaceSettings() {
  const [tab, setTab] = useState("General");
  const [initial] = useState(loadSettings);
  const [baseline, setBaseline] = useState(initial);
  const [settings, setSettings] = useState(initial);
  const [twoFactorOn, setTwoFactorOn] = useState(false);
  const showToast = useToast();

  const set = (key, value) => setSettings((s) => ({ ...s, [key]: value }));
  const nameTrim = settings.workspaceName.trim();
  const nameError = !nameTrim ? "Workspace name is required." : "";
  const dirty = useMemo(
    () => JSON.stringify({ ...settings, workspaceName: nameTrim }) !== JSON.stringify(baseline),
    [settings, baseline, nameTrim],
  );

  const handleToggle2FA = () => {
    setTwoFactorOn((v) => !v);
    showToast(twoFactorOn ? "Two-factor authentication disabled" : "Two-factor authentication enabled");
  };

  const handleSave = () => {
    if (nameError) {
      setTab("General");
      showToast(nameError, "error");
      return;
    }
    if (!dirty) return;
    const next = { ...settings, workspaceName: nameTrim };
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch (e) {
      showToast("Could not save settings on this browser.", "error");
      return;
    }
    setSettings(next);
    setBaseline(next);
    showToast("Workspace settings saved");
  };

  return (
    <div className="ws-content">
      <PageHead
        title="Workspace Settings"
        subtitle="Manage your workspace preferences and settings."
        actions={
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={!dirty || !!nameError}
            title={!dirty ? "Make a change to enable" : undefined}
          >
            Save Changes
          </button>
        }
      />

      <div className="settings-tabs">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? "is-active" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === "General" && (
        <section className="section-card">
          <div className="form-grid">
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="ws-name">Workspace Name <span className="wm-required">*</span></label>
              <input
                id="ws-name"
                value={settings.workspaceName}
                maxLength={NAME_MAX}
                aria-invalid={!!nameError}
                onChange={(e) => set("workspaceName", e.target.value)}
              />
              {nameError && <p className="wm-field-error" role="alert">{nameError}</p>}
              <p className="wm-hint wm-hint-row">
                <span />
                <span className={`wm-counter${settings.workspaceName.length >= NAME_MAX ? " is-max" : ""}`}>
                  {settings.workspaceName.length}/{NAME_MAX}
                </span>
              </p>
            </div>
            <div className="form-field">
              <label>Timezone</label>
              <select value={settings.timezone} onChange={(e) => set("timezone", e.target.value)}>
                <option>(GMT+05:30) Asia/Kolkata</option>
                <option>(GMT+00:00) UTC</option>
                <option>(GMT-05:00) America/New_York</option>
                <option>(GMT+01:00) Europe/London</option>
              </select>
            </div>
            <div className="form-field">
              <label>Language</label>
              <select value={settings.language} onChange={(e) => set("language", e.target.value)}>
                <option>English</option>
                <option>Hindi</option>
                <option>Urdu</option>
              </select>
            </div>
            <div className="form-field">
              <label>Date Format</label>
              <select value={settings.dateFormat} onChange={(e) => set("dateFormat", e.target.value)}>
                <option>MM/DD/YYYY</option>
                <option>DD/MM/YYYY</option>
                <option>YYYY-MM-DD</option>
              </select>
            </div>
            <div className="form-field">
              <label>Time Format</label>
              <select value={settings.timeFormat} onChange={(e) => set("timeFormat", e.target.value)}>
                <option>12 Hour</option>
                <option>24 Hour</option>
              </select>
            </div>
            <div className="form-field">
              <label>Default View</label>
              <select value={settings.defaultView} onChange={(e) => set("defaultView", e.target.value)}>
                <option>Overview</option>
                <option>Events</option>
                <option>Calendar</option>
              </select>
            </div>
          </div>
        </section>
      )}

      {tab === "Notifications" && (
        <section className="section-card">
          {NOTIF_TOGGLES.map((t) => (
            <div className="settings-toggle-row" key={t.key}>
              <div>
                <b>{t.label}</b>
                <span>{t.desc}</span>
              </div>
              <label className="toggle-switch">
                <input type="checkbox" checked={!!settings[t.key]} onChange={() => set(t.key, !settings[t.key])} />
                <span className="toggle-slider" />
              </label>
            </div>
          ))}
        </section>
      )}

      {tab === "Privacy" && (
        <section className="section-card">
          {PRIVACY_TOGGLES.map((t) => (
            <div className="settings-toggle-row" key={t.key}>
              <div>
                <b>{t.label}</b>
                <span>{t.desc}</span>
              </div>
              <label className="toggle-switch">
                <input type="checkbox" checked={!!settings[t.key]} onChange={() => set(t.key, !settings[t.key])} />
                <span className="toggle-slider" />
              </label>
            </div>
          ))}
        </section>
      )}

      {tab === "Security" && (
        <section className="section-card">
          <div className="settings-toggle-row">
            <div>
              <b>Two-factor authentication</b>
              <span>
                Add an extra layer of security to your account.{" "}
                {twoFactorOn && <span className="connected-tag" style={{ marginLeft: 4 }}><span className="dot" /> Enabled</span>}
              </span>
            </div>
            <button className="btn-ghost btn-sm" onClick={handleToggle2FA}>
              {twoFactorOn ? "Disable" : "Enable"}
            </button>
          </div>
          <div className="settings-toggle-row">
            <div>
              <b>Active sessions</b>
              <span>Manage devices currently signed in to your workspace.</span>
            </div>
            <button className="btn-ghost btn-sm" onClick={() => showToast("Showing active sessions")}>
              Review
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
