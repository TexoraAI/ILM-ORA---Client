"use client";

// Calls for the staff "Catalog courses" screens. apiClient already has baseURL "/api" and the auth header,
// so paths here have no "/api" prefix. Errors are not caught here: the axios error goes up to the caller
// (use errorText(error) to show it).
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { courseService } from "@/services/courseService";

// Text for the screen. 403 always gets the same clear sentence; otherwise the backend message, then the generic one.
export function errorText(err) {
  if (err?.response?.status === 403) return "You do not have permission";
  const data = err?.response?.data;
  if (data && typeof data.message === "string" && data.message.trim()) return data.message;
  return getApiErrorMessage(err);
}

const asList = (data) => (Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : []);

// GET /courses/catalog
export const listCatalogCourses = async () => asList((await apiClient.get("/courses/catalog")).data);

// POST /courses/catalog { title, description, category, landingCourseId? } -> 201 course
export const createCatalogCourse = async (body) => (await apiClient.post("/courses/catalog", body)).data;

// PUT /courses/catalog/{id}/landing-course { landingCourseId: number | null }
export const setLandingCourse = async (id, landingCourseId) =>
  (await apiClient.put(`/courses/catalog/${id}/landing-course`, { landingCourseId })).data;

// PUT /courses/catalog/{id}/status { status: "ACTIVE" | "DRAFT" | "ARCHIVED" }, with ?confirm=yes when confirm is true.
// -> the updated course. 409 { code: "NOT_READY", message } when activating a course that is not ready and confirm is false.
export const setCourseStatus = async (id, status, confirm = false) =>
  (await apiClient.put(`/courses/catalog/${id}/status${confirm ? "?confirm=yes" : ""}`, { status })).data;

// Badge tone for a course status. Components use m[`tone_${key}`] and fall back to tone_gray if that class is missing.
export const statusToneKey = (status) =>
  status === "ACTIVE" ? "green" : status === "ARCHIVED" ? "amber" : "gray";

// GET /courses/{id}
export const getCourse = async (id) => (await apiClient.get(`/courses/${id}`)).data;

// GET /content/course/{id}
export const listItems = async (courseId) => asList((await apiClient.get(`/content/course/${courseId}`)).data);

// POST /content { courseId, title, description, contentType, url }
export const createItem = async (body) => (await apiClient.post("/content", body)).data;

// PUT /content/{id}/access-type { accessType: "FREE" | "PRO" }
export const setAccessType = async (id, accessType) =>
  (await apiClient.put(`/content/${id}/access-type`, { accessType })).data;

// Landing courses = featured courses (reuses the existing public call in courseService).
export const listLandingCourses = async () => asList((await courseService.getAllFeaturedPrograms()).data);

// Label of a featured course. [confirm] field name: the zip does not show the featured course shape.
export const landingLabel = (c) => (c && (c.title || c.name)) || (c ? `Course #${c.id}` : "");

// ── Readiness screen ────────────────────────────────────────────────────────

// GET /courses/catalog/readiness
// -> { minFreeItems, summary: { ready, needsContent, displayOnly, total },
//      rows: [ { landingCourseId, landingTitle, status, reason, displayOnly, note,
//                catalogCourseId?, catalogTitle?, catalogCourseCount,
//                freeItems, proItems, notSetItems, totalItems } ] }
export const getReadiness = async () => (await apiClient.get("/courses/catalog/readiness")).data;

// GET /courses/catalog/settings -> { minFreeItems }
export const getReadinessSettings = async () => (await apiClient.get("/courses/catalog/settings")).data;

// PUT /courses/catalog/settings { minFreeItems }
export const saveReadinessSettings = async (minFreeItems) =>
  (await apiClient.put("/courses/catalog/settings", { minFreeItems })).data;

// PUT /courses/catalog/landing/{landingId}/display-only { displayOnly, note? }
export const setDisplayOnly = async (landingId, displayOnly, note) =>
  (await apiClient.put(`/courses/catalog/landing/${landingId}/display-only`, {
    displayOnly,
    ...(note !== undefined ? { note } : {}),
  })).data;
