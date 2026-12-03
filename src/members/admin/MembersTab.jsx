"use client";

// Members tab: list (client-side search and role filter), Add member, Remove.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { listOrgUsers, removeMember } from "@/members/membersApi";
import AddMemberDialog from "./AddMemberDialog";
import ConfirmDialog, { RoleChip, describeError, normalizeRole } from "./ConfirmDialog";
import styles from "./members.module.css";

const REMOVE_TEXT =
  "The account stays and becomes an individual account. Their personal plan, if paused, comes back.";

function readOwnEmail() {
  try {
    if (typeof window === "undefined") return "";
    const raw = window.localStorage.getItem("lms_user"); // read only
    const u = raw ? JSON.parse(raw) : null;
    return u && typeof u.email === "string" ? u.email.trim().toLowerCase() : "";
  } catch (_) {
    return "";
  }
}

function toMember(u) {
  if (!u || typeof u !== "object") return null;
  if (u.id === undefined || u.id === null) return null;
  return {
    id: u.id,
    name: typeof u.name === "string" ? u.name : "",
    email: typeof u.email === "string" ? u.email : "",
    role: normalizeRole(u.role),
    blocked: u.blocked === true,
    passwordSet: u.passwordSet,
  };
}

function matchesRoleFilter(role, filter) {
  if (filter === "ALL") return true;
  if (filter === "ADMINS") return role === "TENANT_ADMIN" || role === "ADMIN";
  return role === filter;
}

export default function MembersTab({ onChanged }) {
  const [load, setLoad] = useState({ status: "loading", items: [], message: "" });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [ownEmail, setOwnEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null); // member being confirmed
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const reqId = useRef(0);
  const busyRef = useRef(false);
  const mounted = useRef(true);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((s) => ({ ...s, status: "loading", message: "" }));
    listOrgUsers()
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        const items = (Array.isArray(data) ? data : []).map(toMember).filter(Boolean);
        setLoad({ status: "ready", items, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setLoad({ status: "error", items: [], message: describeError(err, "list").message });
      });
  }, []);

  useEffect(() => {
    mounted.current = true;
    setOwnEmail(readOwnEmail());
    fetchList();
    return () => {
      mounted.current = false;
      reqId.current += 1;
    };
  }, [fetchList]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return load.items.filter((m) => {
      if (!matchesRoleFilter(m.role, roleFilter)) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
    });
  }, [load.items, search, roleFilter]);

  function canRemove(m) {
    if (m.role !== "STUDENT" && m.role !== "TRAINER") return false;
    if (ownEmail && m.email.trim().toLowerCase() === ownEmail) return false;
    return true;
  }

  async function confirmRemove() {
    if (!removing || busyRef.current) return;
    busyRef.current = true;
    setRemoveBusy(true);
    setRemoveError("");
    try {
      const res = await removeMember(removing.id);
      if (!mounted.current) return;
      const restored = res && res.planRestored === true;
      setNotice(restored ? "Member removed. Their paused plan was restored." : "Member removed.");
      setRemoving(null);
      fetchList(); // reload, never patch local state
      if (onChanged) onChanged();
    } catch (err) {
      if (!mounted.current) return;
      const info = describeError(err, "remove");
      setRemoveError(info.message);
      if (info.kind === "not_found") fetchList();
    } finally {
      busyRef.current = false;
      if (mounted.current) setRemoveBusy(false);
    }
  }

  function closeRemove() {
    if (busyRef.current) return;
    setRemoving(null);
    setRemoveError("");
  }

  return (
    <div>
      {notice ? (
        <div className={styles.notice} role="status">
          <p className={styles.noticeText}>{notice}</p>
          <button type="button" className={styles.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      ) : null}

      <div className={styles.toolbar}>
        <div className={`${styles.searchWrap} ${styles.toolbarGrow}`}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            className={`${styles.input} ${styles.searchInput}`}
            placeholder="Search by name or email"
            aria-label="Search members by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={255}
          />
        </div>
        <select
          className={styles.select}
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="ALL">All roles</option>
          <option value="STUDENT">Students</option>
          <option value="TRAINER">Trainers</option>
          <option value="ADMINS">Admins</option>
        </select>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden="true" /> Add member
        </button>
      </div>

      {load.status === "loading" ? (
        <div className={styles.card} aria-busy="true" aria-label="Loading members">
          <div className={styles.skel} />
          <div className={styles.skel} />
          <div className={`${styles.skel} ${styles.skelShort}`} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{load.message}</p>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`} onClick={fetchList}>
            Retry
          </button>
        </div>
      ) : null}

      {load.status === "ready" && visible.length === 0 ? (
        <div className={styles.empty}>
          {load.items.length === 0 ? "No members yet" : "No members match your search"}
        </div>
      ) : null}

      {load.status === "ready" && visible.length > 0 ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((m) => (
                <tr key={String(m.id)}>
                  <td data-label="Name">{m.name || "—"}</td>
                  <td data-label="Email">{m.email || "—"}</td>
                  <td data-label="Role">
                    <RoleChip role={m.role} />
                  </td>
                  <td data-label="Status">
                    <span className={styles.chips}>
                      {m.blocked ? <span className={`${styles.chip} ${styles.chipBad}`}>Blocked</span> : null}
                      {m.passwordSet === false ? (
                        <span className={`${styles.chip} ${styles.chipWarn}`}>Password not set yet</span>
                      ) : null}
                      {!m.blocked && m.passwordSet !== false ? <span className={styles.cellMuted}>—</span> : null}
                    </span>
                  </td>
                  <td data-label="Actions" className={styles.cellActions}>
                    {canRemove(m) ? (
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnOutlineDanger} ${styles.btnSmall}`}
                        onClick={() => {
                          setNotice("");
                          setRemoveError("");
                          setRemoving(m);
                        }}
                      >
                        Remove
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {adding ? (
        <AddMemberDialog
          onClose={() => setAdding(false)}
          onAdded={() => {
            fetchList();
            if (onChanged) onChanged();
          }}
        />
      ) : null}

      {removing ? (
        <ConfirmDialog
          title={<>Remove {removing.name || removing.email || "this member"}?</>}
          text={REMOVE_TEXT}
          confirmLabel="Remove"
          danger
          busy={removeBusy}
          error={removeError}
          onConfirm={confirmRemove}
          onCancel={closeRemove}
        />
      ) : null}
    </div>
  );
}
