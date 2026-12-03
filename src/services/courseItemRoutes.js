"use client";

import { normalizeCompletionType } from "./courseCompletionService";

// Everything student-facing is opened inside the /onboarding demo shell: ?section=<app path>,
// extra query params stay in the URL (same pattern CourseStudyPlanPanel already uses for problems).
const enc = encodeURIComponent;

const COURSE_ROUTE_RE = /^\/student\/course\/([^/?#]+)\/?$/;

export const courseViewHref = (courseId, { tab } = {}) =>
  `/onboarding?section=${enc(`/student/course/${courseId}`)}${tab ? `&tab=${enc(tab)}` : ""}`;

export const myCoursesHref = () => `/onboarding?section=${enc("/student/courses")}`;

// Only same-site relative targets are accepted for returnTo.
export const safeReturnTo = (rt) => (typeof rt === "string" && rt.startsWith("/") && !rt.startsWith("//") ? rt : null);

// Route of one attached item. Existing routes only:
//   QUIZ       -> /student/assessments   (+ quizId, courseId, returnTo as context)
//   ASSIGNMENT -> /student/assignments   (+ assignmentId, courseId, returnTo as context)
//   PROBLEM    -> /student/course/:courseId/problem/:problemId  (+ returnTo)
// The context params are optional hints: each page must also work without them.
export const itemHref = ({ type, itemId, courseId, returnTo }) => {
  const t = normalizeCompletionType(type);
  const rt = returnTo ? `&returnTo=${enc(returnTo)}` : "";
  if (t === "PROBLEM") {
    return `/onboarding?section=${enc(`/student/course/${courseId}/problem/${itemId}`)}${rt}`;
  }
  if (t === "ASSIGNMENT") {
    return `/onboarding?section=${enc("/student/assignments")}&assignmentId=${enc(itemId)}&courseId=${enc(courseId)}${rt}`;
  }
  return `/onboarding?section=${enc("/student/assessments")}&quizId=${enc(itemId)}&courseId=${enc(courseId)}${rt}`;
};

// For quiz / assignment pages: read the optional context from the URL (all fields may be null).
export const readItemContext = () => {
  const empty = { courseId: null, quizId: null, assignmentId: null, returnTo: null };
  if (typeof window === "undefined") return empty;
  try {
    const qs = new URLSearchParams(window.location.search);
    const section = qs.get("section");
    const m = section ? COURSE_ROUTE_RE.exec(section) : null;
    const num = (v) => (v && /^\d+$/.test(v) ? v : null);
    return {
      courseId: num(qs.get("courseId")) || (m ? num(m[1]) : null),
      quizId: num(qs.get("quizId")),
      assignmentId: num(qs.get("assignmentId")),
      returnTo: safeReturnTo(qs.get("returnTo")),
    };
  } catch {
    return empty;
  }
};
