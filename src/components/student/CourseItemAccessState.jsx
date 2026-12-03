"use client";

import { useEffect, useState } from "react";
import { Lock, AlertTriangle, ChevronLeft } from "lucide-react";
import apiClient from "../../services/apiClient";
import { courseViewHref, myCoursesHref } from "../../services/courseItemRoutes";
import LockedModuleModal from "./LockedModuleModal";
import { T } from "@/design-system";

const FF = "'Poppins',sans-serif";

const COPY = {
  NOT_ENROLLED: {
    title: "Enroll in this course to open this item",
    body: "This quiz, assignment or problem belongs to a course you are not enrolled in yet.",
  },
  MODULE_LOCKED: {
    title: "This is part of a Pro module",
    body: "Free modules are open to everyone enrolled. Request access to unlock this item.",
  },
  COURSE_INACTIVE: {
    title: "This course isn't available right now",
    body: "Please check back later or contact your administrator.",
  },
};

const btn = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px 18px", borderRadius: 10, border: "none", fontSize: 13, fontWeight: 700, fontFamily: FF, cursor: "pointer", textDecoration: "none", background: "linear-gradient(135deg,#7c3aed,#a855f7)", color: "#fff" };

// Friendly full-page state for contract-B access errors (never a blank screen or a raw error).
// Props: code (NOT_ENROLLED | MODULE_LOCKED | COURSE_INACTIVE), courseId (optional context),
//        returnTo (optional same-site path for the back link), backLabel, dark.
// Works without any context: without courseId the links go to "My courses" and the
// Request-access control falls back to LockedModuleModal's "contact your administrator" text.
export default function CourseItemAccessState({ code, courseId = null, returnTo = null, backLabel = "Back", dark = false }) {
  const t = dark ? T.dark : T.light;
  const copy = COPY[code] || COPY.NOT_ENROLLED;
  const [modalOpen, setModalOpen] = useState(false);
  const [landingCourseId, setLandingCourseId] = useState(null);

  // Only the Pro case needs the landing course id (for the waitlist). One small existing call,
  // made only when a course id came with the URL; failure just hides the request button.
  useEffect(() => {
    if (code !== "MODULE_LOCKED" || !courseId) return undefined;
    let alive = true;
    apiClient
      .get(`/courses/${courseId}`)
      .then((r) => alive && setLandingCourseId(r?.data?.landingCourseId ?? null))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [code, courseId]);

  const Icon = code === "COURSE_INACTIVE" ? AlertTriangle : Lock;
  const courseHref = courseId ? courseViewHref(courseId) : myCoursesHref();

  return (
    <div role="alert" style={{ minHeight: 320, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ maxWidth: 460, width: "100%", textAlign: "center", background: t.cardBg, color: t.text, border: `1px solid ${t.border}`, borderRadius: 20, boxShadow: t.shadow, padding: 28, fontFamily: FF }}>
        <Icon size={34} color="#7c3aed" strokeWidth={1.8} aria-hidden="true" />
        <h1 style={{ fontSize: 18, fontWeight: 700, margin: "12px 0 8px" }}>{copy.title}</h1>
        <p style={{ fontSize: 13, lineHeight: 1.5, color: t.textSub, margin: "0 0 18px" }}>{copy.body}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "stretch" }}>
          {code === "MODULE_LOCKED" && (
            <button type="button" style={btn} onClick={() => setModalOpen(true)} aria-haspopup="dialog">
              <Lock size={14} aria-hidden="true" /> Request access
            </button>
          )}
          {code === "NOT_ENROLLED" && (
            <a href={courseHref} style={btn}>
              {courseId ? "View this course" : "Browse my courses"}
            </a>
          )}
          {returnTo ? (
            <a href={returnTo} style={{ ...btn, background: "transparent", border: `1px solid ${t.border}`, color: t.text }}>
              <ChevronLeft size={14} aria-hidden="true" /> {backLabel}
            </a>
          ) : code === "COURSE_INACTIVE" ? (
            <a href={myCoursesHref()} style={btn}>Go to my courses</a>
          ) : null}
        </div>
      </div>
      <LockedModuleModal
        open={modalOpen}
        reasonText="Pro module"
        reasonCode={code}
        landingCourseId={landingCourseId}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
