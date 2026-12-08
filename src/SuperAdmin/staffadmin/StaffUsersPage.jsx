"use client";

// Super admin: staff users list. Backend (StaffController) has list, roles, create and change roles.
// Block/unblock uses PATCH /auth/users/{id}/block (not in backend_ref, see staffAdminApi.js).
// There is no resend-password endpoint, so that action is not built.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, Ban, CheckCircle2, Users, UserCheck, UserX, ShieldCheck } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { listStaff, listStaffRoles, setStaffBlocked } from "./staffAdminApi";
import StaffUserDialog from "./StaffUserDialog";
import DockPanel from "./DockPanel";
import styles from "./staffadmin.module.css";

const PAGE_SIZE = 10;

// Read-only: who is signed in (same key the rest of the app uses).
function readCurrentUser() {
  try {
    const u = JSON.parse(localStorage.getItem("lms_user") || "null");
    return u && typeof u === "object" ? u : null;
  } catch (_) {
    return null;
  }
}

function isOwnRow(row, me) {
  if (!me) return false;
  if (me.id != null && row.id != null && String(me.id) === String(row.id)) return true;
  const a = String(me.email || "").trim().toLowerCase();
  const b = String(row.email || "").trim().toLowerCase();
  return !!a && a === b;
}

function isSuperAdminRow(row) {
  return (row.roleCodes || []).some((c) => String(c).toUpperCase() === "SUPER_ADMIN");
}

export default function StaffUsersPage() {
  const { dark } = useTheme();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState(null); // null | { mode: "create" } | { mode: "edit", user }
  const [blockTarget, setBlockTarget] = useState(null); // user row being blocked or unblocked
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockError, setBlockError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [expanded, setExpanded] = useState(false); // docked panel full width
  const panelOpen = Boolean(dialog || blockTarget);
  useEffect(() => {
    if (!panelOpen) setExpanded(false);
  }, [panelOpen]);

  useEffect(() => {
    setCurrentUser(readCurrentUser());
  }, []);

  const closeBlock = () => {
    if (blockBusy) return;
    setBlockTarget(null);
    setBlockError("");
  };

  const confirmBlock = async () => {
    if (!blockTarget || blockBusy) return;
    const willBlock = !blockTarget.blocked;
    setBlockBusy(true);
    setBlockError("");
    try {
      await setStaffBlocked(blockTarget.id, willBlock);
      setNotice(`${blockTarget.email} was ${willBlock ? "blocked" : "unblocked"}.`);
      setBlockTarget(null);
      load();
    } catch (err) {
      setBlockError(getApiErrorMessage(err));
    } finally {
      setBlockBusy(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [u, r] = await Promise.all([listStaff(), listStaffRoles()]);
      setUsers(Array.isArray(u) ? u : []);
      setRoles(Array.isArray(r) ? r : []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const roleName = useMemo(() => {
    const m = {};
    roles.forEach((r) => {
      m[r.code] = r.name || r.code;
    });
    return m;
  }, [roles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.roleCodes || []).some((c) => c.toLowerCase().includes(q))
    );
  }, [users, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const onSaved = (saved, kind) => {
    setDialog(null);
    setNotice(kind === "create" ? `Staff user ${saved.email} created. A set-password email was sent.` : `Roles updated for ${saved.email}.`);
    // Re-read from the server so the list shows exactly what is stored.
    load();
  };

  const onReload = () => {
    setDialog(null);
    load();
  };

  const activeCount = users.filter((u) => !u.blocked).length;
  const blockedCount = users.length - activeCount;
  const stats = [
    { key: "total", label: "Total", value: users.length, Icon: Users, tone: styles.toneIndigo },
    { key: "active", label: "Active", value: activeCount, Icon: UserCheck, tone: styles.toneGreen },
    { key: "blocked", label: "Blocked", value: blockedCount, Icon: UserX, tone: styles.toneRed },
    { key: "roles", label: "Roles", value: roles.length, Icon: ShieldCheck, tone: styles.toneAmber },
  ];
  const selectedId = dialog && dialog.user ? dialog.user.id : blockTarget ? blockTarget.id : null;

  return (
    <div className={`${styles.root} ${dark ? styles.dark : ""}`}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.title}>Staff</h1>
          <p className={styles.subtitle}>
            {users.length} total · {activeCount} active · Internal staff users and the roles they hold.
          </p>
        </div>
        <button
          className={`${styles.btn} ${styles.btnGradient}`}
          onClick={() => { setNotice(""); setBlockTarget(null); setDialog({ mode: "create" }); }}
          disabled={loading && roles.length === 0}
        >
          <Plus size={16} /> New staff user
        </button>
      </div>

      <div className={`${styles.split} ${panelOpen && expanded ? styles.splitExpanded : ""}`}>
        <div className={styles.listCol}>
          <div className={styles.stats}>
            {stats.map(({ key, label, value, Icon, tone }) => (
              <div key={key} className={styles.stat}>
                <span className={`${styles.statIcon} ${tone}`}><Icon size={18} /></span>
                <div>
                  <div className={styles.statValue}>{value}</div>
                  <div className={styles.statLabel}>{label}</div>
                </div>
              </div>
            ))}
          </div>

          {notice && (
            <div className={`${styles.banner} ${styles.bannerOk}`} role="status">
              <span>{notice}</span>
              <button className={styles.linkBtn} onClick={() => setNotice("")}>Dismiss</button>
            </div>
          )}
          {error && (
            <div className={`${styles.banner} ${styles.bannerBad}`} role="alert">
              <span>{error}</span>
              <button className={styles.linkBtn} onClick={load}>Retry</button>
            </div>
          )}

          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={15} className={styles.searchIcon} />
              <input
                className={styles.search}
                placeholder="Search name, email or role"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(0); }}
              />
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Roles</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td colSpan={4} className={styles.loading}>Loading…</td></tr>
                  )}
                  {!loading && rows.length === 0 && (
                    <tr><td colSpan={4} className={styles.empty}>{users.length === 0 ? "No staff users yet." : "No staff user matches your search."}</td></tr>
                  )}
                  {!loading && rows.map((u) => (
                    <tr key={u.id} className={selectedId != null && String(selectedId) === String(u.id) ? styles.rowSelected : ""}>
                      <td>
                        <div className={styles.name}>{u.name}</div>
                        <div className={styles.sub}>{u.email}</div>
                      </td>
                      <td>
                        <div className={styles.chips}>
                          {(u.roleCodes || []).length === 0 && <span className={styles.sub}>No roles</span>}
                          {(u.roleCodes || []).map((c) => (
                            <span key={c} className={styles.chip} title={c}>{roleName[c] || c}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${u.blocked ? styles.badgeBad : styles.badgeOk}`}>
                          {u.blocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td>
                        <button className={`${styles.btn} ${styles.btnSmall}`} onClick={() => { setNotice(""); setBlockTarget(null); setDialog({ mode: "edit", user: u }); }}>
                          <Pencil size={13} /> Edit
                        </button>
                        {!isSuperAdminRow(u) && !isOwnRow(u, currentUser) && (
                          <button
                            className={`${styles.btn} ${styles.btnSmall}`}
                            style={{ marginLeft: 6 }}
                            onClick={() => { setNotice(""); setBlockError(""); setDialog(null); setBlockTarget(u); }}
                          >
                            {u.blocked ? <CheckCircle2 size={13} /> : <Ban size={13} />} {u.blocked ? "Unblock" : "Block"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!loading && filtered.length > PAGE_SIZE && (
              <div className={styles.pager}>
                <span>
                  {safePage * PAGE_SIZE + 1}–{Math.min((safePage + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
                </span>
                <div className={styles.pagerBtns}>
                  <button className={`${styles.btn} ${styles.btnSmall}`} disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Previous</button>
                  <button className={`${styles.btn} ${styles.btnSmall}`} disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>Next</button>
                </div>
              </div>
            )}
          </div>

          <div className={`${styles.banner} ${styles.bannerInfo}`} style={{ marginTop: 14 }}>
            <span>Resend set-password is not available: the backend has no endpoint for it yet.</span>
          </div>

          {roles.length > 0 && (
            <div className={styles.rolesRef}>
              <h2 className={styles.rolesRefTitle}>Roles and permissions</h2>
              <div className={styles.card}>
                {roles.map((r) => (
                  <div key={r.code} className={styles.roleCard}>
                    <span className={styles.name}>{r.name || r.code}</span> <span className={styles.sub}>({r.code})</span>
                    {r.description && <div className={styles.sub}>{r.description}</div>}
                    <div className={styles.perms}>
                      {(r.permissions || []).length === 0 && <span className={styles.sub}>No permissions</span>}
                      {(r.permissions || []).map((p) => (
                        <span key={p} className={styles.perm}>{p}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Docked panel: create / change roles form, or block / unblock confirmation */}
        {dialog && (
          <DockPanel
            title={dialog.mode === "edit" ? "Change roles" : "New staff user"}
            subtitle={dialog.mode === "edit" ? dialog.user?.email : undefined}
            expanded={expanded}
            onToggleExpand={() => setExpanded((v) => !v)}
            onClose={() => setDialog(null)}
          >
            <StaffUserDialog
              mode={dialog.mode}
              user={dialog.user}
              roles={roles}
              onClose={() => setDialog(null)}
              onSaved={onSaved}
              onReload={onReload}
            />
          </DockPanel>
        )}

        {!dialog && blockTarget && (
          <DockPanel
            title={`${blockTarget.blocked ? "Unblock" : "Block"} user?`}
            subtitle={blockTarget.email}
            expanded={expanded}
            onToggleExpand={() => setExpanded((v) => !v)}
            onClose={closeBlock}
          >
            <div className={styles.dockSimple}>
              {blockError && (
                <div className={`${styles.banner} ${styles.bannerBad}`} role="alert">
                  <span>{blockError}</span>
                </div>
              )}
              {blockTarget.blocked ? (
                <p style={{ margin: 0 }}>
                  This lets {blockTarget.name || blockTarget.email} sign in again.
                </p>
              ) : (
                <p style={{ margin: 0 }}>
                  {blockTarget.name || blockTarget.email} will not be able to sign in. Sessions that are already
                  signed in can keep working for up to one hour, until their sign-in expires.
                </p>
              )}
            </div>
            <div className={styles.dockFormFoot}>
              <button type="button" className={styles.btn} onClick={closeBlock} disabled={blockBusy}>Cancel</button>
              <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={confirmBlock} disabled={blockBusy}>
                {blockBusy ? "Saving…" : blockTarget.blocked ? "Unblock" : "Block"}
              </button>
            </div>
          </DockPanel>
        )}
      </div>
    </div>
  );
}
