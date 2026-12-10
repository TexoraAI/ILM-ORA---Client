"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutGrid,
  CalendarDays,
  Video,
  Calendar as CalendarIcon,
  RefreshCw,
  Mail,
  Clock,
  Share2,
  Link2,
  Bell,
  Contact,
  CalendarCheck2,
  Plug,
  Settings as SettingsIcon,
  X,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  FileText,
  ClipboardList,
  MessageCircle,
  StickyNote,
  Paperclip,
  GitBranch,
  CheckSquare,
  Activity,
  Orbit,
  Home,
  BookOpen,
  Users,
  SlidersHorizontal,
} from "lucide-react";

// true on desktop-width screens (where the collapsed icon rail exists)
function useIsDesktop() {
  const q = "(min-width: 861px)";
  const [match, setMatch] = useState(
    () => typeof window !== "undefined" && window.matchMedia(q).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return match;
}

export const WORKSPACE_TABS = [
  {
    group: "Main",
    groupIcon: Home,
    items: [
      { id: "overview", label: "Overview", icon: LayoutGrid },
      { id: "events", label: "Events", icon: CalendarDays },
      { id: "booking-pages", label: "Booking Pages", icon: Link2, badge: "New" },
      { id: "instant-meeting", label: "Instant Meeting", icon: Video },
      { id: "calendar", label: "Calendar", icon: CalendarIcon },
      { id: "calendar-sync", label: "Calendar Sync", icon: RefreshCw },
      { id: "summaries", label: "Summaries", icon: FileText },
      { id: "meeting-reports", label: "Meeting Reports", icon: ClipboardList, badge: "New" },
      { id: "task-orbit", label: "Task Orbit", icon: Orbit, badge: "New" },
      { id: "email", label: "Email", icon: Mail },
    ],
  },
  {
    group: "Note Tracker",
    groupIcon: BookOpen,
    items: [
      { id: "nt-ask", label: "Ask", icon: MessageCircle },
      { id: "nt-meetings", label: "Meetings", icon: Video },
      { id: "nt-notes", label: "Notes", icon: StickyNote },
      { id: "nt-resources", label: "Resources", icon: Paperclip },
      { id: "nt-workflows", label: "Workflows", icon: GitBranch },
      { id: "nt-tasks", label: "Tasks", icon: CheckSquare },
      { id: "nt-activity", label: "Activity", icon: Activity },
    ],
  },
  {
    group: "Manage",
    groupIcon: Users,
    items: [
      { id: "my-schedules", label: "My Schedules", icon: Clock },
      { id: "shared-with-me", label: "Shared with Me", icon: Share2 },
      { id: "reminders", label: "Reminders", icon: Bell },
      { id: "contacts", label: "Contacts", icon: Contact },
    ],
  },
  {
    group: "Configuration",
    groupIcon: SlidersHorizontal,
    items: [
      { id: "availability", label: "Availability", icon: CalendarCheck2 },
      { id: "integrations", label: "Integrations", icon: Plug },
      { id: "workspace-settings", label: "Workspace Settings", icon: SettingsIcon },
    ],
  },
];

// Accordion groups: styles live here so no other file needs to change.
const ACCORDION_CSS = `
.ws-sidebar{gap:4px}
.ws-sidebar .ws-sidebar-head{flex-shrink:0;padding-bottom:12px;margin-bottom:6px}
.ws-sidebar .ws-sidebar-head-label{display:flex;align-items:center;font-size:17px;font-weight:700;gap:10px;color:var(--text)}
.ws-sidebar .ws-head-icon{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:8px;background:var(--tone-purple-soft)}
.ws-sidebar .ws-group{flex-shrink:0;gap:2px}

/* group header: big, readable, sentence case — like "Access Management ⌄" */
.ws-sidebar .ws-group-label.ws-group-toggle{
  display:flex;align-items:center;gap:12px;width:100%;
  min-height:42px;padding:10px 12px;border:0;border-radius:10px;
  background:transparent;cursor:pointer;text-align:left;font-family:inherit;
  font-size:14.5px;font-weight:600;letter-spacing:0;text-transform:none;
  color:var(--text)
}
.ws-sidebar .ws-group-toggle-icon{flex-shrink:0;width:18px;height:18px}
.ws-sidebar .ws-group-toggle-text{flex:1 1 auto;white-space:nowrap}
.ws-sidebar .ws-group-toggle:hover{background:var(--tone-purple-soft)}
.ws-sidebar .ws-group.is-open > .ws-group-toggle{color:var(--tone-purple-solid)}
.ws-sidebar .ws-group-toggle:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}
.ws-group-chevron{flex-shrink:0;opacity:.7;transition:transform .2s ease}
.ws-group.is-open .ws-group-chevron{transform:rotate(180deg)}

/* items sit slightly indented under their header */
.ws-group-inner{display:flex;flex-direction:column;gap:2px;padding:2px 0 8px 10px}

/* nav buttons */
.ws-sidebar .ws-item{min-height:40px;padding:9px 12px;gap:12px;font-size:14px;border-radius:10px}
.ws-sidebar .ws-item svg{width:18px;height:18px}
.ws-sidebar .ws-item-label{flex:1 1 auto;white-space:nowrap}
.ws-sidebar .ws-item.is-active{background:var(--tone-purple-soft);color:var(--tone-purple-solid);font-weight:600}

@media (min-width:861px){
  .ws-sidebar.is-collapsed .ws-group-toggle{display:none}
  .ws-sidebar.is-collapsed .ws-group-inner{align-items:center;padding:0}
  .ws-sidebar.is-collapsed .ws-item{min-height:38px;padding:0}
}
@media (prefers-reduced-motion:reduce){.ws-group-chevron{transition:none}}
`;

const groupOf = (id) =>
  WORKSPACE_TABS.find((g) => g.items.some((i) => i.id === id))?.group ?? null;

export default function WorkspaceSidebar({
  active,
  onSelect,
  isOpen = false,
  onClose,
  collapsed: collapsedProp,
  onToggleCollapse,
}) {
  const [localCollapsed, setLocalCollapsed] = useState(false);
  const collapsed = collapsedProp ?? localCollapsed;
  const toggle = onToggleCollapse || (() => setLocalCollapsed((p) => !p));
  const ToggleIcon = collapsed ? ChevronsRight : ChevronsLeft;
  const isDesktop = useIsDesktop();
  const railMode = collapsed && isDesktop;

  // Only one group open at a time; active tab's group opens automatically.
  const [openGroup, setOpenGroup] = useState(() => groupOf(active));
  useEffect(() => {
    setOpenGroup(groupOf(active));
  }, [active]);

  return (
    <aside
      className={`ws-sidebar ${isOpen ? "is-open" : ""} ${collapsed ? "is-collapsed" : ""}`}
    >
      <style>{ACCORDION_CSS}</style>
      <div className="ws-sidebar-head">
        <span className="ws-sidebar-head-label">
          <span className="ws-head-icon">
            <LayoutGrid size={16} color="var(--brand)" />
          </span>
          Workspace
        </span>
        <button
          type="button"
          className="ws-sidebar-collapse"
          onClick={toggle}
          aria-label={collapsed ? "Expand navigation menu" : "Collapse navigation menu"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand" : "Collapse"}
        >
          <ToggleIcon size={16} />
        </button>
        <button
          type="button"
          className="ws-sidebar-close"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          <X size={16} />
        </button>
      </div>

      {WORKSPACE_TABS.map((group, gi) => {
        const isGroupOpen = openGroup === group.group;
        const showItems = isGroupOpen || railMode;
        const bodyId = `ws-group-body-${gi}`;
        const GroupIcon = group.groupIcon;
        return (
          <div className={`ws-group ${isGroupOpen ? "is-open" : ""}`} key={group.group}>
            <button
              type="button"
              className="ws-group-label ws-group-toggle"
              onClick={() => setOpenGroup(isGroupOpen ? null : group.group)}
              aria-expanded={isGroupOpen}
              aria-controls={bodyId}
            >
              {GroupIcon && <GroupIcon className="ws-group-toggle-icon" />}
              <span className="ws-group-toggle-text">{group.group}</span>
              <ChevronDown size={16} className="ws-group-chevron" />
            </button>
            {showItems && (
              <div className="ws-group-inner" id={bodyId}>
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`ws-item ${active === item.id ? "is-active" : ""} ${item.badge ? "has-badge" : ""}`}
                    onClick={() => onSelect(item.id)}
                    title={collapsed ? item.label : undefined}
                    aria-label={item.label}
                  >
                    <item.icon size={15} />
                    <span className="ws-item-label">{item.label}</span>
                    {item.badge && (
                      <span
                        className="ws-item-badge"
                        style={{
                          marginLeft: "auto",
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: "var(--brand, #7c3aed)",
                          color: "#fff",
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </aside>
  );
}