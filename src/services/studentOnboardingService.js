"use client";

import apiClient from "./apiClient";

// Student onboarding / enrollment / my-learning / lock-info calls.
// All go through the shared apiClient (Bearer token + gateway base URL).
export const studentOnboardingService = {
  enrollFromLanding(landingCourseId) {
    return apiClient.post("/course-enrollments/landing", { landingCourseId });
  },
  getOnboarding() {
    return apiClient.get("/courses/onboarding");
  },
  skipOnboarding() {
    return apiClient.post("/courses/onboarding-skip");
  },
  getRecommendedPrograms(limit = 10) {
    return apiClient.get("/courses/recommended-programs", { params: { limit } });
  },
  getOnboardingTopics() {
    return apiClient.get("/courses/onboarding-topics");
  },
  saveOnboarding({ interests, goal, level }) {
    return apiClient.put("/courses/onboarding", {
      interests: interests || [],
      goal: goal || "",
      level: level || null,
    });
  },
  getRecommended(limit = 10) {
    return apiClient.get("/courses/recommended", { params: { limit } });
  },
  getMyLearning() {
    return apiClient.get("/courses/my-learning");
  },
  getLockInfo() {
    return apiClient.get("/courses/lock-info");
  },
};

// Return-to-page helpers used by landing "Start free" + Login.
export const POST_LOGIN_RETURN_KEY = "post_login_return";

export const getStoredRole = () => {
  try {
    return (localStorage.getItem("role") || "").toUpperCase();
  } catch {
    return "";
  }
};

export const hasToken = () => {
  try {
    return !!localStorage.getItem("lms_token");
  } catch {
    return false;
  }
};

// True when an error is the backend's "join a batch" 403.
export const isJoinBatch403 = (err) =>
  err?.response?.status === 403 && err?.response?.data?.joinBatchHint === true;

export default studentOnboardingService;