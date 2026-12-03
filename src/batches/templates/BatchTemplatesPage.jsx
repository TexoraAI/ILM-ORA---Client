"use client";

// Batch templates list. Used in the staff area AND inside the tenant admin's portal, so it takes no props and
// does not require a staff context: the role comes from localStorage "lms_user" (read only, used only to hide
// buttons; the server decides). When a staff context does exist, its permissions are used for staff users.
// Plain text rendering everywhere, no storage writes, nothing is logged.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useStaff } from "@/staff/StaffContext";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { getApiErrorMessage } from "@/services/apiClient";
import {
  deactivateTemplate,
  listLandingCourses,
  listSkills,
  listTemplates,
  updateTemplate,
} from "./templatesApi";
import TemplateDialog, { modeLabel } from "./TemplateDialog";
import CreateBatchDialog from "./CreateBatchDialog";
import shared from "@/staff/leads/leads.module.css";
import styles from "./templates.module.css";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;
const SKELETON_ROWS = 6;
const MAX_CHIPS = 3;
const NOTICE_MS = 6000;

// ----- who is calling -----

// The staff context is optional here: outside the staff area there is no provider and useStaff() throws
// (after its useContext call, so the hook order stays the same on every render).
function useOptionalStaff() {
  try {
    return useStaff();
  } catch (_) {
    return null;
  }
}

// Read only. Returns "staff", "super_admin", "admin" or "" (unknown / nothing stored).
function readRoleHint() {
  try {
    const user = JSON.parse(localStorage.getItem("lms_user") || "null");
    const raw =
      user && typeof user.role === "string"
        ? user.role.trim().toLowerCase()
        : "";
    return raw.replace(/^role_/, "");
  } catch (_) {
    return "";
  }
}

const isPlatform = (t) =>
  t.organizationId === null ||
  t.organizationId === undefined ||
  t.organizationId === "";

// ----- small helpers -----

function normalizePage(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.content)) {
    throw new Error("Unexpected templates response");
  }
  const total = Number(raw.totalElements);
  return {
    content: raw.content.filter(
      (t) => t && typeof t === "object" && t.id !== undefined && t.id !== null,
    ),
    page: Number.isInteger(raw.page) && raw.page >= 0 ? raw.page : 0,
    totalElements: Number.isFinite(total) ? total : raw.content.length,
    totalPages:
      Number.isInteger(raw.totalPages) && raw.totalPages >= 0
        ? raw.totalPages
        : raw.content.length > 0
          ? 1
          : 0,
  };
}

function pickText(value) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

// Landing courses: an array or a paged object with "content". Label: title, else name, else "Course <id>".
function normalizeCourses(raw) {
  const list = Array.isArray(raw)
    ? raw
    : raw && Array.isArray(raw.content)
      ? raw.content
      : [];
  const out = [];
  const seen = new Set();
  list.forEach((item) => {
    if (!item || typeof item !== "object") return;
    if (item.id === undefined || item.id === null || item.id === "") return;
    const id = String(item.id);
    if (seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      label: pickText(item.title) || pickText(item.name) || `Course ${id}`,
    });
  });
  return out;
}

function normalizeSkills(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter((s) => s && typeof s.code === "string" && s.code.trim())
    .map((s) => ({
      code: s.code.trim(),
      name: pickText(s.name) || s.code.trim(),
    }));
}

const DATE_OPTIONS = { day: "2-digit", month: "short", year: "numeric" };
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", DATE_OPTIONS);
}

function ResultsSkeleton() {
  return (
    <div className={styles.skelWrap} aria-hidden="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <div key={i} className={styles.skelRow}>
          <div className={styles.skelLine} style={{ width: "24%" }} />
          <div className={styles.skelLine} style={{ width: "20%" }} />
          <div className={styles.skelLine} style={{ width: "10%" }} />
          <div className={styles.skelLine} style={{ width: "14%" }} />
        </div>
      ))}
    </div>
  );
}

export default function BatchTemplatesPage() {
  const staff = useOptionalStaff();
  const [role, setRole] = useState("");
  useEffect(() => {
    setRole(readRoleHint());
  }, []);

  const superAdmin = staff
    ? Boolean(staff.isSuperAdmin)
    : role === "super_admin";
  const tenantAdmin = !staff && (role === "tenant_admin" || role === "admin");
  const staffCan = (permission) =>
    Boolean(staff && typeof staff.can === "function" && staff.can(permission));

  const mayCreateTemplate =
    superAdmin || tenantAdmin || staffCan("batch_templates:create");
  const mayWrite = (t) => {
    if (superAdmin) return true;
    if (tenantAdmin) return !isPlatform(t); // platform templates are read only for a tenant admin
    return isPlatform(t) && staffCan("batch_templates:edit");
  };
  const mayCreateBatch = (t) =>
    (superAdmin || tenantAdmin) && t.active === true;

  // ----- filters -----
  const [activeOnly, setActiveOnly] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    const typed = searchText.trim();
    if (typed === q) return undefined;
    const timer = setTimeout(() => {
      setQ(typed);
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, q]);

  // ----- list loading (a slow old answer never overwrites a newer one) -----
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const requestRef = useRef(0);

  const load = useCallback(async (f, silent) => {
    const id = ++requestRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const raw = await listTemplates({
        q: f.q,
        page: f.page,
        size: PAGE_SIZE,
        active: f.activeOnly ? true : undefined,
      });
      if (id !== requestRef.current) return;
      setData(normalizePage(raw));
    } catch (err) {
      if (id !== requestRef.current) return;
      setData(null);
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  const silentRef = useRef(false);
  useEffect(() => {
    const silent = silentRef.current;
    silentRef.current = false;
    load({ q, page, activeOnly }, silent);
  }, [load, q, page, activeOnly, tick]);

  useEffect(
    () => () => {
      requestRef.current += 1; // leaving the screen: any answer still on the way is ignored
    },
    [],
  );

  const retry = () => setTick((t) => t + 1);
  const reloadQuietly = () => {
    silentRef.current = true;
    setTick((t) => t + 1);
  };

  // ----- landing courses and skills (best effort for the table, needed by the dialog) -----
  const [courses, setCourses] = useState([]);
  const [coursesState, setCoursesState] = useState("loading"); // loading | ready | failed
  const [skills, setSkills] = useState([]);
  const [skillsState, setSkillsState] = useState("loading");
  const coursesReq = useRef(0);
  const skillsReq = useRef(0);

  const loadCourses = useCallback(() => {
    const id = ++coursesReq.current;
    setCoursesState("loading");
    listLandingCourses()
      .then((raw) => {
        if (id !== coursesReq.current) return;
        setCourses(normalizeCourses(raw));
        setCoursesState("ready");
      })
      .catch(() => {
        if (id === coursesReq.current) setCoursesState("failed");
      });
  }, []);
  const loadSkills = useCallback(() => {
    const id = ++skillsReq.current;
    setSkillsState("loading");
    listSkills()
      .then((raw) => {
        if (id !== skillsReq.current) return;
        setSkills(normalizeSkills(raw));
        setSkillsState("ready");
      })
      .catch(() => {
        if (id === skillsReq.current) setSkillsState("failed");
      });
  }, []);

  useEffect(() => {
    loadCourses();
    loadSkills();
    return () => {
      coursesReq.current += 1;
      skillsReq.current += 1;
    };
  }, [loadCourses, loadSkills]);

  const courseTitles = useMemo(() => {
    const map = {};
    courses.forEach((c) => {
      map[c.id] = c.label;
    });
    return map;
  }, [courses]);
  const skillNames = useMemo(() => {
    const map = {};
    skills.forEach((s) => {
      map[s.code] = s.name;
    });
    return map;
  }, [skills]);

  // ----- dialogs and notices -----
  const [editor, setEditor] = useState(null); // null | { template: object | null }
  const [batchFor, setBatchFor] = useState(null); // template
  const [toggle, setToggle] = useState(null); // { template, activate }
  const [toggleBusy, setToggleBusy] = useState(false);
  const [toggleError, setToggleError] = useState("");
  const toggleSending = useRef(false);
  const [notice, setNotice] = useState("");
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const saved = (template, wasEdit) => {
    setEditor(null);
    setNotice(wasEdit ? "Template saved." : "Template created.");
    reloadQuietly();
  };

  const confirmToggle = async () => {
    if (toggleSending.current || !toggle) return;
    const { template, activate } = toggle;
    toggleSending.current = true;
    setToggleBusy(true);
    setToggleError("");
    try {
      if (activate) await updateTemplate(template.id, { active: true });
      else await deactivateTemplate(template.id);
      if (!mountedRef.current) return;
      setToggle(null);
      setNotice(activate ? "Template activated." : "Template deactivated.");
      reloadQuietly();
    } catch (err) {
      if (!mountedRef.current) return;
      setToggleError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      toggleSending.current = false;
      if (mountedRef.current) setToggleBusy(false);
    }
  };

  const closeToggle = () => {
    if (toggleSending.current) return;
    setToggle(null);
    setToggleError("");
  };

  // ----- render -----
  const rows = data ? data.content : [];
  const currentPage = data ? data.page : page;
  const totalPages = data ? Math.max(data.totalPages, 1) : 1;
  const hasPrev = currentPage > 0;
  const hasNext = data ? currentPage + 1 < data.totalPages : false;
  const countText =
    data && !loading && !error
      ? `${data.totalElements} ${data.totalElements === 1 ? "template" : "templates"}`
      : "";
  const showActions = rows.some((t) => mayWrite(t) || mayCreateBatch(t));
  const filtered = Boolean(q) || !activeOnly;

  const clearSearch = () => {
    setSearchText("");
    setQ("");
    setPage(0);
  };

  return (
    <>
      <div className={styles.root}>
        <div className={styles.header}>
          <div className={styles.headerText}>
            <h1 className={styles.title}>Batch templates</h1>
            {countText ? <p className={styles.subtitle}>{countText}</p> : null}
          </div>
          {mayCreateTemplate ? (
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() => setEditor({ template: null })}
            >
              <Plus size={16} aria-hidden="true" />
              New template
            </button>
          ) : null}
        </div>

        {notice ? (
          <div className={styles.notice} role="status">
            <Check size={16} aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        <div className={styles.filters}>
          <div className={styles.searchBox}>
            <Search
              size={16}
              className={styles.searchIcon}
              aria-hidden="true"
            />
            <input
              type="search"
              className={styles.searchInput}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search templates"
              aria-label="Search templates"
              autoComplete="off"
            />
            {searchText ? (
              <button
                type="button"
                className={styles.searchClear}
                onClick={clearSearch}
                aria-label="Clear search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <label className={styles.toggleLabel}>
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => {
                setActiveOnly(e.target.checked);
                setPage(0);
              }}
            />
            <span>Active only</span>
          </label>
        </div>

        <section aria-busy={loading} aria-label="Template results">
          {loading ? (
            <ResultsSkeleton />
          ) : error ? (
            <div className={styles.errorBox} role="alert">
              <p className={styles.errorText}>{error}</p>
              <button type="button" className={styles.btnGhost} onClick={retry}>
                Retry
              </button>
            </div>
          ) : rows.length === 0 ? (
            <div className={styles.emptyBox}>
              {currentPage > 0 ? (
                <>
                  <p className={styles.emptyTitle}>
                    There are no templates on this page
                  </p>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() => setPage(0)}
                  >
                    Go to first page
                  </button>
                </>
              ) : (
                <>
                  <p className={styles.emptyTitle}>
                    {filtered ? "No templates match" : "No templates yet"}
                  </p>
                  {filtered && q ? (
                    <button
                      type="button"
                      className={styles.btnGhost}
                      onClick={clearSearch}
                    >
                      Clear search
                    </button>
                  ) : null}
                </>
              )}
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <caption className={styles.srOnly}>Batch templates</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Landing course</th>
                    <th scope="col">Duration (days)</th>
                    <th scope="col">Capacity</th>
                    <th scope="col">Mode</th>
                    <th scope="col">Required skills</th>
                    <th scope="col">Scope</th>
                    <th scope="col">Status</th>
                    <th scope="col">Updated</th>
                    {showActions ? <th scope="col">Actions</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => {
                    const codes = Array.isArray(t.requiredSkills)
                      ? t.requiredSkills.filter(
                          (c) => typeof c === "string" && c.trim(),
                        )
                      : [];
                    const extra = codes.length - MAX_CHIPS;
                    const landingId =
                      t.landingCourseId === null ||
                      t.landingCourseId === undefined
                        ? ""
                        : String(t.landingCourseId);
                    const write = mayWrite(t);
                    const makeBatch = mayCreateBatch(t);
                    const active = t.active === true;
                    return (
                      <tr key={t.id}>
                        <td className={styles.cellMain} data-label="Name">
                          <span className={styles.rowName}>
                            {t.name || "Unnamed template"}
                          </span>
                        </td>
                        <td data-label="Landing course">
                          {landingId ? (
                            <span className={styles.plainText}>
                              {courseTitles[landingId] || landingId}
                            </span>
                          ) : (
                            <span className={styles.muted}>—</span>
                          )}
                        </td>
                        <td data-label="Duration (days)">
                          {t.durationDays ?? (
                            <span className={styles.muted}>—</span>
                          )}
                        </td>
                        <td data-label="Capacity">
                          {t.capacity ?? (
                            <span className={styles.muted}>—</span>
                          )}
                        </td>
                        <td data-label="Mode">
                          {t.mode ? (
                            <span className={styles.chipMode}>
                              {modeLabel(t.mode)}
                            </span>
                          ) : (
                            <span className={styles.muted}>—</span>
                          )}
                        </td>
                        <td data-label="Required skills">
                          {codes.length === 0 ? (
                            <span className={styles.muted}>—</span>
                          ) : (
                            <ul className={styles.chipList}>
                              {codes.slice(0, MAX_CHIPS).map((code) => (
                                <li key={code} className={styles.chip}>
                                  {skillNames[code] || code}
                                </li>
                              ))}
                              {extra > 0 ? (
                                <li className={styles.chipMore}>+{extra}</li>
                              ) : null}
                            </ul>
                          )}
                        </td>
                        <td data-label="Scope">
                          <span
                            className={
                              isPlatform(t)
                                ? styles.chipPlatform
                                : styles.chipOrg
                            }
                          >
                            {isPlatform(t)
                              ? "Platform"
                              : superAdmin
                                ? "Organization"
                                : "Your organization"}
                          </span>
                        </td>
                        <td data-label="Status">
                          <span
                            className={
                              active ? styles.chipActive : styles.chipInactive
                            }
                          >
                            {active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td data-label="Updated" className={styles.cellDate}>
                          {formatDate(t.updatedAt)}
                        </td>
                        {showActions ? (
                          <td
                            className={styles.cellActions}
                            data-label="Actions"
                          >
                            <div className={styles.actions}>
                              {write ? (
                                <button
                                  type="button"
                                  className={styles.btnSmall}
                                  onClick={() => setEditor({ template: t })}
                                >
                                  Edit
                                </button>
                              ) : null}
                              {write ? (
                                <button
                                  type="button"
                                  className={styles.btnSmall}
                                  onClick={() => {
                                    setToggleError("");
                                    setToggle({
                                      template: t,
                                      activate: !active,
                                    });
                                  }}
                                >
                                  {active ? "Deactivate" : "Activate"}
                                </button>
                              ) : null}
                              {makeBatch ? (
                                <button
                                  type="button"
                                  className={styles.btnSmallPrimary}
                                  onClick={() => setBatchFor(t)}
                                >
                                  Create batch
                                </button>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {!loading && !error && data && (rows.length > 0 || currentPage > 0) ? (
          <div className={styles.pager}>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={() => setPage(currentPage - 1)}
              disabled={!hasPrev}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Previous
            </button>
            <span className={styles.pagerText}>
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={() => setPage(currentPage + 1)}
              disabled={!hasNext}
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Dialogs sit outside the themed wrapper: the shared dialog frame is always light. */}
      {editor ? (
        <TemplateDialog
          template={editor.template}
          courses={courses}
          coursesState={coursesState}
          onRetryCourses={loadCourses}
          skills={skills}
          skillsState={skillsState}
          onRetrySkills={loadSkills}
          onClose={() => setEditor(null)}
          onDone={saved}
        />
      ) : null}

      {batchFor ? (
        <CreateBatchDialog
          template={batchFor}
          onClose={() => setBatchFor(null)}
        />
      ) : null}

      {toggle ? (
        <DialogShell
          title={
            toggle.activate
              ? "Activate this template?"
              : "Deactivate this template?"
          }
          onClose={closeToggle}
          busy={toggleBusy}
          footer={
            <>
              <button
                type="button"
                className={shared.btnGhost}
                onClick={closeToggle}
                disabled={toggleBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className={shared.btnPrimary}
                onClick={confirmToggle}
                disabled={toggleBusy}
              >
                {toggleBusy
                  ? "Saving…"
                  : toggle.activate
                    ? "Yes, activate"
                    : "Yes, deactivate"}
              </button>
            </>
          }
        >
          {toggleError ? (
            <div className={shared.dialogError} role="alert">
              <span>{toggleError}</span>
            </div>
          ) : null}
          <p className={styles.dialogText}>
            <strong className={styles.plainText}>
              {toggle.template.name || "Unnamed template"}
            </strong>
            {toggle.activate
              ? " will be available again for creating batches."
              : " can no longer be used to create new batches. Batches that already exist are not changed."}
          </p>
        </DialogShell>
      ) : null}
    </>
  );
}
