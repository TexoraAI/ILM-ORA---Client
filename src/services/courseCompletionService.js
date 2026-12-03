"use client";

import apiClient from "./apiClient";

// Contract A: GET /v1/course-items/my-completions?courseId=<id>  (student token; apiClient base URL has /api)
//   -> { items: [ { itemType: "QUIZ|ASSIGNMENT|PROBLEM", itemId, completedAt, score|null } ] }
// Only the caller's own rows. Completion is recorded by the backend from the item id: the frontend
// only DISPLAYS it. Nothing here writes anything.

// Fired after a successful submit (same-tab SPA navigation) so a mounted course view refreshes at once.
export const COMPLETION_EVENT = "lms:course-item-completed";

// Backend / attach-list type strings -> QUIZ | ASSIGNMENT | PROBLEM (attach lists say CODING).
export const normalizeCompletionType = (raw) => {
  const s = String(raw || "").toUpperCase();
  if (s.includes("QUIZ")) return "QUIZ";
  if (s.includes("ASSIGN")) return "ASSIGNMENT";
  if (s.includes("PROBLEM") || s.includes("CODING")) return "PROBLEM";
  return s;
};

export const completionKey = (type, itemId) => `${normalizeCompletionType(type)}:${itemId}`;

// -> { "QUIZ:12": { completedAt, score|null }, ... }. Throws on network/HTTP errors (caller decides).
export const fetchMyCompletions = async (courseId) => {
  const res = await apiClient.get("/v1/course-items/my-completions", { params: { courseId } });
  const list = Array.isArray(res?.data?.items) ? res.data.items : [];
  const map = {};
  list.forEach((row) => {
    if (!row || row.itemId === null || row.itemId === undefined) return;
    map[completionKey(row.itemType, row.itemId)] = {
      completedAt: row.completedAt ?? null,
      score: typeof row.score === "number" ? row.score : null,
    };
  });
  return map;
};

// Call right after a successful submit on any assessment page.
export const notifyItemCompleted = () => {
  try {
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(COMPLETION_EVENT));
  } catch {}
};
