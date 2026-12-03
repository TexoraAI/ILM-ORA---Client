"use client";

import apiClient, { getApiErrorMessage } from "./apiClient";
import { parsePlanError } from "./planErrorHandler";

// Phase 4d-4: attached quizzes / assignments / coding problems of a module,
// attach + detach, "Pick existing" list, and the study plans of a course.
// All calls go through apiClient (gateway base URL + Bearer token).

// Path of each kind, from ItemLinkController.
const ATTACH_PATH = {
  QUIZ: (id) => `/quizzes/${id}/attach`,
  ASSIGNMENT: (id) => `/assignments/${id}/attach`,
  CODING: (id) => `/v1/problems/${id}/attach`,
};

// Backend itemType strings are normalised to QUIZ | ASSIGNMENT | CODING.
export const normalizeItemType = (raw) => {
  const s = String(raw || "").toUpperCase();
  if (s.includes("QUIZ")) return "QUIZ";
  if (s.includes("ASSIGN")) return "ASSIGNMENT";
  if (s.includes("CODING") || s.includes("PROBLEM")) return "CODING";
  return s;
};

// Role of the signed-in user, read from the JWT like entitlementService does.
export const getCurrentRole = () => {
  try {
    const token = localStorage.getItem("lms_token");
    const part = token.split(".")[1];
    const role = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))).role;
    return typeof role === "string" ? role.toUpperCase().replace(/^ROLE_/, "") : null;
  } catch {
    return null;
  }
};

// Roles that see and manage the Assessments block and the Study plan tab.
export const MANAGE_ROLES = ["SUPER_ADMIN", "TENANT_ADMIN", "STAFF", "TRAINER"];
export const canManageCourse = () => MANAGE_ROLES.includes(getCurrentRole());

// { forbidden, message } for 409 / 403 / 404 / plan limits / anything else.
export const describeError = (err) => {
  const status = err?.response?.status ?? null;
  if (status === 403) return { status, forbidden: true, message: "You do not have permission to do this." };
  if (status === 409) return { status, message: "Course data is not synced yet, try again in a moment." };
  if (status === 404) return { status, message: "This item was removed. Refresh the page." };
  const plan = parsePlanError(err);
  if (plan) return { status, message: plan.message };
  return { status, message: getApiErrorMessage(err) };
};

// ---- attached lists
export const getContentAttached = (contentItemId) =>
  apiClient.get(`/content/${contentItemId}/attached`).then((r) => r.data);

export const getCourseAttachedItems = (courseId) =>
  apiClient.get(`/courses/${courseId}/attached-items`).then((r) => r.data);

// ---- pick existing: GET /course-items/unattached?courseId=  (caller filters by type)
export const getUnattachedItems = (courseId) =>
  apiClient
    .get("/course-items/unattached", { params: courseId ? { courseId } : {} })
    .then((r) => r.data);

// ---- attach / detach. type: QUIZ | ASSIGNMENT | CODING
export const attachItem = (type, itemId, { courseId, contentItemId }) =>
  apiClient
    .put(ATTACH_PATH[type](itemId), {
      courseId: Number(courseId),
      contentItemId: Number(contentItemId),
    })
    .then((r) => r.data);

export const detachItem = (type, itemId) =>
  apiClient.delete(ATTACH_PATH[type](itemId)).then((r) => r.data);

// ---- study plans of a course (CoursePlanController)
export const createCoursePlan = (body) =>
  apiClient.post("/v1/study-plans/course", body).then((r) => r.data);

export const getCoursePlans = (courseId) =>
  apiClient.get(`/v1/study-plans/course/${courseId}`).then((r) => r.data);

export const updateCoursePlan = (id, body) =>
  apiClient.put(`/v1/study-plans/course/plan/${id}`, body).then((r) => r.data);

export const deleteCoursePlan = (id) =>
  apiClient.delete(`/v1/study-plans/course/plan/${id}`).then((r) => r.data);
