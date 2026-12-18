"use client";

// Staff layout chrome: main sidebar (drawer under 900px), top bar with page search, bell and user menu,
// and a sub sidebar for the active module (same layout as the Super admin panel).
import { useCrmFlags } from "./data/crmFlags";
import { hasServiceAlerts } from "./menu";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Menu as MenuIcon,
  Search,
  X,
} from "lucide-react";
import { useLocation, useNavigate } from "@/lib/routerCompat";
import auth from "@/auth";
import apiClient from "@/services/apiClient";
import { useStaff, formatRoleCode, getDisplayName } from "./StaffContext";
import { STAFF_MOCK } from "./data/mockFlag";
import { staffMenu, getVisibleModules, getItemLabel, getMenuItem, isItemActive } from "./menu";
import ViewAsSelect from "./ViewAsSelect";
import { useUnread } from "./sales/useUnread";
import styles from "./staff.module.css";

const UNREAD_PATH = "/auth/sales/alerts/unread-count"; // no "/api" prefix
const POLL_MS = 60 * 1000;
const VISIBLE_MIN_GAP_MS = 30 * 1000;
const COLLAPSE_KEY = "staff_sidebar_collapsed";

function readFlag(key) {
  try {
    return localStorage.getItem(key) === "1";
  } catch (_) {
    return false;
  }
}
function writeFlag(key, value) {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch (_) {
    // storage can be blocked; the choice then lasts for this visit only
  }
}

function Brand({ compact }) {
  return (
    <span className={styles.brandWrap}>
      <span className={styles.brand}>
        <span className={styles.brandIlm}>ILM</span> <span className={styles.brandOra}>ORA</span>
      </span>
      {compact ? null : <span className={styles.brandSub}>Staff panel</span>}
    </span>
  );
}

// "Search pages..." box in the top bar. Ctrl/Cmd + K focuses it. Only pages the user may see are listed.
function PageSearch({ entries, onGo }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);
  const boxRef = useRef(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 8);
    return entries
      .filter((e) => `${e.label} ${e.module} ${e.description || ""}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [entries, query]);

  useEffect(() => {
    setIndex(0);
  }, [query]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") {
        e.preventDefault();
        if (inputRef.current) inputRef.current.focus();
        setOpen(true);
      }
    };
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  const go = (entry) => {
    if (!entry) return;
    setOpen(false);
    setQuery("");
    if (inputRef.current) inputRef.current.blur();
    onGo(entry.href);
  };

  const onInputKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setIndex((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[index]);
    } else if (e.key === "Escape") {
      setOpen(false);
      if (inputRef.current) inputRef.current.blur();
    }
  };

  return (
    <div className={styles.search} ref={boxRef}>
      <Search size={18} aria-hidden="true" className={styles.searchIcon} />
      <input
        ref={inputRef}
        type="search"
        className={styles.searchInput}
        placeholder="Search pages... (e.g. Leads)"
        aria-label="Search pages"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls="staff-search-list"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onInputKey}
      />
      <kbd className={styles.searchKey} aria-hidden="true">
        Ctrl + K
      </kbd>
      {open ? (
        <ul id="staff-search-list" className={styles.searchList} role="listbox">
          {results.length === 0 ? (
            <li className={styles.searchEmpty}>No pages found</li>
          ) : (
            results.map((r, i) => {
              const Icon = r.icon;
              return (
                <li key={r.key} role="option" aria-selected={i === index}>
                  <button
                    type="button"
                    className={`${styles.searchItem} ${i === index ? styles.searchItemOn : ""}`}
                    onMouseEnter={() => setIndex(i)}
                    onClick={() => go(r)}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span className={styles.searchLabel}>{r.label}</span>
                    <span className={styles.searchModule}>{r.module}</span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}

function FullPageMessage({ title, text, children }) {
  return (
    <div className={styles.fullPage}>
      <div className={styles.fullPageCard} role="alert">
        <h1 className={styles.fullPageTitle}>{title}</h1>
        {text ? <p className={styles.muted}>{text}</p> : null}
        <div className={styles.fullPageActions}>{children}</div>
      </div>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className={styles.shell} aria-busy="true">
      <aside className={styles.sidebar}>
        <div className={styles.skelBlock}>
          <div className={styles.skelLine} style={{ width: "50%" }} />
          <div className={styles.skelLine} style={{ width: "85%" }} />
          <div className={styles.skelLine} style={{ width: "75%" }} />
          <div className={styles.skelLine} style={{ width: "80%" }} />
        </div>
      </aside>
      <div className={styles.main}>
        <div className={styles.topbar}>
          <div className={styles.skelLine} style={{ width: 160, margin: 0 }} />
        </div>
        <div className={styles.content}>
          <div className={styles.skelLine} style={{ width: "35%" }} />
          <div className={styles.skelLine} style={{ width: "60%" }} />
          <div className={styles.skelLine} style={{ width: "50%" }} />
        </div>
      </div>
    </div>
  );
}

export default function StaffShell({ children }) {
  const staff = useStaff();
  const flags = useCrmFlags();
  const { me, loading, error, errorMessage, refresh, can, isSuperAdmin, roleCodes } = staff;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const unreadMessages = useUnread();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unread, setUnread] = useState(null); // null until the first good answer
  const [bellOff, setBellOff] = useState(false);
  const [collapsed, setCollapsed] = useState(false); // main sidebar: icons only
  const [openGroups, setOpenGroups] = useState({}); // module key -> folded open (accordion in main sidebar)
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef(null);

  // Remembered sidebar choices (read after mount so the server and browser first paint match).
  useEffect(() => {
    setCollapsed(readFlag(COLLAPSE_KEY));
  }, []);

  // User menu: closes on outside click, Escape and page change.
  useEffect(() => {
    setUserOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!userOpen) return undefined;
    const onDown = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setUserOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [userOpen]);


  // Folding sidebar: the module that holds the current page opens by itself.
  // Clicking a module header only folds / unfolds it; it never changes the page.
  const [autoOpenedFor, setAutoOpenedFor] = useState(null);
  const toggleGroup = (key) => {
    if (collapsed) {
      setCollapsed(false);
      writeFlag(COLLAPSE_KEY, false);
      setOpenGroups((prev) => ({ ...prev, [key]: true }));
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Bell only after the real /staff/me answer. The alerts endpoints need tasks:view, or (while product routing
  // is on) trainer_applications:view for the reviewer. With routing off the reviewer's call answers 403 and the
  // bell switches itself off below (bellOff).
  const canSeeBell = !loading && !!me && !error && (can("tasks:view") || can("trainer_applications:view") || (hasServiceAlerts(flags) && can("issues:view")));

  // Close the drawer when the page changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Escape closes the drawer.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // Poll the unread count every 60s while the tab is visible.
  // Any error: hide the bell, stop polling, say nothing.
  useEffect(() => {
    if (!canSeeBell) {
      setUnread(null);
      setBellOff(false);
      return undefined;
    }
    setBellOff(false);

    let stopped = false;
    let inFlight = false;
    let lastAt = 0;
    let timer = null;
    let onVisible = null;

    const stop = () => {
      stopped = true;
      if (timer) clearInterval(timer);
      if (onVisible) document.removeEventListener("visibilitychange", onVisible);
    };

    const load = async () => {
      if (stopped || inFlight) return;
      inFlight = true;
      lastAt = Date.now();
      try {
        const res = await apiClient.get(UNREAD_PATH);
        if (stopped) return;
        const n = Number(res?.data?.count);
        setUnread(Number.isFinite(n) && n >= 0 ? n : 0);
      } catch (_) {
        if (!stopped) {
          setUnread(null);
          setBellOff(true);
        }
        stop();
      } finally {
        inFlight = false;
      }
    };

    timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);

    onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastAt >= VISIBLE_MIN_GAP_MS) {
        load();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    load();
    return stop;
  }, [canSeeBell]);

  const handleLogout = () => {
    auth.logout();
    navigate("/login", { replace: true });
  };

  if (error === "not_staff") {
    return (
      <FullPageMessage
        title="This account is not a staff account"
        text="Please sign out and sign in with your staff account."
      >
        <button type="button" className={styles.btnPrimary} onClick={handleLogout}>
          Logout
        </button>
      </FullPageMessage>
    );
  }

  if (error === "failed") {
    return (
      <FullPageMessage
        title="We could not load your staff profile"
        text={errorMessage || "Something went wrong, please try again"}
      >
        <button type="button" className={styles.btnPrimary} onClick={() => refresh()}>
          Retry
        </button>
        <button type="button" className={styles.btnGhost} onClick={handleLogout}>
          Logout
        </button>
      </FullPageMessage>
    );
  }

  if (!me) return <ShellSkeleton />;

  const modules = getVisibleModules({ ...staff, flags });

  // Active page: the best matching menu item (longest href). Its module is the active module.
  let activeItem = null;
  for (const group of staffMenu) {
    for (const item of group.items) {
      if (
        isItemActive(item, pathname) &&
        (!activeItem || item.href.length > activeItem.href.length)
      ) {
        activeItem = item;
      }
    }
  }
  let activeModule =
    (activeItem && modules.find((m) => m.sections.some((sec) => sec.items.some((i) => i.key === activeItem.key)))) ||
    null;
  if (!activeModule && !STAFF_MOCK) {
    // Live mode: two items can share one address (real and "Soon" Emails, the two dashboards), so look among the listed items.
    let bestLen = -1;
    modules.forEach((m) =>
      m.sections.forEach((sec) =>
        sec.items.forEach((i) => {
          const href = String(i.href).split("?")[0];
          if (isItemActive({ ...i, href }, pathname) && href.length > bestLen) {
            bestLen = href.length;
            activeModule = m;
          }
        }),
      ),
    );
  }
  const activeKey = activeModule ? activeModule.key : null;
  if (activeKey && autoOpenedFor !== `${activeKey}|${pathname}`) {
    // Page changed: make sure its module is unfolded (other folds stay as the user left them).
    setAutoOpenedFor(`${activeKey}|${pathname}`);
    if (!openGroups[activeKey]) setOpenGroups((prev) => ({ ...prev, [activeKey]: true }));
  }

  const searchEntries = modules.flatMap((m) =>
    m.sections.flatMap((sec) =>
      sec.items
        .filter((item) => item.ready)
        .map((item) => ({
          key: item.key,
          href: item.href,
          icon: item.icon,
          label: getItemLabel(item, staff),
          description: item.description,
          module: m.label,
        })),
    ),
  );

  const alertsItem = getMenuItem("alerts");
  const unreadText =
    unread > 0 ? `${unread} unread alert${unread === 1 ? "" : "s"}` : "No unread alerts";
  const bellInner = (
    <>
      <Bell size={20} aria-hidden="true" />
      {unread > 0 ? (
        <span className={styles.bellBadge}>{unread > 99 ? "99+" : unread}</span>
      ) : null}
    </>
  );
  let bell = null;
  if (canSeeBell && !bellOff && unread !== null) {
    bell =
      alertsItem && alertsItem.ready ? (
        <Link href={alertsItem.href} className={styles.bell} aria-label={unreadText} title={unreadText}>
          {bellInner}
        </Link>
      ) : (
        <span className={styles.bell} role="img" aria-label={unreadText} title={unreadText}>
          {bellInner}
        </span>
      );
  }

  const name = getDisplayName(me);
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  const roleText = isSuperAdmin
    ? "Super admin"
    : roleCodes.map((code) => formatRoleCode(code)).join(", ");

  return (
    <div className={styles.shell}>
      {drawerOpen ? (
        <div className={styles.overlay} onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      ) : null}

      <aside
        id="staff-sidebar"
        className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ""} ${drawerOpen ? styles.sidebarOpen : ""}`}
        aria-label="Staff navigation"
      >
        <div className={styles.sidebarHead}>
          <Brand compact={collapsed} />
          <button
            type="button"
            className={`${styles.collapseBtn} ${styles.desktopOnly}`}
            onClick={() => {
              const next = !collapsed;
              setCollapsed(next);
              writeFlag(COLLAPSE_KEY, next);
            }}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronsRight size={16} aria-hidden="true" />
            ) : (
              <ChevronsLeft size={16} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className={styles.iconBtn + " " + styles.drawerClose}
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.nav}>
          <ul className={styles.list}>
            {modules.map((mod) => {
              const Icon = mod.icon;
              // Live mode: a group with one page is shown under that page's name.
              const soloLabel =
                !STAFF_MOCK && mod.itemCount === 1 ? getItemLabel(mod.sections[0].items[0], staff) : mod.label;
              const active = !!activeModule && activeModule.key === mod.key;

              // One page only, and it is not ready yet.
              if (!mod.href && mod.itemCount === 1) {
                return (
                  <li key={mod.key}>
                    <span className={`${styles.item} ${styles.itemDisabled}`} aria-disabled="true">
                      <Icon size={18} aria-hidden="true" />
                      <span className={styles.itemLabel}>{soloLabel}</span>
                      <span className={styles.soon}>Soon</span>
                    </span>
                  </li>
                );
              }

              // One page only: plain link, no fold.
              if (mod.itemCount === 1) {
                return (
                  <li key={mod.key}>
                    <Link
                      href={mod.href}
                      className={`${styles.item} ${active ? styles.itemActive : ""}`}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? soloLabel : undefined}
                      onClick={() => setDrawerOpen(false)}
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span className={styles.itemLabel}>{soloLabel}</span>
                    </Link>
                  </li>
                );
              }

              // Several pages: header folds / unfolds the pages below it (no navigation).
              const isOpen = !collapsed && !!openGroups[mod.key];
              const foldId = `staff-fold-${mod.key}`;
              return (
                <li key={mod.key}>
                  <button
                    type="button"
                    className={`${styles.item} ${styles.groupBtn} ${active && !isOpen ? styles.itemActive : ""}`}
                    onClick={() => toggleGroup(mod.key)}
                    aria-expanded={isOpen}
                    aria-controls={foldId}
                    title={collapsed ? mod.label : undefined}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span className={styles.itemLabel}>{mod.label}</span>
                    {!isOpen && unreadMessages && mod.key === "communication" ? <span className={styles.soon}>{unreadMessages}</span> : null}
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}
                    />
                  </button>

                  {isOpen ? (
                    <div id={foldId} className={styles.fold}>
                      {mod.sections.map((section, si) => (
                        <div key={section.title || si} className={styles.foldSection}>
                          {section.title && mod.sections.length > 1 ? (
                            <div className={styles.foldTitle}>{section.title}</div>
                          ) : null}
                          <ul className={styles.list}>
                            {section.items.map((item) => {
                              const label = getItemLabel(item, staff);
                              if (!item.ready) {
                                return (
                                  <li key={item.key}>
                                    <span className={`${styles.foldItem} ${styles.itemDisabled}`} aria-disabled="true">
                                      <span className={styles.itemLabel}>{label}</span>
                                      <span className={styles.soon}>Soon</span>
                                    </span>
                                  </li>
                                );
                              }
                              const itemActive = isItemActive(item, pathname);
                              return (
                                <li key={item.key}>
                                  <Link
                                    href={item.href}
                                    className={`${styles.foldItem} ${itemActive ? styles.foldItemActive : ""}`}
                                    aria-current={itemActive ? "page" : undefined}
                                    onClick={() => setDrawerOpen(false)}
                                  >
                                    <span className={styles.itemLabel}>{label}</span>
                                    {item.key === "team-messages" && unreadMessages ? <span className={styles.soon}>{unreadMessages}</span> : null}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.iconBtn + " " + styles.hamburger}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-controls="staff-sidebar"
          >
            <MenuIcon size={22} aria-hidden="true" />
          </button>

          <PageSearch entries={searchEntries} onGo={(href) => navigate(href)} />

          <div className={styles.topRight}>
            <ViewAsSelect />
            {bell}
            <div className={styles.userWrap} ref={userRef}>
              <button
                type="button"
                className={styles.userBtn}
                onClick={() => setUserOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={userOpen}
              >
                <span className={styles.avatar} aria-hidden="true">
                  {initial}
                </span>
                <span className={styles.userBox}>
                  <span className={styles.userName}>{name}</span>
                  <span className={styles.userRole}>{roleText}</span>
                </span>
                <ChevronDown size={14} aria-hidden="true" className={styles.userCaret} />
              </button>
              {userOpen ? (
                <div className={styles.userMenu} role="menu">
                  <div className={styles.userMenuHead}>
                    <div className={styles.userMenuName}>{name}</div>
                    {me.email ? <div className={styles.userMenuEmail}>{me.email}</div> : null}
                    <span className={styles.chips}>
                      {isSuperAdmin ? (
                        <span className={styles.chip}>Super admin</span>
                      ) : (
                        roleCodes.map((code) => (
                          <span key={code} className={styles.chip}>
                            {formatRoleCode(code)}
                          </span>
                        ))
                      )}
                    </span>
                  </div>
                  <button type="button" role="menuitem" className={styles.userMenuItem} onClick={handleLogout}>
                    <LogOut size={16} aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className={styles.body}>
          <main className={`${styles.content} ${styles.contentSolo}`}>
            <div className={styles.contentInner}>{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}