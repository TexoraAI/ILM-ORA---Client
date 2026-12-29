"use client";

// The "Batches" screen of the organization admin (/admin/batches): the main place to see and manage batches.
// Opened from the admin sidebar entry "Batches" through ilmDemoContentRegistry.js.
// - lists the batches of the organization (GET /batch/admin/batches, one call; no call per row);
// - a batch made with the old form (no course, dates or mode) shows "Needs details" and an "Edit details" action;
// - a row opens BatchDetails (ONE call for the trainer and the students, made when the details open);
// - "Create batch" opens the existing CreateBatchForm in a dialog; nothing is rebuilt;
// - trainers and students are added in Members: this screen only sends the admin to /admin/members.
// The list is served from a server cache (batches:org). After a successful save the answer of the server is laid
// over the row (savedRef) until the list itself carries a newer updatedAt, so an edit shows even when the
// cached list is older. Never logs, never stores anything, adds no dependency.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@/lib/routerCompat";
import { getBranches } from "@/services/batchService";
import CreateBatchForm from "@/batches/create/CreateBatchForm";
import { readBatchError } from "@/batches/create/batchErrors";
import BatchDialog from "./BatchDialog";
import BatchDetails, { StatusChip } from "./BatchDetails";
import { listBatches } from "./batchesApi";
import {
  MODE_LABELS,
  STATUS_FILTERS,
  formatDates,
  mergeSaved,
  needsDetails,
  normalizeBatch,
  sortNewestFirst,
} from "./batchView";
import styles from "./batches.module.css";

const LIST_ERROR = "Batches could not be loaded.";
const LIST_FORBIDDEN = "You do not have access to the batch list.";

function toBranchList(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.content)) return data.content;
  return [];
}

export default function BatchesPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState(null); // raw rows from the server, null until the first answer
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [needsOnly, setNeedsOnly] = useState(false);
  const [selected, setSelected] = useState(null); // { id, mode: "view" | "edit" }
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [branches, setBranches] = useState({ ready: false, list: [] });

  const reqRef = useRef(0);
  const mountedRef = useRef(true);
  const savedRef = useRef(new Map()); // batch id -> answer of PUT .../details

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Lays saved answers over rows the server list has not caught up with yet (see the header comment).
  const applySaved = useCallback((list) => {
    if (savedRef.current.size === 0) return list;
    return list.map((row) => {
      const key = row && typeof row === "object" ? String(row.id) : "";
      const saved = savedRef.current.get(key);
      if (!saved) return row;
      const fresh =
        typeof row.updatedAt === "string" && typeof saved.updatedAt === "string" && row.updatedAt >= saved.updatedAt;
      if (fresh) {
        savedRef.current.delete(key);
        return row;
      }
      return mergeSaved(row, saved);
    });
  }, []);

  const load = useCallback(async () => {
    const id = ++reqRef.current;
    setLoading(true);
    setError("");
    try {
      const list = await listBatches();
      if (id !== reqRef.current || !mountedRef.current) return;
      setItems(applySaved(list));
    } catch (err) {
      if (id !== reqRef.current || !mountedRef.current) return;
      const status = err && err.response ? err.response.status : 0;
      setError(status === 403 ? LIST_FORBIDDEN : LIST_ERROR);
    } finally {
      if (id === reqRef.current && mountedRef.current) setLoading(false);
    }
  }, [applySaved]);

  useEffect(() => {
    load();
  }, [load]);

  // The branches for the create form are loaded once each time the dialog opens.
  useEffect(() => {
    if (!createOpen) return undefined;
    let alive = true;
    setBranches({ ready: false, list: [] });
    (async () => {
      let list = [];
      try {
        const res = await getBranches();
        list = toBranchList(res && res.data !== undefined ? res.data : res);
      } catch (ignored) {
        list = []; // the form then uses the automatic default branch
      }
      if (alive) setBranches({ ready: true, list });
    })();
    return () => {
      alive = false;
    };
  }, [createOpen]);

  // Opens /admin/members. Inside the demo shell the page is chosen with ?section=<path> (see IlmDemoSidebar.jsx),
  // so that parameter is changed there; anywhere else it is a normal navigation to the path.
  const goToMembers = useCallback(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("section")) {
        url.searchParams.set("section", "/admin/members");
        navigate(`${url.pathname}${url.search}`);
        return;
      }
    } catch (ignored) {
      // fall through to the plain path
    }
    try {
      navigate("/admin/members");
    } catch (ignored) {
      // nothing else to try
    }
  }, [navigate]);

  const batches = useMemo(() => {
    if (!items) return [];
    const rows = [];
    items.forEach((raw) => {
      const row = normalizeBatch(raw);
      if (row) rows.push(row);
    });
    return sortNewestFirst(rows);
  }, [items]);

  const needsCount = useMemo(() => batches.filter(needsDetails).length, [batches]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (needsOnly && !needsDetails(b)) return false;
      if (q && !b.code.toLowerCase().includes(q) && !b.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [batches, search, statusFilter, needsOnly]);

  const selectedBatch = useMemo(
    () => (selected ? batches.find((b) => String(b.id) === String(selected.id)) || null : null),
    [batches, selected],
  );

  const filtersOn = search.trim() !== "" || statusFilter !== "ALL" || needsOnly;

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setNeedsOnly(false);
  };

  const openDetails = (id, mode) => setSelected({ id, mode });
  const closeDetails = () => setSelected(null);

  const onDetailsSaved = (dto) => {
    if (selected && dto && typeof dto === "object") {
      savedRef.current.set(String(selected.id), dto);
      setItems((prev) =>
        prev ? prev.map((row) => (row && String(row.id) === String(selected.id) ? mergeSaved(row, dto) : row)) : prev,
      );
    }
    load();
  };

  const openCreate = () => {
    setCreateError("");
    setCreateOpen(true);
  };
  const closeCreate = () => {
    setCreateOpen(false);
    setCreateError("");
  };

  const onCreateError = (err) => {
    setCreateError(err ? readBatchError(err).text : "");
  };

  const onCreateGoToMembers = () => {
    closeCreate();
    goToMembers();
  };

  const firstLoad = items === null;

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Batches</h1>
          <p className={styles.intro}>Create a batch, then add the trainer and the employees. To add new people to your organisation, use Members.</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btnPrimary} onClick={openCreate}>
            Create batch
          </button>
          <button type="button" className={styles.btnGhost} onClick={goToMembers}>
            Go to Members
          </button>
        </div>
      </div>

      {firstLoad && loading ? (
        <div className={styles.tableWrap} aria-busy="true" aria-label="Loading batches">
          <div className={styles.skel} />
          <div className={`${styles.skel} ${styles.skelShort}`} />
          <div className={styles.skel} />
        </div>
      ) : firstLoad && error ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{error}</p>
          {error === LIST_FORBIDDEN ? null : (
            <button type="button" className={styles.btnLink} onClick={load}>
              Retry
            </button>
          )}
        </div>
      ) : firstLoad ? null : (
        <>
          {error ? (
            <div className={styles.errBox} role="alert">
              <p className={styles.errText}>{error}</p>
              {error === LIST_FORBIDDEN ? null : (
                <button type="button" className={styles.btnLink} onClick={load} disabled={loading}>
                  Retry
                </button>
              )}
            </div>
          ) : null}

          {batches.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyText}>No batches yet. Create your first batch.</p>
              <button type="button" className={styles.btnPrimary} onClick={openCreate}>
                Create batch
              </button>
            </div>
          ) : (
            <>
              <div className={styles.toolbar}>
                <input
                  type="search"
                  className={`${styles.input} ${styles.search}`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by code or name"
                  aria-label="Search batches by code or name"
                  autoComplete="off"
                />
                <div className={styles.pills} role="group" aria-label="Filter by status">
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`${styles.pill} ${statusFilter === f.id ? styles.pillActive : ""}`}
                      aria-pressed={statusFilter === f.id}
                      onClick={() => setStatusFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className={`${styles.pill} ${styles.pillWarn} ${needsOnly ? styles.pillActive : ""}`}
                  aria-pressed={needsOnly}
                  onClick={() => setNeedsOnly((v) => !v)}
                >
                  {`Needs details (${needsCount})`}
                </button>
              </div>

              <p className={styles.count} aria-live="polite">
                {visible.length === batches.length
                  ? `${batches.length} ${batches.length === 1 ? "batch" : "batches"}`
                  : `${visible.length} of ${batches.length} batches`}
              </p>

              {visible.length === 0 ? (
                <div className={styles.empty}>
                  <p className={styles.emptyText}>No batches match your search or filters.</p>
                  {filtersOn ? (
                    <button type="button" className={styles.btnGhost} onClick={clearFilters}>
                      Clear filters
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th scope="col">Code</th>
                        <th scope="col">Name</th>
                        <th scope="col">Course</th>
                        <th scope="col">Dates</th>
                        <th scope="col">Mode</th>
                        <th scope="col">Capacity</th>
                        <th scope="col">Trainer</th>
                        <th scope="col">Status</th>
                        <th scope="col">
                          <span className={styles.srOnly}>Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((b) => {
                        const dates = formatDates(b);
                        return (
                          <tr key={String(b.id)} className={styles.dataRow} onClick={() => openDetails(b.id, "view")}>
                            <td data-label="Code">
                              <button
                                type="button"
                                className={styles.codeBtn}
                                aria-label={`Open details of ${b.name || b.code || "this batch"}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDetails(b.id, "view");
                                }}
                              >
                                {b.code || "No code"}
                              </button>
                            </td>
                            <td data-label="Name">{b.name || <span className={styles.muted}>No name</span>}</td>
                            <td data-label="Course">{b.course || <span className={styles.muted}>Not linked</span>}</td>
                            <td data-label="Dates">{dates || <span className={styles.muted}>No dates</span>}</td>
                            <td data-label="Mode">
                              {MODE_LABELS[b.mode] || <span className={styles.muted}>Not set</span>}
                            </td>
                            <td data-label="Capacity">
                              {b.capacity !== null ? b.capacity : <span className={styles.muted}>-</span>}
                            </td>
                            <td data-label="Trainer">
                              {b.trainerEmail || <span className={styles.muted}>No trainer yet</span>}
                            </td>
                            <td data-label="Status">
                              <span className={styles.statusCell}>
                                <StatusChip status={b.status} />
                                {needsDetails(b) ? <span className={styles.badge}>Needs details</span> : null}
                              </span>
                            </td>
                            <td className={styles.cellActions}>
                              <button
                                type="button"
                                className={`${styles.btnLink} ${styles.btnSmall}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDetails(b.id, "edit");
                                }}
                              >
                                Edit details
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      )}

      {selectedBatch ? (
        <BatchDetails
          key={`${String(selectedBatch.id)}-${selected.mode}`}
          batch={selectedBatch}
          initialMode={selected.mode}
          onClose={closeDetails}
          onSaved={onDetailsSaved}
          onGoToMembers={goToMembers}
          onChanged={load}
        />
      ) : null}

      {createOpen ? (
        <BatchDialog title="Create batch" onClose={closeCreate}>
          {createError ? (
            <div className={styles.errBox} role="alert">
              <p className={styles.errText}>{createError}</p>
            </div>
          ) : null}
          {branches.ready ? (
            <CreateBatchForm
              branches={branches.list}
              onSubmitted={() => load()}
              onError={onCreateError}
              onCancel={closeCreate}
              onGoToMembers={onCreateGoToMembers}
            />
          ) : (
            <div aria-busy="true" aria-label="Loading">
              <div className={styles.skel} />
              <div className={`${styles.skel} ${styles.skelShort}`} />
            </div>
          )}
        </BatchDialog>
      ) : null}
    </div>
  );
}
