"use client";

import React, { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import WorkspaceSidebar from "../components/WorkspaceSidebar";
import {
  WorkspaceModalProvider,
  useWorkspaceModal,
} from "../components/modals/ModalProvider";

import Overview from "./workspace/Overview";
import Events from "./workspace/Events";
import InstantMeeting from "./workspace/InstantMeeting";
import Summaries from "./workspace/Summaries";
import MeetingReports from "./workspace/MeetingReports";
import TaskOrbit from "./workspace/TaskOrbit";
import NoteTrackerAsk from "./workspace/notetracker/NoteTrackerAsk";
import NoteTrackerMeetings from "./workspace/notetracker/NoteTrackerMeetings";
import NoteTrackerNotes from "./workspace/notetracker/NoteTrackerNotes";
import NoteTrackerResources from "./workspace/notetracker/NoteTrackerResources";
import NoteTrackerWorkflows from "./workspace/notetracker/NoteTrackerWorkflows";
import NoteTrackerTasks from "./workspace/notetracker/NoteTrackerTasks";
import NoteTrackerActivity from "./workspace/notetracker/NoteTrackerActivity";
import Calendar from "./workspace/Calendar";
import CalendarSync from "./workspace/CalendarSync";
import Email from "./workspace/Email";
import MySchedules from "./workspace/MySchedules";
import SharedWithMe from "./workspace/SharedWithMe";
import Reminders from "./workspace/Reminders";
import Contacts from "./workspace/Contacts";
import Availability from "./workspace/Availability";
import BookingPages from "./workspace/BookingPages";
import Integrations from "./workspace/Integrations";
import WorkspaceSettings from "./workspace/WorkspaceSettings";

// A right-docked drawer (Create Event, Compose Email ...) belongs to the page that
// opened it, so close it whenever the user switches to another page.
function CloseModalOnNavigate({ tab }) {
  const { closeModal } = useWorkspaceModal();
  useEffect(() => {
    closeModal();
  }, [tab, closeModal]);
  return null;
}

// Every page id this shell can render. The active one is kept in the URL
// (?ws=events) so a browser refresh stays on the same sub-page.
const VALID_TABS = [
  "overview", "events", "booking-pages", "instant-meeting", "summaries",
  "meeting-reports", "task-orbit", "nt-ask", "nt-meetings", "nt-notes",
  "nt-resources", "nt-workflows", "nt-tasks", "nt-activity", "calendar",
  "calendar-sync", "email", "my-schedules", "shared-with-me", "reminders",
  "contacts", "availability", "integrations", "workspace-settings",
];
const TAB_PARAM = "ws";
const TAB_STORAGE_KEY = "ws_active_tab";

export default function WorkspaceApp() {
  const [tab, setTab] = useState("overview");
  // false until the saved tab has been read, so the page never flashes "Overview" first
  const [tabReady, setTabReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Desktop: inner Workspace sidebar collapsed to an icon rail (page area takes the freed width)
  const [sbCollapsed, setSbCollapsed] = useState(false);
  // Session handed from Note Tracker > Meetings to Note Tracker > Ask
  const [ntSession, setNtSession] = useState(null);
  // Note handed from Ask / Workflows ("Open in Notes", "Open note") to Note Tracker > Notes
  const [ntNoteId, setNtNoteId] = useState(null);

  // ── Theme detection (same concept as Dashboard.jsx) ──────────────────────
  // The actual Light/Dark theme toggle lives in the host app (App.jsx),
  // which flips `document.documentElement`'s "dark" class / "data-theme"
  // attribute. Exactly like Dashboard.jsx, the Workspace does not own or
  // receive that toggle — it just reads the current theme off <html> on
  // mount, then watches for future changes with a MutationObserver so it
  // re-renders whenever someone clicks the Light Theme / Dark Theme option.
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== "undefined" &&
      (document.documentElement.classList.contains("dark") ||
        document.documentElement.getAttribute("data-theme") === "dark"),
  );
  useEffect(() => {
    const obs = new MutationObserver(() => {
      setIsDark(
        document.documentElement.classList.contains("dark") ||
          document.documentElement.getAttribute("data-theme") === "dark",
      );
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => obs.disconnect();
  }, []);

  // Close the mobile drawer automatically whenever a destination is picked,
  // and lock background scroll while it's open (small/touch screens only —
  // desktop layout never sets this state to true).
  const handleNavigate = (id) => {
    setTab(id);
    setSidebarOpen(false);
    setNtNoteId(null); // a normal menu click never re-opens an old note
  };

  // "Ask about this meeting" (Note Tracker > Meetings) -> open Ask with that session
  const openNtAsk = (session) => {
    setNtSession(session);
    handleNavigate("nt-ask");
  };

  // "Open in Notes" (Ask) / "Open note" (a workflow run) -> Notes, with that note open
  const openNtNote = (noteId) => {
    setNtNoteId(noteId);
    setTab("nt-notes");
    setSidebarOpen(false);
  };

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [sidebarOpen]);

  // ── Restore the sub-page after a browser refresh ───────────────────────
  useEffect(() => {
    try {
      let saved = new URLSearchParams(window.location.search).get(TAB_PARAM);
      if (!saved) {
        const nav = performance.getEntriesByType?.("navigation")?.[0];
        if (nav?.type === "reload") saved = sessionStorage.getItem(TAB_STORAGE_KEY);
      }
      if (saved && VALID_TABS.includes(saved)) setTab(saved);
    } catch (e) {
      /* storage / URL unavailable — fall back to Overview */
    }
    setTabReady(true);
  }, []);

  // Keep the URL (and a session copy) in step with the active sub-page
  useEffect(() => {
    if (!tabReady) return;
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, tab);
    } catch (e) {
      /* ignore */
    }
    try {
      const url = new URL(window.location.href);
      if (tab === "overview") url.searchParams.delete(TAB_PARAM);
      else url.searchParams.set(TAB_PARAM, tab);
      window.history.replaceState(
        window.history.state,
        "",
        url.pathname + url.search + url.hash,
      );
    } catch (e) {
      /* ignore */
    }
  }, [tab, tabReady]);

  // ── Return from Google Calendar OAuth ──────────────────────────────────
  // After the OAuth round-trip the backend 302-redirects the browser back to
  // the app with ?calendarSync=connected (or =error&reason=...). When we see
  // that flag we jump straight to the Calendar Sync page — instead of leaving
  // the user on the default Overview tab — and strip the flag from the URL so
  // a manual refresh stays clean. Harmless when the flag isn't present.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get("calendarSync")) return;
    setTab("calendar-sync");
    params.delete("calendarSync");
    params.delete("reason");
    const qs = params.toString();
    window.history.replaceState(
      {},
      "",
      window.location.pathname + (qs ? `?${qs}` : ""),
    );
  }, []);

  const renderPage = () => {
    switch (tab) {
      case "overview":
        return <Overview onNavigate={handleNavigate} />;
      case "events":
        return <Events />;
      case "booking-pages":
        return <BookingPages />;
      case "instant-meeting":
        return <InstantMeeting />;
      case "summaries":
        return <Summaries />;
            case "meeting-reports":
        return <MeetingReports />;

      case "task-orbit":
        return <TaskOrbit />;

      case "nt-ask":
        return (
          <NoteTrackerAsk
            key={ntSession?.sessionId || "none"}
            initialSession={ntSession}
            onOpenNotes={openNtNote}
          />
        );
      case "nt-meetings":
        return <NoteTrackerMeetings onAskAboutMeeting={openNtAsk} />;
      case "nt-notes":
        return (
          <NoteTrackerNotes
            key={ntNoteId || "none"}
            initialNoteId={ntNoteId}
          />
        );
      case "nt-resources":
        return <NoteTrackerResources />;
      case "nt-workflows":
        return (
          <NoteTrackerWorkflows
            onOpenNote={openNtNote}
            onOpenTasks={() => handleNavigate("nt-tasks")}
          />
        );
      case "nt-tasks":
        return <NoteTrackerTasks />;
      case "nt-activity":
        return <NoteTrackerActivity />;
      case "calendar":
        return <Calendar />;
      case "calendar-sync":
        return <CalendarSync />;
      case "email":
        return <Email />;
      case "my-schedules":
        return <MySchedules />;
      case "shared-with-me":
        return <SharedWithMe />;
      case "reminders":
        return <Reminders />;
      case "contacts":
        return <Contacts />;
      case "availability":
        return <Availability />;
      // case "integrations":
      //   return <Integrations />;
      case "integrations":
        return <Integrations onNavigate={handleNavigate} />;
      case "workspace-settings":
        return <WorkspaceSettings />;
      default:
        return <Overview onNavigate={handleNavigate} />;
    }
  };

  return (
    <WorkspaceModalProvider>
      <CloseModalOnNavigate tab={tab} />
      <div
        className={`workspace-shell${isDark ? " dark" : ""}${sbCollapsed ? " ws-sb-collapsed" : ""}`}
      >
        <button
          type="button"
          className="ws-mobile-toggle"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
          <span>Menu</span>
        </button>
        <WorkspaceSidebar
          active={tab}
          onSelect={handleNavigate}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          collapsed={sbCollapsed}
          onToggleCollapse={() => setSbCollapsed((p) => !p)}
        />
        {sidebarOpen && (
          <div
            className="ws-sidebar-backdrop"
            onMouseDown={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        {tabReady ? renderPage() : null}
      </div>
    </WorkspaceModalProvider>
  );
}
