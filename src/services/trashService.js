"use client";

// Trash (soft delete) calls for courses and modules. Same api client and gateway as the other services.
import apiClient, { getApiErrorMessage } from "@/services/apiClient";

const enc = (v) => encodeURIComponent(String(v));
const list = (v) => (Array.isArray(v) ? v : []);

export const trashService = {
  async listTrash() {
    const res = await apiClient.get("/courses/trash/items");
    const d = res?.data || {};
    return { courses: list(d.courses), modules: list(d.modules) };
  },
  // DELETE now moves to trash. force=yes is for SUPER_ADMIN, for a course that is in use.
  moveCourseToTrash(id, { force = false } = {}) {
    return apiClient.delete(`/courses/${enc(id)}`, force ? { params: { force: "yes" } } : undefined);
  },
  moveContentToTrash(id) {
    return apiClient.delete(`/content/${enc(id)}`);
  },
  restoreCourse(id) {
    return apiClient.post(`/courses/trash/courses/${enc(id)}/restore`);
  },
  restoreContent(id) {
    return apiClient.post(`/courses/trash/content/${enc(id)}/restore`);
  },
  // Permanent delete, SUPER_ADMIN only.
  purgeCourse(id) {
    return apiClient.delete(`/courses/trash/courses/${enc(id)}`, { params: { confirm: "yes" } });
  },
  purgeContent(id) {
    return apiClient.delete(`/courses/trash/content/${enc(id)}`, { params: { confirm: "yes" } });
  },
};

// Same source as authService.getCurrentRole().
export function isSuperAdminRole() {
  try {
    const r = String(localStorage.getItem("role") || "").trim().toUpperCase().replace(/^ROLE_/, "");
    return r === "SUPER_ADMIN";
  } catch (_) {
    return false;
  }
}

// 409 COURSE_IN_USE -> { activeEnrollments, activeBatch }, otherwise null.
export function getCourseInUse(err) {
  const res = err?.response;
  if (res?.status !== 409 || res?.data?.code !== "COURSE_IN_USE") return null;
  return {
    activeEnrollments: Number(res.data.activeEnrollments) || 0,
    activeBatch: res.data.activeBatch === true,
  };
}

export function courseInUseMessage(info) {
  return `This course has ${info.activeEnrollments} active enrollments${
    info.activeBatch ? " (and an active batch)" : ""
  } and cannot be moved to trash.`;
}

export function trashErrorMessage(err) {
  const code = err?.response?.data?.code;
  if (code === "COURSE_TRASHED") return "Restore the course first";
  if (code === "NOT_IN_TRASH") return "This item is not in the trash any more";
  return getApiErrorMessage(err);
}
