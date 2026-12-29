"use client";

// Members tab: list (client-side search and role filter), Add member, Remove, Block / Unblock.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import {
  listOrgUsers,
  removeMember,
  setUserBlocked,
} from "@/members/membersApi";
import { getAllBatches } from "@/services/batchService";
import AddMemberDialog from "./AddMemberDialog";
import TrainerSkillsDialog from "./TrainerSkillsDialog";
import SkillChips from "./SkillChips";
import useOrgTrainers from "./useOrgTrainers";
import useSkillCatalog from "./useSkillCatalog";
import { buildSkillGroups, findTrainer, indexTrainers, matchesSkill } from "./skillFilter";
import ConfirmDialog, {
  RoleChip,
  describeError,
  normalizeRole,
} from "./ConfirmDialog";
import {
  BLOCK_BODY,
  REMOVE_BODY,
  REMOVE_CONFIRM_LABEL,
  UNBLOCK_BODY,
  batchListFrom,
  countTrainerBatches,
  displayName,
  removedMessage,
  trainerBatchWarning,
} from "./memberText";
import styles from "./members.module.css";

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
    hasBlockedFlag: typeof u.blocked === "boolean", // false = the server did not send the flag
    passwordSet: u.passwordSet,
  };
}

function matchesRoleFilter(role, filter) {
  if (filter === "ALL") return true;
  if (filter === "ADMINS") return role === "TENANT_ADMIN" || role === "ADMIN";
  return role === filter;
}

export default function MembersTab({ onChanged, onManageAdmins, onManageSkills }) {
  const [load, setLoad] = useState({
    status: "loading",
    items: [],
    message: "",
  });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [ownEmail, setOwnEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [skillsFor, setSkillsFor] = useState(null); // trainer whose skills are being edited
  const [removing, setRemoving] = useState(null); // member being confirmed
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const [trainerBatches, setTrainerBatches] = useState(0); // batches of the trainer being removed
  const [blocking, setBlocking] = useState(null); // { member, block } being confirmed
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockError, setBlockError] = useState("");
  const reqId = useRef(0);
  const busyRef = useRef(false);
  const blockBusyRef = useRef(false);
  const mounted = useRef(true);
  const [skillFilter, setSkillFilter] = useState(""); // "" = no skill filter
  const showSkillColumn = Boolean(onManageSkills); // organization admins only
  const orgTrainers = useOrgTrainers(showSkillColumn);
  const catalog = useSkillCatalog(showSkillColumn);
  const skillGroups = useMemo(() => buildSkillGroups(catalog.skills), [catalog.skills]);
  const trainerIndex = useMemo(() => indexTrainers(orgTrainers.trainers || []), [orgTrainers.trainers]);
  const trainersReady = orgTrainers.trainers !== null;
  const activeSkill = showSkillColumn && trainersReady ? skillFilter : "";

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((s) => ({ ...s, status: "loading", message: "" }));
    listOrgUsers()
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        const items = (Array.isArray(data) ? data : [])
          .map(toMember)
          .filter(Boolean);
        setLoad({ status: "ready", items, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setLoad({
          status: "error",
          items: [],
          message: describeError(err, "list").message,
        });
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

  // Trainer only: count his batches from the batches list the admin screens already use.
  // On any failure no warning is shown and Remove still works.
  useEffect(() => {
    setTrainerBatches(0);
    if (!removing || removing.role !== "TRAINER" || !removing.email)
      return undefined;
    let alive = true;
    getAllBatches()
      .then((res) => {
        if (!alive) return;
        const list = batchListFrom(res);
        setTrainerBatches(list ? countTrainerBatches(list, removing.email) : 0);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [removing]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return load.items.filter((m) => {
      if (!matchesRoleFilter(m.role, roleFilter)) return false;
      if (activeSkill) {
        if (m.role !== "TRAINER") return false;
        if (!matchesSkill(findTrainer(trainerIndex, m)?.skills, activeSkill, skillGroups)) return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
      );
    });
  }, [load.items, search, roleFilter, activeSkill, trainerIndex, skillGroups]);

  function canRemove(m) {
    if (m.role !== "STUDENT" && m.role !== "TRAINER") return false;
    if (ownEmail && m.email.trim().toLowerCase() === ownEmail) return false;
    return true;
  }

  // Never the signed-in admin, never an admin. Only when the server really sent the flag.
  function canBlock(m) {
    if (!m.hasBlockedFlag) return false;
    return canRemove(m);
  }

  async function confirmRemove() {
    if (!removing || busyRef.current) return;
    busyRef.current = true;
    setRemoveBusy(true);
    setRemoveError("");
    try {
      const res = await removeMember(removing.id);
      if (!mounted.current) return;
      setNotice(removedMessage(removing, res && res.accountReleased));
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

  async function confirmBlock() {
    if (!blocking || blockBusyRef.current) return;
    if (!canBlock(blocking.member)) return; // defensive: never block yourself or an admin
    blockBusyRef.current = true;
    setBlockBusy(true);
    setBlockError("");
    try {
      await setUserBlocked(blocking.member.id, blocking.block);
      if (!mounted.current) return;
      setNotice(
        `${displayName(blocking.member)} was ${blocking.block ? "blocked" : "unblocked"}.`,
      );
      setBlocking(null);
      fetchList(); // reload, never patch local state
    } catch (err) {
      if (!mounted.current) return;
      const info = describeError(err, "block");
      setBlockError(info.message);
      if (info.kind === "not_found" || info.kind === "conflict") fetchList();
    } finally {
      blockBusyRef.current = false;
      if (mounted.current) setBlockBusy(false);
    }
  }

  function closeBlock() {
    if (blockBusyRef.current) return;
    setBlocking(null);
    setBlockError("");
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
          <button
            type="button"
            className={styles.noticeClose}
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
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
          <option value="STUDENT">Employees</option>
          <option value="TRAINER">Trainers</option>
          <option value="ADMINS">Admins</option>
        </select>
        {onManageAdmins ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            onClick={onManageAdmins}
          >
            Manage admins
          </button>
        ) : null}
        {onManageSkills ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            onClick={onManageSkills}
          >
            Skills
          </button>
        ) : null}
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={() => setAdding(true)}
        >
          <Plus size={16} aria-hidden="true" /> Add member
        </button>
      </div>

      {showSkillColumn ? (
        <div className={styles.toolbar}>
          <select
            className={styles.select}
            aria-label="Filter by skill"
            value={skillFilter}
            disabled={!trainersReady || catalog.status !== "ready"}
            onChange={(e) => setSkillFilter(e.target.value)}
          >
            <option value="">Filter by skill: all</option>
            {skillGroups.map((g) =>
              g.children.length === 0 ? (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ) : (
                <optgroup key={g.value} label={g.name}>
                  <option value={g.value}>{g.label} (whole skill group)</option>
                  {g.children.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              ),
            )}
          </select>
        </div>
      ) : null}

      {showSkillColumn && (orgTrainers.error || catalog.status === "error") ? (
        <div className={`${styles.errBox} ${styles.errGap}`} role="alert">
          <p className={styles.errText}>Skills could not be loaded. {orgTrainers.error || catalog.message}</p>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
            onClick={() => {
              if (orgTrainers.error) orgTrainers.refresh();
              if (catalog.status === "error") catalog.reload();
            }}
          >
            Retry
          </button>
        </div>
      ) : null}

      {load.status === "loading" ? (
        <div
          className={styles.card}
          aria-busy="true"
          aria-label="Loading members"
        >
          <div className={styles.skel} />
          <div className={styles.skel} />
          <div className={`${styles.skel} ${styles.skelShort}`} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{load.message}</p>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
            onClick={fetchList}
          >
            Retry
          </button>
        </div>
      ) : null}

      {load.status === "ready" && visible.length === 0 ? (
        <div className={styles.empty}>
          {load.items.length === 0
            ? "No members yet"
            : "No members match your search"}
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
                {showSkillColumn ? <th scope="col">Skills</th> : null}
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
                  {showSkillColumn ? (
                    <td data-label="Skills">
                      {m.role === "TRAINER" && !trainersReady && !orgTrainers.error ? (
                        <span className={styles.cellMuted}>Loading…</span>
                      ) : (
                        <SkillChips
                          skills={m.role === "TRAINER" ? findTrainer(trainerIndex, m)?.skills : []}
                          max={3}
                        />
                      )}
                    </td>
                  ) : null}
                  <td data-label="Status">
                    <span className={styles.chips}>
                      {m.blocked ? (
                        <span className={`${styles.chip} ${styles.chipBad}`}>
                          Blocked
                        </span>
                      ) : null}
                      {m.passwordSet === false ? (
                        <span className={`${styles.chip} ${styles.chipWarn}`}>
                          Password not set yet
                        </span>
                      ) : null}
                      {!m.blocked && m.passwordSet !== false ? (
                        <span className={styles.cellMuted}>—</span>
                      ) : null}
                    </span>
                  </td>
                  <td data-label="Actions" className={styles.cellActions}>
                    {onManageSkills && m.role === "TRAINER" ? (
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
                        onClick={() => {
                          setNotice("");
                          setSkillsFor(m);
                        }}
                      >
                        Skills
                      </button>
                    ) : null}{" "}
                    {canBlock(m) ? (
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
                        onClick={() => {
                          setNotice("");
                          setBlockError("");
                          setBlocking({ member: m, block: !m.blocked });
                        }}
                      >
                        {m.blocked ? "Unblock" : "Block"}
                      </button>
                    ) : null}{" "}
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
            if (showSkillColumn) {
              orgTrainers.refresh(); // a new trainer may have skills
              catalog.refresh().catch(() => {});
            }
            if (onChanged) onChanged();
          }}
        />
      ) : null}

      {skillsFor ? (
        <TrainerSkillsDialog
          member={skillsFor}
          onClose={() => setSkillsFor(null)}
          onSaved={() => {
            setNotice(`Skills saved for ${displayName(skillsFor)}.`);
            setSkillsFor(null);
            if (showSkillColumn) {
              orgTrainers.refresh();
              catalog.refresh().catch(() => {}); // a skill may have been added in the dialog
            }
          }}
        />
      ) : null}

      {removing ? (
        <ConfirmDialog
          title={<>Remove {displayName(removing)} from your organization?</>}
          text={REMOVE_BODY}
          note={
            removing.role === "TRAINER"
              ? trainerBatchWarning(trainerBatches)
              : ""
          }
          confirmLabel={REMOVE_CONFIRM_LABEL}
          danger
          busy={removeBusy}
          error={removeError}
          onConfirm={confirmRemove}
          onCancel={closeRemove}
        />
      ) : null}

      {blocking ? (
        <ConfirmDialog
          title={
            <>
              {blocking.block ? "Block" : "Unblock"}{" "}
              {displayName(blocking.member)}?
            </>
          }
          text={blocking.block ? BLOCK_BODY : UNBLOCK_BODY}
          confirmLabel={blocking.block ? "Block" : "Unblock"}
          danger={blocking.block}
          busy={blockBusy}
          error={blockError}
          onConfirm={confirmBlock}
          onCancel={closeBlock}
        />
      ) : null}
    </div>
  );
}
