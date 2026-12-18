"use client";

// Picks the frame for the /staff pages.
//  - Super admin: the pages open INSIDE the Super admin panel (its sidebar + top bar), with a
//    "Sales CRM" sub sidebar on the left of the content, exactly like Workspace / Workshops.
//  - Any other staff user: the normal staff shell (StaffShell), unchanged.
// UI only. Which items are visible still comes from menu.js (permissions are untouched).
import { useCrmFlags } from "./data/crmFlags";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Menu as MenuIcon } from "lucide-react";
import { useLocation } from "@/lib/routerCompat";
import SuperAdminLayout from "@/SuperAdmin/components/layout/SuperAdminLayout";
import { AuthProvider } from "@/SuperAdmin/context/AuthContext";
import { PermissionProvider } from "@/SuperAdmin/context/PermissionContext";
import { UserManagementProvider } from "@/SuperAdmin/context/UserManagementContext";
import { SaasProvider } from "@/SuperAdmin/context/SaasContext";
import { useTheme } from "@/SuperAdmin/context/ThemeContext";
import { useStaff } from "./StaffContext";
import StaffShell from "./StaffShell";
import ViewAsSelect from "./ViewAsSelect";
import { useUnread } from "./sales/useUnread";
import { getVisibleMenu, getItemLabel, isItemActive } from "./menu";
import styles from "./staff.module.css";

const SUBNAV_KEY = "staff_subnav_collapsed";

// The floating chat button is a global widget that is not needed on the staff pages.
// It is only hidden while a /staff page is open and shown again when leaving. UI only.
function useHideChatWidget() {
  useEffect(() => {
    const hidden = new Set();

    // Finds the floating chat button by what is actually painted in the bottom-right corner
    // (any tag, any icon, any library): takes the nearest fixed-position wrapper that is small.
    const findWidgets = () => {
      const found = [];
      const seen = new Set();
      const w = window.innerWidth;
      const h = window.innerHeight;
      const offsets = [30, 50, 70, 90, 110];
      offsets.forEach((dx) => {
        offsets.forEach((dy) => {
          const node = document.elementFromPoint(w - dx, h - dy);
          let el = node;
          while (el && el !== document.body && el !== document.documentElement) {
            if (window.getComputedStyle(el).position === "fixed") {
              const b = el.getBoundingClientRect();
              if (b.width > 0 && b.width <= 120 && b.height <= 120 && !seen.has(el)) {
                seen.add(el);
                found.push(el);
              }
              break;
            }
            el = el.parentElement;
          }
        });
      });
      return found;
    };

    const hide = () => {
      findWidgets().forEach((el) => {
        if (el.hasAttribute("data-staff-hidden")) return;
        el.setAttribute("data-staff-hidden", el.style.display || "");
        el.style.setProperty("display", "none", "important");
        hidden.add(el);
      });
    };

    hide();
    const observer = new MutationObserver(hide);
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = setInterval(hide, 800); // catches a widget that appears late / after an animation

    return () => {
      observer.disconnect();
      clearInterval(timer);
      hidden.forEach((el) => {
        el.style.removeProperty("display");
        const prev = el.getAttribute("data-staff-hidden");
        if (prev) el.style.display = prev;
        el.removeAttribute("data-staff-hidden");
      });
    };
  }, []);
}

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

function SalesSubNav({ staff, dark }) {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const unread = useUnread();
  const flags = useCrmFlags();

  useEffect(() => {
    setCollapsed(readFlag(SUBNAV_KEY));
  }, []);

  // Best matching item (longest href) is the active one, so /staff/leads/12 marks "Leads" only.
  const groups = getVisibleMenu({ ...staff, flags });
  let activeKey = null;
  let activeLen = -1;
  groups.forEach((g) =>
    g.items.forEach((item) => {
      if (isItemActive(item, pathname) && item.href.length > activeLen) {
        activeKey = item.key;
        activeLen = item.href.length;
      }
    }),
  );

  return (
    <nav className={`${styles.sxNav} ${dark ? styles.sxDark : ""} ${collapsed ? styles.sxNavCollapsed : ""}`} aria-label="Sales CRM navigation">
      <div className={styles.sxHead}>
        <span className={styles.sxHeadIcon} aria-hidden="true">
          <Briefcase size={16} />
        </span>
        <span className={styles.sxHeadTitle}>Sales CRM</span>
        <button
          type="button"
          className={styles.sxToggle}
          onClick={() => {
            const next = !collapsed;
            setCollapsed(next);
            writeFlag(SUBNAV_KEY, next);
          }}
          aria-label={collapsed ? "Expand section menu" : "Collapse section menu"}
          aria-expanded={!collapsed}
        >
          <MenuIcon size={16} aria-hidden="true" />
        </button>
      </div>

      {groups.map((group) => (
        <div key={group.key} className={styles.sxGroup}>
          <div className={styles.sxGroupTitle}>{group.title || "Main"}</div>
          <ul className={styles.list}>
            {group.items.map((item) => {
              const Icon = item.icon;
              const label = getItemLabel(item, staff);
              if (!item.ready) {
                return (
                  <li key={item.key}>
                    <span className={`${styles.sxItem} ${styles.itemDisabled}`} aria-disabled="true">
                      <Icon size={16} aria-hidden="true" />
                      <span className={styles.itemLabel}>{label}</span>
                      <span className={styles.soon}>Soon</span>
                    </span>
                  </li>
                );
              }
              const active = item.key === activeKey;
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className={`${styles.sxItem} ${active ? styles.sxItemActive : ""}`}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? label : undefined}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span className={styles.itemLabel}>{label}</span>
                    {item.key === "team-messages" && unread ? <span className={styles.soon}>{unread}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

// Reads the Super admin theme (it lives above the Super admin layout, so this must render inside it).
function FrameBody({ staff, children }) {
  const { dark } = useTheme();
  return (
    <div className={`${styles.sxWrap} ${dark ? styles.sxWrapDark : ""}`}>
      <SalesSubNav staff={staff} dark={dark} />
      <main className={styles.sxContent}>
        <ViewAsSelect />
        <div className={styles.contentInner}>{children}</div>
      </main>
    </div>
  );
}

export default function StaffFrame({ children }) {
  useHideChatWidget();
  const staff = useStaff();
  const { me, error, isSuperAdmin } = staff;

  // Not loaded yet, load errors, or a normal staff user: the staff shell handles all of it.
  if (!me || error || !isSuperAdmin) {
    return <StaffShell>{children}</StaffShell>;
  }

  // Same providers as app/superadmin/layout.jsx, so the Super admin sidebar and top bar work here.
  return (
    <AuthProvider>
      <SaasProvider>
        <UserManagementProvider>
          <PermissionProvider>
            <SuperAdminLayout>
              <FrameBody staff={staff}>{children}</FrameBody>
            </SuperAdminLayout>
          </PermissionProvider>
        </UserManagementProvider>
      </SaasProvider>
    </AuthProvider>
  );
}