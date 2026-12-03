"use client";

import apiClient, { getApiErrorMessage } from "./apiClient";

// Phase 4d-5: student side of the course study plans (CoursePlanController).
// Trainer calls live in itemLinkService.js.

// Active plans of the course with the caller's own progress. 403 = no active enrollment.
export const getMyCoursePlans = (courseId) =>
  apiClient.get(`/v1/study-plans/course/${courseId}/my`).then((r) => r.data);

// body: { studyPlanItemId, marksObtained }
export const markCoursePlanItem = (studyPlanItemId, marksObtained) =>
  apiClient
    .post("/v1/study-plans/course/progress/mark", { studyPlanItemId, marksObtained })
    .then((r) => r.data);

// Backend { message } when present, else a short generic text.
export const planErrorText = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || (err?.response ? fallback : getApiErrorMessage(err) || fallback);
