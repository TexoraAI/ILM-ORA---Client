"use client";

// Trash for courses and modules. Shared by the trainer, staff and admin routes.
// Restore: every manager. Delete permanently: SUPER_ADMIN only (isSuperAdmin prop, default from the stored role).
import { useCallback, useEffect, useRef, useState } from "react";
import { trashService, isSuperAdminRole, trashErrorMessage } from "@/services/trashService";
import styles from "./TrashPage.module.css";

const EMPTY_TEXT = "Trash is empty. Deleted courses and modules stay here for 14 days.";

function fmtDate(v) {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString() : "-";
}

export default function TrashPage({ isSuperAdmin }) {
  const [superAdmin, setSuperAdmin] = useState(isSuperAdmin === true);
  const [tab, setTab] = useState("courses");
  const [data, setData] = useState({ courses: [], modules: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null); // { text, bad }
  const [busyKey, setBusyKey] = useState("");
  const [purgeTarget, setPurgeTarget] = useState(null); // { kind, item }
  const [typed, setTyped] = useState("");
  const busyRef = useRef(false);

  useEffect(() => {
    if (typeof isSuperAdmin === "boolean") setSuperAdmin(isSuperAdmin);
    else setSuperAdmin(isSuperAdminRole());
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await trashService.listTrash());
    } catch (err) {
      setError(trashErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (key, action, okText) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusyKey(key);
    try {
      await action();
      setNotice({ text: okText });
      await load();
      return true;
    } catch (err) {
      setNotice({ text: trashErrorMessage(err), bad: true });
      return false;
    } finally {
      busyRef.current = false;
      setBusyKey("");
    }
  };

  const restore = (kind, item) => {
    const label = kind === "courses" ? "course" : "module";
    if (!window.confirm(`Restore this ${label}?`)) return;
    run(
      `${kind}:${item.id}`,
      () => (kind === "courses" ? trashService.restoreCourse(item.id) : trashService.restoreContent(item.id)),
      "Restored",
    );
  };

  const confirmPurge = async () => {
    if (!purgeTarget || typed !== "DELETE") return;
    const { kind, item } = purgeTarget;
    const ok = await run(
      `${kind}:${item.id}`,
      () => (kind === "courses" ? trashService.purgeCourse(item.id) : trashService.purgeContent(item.id)),
      "Deleted permanently",
    );
    if (ok) {
      setPurgeTarget(null);
      setTyped("");
    }
  };

  const rows = tab === "courses" ? data.courses : data.modules;

  const renderActions = (item) => {
    const key = `${tab}:${item.id}`;
    return (
      <div className={styles.actions}>
        <button type="button" className={styles.btn} disabled={!!busyKey} onClick={() => restore(tab, item)}>
          {busyKey === key ? "Working..." : "Restore"}
        </button>
        {superAdmin && (
          <button
            type="button"
            className={`${styles.btn} ${styles.danger}`}
            disabled={!!busyKey}
            onClick={() => {
              setTyped("");
              setPurgeTarget({ kind: tab, item });
            }}
          >
            Delete permanently
          </button>
        )}
      </div>
    );
  };

  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>Trash</h1>
      <p className={styles.sub}>Items stay here for 14 days, then they are deleted automatically.</p>

      <div className={styles.tabs} role="tablist">
        {[
          ["courses", `Courses (${data.courses.length})`],
          ["modules", `Modules (${data.modules.length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={`${styles.tab} ${tab === k ? styles.tabOn : ""}`}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className={styles.errBox} role="alert">{error}</div>}

      {loading ? (
        <div className={styles.empty}>Loading...</div>
      ) : rows.length === 0 ? (
        !error && <div className={styles.empty}>{EMPTY_TEXT}</div>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Title</th>
                {tab === "modules" && <th>Course</th>}
                <th>{tab === "courses" ? "Kind" : "Type"}</th>
                <th>Deleted by</th>
                <th>Deleted on</th>
                <th>Time left</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => {
                const days = Number(item.daysLeft);
                return (
                  <tr key={item.id}>
                    <td className={styles.cellTitle}>{item.title || "-"}</td>
                    {tab === "modules" && <td>{item.courseTitle || "-"}</td>}
                    <td>{(tab === "courses" ? item.kind : item.contentType) || "-"}</td>
                    <td>{item.deletedBy || "-"}</td>
                    <td>{fmtDate(item.deletedAt)}</td>
                    <td className={days <= 3 ? styles.urgent : undefined}>
                      {Number.isFinite(days) ? `${days} days left` : "-"}
                    </td>
                    <td>{renderActions(item)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {purgeTarget && (
        <div className={styles.overlay} role="dialog" aria-modal="true">
          <div className={styles.modal}>
            <h3>Delete permanently?</h3>
            <p>
              "{purgeTarget.item.title}" and its media will be deleted for good. This cannot be undone. Type DELETE to
              confirm.
            </p>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="DELETE" autoFocus />
            <div className={styles.modalBtns}>
              <button type="button" className={styles.btn} onClick={() => setPurgeTarget(null)} disabled={!!busyKey}>
                Cancel
              </button>
              <button
                type="button"
                className={`${styles.btn} ${styles.danger}`}
                onClick={confirmPurge}
                disabled={typed !== "DELETE" || !!busyKey}
              >
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className={`${styles.notice} ${notice.bad ? styles.noticeErr : ""}`} role="status">
          {notice.text}
        </div>
      )}
    </div>
  );
}
