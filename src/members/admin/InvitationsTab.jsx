"use client";

// Invitations tab: status filter, paged table (20 per page), Cancel on PENDING rows.
import { useCallback, useEffect, useRef, useState } from "react";
import { cancelInvitation, listInvitations } from "@/members/membersApi";
import ConfirmDialog, { Pager, RoleChip, StatusChip, describeError, formatDate } from "./ConfirmDialog";
import styles from "./members.module.css";

const PAGE_SIZE = 20;
const FILTERS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "DECLINED", label: "Declined" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];

function readPage(data) {
  const items = Array.isArray(data) ? data : data && Array.isArray(data.content) ? data.content : [];
  const clean = items.filter((x) => x && typeof x === "object" && x.id !== undefined && x.id !== null);
  const totalPages = data && Number.isFinite(Number(data.totalPages)) ? Number(data.totalPages) : 1;
  const totalElements =
    data && Number.isFinite(Number(data.totalElements)) ? Number(data.totalElements) : clean.length;
  return { items: clean, totalPages, totalElements };
}

export default function InvitationsTab({ onChanged }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [load, setLoad] = useState({ status: "loading", items: [], totalPages: 1, totalElements: 0, message: "" });
  const [notice, setNotice] = useState("");
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const reqId = useRef(0);
  const busyRef = useRef(false);
  const mounted = useRef(true);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((s) => ({ ...s, status: "loading", message: "" }));
    listInvitations({ status: status || undefined, page, size: PAGE_SIZE })
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        const p = readPage(data);
        // Last row of the last page was removed from view: step back one page.
        if (p.items.length === 0 && page > 0 && page >= p.totalPages) {
          setPage(Math.max(0, p.totalPages - 1));
          return;
        }
        setLoad({ status: "ready", ...p, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setLoad({ status: "error", items: [], totalPages: 1, totalElements: 0, message: describeError(err, "list").message });
      });
  }, [status, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      reqId.current += 1;
    };
  }, []);

  async function confirmCancel() {
    if (!cancelling || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setDialogError("");
    try {
      await cancelInvitation(cancelling.id);
      if (!mounted.current) return;
      setCancelling(null);
      setNotice("Invitation cancelled.");
      fetchList();
      if (onChanged) onChanged();
    } catch (err) {
      if (!mounted.current) return;
      setDialogError(describeError(err, "cancel").message);
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function closeDialog() {
    if (busyRef.current) return;
    setCancelling(null);
    setDialogError("");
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
        <div className={styles.statusFilter} role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={status === f.value}
              className={`${styles.filterBtn} ${status === f.value ? styles.filterBtnActive : ""}`}
              onClick={() => {
                if (status === f.value) return;
                setStatus(f.value);
                setPage(0);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {load.status === "loading" ? (
        <div className={styles.card} aria-busy="true" aria-label="Loading invitations">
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

      {load.status === "ready" && load.items.length === 0 ? <div className={styles.empty}>No invitations</div> : null}

      {load.status === "ready" && load.items.length > 0 ? (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Batch</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                  <th scope="col">Expires</th>
                  <th scope="col">Responded</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {load.items.map((inv) => (
                  <tr key={String(inv.id)}>
                    <td data-label="Email">{typeof inv.email === "string" && inv.email ? inv.email : "—"}</td>
                    <td data-label="Role">
                      <RoleChip role={inv.role} />
                    </td>
                    <td data-label="Batch">{typeof inv.batchRef === "string" && inv.batchRef ? inv.batchRef : "—"}</td>
                    <td data-label="Status">
                      <StatusChip status={inv.status} />
                    </td>
                    <td data-label="Created">{formatDate(inv.createdAt)}</td>
                    <td data-label="Expires">{formatDate(inv.expiresAt)}</td>
                    <td data-label="Responded">{formatDate(inv.respondedAt)}</td>
                    <td data-label="Actions" className={styles.cellActions}>
                      {String(inv.status).toUpperCase() === "PENDING" ? (
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnOutlineDanger} ${styles.btnSmall}`}
                          onClick={() => {
                            setNotice("");
                            setDialogError("");
                            setCancelling(inv);
                          }}
                        >
                          Cancel
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager
            page={page}
            totalPages={load.totalPages}
            totalElements={load.totalElements}
            disabled={false}
            onPage={(p) => setPage(Math.max(0, p))}
          />
        </>
      ) : null}

      {cancelling ? (
        <ConfirmDialog
          title="Cancel this invitation?"
          text="The person will not be able to accept it anymore, and the seat it reserved is released."
          confirmLabel="Cancel invitation"
          cancelLabel="Keep it"
          danger
          busy={busy}
          error={dialogError}
          onConfirm={confirmCancel}
          onCancel={closeDialog}
        />
      ) : null}
    </div>
  );
}
