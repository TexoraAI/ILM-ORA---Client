"use client";

import axios from "axios";
import {
  BookOpen,
  CheckCircle,
  File,
  FileText,
  GraduationCap,
  Lock,
  PlayCircle,
  Video,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "@/lib/routerCompat";
import { progressService } from "../services/progressService";
import videoService from "../services/videoService";
import LockedModuleModal from "../components/student/LockedModuleModal";
import CourseStudyPlanPanel from "./CourseStudyPlanPanel";
import { getMyCoursePlans } from "../services/courseStudyPlanService";
import { isJoinBatch403 } from "../services/studentOnboardingService";
import { ACCESS_CODES, lockMessage } from "../services/accessError";
import { getOpenModules, countCompletedModules, calcModulePercent } from "../utils/moduleProgress";
import { getCourseAttachedItems } from "../services/itemLinkService";
import { completionKey } from "../services/courseCompletionService";
import { courseViewHref } from "../services/courseItemRoutes";
import useCourseCompletions from "../hooks/useCourseCompletions";
import ModuleAttachedItems, { attachedItemState } from "../components/student/ModuleAttachedItems";

// ── Same Global Design System the Dashboard (Golden Reference) and
// MyCourses use. Tokens, StatCard, and PageContainer are the single
// source of truth for every page — no page-local CSS injection here.
import { T, StatCard, PageContainer, CLAUDE_ACCENT } from "@/design-system";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
});

const getEmailFromToken = () => {
  try {
    const token = localStorage.getItem("lms_token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1])).sub;
  } catch {
    return null;
  }
};

/* ─── Progress helpers (identical to Dashboard's/MyCourses')
   Duplicated here for the same reason noted in MyCourses.jsx — these
   should eventually be hoisted into @/design-system so there's one
   copy shared by every page. ─── */
const getProgressColor = (pct) => {
  if (pct >= 100) return "#34d399";
  if (pct >= 60) return "#a78bfa";
  if (pct >= 30) return "#fb923c";
  return "#94a3b8";
};

/* ════════════════════════════════════════════════════════════════
   COMPONENT — all fetch/streaming/progress logic is unchanged from
   the original; presentation layer uses the shared design system
   (t tokens, PageContainer, StatCard). Transcript feature (polling,
   segment sync, panel UI) ported in and restyled with t tokens.
   ════════════════════════════════════════════════════════════════ */
export default function StudentCourseView() {
  const routeParams = useParams();
  const routeId = routeParams?.id;

  // Inside the /onboarding shell there is no route param: the course id lives in
  // ?section=/student/course/<id> (or in the pathname when the URL was rewritten).
  // undefined = not resolved yet, null = resolved but absent.
  const [shellId, setShellId] = useState(undefined);
  useEffect(() => {
    if (routeId) return;
    let found = null;
    try {
      const re = /^\/student\/course\/([^/?#]+)\/?$/;
      const section = new URLSearchParams(window.location.search).get("section");
      const m = (section && re.exec(section)) || re.exec(window.location.pathname);
      found = m ? m[1] : null;
    } catch {
      found = null;
    }
    setShellId(found);
  }, [routeId]);

  const rawId = routeId || shellId;
  // Numeric ids only; anything else is treated as "not found".
  const id = rawId != null && /^\d+$/.test(String(rawId)) ? String(rawId) : null;
  const idMissing = !id && (!!routeId || shellId !== undefined);

  const [course, setCourse] = useState(null);
  const [contents, setContents] = useState([]);
  const [planSummary, setPlanSummary] = useState(null);
  const [active, setActive] = useState(null);
  const [mediaUrl, setMediaUrl] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [completedIds, setCompletedIds] = useState([]);
  const [lockModal, setLockModal] = useState({ open: false, reason: "", code: "" });
  const [coursePlans, setCoursePlans] = useState([]); // empty or 403 -> tab hidden
  // Attached quizzes / assignments / coding problems per module: { [contentItemId]: [{ itemType, itemId, title, ... }] }
  const [attachedByModule, setAttachedByModule] = useState({});
  // My completed attached items: { "QUIZ:12": { completedAt, score } }. Fetched once per course id,
  // refreshed on return to the page (focus / visibilitychange) and right after a submit (see the hook).
  const { completions } = useCourseCompletions(id);
  const [tab, setTab] = useState("modules");
  // Returning from a plan problem lands on the plan tab (?tab=plan); the plans are refetched on mount.
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("tab") === "plan") setTab("plan");
    } catch {}
  }, []);

  const autoMarkedRef = useRef(new Set());
  const videoRef = useRef(null);
  const studentEmail = getEmailFromToken();

  /* ── dark mode detection identical to Dashboard/MyCourses ── */
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== "undefined" &&
      (document.documentElement.classList.contains("dark") ||
        document.documentElement.getAttribute("data-theme") === "dark"),
  );

  useEffect(() => {
    const obs = new MutationObserver(() => {
      setIsDark(
        document.documentElement.classList.contains("dark") ||
          document.documentElement.getAttribute("data-theme") === "dark",
      );
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => obs.disconnect();
  }, []);

  const t = isDark ? T.dark : T.light;

  // ── Transcript (course video) ──────────────────────────────────────────
  // NOTE: looked up by video URL, not by ContentItem.id — ContentItem
  // (course-service) has no field pointing back to video-service's
  // CourseVideo.id, only the stream `url`. This mirrors exactly how
  // ContentEventConsumer resolves CourseVideo rows on the backend
  // (repo.findByUrl(url)), so the same key is used here.
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [transcriptState, setTranscriptState] = useState({
    status: null,
    segments: [],
  });
  const [activeSegIdx, setActiveSegIdx] = useState(-1);
  const transcriptPollCountRef = useRef(0);
  const transcriptPollTimerRef = useRef(null);
  const transcriptVideoUrlRef = useRef(null);

  const getMaxPollAttempts = () => Math.ceil((10 * 60000) / 15000); // 10 min minimum window

  const pollTranscript = async (videoUrl) => {
    let data = null;
    try {
      const res = await videoService.getCourseVideoTranscriptByUrl(videoUrl);
      data = res.data;
    } catch {
      data = { status: "FAILED", segments: [] };
    }
    if (transcriptVideoUrlRef.current !== videoUrl) return;

    setTranscriptState({
      status: data?.status || "FAILED",
      segments: Array.isArray(data?.segments) ? data.segments : [],
    });

    if (data?.status === "PROCESSING" || data?.status === "NONE") {
      transcriptPollCountRef.current += 1;
      if (transcriptPollCountRef.current < getMaxPollAttempts()) {
        transcriptPollTimerRef.current = setTimeout(
          () => pollTranscript(videoUrl),
          15000,
        );
      } else {
        setTranscriptState((prev) => ({ ...prev, status: "TIMEOUT" }));
      }
    }
  };

  useEffect(() => {
    if (transcriptPollTimerRef.current)
      clearTimeout(transcriptPollTimerRef.current);
    transcriptPollCountRef.current = 0;
    setActiveSegIdx(-1);
    setTranscriptOpen(false);
    transcriptVideoUrlRef.current = active?.url ?? null;

    if (!active || mediaType !== "VIDEO") {
      setTranscriptState({ status: null, segments: [] });
      return;
    }
    pollTranscript(active.url);

    return () => {
      if (transcriptPollTimerRef.current)
        clearTimeout(transcriptPollTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, mediaType]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || transcriptState.status !== "READY") return;
    const onTime = () => {
      const tSec = v.currentTime;
      const idx = transcriptState.segments.findIndex(
        (s) => tSec >= s.startSeconds && tSec < s.endSeconds,
      );
      setActiveSegIdx(idx);
    };
    v.addEventListener("timeupdate", onTime);
    return () => v.removeEventListener("timeupdate", onTime);
  }, [transcriptState.status, transcriptState.segments]);

  const seekToSegment = (seg) => {
    const v = videoRef.current;
    if (v) v.currentTime = seg.startSeconds;
  };

  const fmtTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60)
      .toString()
      .padStart(2, "0");
    return `${m}:${s}`;
  };
  // ─────────────────────────────────────────────────────────────────────

  // Open items = not server-locked and not plan-locked. Progress is measured
  // over these only, counting only completed ids that belong to an open item.
  // Definition shared with "Total Modules" (see utils/moduleProgress.js).
  const getOpenItems = (list) => getOpenModules(list, moduleCap);
  const countCompleted = countCompletedModules;
  const calcPercent = calcModulePercent;

  useEffect(() => {
    if (!id) return;
    load();
    return () => {
      if (mediaType === "PDF" && mediaUrl) URL.revokeObjectURL(mediaUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadCoursePlans = async () => {
    try {
      const list = await getMyCoursePlans(id);
      setCoursePlans(Array.isArray(list) ? list : []);
    } catch {
      setCoursePlans([]);
      setTab("modules");
    }
  };

  useEffect(() => {
    if (!id) return;
    loadCoursePlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Attached items of every module in one call (existing endpoint GET /courses/{id}/attached-items:
  // { modules: [{ contentItemId, items: [{ itemType, itemId, title, marks, status }] }] }).
  // If it fails (e.g. the endpoint is not open to students) the module list simply has no item rows.
  useEffect(() => {
    if (!id) return undefined;
    let alive = true;
    setAttachedByModule({});
    getCourseAttachedItems(id)
      .then((data) => {
        if (!alive) return;
        const map = {};
        (Array.isArray(data?.modules) ? data.modules : []).forEach((mod) => {
          if (mod?.contentItemId === null || mod?.contentItemId === undefined) return;
          map[String(mod.contentItemId)] = Array.isArray(mod.items) ? mod.items : [];
        });
        setAttachedByModule(map);
      })
      .catch(() => alive && setAttachedByModule({}));
    return () => {
      alive = false;
    };
  }, [id]);

  const load = async () => {
    try {
      const [courseRes, contentRes, planRes] = await Promise.all([
        axios.get(`${API}/courses/${id}`, { headers: authHeader() }),
        axios.get(`${API}/content/student/course/${id}`, { headers: authHeader() }),
        axios
          .get(`${API}/courses/student/plan-summary`, { headers: authHeader() })
          .catch(() => ({ data: null })),
      ]);
      setPlanSummary(planRes.data);
      const valid = contentRes.data.filter((c) => c.url && c.url !== "undefined");
      setCourse(courseRes.data);
      setContents(valid);
      if (studentEmail) {
        try {
          const prog = await progressService.getProgress(studentEmail, Number(id));
          const ids = prog.data.completedContentIds || [];
          setCompletedIds(ids);
        } catch {
          setCompletedIds([]);
        }
      }
    } catch (err) {
      console.error("Load failed", err);
    }
  };

  const markComplete = async (contentId, currentContents) => {
    if (!studentEmail) return;
    try {
      const res = await progressService.markContentComplete(
        studentEmail,
        Number(id),
        contentId,
        getOpenItems(currentContents).length,
      );
      const updatedIds = res.data.completedContentIds || [];
      setCompletedIds(updatedIds);
    } catch (err) {
      console.error("Progress update failed", err);
    }
  };

  const moduleCap = planSummary?.modulesPerCourse ?? null;
  const isPlanLocked = (index) => moduleCap !== null && index >= moduleCap;

  // Backend lock flags (missing fields => not locked, e.g. OFF mode).
  const isServerLocked = (index) => contents[index]?.locked === true;
  // Catalog course: kind === "CATALOG", or batchId explicitly null (undefined = unknown, not catalog).
  const isCatalogCourse = course?.kind === "CATALOG" || course?.batchId === null;
  // Server-locked item without a reason code is treated as MODULE_LOCKED (same default as the attached items below).
  // Short badge label on a locked module row.
  const lockReasonText = (r) =>
    r === "NOT_ENROLLED" ? "Enroll to unlock"
      : r === "COURSE_INACTIVE" ? "Course is not active"
      : r === "MODULE_LOCKED" || !r ? "Pro module: request access"
      : isCatalogCourse ? "Pro module: upgrade to unlock"
      : "Unlocks after you join a batch";
  // Full message in the modal: follows the reason code (C-4); other codes keep the short text above.
  const openLockModal = (reason) => {
    const code = reason || "MODULE_LOCKED";
    setLockModal({ open: true, reason: lockMessage(code, lockReasonText(code)), code });
  };
  // true when the error was the "join a batch" 403 (modal shown)
  const handleLock403 = (err) => {
    if (!isJoinBatch403(err)) return false;
    const rawCode = err?.response?.data?.code;
    const code = ACCESS_CODES.includes(rawCode) ? rawCode : "";
    // For the three access codes the server message is ignored; otherwise it is shown as before.
    setLockModal({ open: true, reason: lockMessage(code, err?.response?.data?.message || ""), code });
    return true;
  };

  const isUnlocked = (index) => {
    if (isServerLocked(index)) return false;
    if (isPlanLocked(index)) return false;
    if (index === 0) return true;
    // Sequential rule: the nearest previous item that is open (not server-locked,
    // not plan-locked) must be completed. If there is none, this item is unlocked.
    for (let j = index - 1; j >= 0; j--) {
      if (isServerLocked(j) || isPlanLocked(j)) continue;
      return completedIds.includes(contents[j].id);
    }
    return true;
  };

  const playVideo = async (c, index) => {
    if (!isUnlocked(index)) return;
    if (!c?.url) {
      alert("Video missing");
      return;
    }
    try {
      const fileName = c.url.split("/").pop();
      const presignedUrl = await videoService.getCourseVideoPlaybackUrl(fileName);
      setMediaUrl(presignedUrl);
      setMediaType("VIDEO");
      setActive(c);
    } catch (err) {
      if (handleLock403(err)) return;
      console.error("Video load failed", err);
    }
  };

  const openPdf = async (c, index) => {
    if (!isUnlocked(index)) return;
    if (!c?.url) {
      alert("File missing");
      return;
    }
    try {
      const fileId = c.url.split("/").pop();
      const meta = await axios.get(`${API}/course-files/download/${fileId}`, {
        headers: authHeader(),
      });
      setMediaUrl(meta.data.url); // presigned S3 URL, fed straight to the <iframe>
      setMediaType("PDF");
      setActive(c);
      if (!completedIds.includes(c.id)) markComplete(c.id, contents);
    } catch (err) {
      if (handleLock403(err)) return;
      console.error("PDF load failed", err);
    }
  };

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !active || mediaType !== "VIDEO") return;
    const onTime = () => {
      const { currentTime, duration } = el;
      if (!duration) return;
      if (
        (currentTime / duration) * 100 >= 80 &&
        !autoMarkedRef.current.has(active.id) &&
        !completedIds.includes(active.id)
      ) {
        autoMarkedRef.current.add(active.id);
        markComplete(active.id, contents);
      }
    };
    el.addEventListener("timeupdate", onTime);
    return () => el.removeEventListener("timeupdate", onTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, mediaType, completedIds]);

  /* ── derived values ── */
  const videoCount = contents.filter((c) => c.contentType === "VIDEO").length;
  const pdfCount = contents.filter((c) => c.contentType === "PDF").length;
  const openContents = getOpenItems(contents);
  const openCount = openContents.length;
  const completedOpenCount = countCompleted(completedIds, openContents);
  const progressPercent = calcPercent(completedIds, openContents);
  const isAllCompleted = openCount > 0 && completedOpenCount >= openCount;
  const progressColor = getProgressColor(progressPercent);

  // Extra "N of M items done" for attached items of OPEN modules. Display only: the percentage
  // above (videos/PDFs) is unchanged and does not include these items.
  const itemTotals = contents.reduce(
    (acc, c, i) => {
      const locked = c?.locked === true || isPlanLocked(i);
      (attachedByModule[String(c.id)] || []).forEach((it) => {
        if (attachedItemState(it, locked, completions).locked) return;
        acc.total += 1;
        if (completions[completionKey(it.itemType, it.itemId)]) acc.done += 1;
      });
      return acc;
    },
    { done: 0, total: 0 },
  );
  const courseReturnTo = id ? courseViewHref(id) : null;

  // Reuse the exact accent colors Dashboard's ResourceBlock uses for
  // videos (#22d3ee) and documents (#0ea5e9) so this page's badges and
  // icons read as the same system, not a one-off palette.
  const VIDEO_COLOR = "#22d3ee";
  const PDF_COLOR = "#0ea5e9";

  /* stat cards — same StatCard component + colorKey scheme as Dashboard/MyCourses */
  // "Total Modules" = modules the student can open: same set as the progress % and "N of M modules completed".
  const openModuleCount = openContents.length;
  const stats = [
    { label: "Total Modules", numericValue: openModuleCount, change: openModuleCount === contents.length ? `${contents.length} in course` : `${contents.length - openModuleCount} locked`, trend: "up", icon: BookOpen, colorKey: "blue" },
    { label: "Videos", numericValue: videoCount, change: `${videoCount} to watch`, trend: "up", icon: Video, colorKey: "orange" },
    { label: "Documents", numericValue: pdfCount, change: `${pdfCount} to review`, trend: "up", icon: FileText, colorKey: "green" },
  ];

  if (idMissing) {
    return (
      <PageContainer mode={isDark ? "dark" : "light"} pageBg={t.pageBg} textColor={t.text}>
        <div role="alert" style={{ padding: "48px 0", textAlign: "center", color: t.text, fontFamily: "'Poppins',sans-serif" }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 8px" }}>Course not found</h1>
          <p style={{ fontSize: 13, color: t.textSub, margin: 0 }}>We couldn't find which course to open.</p>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer mode={isDark ? "dark" : "light"} pageBg={t.pageBg} textColor={t.text}>
      {/* ═══ HERO — same band as Dashboard/MyCourses ═══ */}
      <div
        className="dfade"
        style={{
          padding: "8px 0 24px",
          background: "transparent",
          border: "none",
          borderBottom: `1px solid ${t.borderHero}`,
          marginBottom: 20,
          boxShadow: "none",
        }}
      >
        <div className="hero-flex">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: CLAUDE_ACCENT }} className="d1" />
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: t.textSub,
                  fontFamily: "'Poppins',sans-serif",
                }}
              >
                Employee Portal
              </span>
            </div>
            <h1
              style={{
                fontFamily: "'Poppins',sans-serif",
                fontWeight: 700,
                fontSize: "clamp(1.5rem,3vw,2.2rem)",
                color: t.text,
                margin: "0 0 6px",
                lineHeight: 1.1,
                letterSpacing: "-0.02em",
              }}
            >
              {course?.title || "Loading…"}
            </h1>
            <p style={{ fontSize: 12, color: t.textSub, margin: 0, fontWeight: 500, fontFamily: "'Poppins',sans-serif", maxWidth: 520 }}>
              {course?.description || "Continue your learning journey and track your progress"}
            </p>
          </div>

          <div className="hero-badges">
            {isAllCompleted && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: t.statusCompletedBg,
                  border: `1px solid ${progressColor}40`,
                  borderRadius: 999,
                  padding: "8px 16px",
                  color: t.statusCompletedText,
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: "'Poppins',sans-serif",
                }}
              >
                <CheckCircle size={13} /> 🎉 Course Completed
              </div>
            )}
            <div
              className="livebadge"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                background: "rgba(31,30,27,0.06)",
                border: "1px solid rgba(31,30,27,0.2)",
                borderRadius: 999,
                padding: "8px 18px",
                color: t.text,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.1em",
                fontFamily: "'Poppins',sans-serif",
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: t.text, display: "inline-block" }} />
              LIVE
            </div>
          </div>
        </div>
      </div>

      {/* ═══ STAT CARDS ═══ */}
      <div className="stat-grid" style={{ marginBottom: 20 }}>
        {stats.map((s, i) => (
          <StatCard key={i} stat={s} index={i} loading={!course} />
        ))}
      </div>

      {/* ═══ OVERALL PROGRESS — same bar styling Dashboard uses for resource progress ═══ */}
      {contents.length > 0 && (
        <div style={{ background: t.cardBg, border: `1px solid ${t.border}`, borderRadius: 20, padding: 22, boxShadow: t.shadow, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: t.textMuted, fontFamily: "'Poppins',sans-serif" }}>
              Your Progress
            </span>
            <span style={{ fontSize: 13, fontWeight: 800, color: t.text, fontFamily: "'Poppins',sans-serif" }}>{progressPercent}%</span>
          </div>
          <div style={{ height: 8, background: t.barBg, borderRadius: 99, overflow: "hidden", marginBottom: 8 }}>
            <div style={{ height: "100%", borderRadius: 99, background: progressColor, width: `${progressPercent}%`, transition: "width 0.7s ease" }} />
          </div>
          <p style={{ fontSize: 11, color: t.textMuted, margin: 0, fontFamily: "'Poppins',sans-serif" }}>
            {completedOpenCount} of {openCount} modules completed
            {itemTotals.total > 0 && <> · {itemTotals.done} of {itemTotals.total} items done</>}
          </p>
        </div>
      )}

      {/* ═══ BODY GRID ═══ */}
      <LockedModuleModal open={lockModal.open} reasonText={lockModal.reason} reasonCode={lockModal.code} landingCourseId={course?.landingCourseId ?? null} onClose={() => setLockModal({ open: false, reason: "", code: "" })} />
      <style>{`@media (max-width: 1023px) { .sx-stack { grid-template-columns: minmax(0, 1fr) !important; } .sx-stack > * { position: static !important; max-height: none !important; } }`}</style>
      {coursePlans.length > 0 && (
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {[["modules", "Modules"], ["plan", "Study plan"]].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} style={{ padding: "8px 18px", borderRadius: 999, border: `1px solid ${tab === k ? "#7c3aed" : t.border}`, background: tab === k ? t.statusProgressBg : t.cardBg, color: t.text, fontSize: 12, fontWeight: 700, fontFamily: "'Poppins',sans-serif", cursor: "pointer" }}>{label}</button>
          ))}
        </div>
      )}
      {tab === "plan" && coursePlans.length > 0 && (
        <CourseStudyPlanPanel t={t} plans={coursePlans} modules={contents} onChanged={loadCoursePlans} completions={completions} courseId={id} returnTo={`/onboarding?section=${encodeURIComponent(`/student/course/${id}`)}&tab=plan`} />
      )}
      {!(tab === "plan" && coursePlans.length > 0) && (
      <div className="dash-row-grid sx-stack" style={{ gridTemplateColumns: "1fr 2fr", alignItems: "flex-start" }}>
        {/* LEFT — Modules */}
        <div style={{ background: t.cardBg, border: `1px solid ${t.border}`, borderRadius: 20, boxShadow: t.shadow, padding: 20, position: "sticky", top: 16, maxHeight: "calc(100dvh - 40px)", overflowY: "auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 14, borderBottom: `1px solid ${t.border}`, marginBottom: 12 }}>
            <BookOpen size={15} color="#7c3aed" />
            <span style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Poppins',sans-serif" }}>Course Modules</span>
          </div>

          <div style={{ background: t.newBadgeBg, border: `1px solid ${t.newBadgeBorder}`, borderRadius: 10, padding: "8px 12px", fontSize: 10.5, fontWeight: 500, color: t.newBadgeText, marginBottom: 12, fontFamily: "'Poppins',sans-serif" }}>
            📋 Complete each module in order to unlock the next one
          </div>

          {contents.length === 0 ? (
            <div style={{ textAlign: "center", padding: "26px 0" }}>
              <File size={34} color={t.emptyIcon} style={{ margin: "0 auto 7px", display: "block" }} />
              <p style={{ fontSize: 12, color: t.textMuted, fontFamily: "'Poppins',sans-serif" }}>No content available</p>
            </div>
          ) : (
            contents.map((c, index) => {
              const isDone = completedIds.includes(c.id);
              const isActive = active?.id === c.id;
              const unlocked = isUnlocked(index);
              const serverLocked = isServerLocked(index);
              const typeColor = c.contentType === "VIDEO" ? VIDEO_COLOR : PDF_COLOR;

              // module container colors — reusing the same status tokens
              // Dashboard's course cards use for completed / in-progress / not-started
              let modBg = t.cardBg;
              let modBorder = t.border;
              let modOpacity = 1;
              let modCursor = unlocked || serverLocked ? "pointer" : "not-allowed";
              if (isActive) {
                modBg = t.statusProgressBg;
                modBorder = "#7c3aed";
              } else if (isDone) {
                modBg = t.statusCompletedBg;
                modBorder = "#34d39950";
              } else if (!unlocked) {
                modBg = t.statusNotStartedBg;
                modOpacity = 0.5;
              }

              let idxBg = t.statusNotStartedBg;
              let idxColor = t.textMuted;
              if (isDone) { idxBg = "#34d399"; idxColor = "#fff"; }
              else if (isActive) { idxBg = "#7c3aed"; idxColor = "#fff"; }
              else if (unlocked) { idxBg = t.iconBg; idxColor = t.textMuted; }

              const iconColor = isActive ? "#7c3aed" : unlocked ? t.textMuted : t.textLabel;

              const moduleItems = attachedByModule[String(c.id)] || [];
              const itemsLocked = serverLocked || isPlanLocked(index);
              const itemsDone = itemsLocked
                ? 0
                : moduleItems.filter((it) => completions[completionKey(it.itemType, it.itemId)]).length;

              return (
                <div key={c.id} style={{ marginBottom: 8 }}>
                <div
                  onClick={serverLocked ? () => openLockModal(c.lockReason) : undefined}
                  {...(serverLocked
                    ? {
                        role: "button",
                        tabIndex: 0,
                        onKeyDown: (e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openLockModal(c.lockReason);
                          }
                        },
                      }
                    : {})}
                  style={{
                    borderRadius: 12,
                    padding: "10px 12px",
                    marginBottom: 0,
                    border: `1px solid ${modBorder}`,
                    background: modBg,
                    opacity: modOpacity,
                    cursor: modCursor,
                    transition: "box-shadow 0.2s, border-color 0.2s, background 0.25s",
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, background: idxBg, color: idxColor, border: !unlocked && !isDone ? `1px solid ${t.border}` : "none" }}>
                      {isDone ? <CheckCircle size={12} /> : !unlocked ? <Lock size={10} /> : index + 1}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", gap: 5, alignItems: "flex-start", marginBottom: 4 }}>
                        {c.contentType === "VIDEO" ? (
                          <Video size={11} color={iconColor} style={{ marginTop: 2, flexShrink: 0 }} />
                        ) : (
                          <FileText size={11} color={iconColor} style={{ marginTop: 2, flexShrink: 0 }} />
                        )}
                        <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.35, color: unlocked ? t.text : t.textMuted, fontFamily: "'Poppins',sans-serif" }}>
                          {c.title}
                        </span>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
                        <span style={{ whiteSpace: "nowrap", fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 20, background: `${typeColor}18`, color: typeColor, fontFamily: "'Poppins',sans-serif" }}>
                          {c.contentType}
                        </span>
                        {isDone && (
                          <span style={{ whiteSpace: "nowrap", fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 20, background: t.statusCompletedBg, color: t.statusCompletedText, fontFamily: "'Poppins',sans-serif" }}>
                            ✓ Done
                          </span>
                        )}
                        {!unlocked && serverLocked && (
                          <span style={{ whiteSpace: "nowrap", fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 20, background: t.statusNotStartedBg, color: t.textMuted, display: "inline-flex", alignItems: "center", gap: 3, fontFamily: "'Poppins',sans-serif" }}>
                            <Lock size={7} /> {lockReasonText(c.lockReason)}
                          </span>
                        )}
                        {!unlocked && !serverLocked && isPlanLocked(index) && (
                          <span style={{ whiteSpace: "nowrap", fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 20, background: t.statusProgressBg, color: t.statusProgressText, display: "inline-flex", alignItems: "center", gap: 3, fontFamily: "'Poppins',sans-serif" }}>
                            <Lock size={7} /> Upgrade to unlock
                          </span>
                        )}
                        {!unlocked && !serverLocked && !isPlanLocked(index) && (
                          <span style={{ whiteSpace: "nowrap", fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 20, background: t.statusNotStartedBg, color: t.textMuted, display: "inline-flex", alignItems: "center", gap: 3, fontFamily: "'Poppins',sans-serif" }}>
                            <Lock size={7} /> Complete previous module
                          </span>
                        )}
                        {unlocked && !isDone && c.contentType === "VIDEO" && (
                          <span style={{ fontSize: 9, color: t.textMuted, fontStyle: "italic", fontFamily: "'Poppins',sans-serif" }}>Watch 80% to complete</span>
                        )}
                      </div>

                      {c.contentType === "VIDEO" && (
                        <button
                          onClick={() => unlocked && playVideo(c, index)}
                          disabled={!unlocked && !serverLocked}
                          aria-disabled={!unlocked}
                          tabIndex={serverLocked ? -1 : undefined}
                          style={{
                            width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                            padding: "7px 10px", borderRadius: 8, border: "none",
                            fontSize: 10.5, fontWeight: 600, fontFamily: "'Poppins',sans-serif",
                            cursor: unlocked ? "pointer" : "not-allowed",
                            background: unlocked ? VIDEO_COLOR : t.barBg,
                            color: unlocked ? "#0a0a0a" : t.textMuted,
                          }}
                        >
                          <PlayCircle size={11} />
                          {isDone ? "Replay Video" : unlocked ? "Play Video" : "Locked"}
                        </button>
                      )}
                      {c.contentType === "PDF" && (
                        <button
                          onClick={() => unlocked && openPdf(c, index)}
                          disabled={!unlocked && !serverLocked}
                          aria-disabled={!unlocked}
                          tabIndex={serverLocked ? -1 : undefined}
                          style={{
                            width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                            padding: "7px 10px", borderRadius: 8,
                            border: `1px solid ${t.border}`,
                            fontSize: 10.5, fontWeight: 600, fontFamily: "'Poppins',sans-serif",
                            cursor: unlocked ? "pointer" : "not-allowed",
                            background: t.actBg,
                            color: unlocked ? t.text : t.textMuted,
                          }}
                        >
                          <FileText size={11} />
                          {isDone ? "View Again" : unlocked ? "View Document" : "Locked"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {moduleItems.length > 0 && (
                  <>
                    <p style={{ fontSize: 9.5, color: t.textMuted, margin: "6px 0 0 18px", fontFamily: "'Poppins',sans-serif" }}>
                      {itemsLocked ? `${moduleItems.length} ${moduleItems.length === 1 ? "item" : "items"} in this module` : `${itemsDone} of ${moduleItems.length} items done`}
                    </p>
                    <ModuleAttachedItems
                      t={t}
                      items={moduleItems}
                      moduleLocked={itemsLocked}
                      lockReason={itemsLocked ? (serverLocked ? c.lockReason || "MODULE_LOCKED" : "MODULE_LOCKED") : ""}
                      courseId={id}
                      returnTo={courseReturnTo}
                      completions={completions}
                      onLockedClick={openLockModal}
                    />
                  </>
                )}
                </div>
              );
            })
          )}
        </div>

        {/* RIGHT — Player */}
        <div style={{ background: t.cardBg, borderRadius: 20, boxShadow: t.shadow, border: `1px solid ${t.border}`, padding: 20 }}>
          {!mediaUrl ? (
            <div style={{ height: 460, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: t.emptyBg, borderRadius: 14, border: `2px dashed ${t.emptyBorder}` }}>
              <BookOpen size={48} strokeWidth={1.4} color={t.emptyIcon} style={{ marginBottom: 12 }} />
              <p style={{ fontSize: 15, fontWeight: 700, color: t.textMuted, margin: "0 0 4px", fontFamily: "'Poppins',sans-serif" }}>Ready to Learn?</p>
              <p style={{ fontSize: 12, color: t.textMuted, margin: 0, fontFamily: "'Poppins',sans-serif" }}>Select a module from the left to begin</p>
            </div>
          ) : (
            <>
              {active && (
                <div style={{ background: t.recentItemBg, border: `1px solid ${t.recentItemBorder}`, borderRadius: 12, padding: "12px 14px", display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 14 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: mediaType === "VIDEO" ? VIDEO_COLOR : PDF_COLOR, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {mediaType === "VIDEO" ? <Video size={16} color="#0a0a0a" /> : <FileText size={16} color="#0a0a0a" />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: t.text, marginBottom: 5, fontFamily: "'Poppins',sans-serif" }}>{active.title}</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
                      <span style={{ whiteSpace: "nowrap", fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 20, background: mediaType === "VIDEO" ? `${VIDEO_COLOR}18` : `${PDF_COLOR}18`, color: mediaType === "VIDEO" ? VIDEO_COLOR : PDF_COLOR, fontFamily: "'Poppins',sans-serif" }}>
                        {mediaType}
                      </span>
                      {completedIds.includes(active.id) && (
                        <span style={{ whiteSpace: "nowrap", fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 20, background: t.statusCompletedBg, color: t.statusCompletedText, display: "inline-flex", alignItems: "center", gap: 3, fontFamily: "'Poppins',sans-serif" }}>
                          <CheckCircle size={9} /> Completed
                        </span>
                      )}
                      {mediaType === "VIDEO" && !completedIds.includes(active.id) && (
                        <span style={{ fontSize: 10, color: t.newBadgeText, fontStyle: "italic", fontFamily: "'Poppins',sans-serif" }}>⏱ Watch 80% to auto-complete</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Transcript panel toggle ── */}
              {mediaType === "VIDEO" && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                  <button
                    onClick={() => setTranscriptOpen((o) => !o)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color: t.textMuted,
                      background: "none",
                      border: `1px solid ${t.border}`,
                      borderRadius: 10,
                      padding: "6px 12px",
                      cursor: "pointer",
                      fontFamily: "'Poppins',sans-serif",
                    }}
                  >
                    <FileText size={13} />
                    {transcriptOpen ? "Hide Transcript" : "Transcript"}
                  </button>
                </div>
              )}

              {mediaType === "VIDEO" && (
                <div style={{ borderRadius: 12, overflow: "hidden", border: `1px solid ${t.border}`, marginBottom: 12, boxShadow: t.shadow }}>
                  <video
                    ref={videoRef}
                    src={mediaUrl}
                    controls
                    autoPlay
                    controlsList="nodownload"
                    disablePictureInPicture
                    style={{ width: "100%", aspectRatio: "16/9", background: "#000", display: "block" }}
                  />
                </div>
              )}

              {/* ── Transcript panel ── */}
              {mediaType === "VIDEO" && transcriptOpen && (
                <div
                  style={{
                    border: `1px solid ${t.border}`,
                    borderRadius: 12,
                    marginBottom: 12,
                    maxHeight: 240,
                    overflowY: "auto",
                    padding: 12,
                    background: t.pageBg,
                  }}
                >
                  {transcriptState.status === "READY" && transcriptState.segments.length > 0 ? (
                    transcriptState.segments.map((seg, idx) => (
                      <button
                        key={idx}
                        onClick={() => seekToSegment(seg)}
                        style={{
                          display: "flex",
                          gap: 10,
                          width: "100%",
                          textAlign: "left",
                          padding: "6px 8px",
                          borderRadius: 8,
                          border: "none",
                          background: idx === activeSegIdx ? `${VIDEO_COLOR}18` : "transparent",
                          cursor: "pointer",
                          marginBottom: 2,
                        }}
                      >
                        <span style={{ fontSize: 11, fontWeight: 700, color: VIDEO_COLOR, flexShrink: 0, fontFamily: "'Poppins',sans-serif" }}>
                          {fmtTime(seg.startSeconds)}
                        </span>
                        <span style={{ fontSize: 12.5, color: t.text, fontFamily: "'Poppins',sans-serif" }}>
                          {seg.text}
                        </span>
                      </button>
                    ))
                  ) : transcriptState.status === "TIMEOUT" ? (
                    <p style={{ fontSize: 12, color: t.textMuted, textAlign: "center", padding: "24px 0", fontFamily: "'Poppins',sans-serif" }}>
                      Transcript is taking longer than expected.
                    </p>
                  ) : transcriptState.status === "PROCESSING" ||
                    transcriptState.status === "NONE" ||
                    transcriptState.status === null ? (
                    <p style={{ fontSize: 12, color: t.textMuted, textAlign: "center", padding: "24px 0", fontFamily: "'Poppins',sans-serif" }}>
                      Generating transcript…
                    </p>
                  ) : (
                    <p style={{ fontSize: 12, color: t.textMuted, textAlign: "center", padding: "24px 0", fontFamily: "'Poppins',sans-serif" }}>
                      Transcript unavailable for this video.
                    </p>
                  )}
                </div>
              )}

              {mediaType === "PDF" && (
                <iframe src={mediaUrl} title="PDF Viewer" style={{ width: "100%", height: 460, borderRadius: 12, border: `1px solid ${t.border}`, display: "block" }} />
              )}

              {active && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 6, flexWrap: "wrap", gap: 8 }}>
                  {completedIds.includes(active.id) ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", background: t.statusCompletedBg, border: `1px solid ${t.statusCompletedText}40`, borderRadius: 10, fontSize: 11.5, fontWeight: 600, color: t.statusCompletedText, fontFamily: "'Poppins',sans-serif" }}>
                      <CheckCircle size={13} /> Marked as Complete
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", background: t.newBadgeBg, border: `1px solid ${t.newBadgeBorder}`, borderRadius: 10, fontSize: 11.5, fontWeight: 500, color: t.newBadgeText, fontFamily: "'Poppins',sans-serif" }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#f59e0b", flexShrink: 0, animation: "scv-pulse 1.5s infinite" }} />
                      {mediaType === "VIDEO" ? "Keep watching… (80% needed)" : "Loading…"}
                    </div>
                  )}
                  <span style={{ fontSize: 10, color: t.textMuted, fontFamily: "'Poppins',sans-serif" }}>
                    {completedOpenCount} of {openCount} completed
                  </span>
                </div>
              )}

              {isAllCompleted && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 14, marginTop: 12, background: t.statusCompletedBg, border: `1px solid ${t.statusCompletedText}40`, borderRadius: 12 }}>
                  <CheckCircle size={22} color={t.statusCompletedText} style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: t.statusCompletedText, fontFamily: "'Poppins',sans-serif" }}>🎉 Course Completed!</div>
                    <div style={{ fontSize: 10.5, color: t.statusCompletedText, opacity: 0.8, fontFamily: "'Poppins',sans-serif" }}>You have completed all modules in this course.</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      )}

      <style>{`@keyframes scv-pulse { 0%,100%{opacity:1} 50%{opacity:.35} }`}</style>
    </PageContainer>
  );
}