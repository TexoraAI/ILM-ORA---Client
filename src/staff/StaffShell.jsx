"use client";

// Staff layout chrome: sidebar (drawer under 900px), top bar with bell, user, logout.
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, LogOut, Menu as MenuIcon, X } from "lucide-react";
import { useLocation, useNavigate } from "@/lib/routerCompat";
import auth from "@/auth";
import apiClient from "@/services/apiClient";
import { useStaff, formatRoleCode, getDisplayName } from "./StaffContext";
import {
  staffMenu,
  getVisibleMenu,
  getItemLabel,
  getMenuItem,
  isItemActive,
} from "./menu";
import styles from "./staff.module.css";

const UNREAD_PATH = "/auth/sales/alerts/unread-count"; // no "/api" prefix
const POLL_MS = 60 * 1000;
const VISIBLE_MIN_GAP_MS = 30 * 1000;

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
  const { me, loading, error, errorMessage, refresh, can, isSuperAdmin, roleCodes } = staff;
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unread, setUnread] = useState(null); // null until the first good answer
  const [bellOff, setBellOff] = useState(false);

  // Bell only after the real /staff/me answer, and only with tasks:view (the alerts endpoints need it).
  const canSeeBell = !loading && !!me && !error && can("tasks:view");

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

  const groups = getVisibleMenu(staff);

  // Page title: the best matching menu item (longest href), else "Staff".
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
  const pageTitle = activeItem ? getItemLabel(activeItem, staff) : "Staff";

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

  return (
    <div className={styles.shell}>
      {drawerOpen ? (
        <div className={styles.overlay} onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      ) : null}

      <aside
        id="staff-sidebar"
        className={`${styles.sidebar} ${drawerOpen ? styles.sidebarOpen : ""}`}
        aria-label="Staff navigation"
      >
        <div className={styles.sidebarHead}>
          <span className={styles.brand}>ILM ORA Staff</span>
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
          {groups.map((group) => (
            <div key={group.key} className={styles.group}>
              {group.title ? <div className={styles.groupTitle}>{group.title}</div> : null}
              <ul className={styles.list}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const label = getItemLabel(item, staff);
                  if (!item.ready) {
                    return (
                      <li key={item.key}>
                        <span className={`${styles.item} ${styles.itemDisabled}`} aria-disabled="true">
                          <Icon size={18} aria-hidden="true" />
                          <span className={styles.itemLabel}>{label}</span>
                          <span className={styles.soon}>Soon</span>
                        </span>
                      </li>
                    );
                  }
                  const active = isItemActive(item, pathname);
                  return (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        className={`${styles.item} ${active ? styles.itemActive : ""}`}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setDrawerOpen(false)}
                      >
                        <Icon size={18} aria-hidden="true" />
                        <span className={styles.itemLabel}>{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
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

          <div className={styles.pageTitle}>{pageTitle}</div>

          <div className={styles.topRight}>
            {bell}
            <div className={styles.userBox}>
              <span className={styles.userName}>{name}</span>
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
            <button type="button" className={styles.btnGhost} onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              <span className={styles.logoutText}>Logout</span>
            </button>
          </div>
        </header>

        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
