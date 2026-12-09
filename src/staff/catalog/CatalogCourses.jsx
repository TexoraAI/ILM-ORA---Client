
"use client";

// Catalog courses (staff). List + "New catalog course". Row click opens the detail screen.
// Item count is skipped on purpose: it would need one GET /content/course/{id} per row.
// TODO 4c: restrict to catalog permission (today every STAFF user can use this screen).
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Plus, X } from "lucide-react";
import { listCatalogCourses, listLandingCourses, landingLabel, errorText, statusToneKey } from "./catalogApi";
import NewCatalogCourseDialog from "./NewCatalogCourseDialog";
import CatalogCourseDetail from "./CatalogCourseDetail";
import DockLayout from "@/staff/ui/DockLayout";
import m from "@/staff/manager/manager.module.css";
import c from "./catalog.module.css";

export default function CatalogCourses() {
  const [items, setItems] = useState(null);
  const [landing, setLanding] = useState({}); // id -> title
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const reqRef = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqRef.current;
    setLoading(true);
    setError("");
    try {
      const list = await listCatalogCourses();
      if (id !== reqRef.current) return;
      setItems(list);
    } catch (err) {
      if (id !== reqRef.current) return;
      setItems(null);
      setError(errorText(err));
    } finally {
      if (id === reqRef.current) setLoading(false);
    }
    // Landing titles are a nice extra: if this fails the table shows "Course #id".
    try {
      const f = await listLandingCourses();
      if (id !== reqRef.current) return;
      const map = {};
      f.forEach((x) => { map[x.id] = landingLabel(x); });
      setLanding(map);
    } catch (_) {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    load();
    return () => { reqRef.current += 1; };
  }, [load]);

  const list = items || [];
  const [openId, setOpenId] = useState(""); // course shown in the docked panel
  const open = (id) => setOpenId(String(id));

  return (
    <div className={m.page}>
      <div className={m.header}>
        <div className={m.headerText}>
          <h1 className={m.title}>Catalog courses</h1>
          <p className={m.subtitle}>
            {items && !loading ? `${list.length} ${list.length === 1 ? "course" : "courses"}` : "Courses in the catalog."}
          </p>
        </div>
        <div className={m.headerActions}>
          {/* Link to the readiness screen */}
          <Link href="/staff/catalog/readiness" className={m.btnGhost}>
            Landing readiness
          </Link>
          <button type="button" className={m.btnPrimary} onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden="true" />
            New catalog course
          </button>
        </div>
      </div>

      <DockLayout
        open={creating || Boolean(openId)}
        title={creating ? "New catalog course" : "Catalog course"}
        fullHref={creating ? undefined : `/staff/catalog/${openId}`}
        onClose={() => {
          setCreating(false);
          setOpenId("");
        }}
        renderDock={() =>
          creating ? (
            <NewCatalogCourseDialog
              onClose={() => setCreating(false)}
              onCreated={(created) => {
                setCreating(false);
                setNotice("Catalog course created.");
                if (created?.id) open(created.id);
                else load();
              }}
            />
          ) : (
            <CatalogCourseDetail key={openId} courseId={openId} embedded />
          )
        }
      >
      {notice ? (
        <div className={m.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={m.noticeText}>{notice}</span>
          <button type="button" className={m.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div className={m.errorBox} role="alert">
          <p className={m.errorText}>{error}</p>
          <button type="button" className={m.btnGhost} onClick={() => load()}>Retry</button>
        </div>
      ) : loading && !items ? (
        <div className={m.skelWrap} aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className={m.skelRow}>
              <div className={m.skelLine} style={{ width: "30%" }} />
              <div className={m.skelLine} style={{ width: "20%" }} />
              <div className={m.skelLine} style={{ width: "12%" }} />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className={m.emptyBox}>
          <p className={m.emptyTitle}>No catalog courses yet</p>
          <p className={m.muted}>Use "New catalog course" to add the first one.</p>
        </div>
      ) : (
        <section className={`${m.tableWrap} ${m.stack}`} aria-busy={loading}>
          <table className={m.table}>
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col">Landing course</th>
              </tr>
            </thead>
            <tbody>
              {list.map((course) => (
                <tr key={course.id} className={c.clickRow} onClick={() => open(course.id)}>
                  <td data-label="Title" className={m.cellMain}>
                    <Link
                      href={`/staff/catalog/${course.id}`}
                      className={m.cellName}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                        e.preventDefault();
                        open(course.id);
                      }}
                    >
                      {course.title}
                    </Link>
                  </td>
                  <td data-label="Category">{course.category || "—"}</td>
                  <td data-label="Status">
                    <span className={`${m.badge} ${m[`tone_${statusToneKey(course.status)}`] || m.tone_gray}`}>{course.status || "—"}</span>
                  </td>
                  <td data-label="Landing course">
                    {course.landingCourseId ? landing[course.landingCourseId] || `Course #${course.landingCourseId}` : "Not linked"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      </DockLayout>
    </div>
  );
}
