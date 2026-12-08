"use client";

// Catalog course detail (staff): header + landing course, items with Free/Pro switch, add item.
// No module quota or tier-limit text here on purpose.
// TODO 4c: restrict to catalog permission (today every STAFF user can use this screen).
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import {
  getCourse, listItems, listLandingCourses, setLandingCourse, setAccessType, setCourseStatus, statusToneKey, landingLabel, errorText,
} from "./catalogApi";
import AddItemForm from "./AddItemForm";
import m from "@/staff/manager/manager.module.css";
import c from "./catalog.module.css";

// embedded: shown inside the docked panel of the catalog list (no back link).
export default function CatalogCourseDetail({ courseId, embedded = false }) {
  const [course, setCourse] = useState(null);
  const [items, setItems] = useState(null);
  const [landingList, setLandingList] = useState([]);
  const [landingError, setLandingError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [itemsError, setItemsError] = useState("");
  const [selected, setSelected] = useState("");
  const [savingLanding, setSavingLanding] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyIds, setBusyIds] = useState({});
  const [statusBusy, setStatusBusy] = useState(false);
  const [notReady, setNotReady] = useState("");   // backend message of a 409 NOT_READY, shown with "Activate anyway"
  const reqRef = useRef(0);

  const loadItems = useCallback(async () => {
    try {
      const list = await listItems(courseId);
      setItems(list);
      setItemsError("");
    } catch (err) {
      setItemsError(errorText(err));
    }
  }, [courseId]);

  const load = useCallback(async () => {
    const id = ++reqRef.current;
    setLoading(true);
    setError("");
    try {
      const co = await getCourse(courseId);
      if (id !== reqRef.current) return;
      setCourse(co);
      setSelected(co?.landingCourseId ? String(co.landingCourseId) : "");
    } catch (err) {
      if (id !== reqRef.current) return;
      setError(errorText(err));
      setLoading(false);
      return;
    }
    setLoading(false);
    loadItems();
    try {
      const f = await listLandingCourses();
      if (id === reqRef.current) { setLandingList(f); setLandingError(""); }
    } catch (err) {
      if (id === reqRef.current) setLandingError(`Could not load landing courses: ${errorText(err)}`);
    }
  }, [courseId, loadItems]);

  useEffect(() => {
    load();
    return () => { reqRef.current += 1; };
  }, [load]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const saveLanding = async (clear) => {
    if (savingLanding) return;
    const value = clear ? null : selected ? Number(selected) : null;
    if (!clear && value === null) { setActionError("Choose a landing course first, or use Clear."); return; }
    setSavingLanding(true);
    setActionError("");
    try {
      const updated = await setLandingCourse(courseId, value);
      setCourse((prev) => ({ ...(prev || {}), ...(updated && typeof updated === "object" ? updated : {}), landingCourseId: value }));
      if (clear) setSelected("");
      setNotice(clear ? "Landing course cleared." : "Landing course saved.");
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setSavingLanding(false);
    }
  };

  // P4P: change the course status. Archive and Set to draft ask first (window.confirm).
  const changeStatus = async (next, confirm = false) => {
    if (statusBusy) return;
    if (!confirm && next === "ARCHIVED" && !window.confirm("Archive this course?")) return;
    if (!confirm && next === "DRAFT" && !window.confirm("Set this course to draft? Students will lose access while it is not active.")) return;
    setStatusBusy(true);
    setActionError("");
    setNotReady("");
    try {
      const updated = await setCourseStatus(courseId, next, confirm);
      setCourse((prev) => ({ ...(prev || {}), ...(updated && typeof updated === "object" ? updated : {}), status: updated?.status || next }));
      setNotice(`Course status is now ${updated?.status || next}.`);
    } catch (err) {
      const data = err?.response?.data;
      if (err?.response?.status === 409 && data?.code === "NOT_READY") {
        setNotReady(typeof data.message === "string" && data.message.trim() ? data.message : "This course is not ready to be activated.");
      } else {
        setActionError(errorText(err));
      }
    } finally {
      setStatusBusy(false);
    }
  };

  // Optimistic Free/Pro: change first, roll back and show the message if the call fails.
  const flip = async (item, next) => {
    if (busyIds[item.id] || item.accessType === next) return;
    const before = item.accessType;
    setActionError("");
    setBusyIds((b) => ({ ...b, [item.id]: true }));
    setItems((list) => list.map((x) => (x.id === item.id ? { ...x, accessType: next } : x)));
    try {
      await setAccessType(item.id, next);
    } catch (err) {
      setItems((list) => list.map((x) => (x.id === item.id ? { ...x, accessType: before } : x)));
      setActionError(`Could not change "${item.title}": ${errorText(err)}`);
    } finally {
      setBusyIds((b) => { const n = { ...b }; delete n[item.id]; return n; });
    }
  };

  const list = items || [];
  const free = list.filter((x) => x.accessType === "FREE").length;
  const pro = list.filter((x) => x.accessType === "PRO").length;
  const notSet = list.length - free - pro;

  return (
    <div className={m.page}>
      {!embedded && (
        <Link href="/staff/catalog" className={c.backLink}>
        <ArrowLeft size={14} aria-hidden="true" /> Catalog courses
      </Link>
      )}

      {error ? (
        <div className={m.errorBox} role="alert">
          <p className={m.errorText}>{error}</p>
          <button type="button" className={m.btnGhost} onClick={() => load()}>Retry</button>
        </div>
      ) : loading || !course ? (
        <div className={m.skelWrap} aria-hidden="true">
          <div className={m.skelRow}>
            <div className={m.skelLine} style={{ width: "40%" }} />
            <div className={m.skelLine} style={{ width: "15%" }} />
          </div>
        </div>
      ) : (
        <>
          <div className={m.header}>
            <div className={m.headerText}>
              <h1 className={m.title}>{course.title}</h1>
              <p className={m.subtitle}>
                <span className={`${m.badge} ${m[`tone_${statusToneKey(course.status)}`] || m.tone_gray}`}>{course.status || "—"}</span>
                {course.category ? ` · ${course.category}` : ""}
              </p>
            </div>
            <div className={m.headerActions}>
              {course.status === "DRAFT" ? (
                <button type="button" className={m.btnPrimary} disabled={statusBusy} onClick={() => changeStatus("ACTIVE")}>
                  {statusBusy ? "Working…" : "Activate"}
                </button>
              ) : null}
              {course.status === "ACTIVE" ? (
                <>
                  <button type="button" className={m.btnGhost} disabled={statusBusy} onClick={() => changeStatus("DRAFT")}>Set to draft</button>
                  <button type="button" className={m.btnGhost} disabled={statusBusy} onClick={() => changeStatus("ARCHIVED")}>Archive</button>
                </>
              ) : null}
              {course.status === "ARCHIVED" ? (
                <button type="button" className={m.btnGhost} disabled={statusBusy} onClick={() => changeStatus("DRAFT")}>Back to draft</button>
              ) : null}
            </div>
          </div>

          {notReady ? (
            <div className={m.errorBox} role="alert">
              <p className={m.errorText}>{notReady}</p>
              <button type="button" className={m.btnPrimary} disabled={statusBusy} onClick={() => changeStatus("ACTIVE", true)}>Activate anyway</button>
              <button type="button" className={m.btnGhost} disabled={statusBusy} onClick={() => setNotReady("")}>Dismiss</button>
            </div>
          ) : null}

          {notice ? (
            <div className={m.notice} role="status">
              <Check size={16} aria-hidden="true" />
              <span className={m.noticeText}>{notice}</span>
              <button type="button" className={m.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {actionError ? (
            <div className={m.errorBox} role="alert">
              <p className={m.errorText}>{actionError}</p>
              <button type="button" className={m.btnGhost} onClick={() => setActionError("")}>Dismiss</button>
            </div>
          ) : null}

          <section className={c.card}>
            <h2 className={c.cardTitle}>Landing course</h2>
            <div className={c.inlineRow}>
              <select className={c.select} aria-label="Landing course" value={selected} disabled={savingLanding} onChange={(e) => setSelected(e.target.value)}>
                <option value="">Not linked</option>
                {landingList.map((f) => (
                  <option key={f.id} value={String(f.id)}>{landingLabel(f)}</option>
                ))}
                {course.landingCourseId && !landingList.some((f) => String(f.id) === String(course.landingCourseId)) ? (
                  <option value={String(course.landingCourseId)}>Course #{course.landingCourseId}</option>
                ) : null}
              </select>
              <button type="button" className={m.btnPrimary} disabled={savingLanding} onClick={() => saveLanding(false)}>
                {savingLanding ? "Saving…" : "Save"}
              </button>
              <button type="button" className={m.btnGhost} disabled={savingLanding || !course.landingCourseId} onClick={() => saveLanding(true)}>
                Clear
              </button>
            </div>
            {landingError ? <p className={c.fieldError}>{landingError}</p> : null}
          </section>

          <section className={c.card}>
            <h2 className={c.cardTitle}>Items</h2>
            {itemsError ? (
              <div className={m.errorBox} role="alert">
                <p className={m.errorText}>{itemsError}</p>
                <button type="button" className={m.btnGhost} onClick={() => loadItems()}>Retry</button>
              </div>
            ) : items === null ? (
              <div className={m.skelWrap} aria-hidden="true">
                <div className={m.skelRow}><div className={m.skelLine} style={{ width: "50%" }} /></div>
              </div>
            ) : list.length === 0 ? (
              <p className={m.muted}>No items yet. Add the first one below.</p>
            ) : (
              <>
                <p className={c.summary}>{free} free, {pro} pro, {notSet} not set</p>
                <div className={m.tableWrap}>
                  <table className={m.table}>
                    <thead>
                      <tr>
                        <th scope="col">Title</th>
                        <th scope="col">Type</th>
                        <th scope="col">Access</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((it) => (
                        <tr key={it.id}>
                          <td data-label="Title" className={m.cellMain}><span className={m.cellName}>{it.title}</span></td>
                          <td data-label="Type">{it.contentType}</td>
                          <td data-label="Access">
                            <div className={c.switch} role="group" aria-label={`Free or Pro for ${it.title}`}>
                              <button type="button" disabled={!!busyIds[it.id]} className={`${c.switchBtn} ${it.accessType === "FREE" ? c.switchOnFree : ""}`} onClick={() => flip(it, "FREE")}>Free</button>
                              <button type="button" disabled={!!busyIds[it.id]} className={`${c.switchBtn} ${it.accessType === "PRO" ? c.switchOnPro : ""}`} onClick={() => flip(it, "PRO")}>Pro</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <AddItemForm courseId={courseId} onItemAdded={loadItems} />
        </>
      )}
    </div>
  );
}
