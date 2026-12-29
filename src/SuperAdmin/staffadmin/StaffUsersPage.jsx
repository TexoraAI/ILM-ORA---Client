"use client";

// Super admin: staff users list. Backend (StaffController) has list, roles, create and change roles.
// Block/unblock uses PATCH /auth/users/{id}/block (not in backend_ref, see staffAdminApi.js).
// Resend set-password uses POST /auth/admin/users/{id}/resend-set-password.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Plus, Search, Pencil, Ban, CheckCircle2, Users, UserCheck, UserX, ShieldCheck, Plane, Trash2, Mail } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "@/services/apiClient";
import authService from "@/services/authService";
import {
  listStaffRoles, setStaffBlocked, productLabel,
  getStaffStatus, setStaffAway, blockStaff, unblockStaff, removeStaff, summarizeReassigned, AWAY_REASON_MAX,
} from "./staffAdminApi";
import { getStaffDirectory, getRolesSummary } from "@/staff/admin/adminViewApi";
import { LoadError } from "@/staff/shared/apiUi";
import { getServerMessage } from "@/staff/leads/leadsApi";
import StaffUserDialog from "./StaffUserDialog";
import DockPanel from "./DockPanel";
import styles from "./staffadmin.module.css";
import { STAFF_MOCK } from "@/staff/data/mockFlag";
import StaffMockPage from "@/staff/admin/StaffMockPage";

const PAGE_SIZE = 20;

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

// Sample mode (NEXT_PUBLIC_STAFF_MOCK=true) shows the sample staff table. With the flag off the table comes from
// GET /auth/staff/directory (Step 11b): name search and paging are done by the server.
export default function StaffUsersPage() {
  if (STAFF_MOCK) return <StaffMockPage />;
  return <StaffUsersScreen />;
}

function StaffUsersScreen() {
  const { dark } = useTheme();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [errorStatus, setErrorStatus] = useState(0);
  const [ready, setReady] = useState(false); // the address (?q=, ?edit=) has been read
  const [rolesLoaded, setRolesLoaded] = useState(false);
  const [roleCounts, setRoleCounts] = useState(null); // null = loading, false = failed, else { code: staffCount }
  const pendingEdit = useRef(null); // id from ?edit=, opened once its row is on screen
  const pendingNew = useRef(false); // set by ?new=1, opens the New staff user dialog once
  const loadSeq = useRef(0);
  const [dialog, setDialog] = useState(null); // null | { mode: "create" } | { mode: "edit", user }
  const [blockTarget, setBlockTarget] = useState(null); // user row being blocked or unblocked
  // Lifecycle (away / block / unblock / remove): on only when GET /auth/staff/status answers. A 404 means
  // staff_lifecycle_enabled is off and the screen works as before.
  const [lifecycle, setLifecycle] = useState(false);
  const [lifeAction, setLifeAction] = useState(null); // { kind: "block"|"unblock"|"remove"|"away"|"available", user }
  const [awayReason, setAwayReason] = useState("");
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockError, setBlockError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [expanded, setExpanded] = useState(false); // docked panel full width
  const panelOpen = Boolean(dialog || blockTarget || lifeAction);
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

  const closeLife = () => {
    if (blockBusy) return;
    setLifeAction(null);
    setBlockError("");
    setAwayReason("");
  };

  const openLife = (kind, user) => {
    setNotice("");
    setBlockError("");
    setDialog(null);
    setBlockTarget(null);
    setAwayReason("");
    setLifeAction({ kind, user });
  };

  const confirmLife = async () => {
    if (!lifeAction || blockBusy) return;
    const { kind, user } = lifeAction;
    const reason = awayReason.trim();
    setBlockBusy(true);
    setBlockError("");
    try {
      let res;
      if (kind === "block") res = await blockStaff(user.id);
      else if (kind === "unblock") res = await unblockStaff(user.id);
      else if (kind === "remove") res = await removeStaff(user.id);
      else res = await setStaffAway(user.id, kind === "away", reason);
      const who = user.email;
      const verb = { block: "blocked", unblock: "unblocked", remove: "removed", away: "set to away", available: "set to available" }[kind];
      const moved = summarizeReassigned(res?.reassigned);
      setNotice(`${who} was ${verb}.${moved ? ` Work: ${moved}.` : ""}`);
      setLifeAction(null);
      setAwayReason("");
      load();
    } catch (err) {
      if (err?.response?.status === 404) {
        // The switch was turned off after this page loaded: fall back to the old screen.
        setLifecycle(false);
        setLifeAction(null);
        setNotice("Staff lifecycle is switched off. Showing the standard actions.");
      } else {
        setBlockError(getServerMessage(err) || getApiErrorMessage(err));
      }
    } finally {
      setBlockBusy(false);
    }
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

  // Address: /staff/admin/staff?edit=<id>&q=<name> (links from the Products page) opens that person's edit panel.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = (params.get("q") || "").slice(0, 100);
    if (q) {
      setQuery(q);
      setDebouncedQ(q);
    }
    if (params.get("edit")) pendingEdit.current = params.get("edit");
    // /staff/admin/staff?new=1 (sidebar "Add staff") opens the New staff user dialog.
    if (params.get("new")) pendingNew.current = true;
    setReady(true);
  }, []);

  // Search box: wait a moment after typing, then ask the server.
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  const load = useCallback(async () => {
    const id = ++loadSeq.current;
    setLoading(true);
    setError("");
    setErrorStatus(0);
    try {
      const d = await getStaffDirectory({ q: debouncedQ, page, size: PAGE_SIZE });
      if (id !== loadSeq.current) return;
      setUsers(Array.isArray(d?.content) ? d.content : []);
      setTotal(Number(d?.totalElements) || 0);
      setTotalPages(Number(d?.totalPages) || 0);
      // A page that no longer exists (for example after a removal): go to the last one.
      if (d?.totalPages > 0 && page >= d.totalPages) setPage(d.totalPages - 1);
    } catch (err) {
      if (id !== loadSeq.current) return;
      setUsers([]);
      setError(getServerMessage(err) || getApiErrorMessage(err));
      setErrorStatus(err?.response?.status || 0);
    } finally {
      if (id === loadSeq.current) setLoading(false);
    }
  }, [debouncedQ, page]);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  // Roles (for the edit panel and the list below) and the lifecycle switch are read once.
  // GET /auth/staff/status is only a probe: a 404 means staff_lifecycle_enabled is off and the old block buttons are used.
  useEffect(() => {
    let live = true;
    listStaffRoles().then(
      (r) => { if (live) { setRoles(Array.isArray(r) ? r : []); setRolesLoaded(true); } },
      (err) => { if (live) { setRolesLoaded(true); setError((e) => e || getApiErrorMessage(err)); setErrorStatus((s) => s || err?.response?.status || 0); } },
    );
    getStaffStatus().then(() => live && setLifecycle(true), () => live && setLifecycle(false));
    return () => { live = false; };
  }, []);

  // Staff count per role. Read again whenever the list is re-read (after create, edit or remove).
  useEffect(() => {
    let live = true;
    getRolesSummary().then(
      (r) => live && setRoleCounts(Object.fromEntries((Array.isArray(r) ? r : []).map((x) => [x.code, x.staffCount]))),
      () => live && setRoleCounts(false),
    );
    return () => { live = false; };
  }, [users]);

  // Open the edit panel asked for in the address, once the person and the roles are loaded.
  useEffect(() => {
    if (!pendingEdit.current || loading || !rolesLoaded) return;
    const row = users.find((u) => String(u.id) === String(pendingEdit.current));
    pendingEdit.current = null;
    window.history.replaceState(null, "", window.location.pathname);
    if (row) setDialog({ mode: "edit", user: row });
    else setNotice("That person was not found. Use the search box.");
  }, [users, loading, rolesLoaded]);

  // Open the New staff user dialog asked for in the address, once the roles are loaded (the create form needs them).
  useEffect(() => {
    if (!pendingNew.current || !rolesLoaded) return;
    pendingNew.current = false;
    window.history.replaceState(null, "", window.location.pathname);
    setDialog({ mode: "create" });
  }, [rolesLoaded]);

  const roleName = useMemo(() => {
    const m = {};
    roles.forEach((r) => {
      m[r.code] = r.name || r.code;
    });
    return m;
  }, [roles]);

  const rows = users;

  // The success message is a toast that goes away by itself.
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const [resendingId, setResendingId] = useState(null);
  const resend = async (u) => {
    setNotice("");
    setResendingId(u.id);
    try {
      await authService.adminResendSetPasswordEmail(u.id);
      setNotice(`Set-password email requested for ${u.email}.`);
    } catch (err) {
      // For example: "This user has already set their password".
      window.alert(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      setResendingId(null);
    }
  };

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

  // Counts below the first one cover the people on this page only (the server pages the list).
  const activeCount = users.filter((u) => !u.blocked && !u.removed).length;
  const blockedCount = users.filter((u) => u.blocked || u.removed).length;
  const stats = [
    { key: "total", label: debouncedQ ? "Matching" : "Total", value: total, Icon: Users, tone: styles.toneIndigo },
    { key: "active", label: "Active (this page)", value: activeCount, Icon: UserCheck, tone: styles.toneGreen },
    { key: "blocked", label: "Blocked or removed (this page)", value: blockedCount, Icon: UserX, tone: styles.toneRed },
    { key: "roles", label: "Roles", value: roles.length, Icon: ShieldCheck, tone: styles.toneAmber },
  ];
  const selectedId = dialog && dialog.user ? dialog.user.id : blockTarget ? blockTarget.id : lifeAction ? lifeAction.user.id : null;

  return (
    <div className={`${styles.root} ${dark ? styles.dark : ""}`}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.title}>Staff</h1>
          <p className={styles.subtitle}>
            {total} {debouncedQ ? "matching" : "total"} · Internal staff users and the roles they hold.
          </p>
        </div>
        <button
          className={`${styles.btn} ${styles.btnGradient}`}
          onClick={() => { setNotice(""); setBlockTarget(null); setLifeAction(null); setDialog({ mode: "create" }); }}
          disabled={!rolesLoaded}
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
            <div className={`${styles.banner} ${styles.bannerOk} ${styles.toast}`} role="status" aria-live="polite">
              <span>{notice}</span>
              <button className={styles.linkBtn} onClick={() => setNotice("")}>Dismiss</button>
            </div>
          )}
          {error && <LoadError error={error} status={errorStatus} onRetry={load} />}

          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <Search size={15} className={styles.searchIcon} />
              <input
                className={styles.search}
                placeholder="Search by name"
                maxLength={100}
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
                    <th>Name</th>
                    <th>Email</th>
                    <th>Roles</th>
                    <th>Products</th>
                    <th>Workload</th>
                    <th>Away</th>
                    <th>Blocked</th>
                    <th>Removed</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td colSpan={9} className={styles.loading}>Loading…</td></tr>
                  )}
                  {!loading && rows.length === 0 && (
                    <tr><td colSpan={9} className={styles.empty}>{error ? "The list could not be loaded." : debouncedQ ? "No staff user matches your search." : "No staff users yet."}</td></tr>
                  )}
                  {!loading && rows.map((u) => {
                    const removed = !!u.removed;
                    const blocked = !!u.blocked;
                    const away = !!u.away;
                    const awayWhy = u.awayReason;
                    const max = u.effectiveMaxWorkload;
                    const full = max > 0 && u.openWork >= max;
                    const canAct = !isSuperAdminRow(u) && !isOwnRow(u, currentUser);
                    return (
                    <tr key={u.id} className={selectedId != null && String(selectedId) === String(u.id) ? styles.rowSelected : ""}>
                      <td>
                        <div className={styles.name}>
                          {isSuperAdminRow(u) ? u.name : <Link className={styles.linkBtn} href={`/superadmin/staff/${u.id}`}>{u.name || u.email}</Link>}
                        </div>
                      </td>
                      <td><div className={styles.sub}>{u.email}</div></td>
                      <td>
                        <div className={styles.chips}>
                          {(u.roleCodes || []).length === 0 && <span className={styles.sub}>No roles</span>}
                          {(u.roleCodes || []).map((c) => (
                            <span key={c} className={styles.chip} title={c}>{roleName[c] || c}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className={styles.chips}>
                          {(u.products || []).length === 0 && <span className={styles.sub}>None</span>}
                          {(u.products || []).map((c) => (
                            <span key={c} className={styles.chip} title={c}>{productLabel(c)}</span>
                          ))}
                        </div>
                      </td>
                      <td title={`Leads ${u.openLeads}, tasks ${u.openTasks}, onboardings ${u.openOnboardings}, issues ${u.openIssues}`}>
                        <span className={`${styles.badge} ${full ? styles.badgeWarn : styles.badgeOk}`}>{u.openWork} of {max}</span>
                        {u.maxWorkload == null ? <div className={styles.sub}>Default limit</div> : null}
                      </td>
                      <td>
                        {away ? <span className={`${styles.badge} ${styles.badgeWarn}`}>Away</span> : <span className={styles.sub}>No</span>}
                        {away && awayWhy ? <div className={styles.sub}>{awayWhy}</div> : null}
                      </td>
                      <td>{blocked ? <span className={`${styles.badge} ${styles.badgeBad}`}>Blocked</span> : <span className={styles.sub}>No</span>}</td>
                      <td>{removed ? <span className={`${styles.badge} ${styles.badgeBad}`}>Removed</span> : <span className={styles.sub}>No</span>}</td>
                      <td>
                        <button className={`${styles.btn} ${styles.btnSmall}`} onClick={() => { setNotice(""); setBlockTarget(null); setLifeAction(null); setDialog({ mode: "edit", user: u }); }}>
                          <Pencil size={13} /> Edit
                        </button>
                        {canAct && !removed && !blocked && (
                          <button
                            className={`${styles.btn} ${styles.btnSmall}`}
                            style={{ marginLeft: 6 }}
                            disabled={resendingId === u.id}
                            onClick={() => resend(u)}
                          >
                            <Mail size={13} /> {resendingId === u.id ? "Sending…" : "Resend password link"}
                          </button>
                        )}
                        {canAct && !lifecycle && !removed && (
                          <button
                            className={`${styles.btn} ${styles.btnSmall}`}
                            style={{ marginLeft: 6 }}
                            onClick={() => { setNotice(""); setBlockError(""); setDialog(null); setBlockTarget(u); }}
                          >
                            {u.blocked ? <CheckCircle2 size={13} /> : <Ban size={13} />} {u.blocked ? "Unblock" : "Block"}
                          </button>
                        )}
                        {canAct && lifecycle && !removed && (
                          <>
                            <button className={`${styles.btn} ${styles.btnSmall}`} style={{ marginLeft: 6 }} onClick={() => openLife(away ? "available" : "away", u)}>
                              <Plane size={13} /> {away ? "Available" : "Away"}
                            </button>
                            <button className={`${styles.btn} ${styles.btnSmall}`} style={{ marginLeft: 6 }} onClick={() => openLife(blocked ? "unblock" : "block", u)}>
                              {blocked ? <CheckCircle2 size={13} /> : <Ban size={13} />} {blocked ? "Unblock" : "Block"}
                            </button>
                            <button className={`${styles.btn} ${styles.btnSmall}`} style={{ marginLeft: 6 }} onClick={() => openLife("remove", u)}>
                              <Trash2 size={13} /> Remove
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {!loading && totalPages > 1 && (
              <div className={styles.pager}>
                <span>Page {page + 1} of {totalPages} ({total} in total)</span>
                <div className={styles.pagerBtns}>
                  <button className={`${styles.btn} ${styles.btnSmall}`} disabled={page <= 0} onClick={() => setPage(page - 1)}>Previous</button>
                  <button className={`${styles.btn} ${styles.btnSmall}`} disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            )}
          </div>

          {roles.length > 0 && (
            <div className={styles.rolesRef}>
              <h2 className={styles.rolesRefTitle}>Roles and permissions</h2>
              <div className={styles.card}>
                {roles.map((r) => (
                  <div key={r.code} className={styles.roleCard}>
                    <span className={styles.name}>{r.name || r.code}</span> <span className={styles.sub}>({r.code})</span>
                    <div className={styles.sub}>
                      {roleCounts === null ? "Counting staff…" : roleCounts === false ? "Staff count not available" : `Staff with this role: ${roleCounts[r.code] ?? 0}`}
                    </div>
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

        {!dialog && lifeAction && (
          <DockPanel
            title={{ block: "Block user?", unblock: "Unblock user?", remove: "Remove user?", away: "Set user away", available: "Set user available" }[lifeAction.kind]}
            subtitle={lifeAction.user.email}
            expanded={expanded}
            onToggleExpand={() => setExpanded((v) => !v)}
            onClose={closeLife}
          >
            <div className={styles.dockSimple}>
              {blockError && (
                <div className={`${styles.banner} ${styles.bannerBad}`} role="alert">
                  <span>{blockError}</span>
                </div>
              )}
              {lifeAction.kind === "block" && (
                <p style={{ margin: 0 }}>
                  {lifeAction.user.name || lifeAction.user.email} will not be able to sign in, and their open work is moved to
                  other staff. Work cannot be moved back later.
                </p>
              )}
              {lifeAction.kind === "unblock" && (
                <p style={{ margin: 0 }}>This lets {lifeAction.user.name || lifeAction.user.email} sign in again. Work that was moved stays with its new owners.</p>
              )}
              {lifeAction.kind === "remove" && (
                <p style={{ margin: 0 }}>
                  {lifeAction.user.name || lifeAction.user.email} will be blocked for good, their password is replaced, and their open
                  work is moved to other staff. This cannot be undone: a removed user cannot be unblocked.
                </p>
              )}
              {lifeAction.kind === "available" && (
                <p style={{ margin: 0 }}>{lifeAction.user.name || lifeAction.user.email} will receive new work again.</p>
              )}
              {lifeAction.kind === "away" && (
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="away-reason">Reason (optional)</label>
                  <input
                    id="away-reason"
                    className={styles.input}
                    maxLength={AWAY_REASON_MAX}
                    value={awayReason}
                    onChange={(e) => setAwayReason(e.target.value)}
                    placeholder="For example: holiday until 20 Dec"
                    disabled={blockBusy}
                  />
                  <span className={styles.sub}>{awayReason.length}/{AWAY_REASON_MAX}. Nothing is moved; away staff are skipped for new leads.</span>
                </div>
              )}
            </div>
            <div className={styles.dockFormFoot}>
              <button type="button" className={styles.btn} onClick={closeLife} disabled={blockBusy}>Cancel</button>
              <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={confirmLife} disabled={blockBusy}>
                {blockBusy ? "Saving…" : { block: "Block", unblock: "Unblock", remove: "Remove", away: "Set away", available: "Set available" }[lifeAction.kind]}
              </button>
            </div>
          </DockPanel>
        )}

        {!dialog && !lifeAction && blockTarget && (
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
