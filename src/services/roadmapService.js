"use client";

// ---------------------------------------------------------------------------
// roadmapService.js
// ---------------------------------------------------------------------------
// API layer for the "Roadmap Upgraded" feature (AI-generated learning
// syllabi: modules -> resources, progress tracking, AI mentor chat, and
// admin / super-admin usage stats).
//
// Backend controller: RoadmapUpgradedController -> @RequestMapping("/api/roadmap-upgraded")
// Auth: every endpoint reads the raw Authorization header on the backend
// (@RequestHeader("Authorization") String authHeader, then
// extractToken() expects "Bearer <token>"). The backend derives
// userId / role / organizationId from the JWT itself - the client never
// sends those fields, except organizationId is NOT even part of any request
// body in this controller (unlike the old roadmap service).
//
// This file COMPLETELY REPLACES the previous roadmapService.js (the one
// built around /api/progress/roadmaps, React-Flow nodes/edges, etc). That
// backend no longer exists in the new zip - this is the only roadmap
// controller present now. Do not merge the two; the old endpoints, DTOs and
// mappers (toApiNodeType, backendGraphToFlow, etc.) are gone.
//
// FIX (this pass): added getUsageStatus() below. Every other controller
// endpoint had a matching method here except GET /usage - which is why the
// dashboard could never show a "X / Y this month" badge: there was no code
// path that ever fetched that data in the first place, regardless of any
// UI work. See RoadmapUpgradedDashboard.jsx for the corresponding fetch +
// <UsageBadge> render, and RoadmapUpgradedWizard.jsx for the
// ROADMAP_LIMIT_EXCEEDED -> <UpgradeModal> wiring on the generate() call.
// ---------------------------------------------------------------------------

import axios from "axios";

// --- Base config (same convention as the rest of the app) -----------------
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

// RoadmapUpgradedController root -> /api/roadmap-upgraded
const ROADMAP_UPGRADED = `${API_BASE_URL}/roadmap-upgraded`;

function authHeader() {
  const token =
    typeof localStorage !== "undefined"
      ? localStorage.getItem("lms_token")
      : null;
  // The backend does `authHeader.substring("Bearer ".length())` with no
  // fallback, and throws 401 if the header is missing/malformed - so we
  // always send a well-formed "Bearer <token>" (even if token is empty,
  // to surface the 401 instead of silently omitting the header).
  return { Authorization: `Bearer ${token || ""}` };
}

const http = axios.create({ baseURL: ROADMAP_UPGRADED });
http.interceptors.request.use((config) => {
  config.headers = { ...(config.headers || {}), ...authHeader() };
  return config;
});
http.interceptors.response.use(
  (res) => res,
  (err) => {
    // ResponseStatusException on the backend serializes {status, error,
    // message, ...}; surface .message on the JS Error the same way the old
    // service did, so existing catch(err) => toast(err.message) code works.
    // NOTE: this only rewrites err.message - err.response.data (which
    // still contains the raw "error" code, e.g. "ROADMAP_LIMIT_EXCEEDED")
    // is left untouched, which is exactly what planErrorHandler.js's
    // parsePlanError() reads to decide whether to open <UpgradeModal>.
    //
    // NOTE: for blob-response calls (getResourcePdfBlob below), a failed
    // request's err.response.data is itself a Blob, not a parsed JSON
    // object, so this branch is a no-op for those and the caller just sees
    // a normal axios error - which is fine, PdfModal only checks
    // success/failure, not err.message.
    const data = err?.response?.data;
    if (data && typeof data === "object" && typeof data.message === "string") {
      err.message = data.message;
    }
    return Promise.reject(err);
  },
);

// ===========================================================================
//  ENUM CONSTANTS (mirror the backend's plain-string "enums" - see
//  RoadmapUpgradedService: these are just Strings, not real Java enums, so
//  the values below are the exact literals the backend reads/writes)
// ===========================================================================

// Syllabus.sourceType
export const SOURCE_TYPE = {
  GENERATED: "GENERATED", // built fresh for this owner
  LIBRARY: "LIBRARY", // fromLibrary:true - reused/cloned from a cached template
};

// Syllabus.status
export const ROADMAP_STATUS = {
  GENERATING: "GENERATING",
  READY: "READY",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
};

// Resource.type - the only 4 values the generator ever produces
// (see RoadmapUpgradedService.ALL_CONTENT_SOURCES)
export const RESOURCE_TYPE = {
  VIDEO: "VIDEO",
  ARTICLE: "ARTICLE",
  PDF: "PDF",
  QUIZ: "QUIZ",
};

export const ALL_CONTENT_SOURCES = ["VIDEO", "ARTICLE", "PDF", "QUIZ"];

// Custom duration units accepted by generate / update.
export const DURATION_UNITS = ["WEEKS", "HOURS", "MONTHS"];

// Mentor message sender
export const MENTOR_SENDER = {
  USER: "USER",
  MENTOR: "MENTOR",
};

// ===========================================================================
//  API METHODS - one method per controller endpoint, same shape, same order
// ===========================================================================

const roadmapService = {
  SOURCE_TYPE,
  ROADMAP_STATUS,
  RESOURCE_TYPE,
  ALL_CONTENT_SOURCES,
  MENTOR_SENDER,

  // -------------------------------------------------------------------------
  // POST /api/roadmap-upgraded/generate -> RoadmapUpgradedResponseDto
  // Used for BOTH the step-by-step wizard (Path B, live generation) and the
  // library "Use this roadmap" one-click flow (Path A).
  //
  // request: {
  //   domain: string,            // e.g. "Technology & Computing"
  //   pathType: string,          // e.g. "JOB_PROFILE" | "SKILL" | "TASK" | "CERTIFICATION" | "COURSE_BATCH"
  //   targetRole: string,        // e.g. "Full-stack Developer"
  //   language: string,          // e.g. "English"
  //   contentSources: string[],  // subset of ALL_CONTENT_SOURCES; empty/omitted = all four
  //   fromLibrary: boolean,      // true = try to reuse a cached LIBRARY/READY syllabus for this targetRole first
  // }
  //
  // Can reject with a 429 whose body is
  // { error: "ROADMAP_LIMIT_EXCEEDED", tier, currentCount, maxAllowed, period, message }
  // (see RoadmapUsageLimitExceededException / GlobalExceptionHandler) -
  // callers should run the caught error through planErrorHandler.js's
  // parsePlanError() and, if it returns non-null, open <UpgradeModal>
  // instead of showing a plain error string. See RoadmapUpgradedWizard.jsx.
  // -------------------------------------------------------------------------
  async generateRoadmap({
    domain,
    pathType,
    targetRole,
    language = "English",
    contentSources = [],
    fromLibrary = false,
    brief,
    durationValue,
    durationUnit,
  }) {
    const body = {
      domain,
      pathType,
      targetRole,
      language,
      contentSources,
      fromLibrary,
    };
    // Optional extras (only sent when provided so older backends are unaffected).
    if (brief) body.brief = brief;
    if (durationValue != null && durationValue !== "") {
      body.durationValue = Number(durationValue);
      body.durationUnit = durationUnit || "WEEKS";
    }
    const res = await http.post("/generate", body);
    return res.data;
  },

  // GET /api/roadmap-upgraded/my -> RoadmapUpgradedResponseDto[]
  // All roadmaps owned by the caller (student/trainer/admin/super-admin - any
  // role can own roadmaps, ownership is just "who generated it").
  async getMyRoadmaps() {
    const res = await http.get("/my");
    return res.data;
  },

  // -------------------------------------------------------------------------
  // FIX: this method was missing entirely, even though the backend has had
  // GET /api/roadmap-upgraded/usage (RoadmapUpgradedController.getUsageStatus
  // -> RoadmapUsageService.getUsageStatus) all along. Without this method,
  // no component could ever render a usage badge for roadmaps, regardless
  // of any UI work - the data simply never left the network layer.
  //
  // -> { tier: "free"|"pro"|"premium", used: number,
  //      limit: number | "unlimited", period: "YYYY-MM" }
  // Read-only preview, not gated itself - safe to call on every dashboard
  // mount to drive a "X / Y this month" badge next to "Generate roadmap".
  // -------------------------------------------------------------------------
  async getUsageStatus() {
    const res = await http.get("/usage");
    return res.data;
  },

  // GET /api/roadmap-upgraded/{id} -> RoadmapUpgradedResponseDto
  // 403 if caller is not the owner, and not an ADMIN/TENANT_ADMIN of the same
  // org, and not SUPER_ADMIN. 404 if it doesn't exist.
  async getRoadmapById(id) {
    const res = await http.get(`/${id}`);
    return res.data;
  },

  // POST /api/roadmap-upgraded/resource/{id}/complete?quizScore=NN -> RoadmapUpgradedResponseDto
  // Marks a single resource complete, recomputes that module's progress %,
  // unlocks the next module if this one just hit 100%, recomputes overall
  // completionPercent/status, and returns the FULL updated roadmap (not just
  // the resource) so the UI can re-render module locks/progress in one shot.
  // quizScore is only meaningful when the resource's type is "QUIZ".
  async markResourceComplete(resourceId, quizScore = null) {
    const res = await http.post(`/resource/${resourceId}/complete`, null, {
      params: quizScore != null ? { quizScore } : {},
    });
    return res.data;
  },

  // GET /api/roadmap-upgraded/resource/{id}/pdf -> raw PDF bytes
  // (Content-Type: application/pdf). Fetched as a Blob (not JSON) so
  // PdfModal can build an object URL and render it inline via <iframe> -
  // never triggers a download or new tab. Same auth header as every other
  // call here (attached by the request interceptor above). 404s if the
  // resource isn't a PDF or has no stored content (see
  // RoadmapUpgradedService.getResourcePdf()); PdfModal treats any rejected
  // promise here as "couldn't be loaded".
  async getResourcePdfBlob(resourceId) {
    const res = await http.get(`/resource/${resourceId}/pdf`, {
      responseType: "blob",
    });
    return res.data;
  },

  // POST /api/roadmap-upgraded/{id}/regenerate -> RoadmapUpgradedResponseDto
  // Re-generates resources for every module that isn't already 100% complete
  // (progress on those modules resets to 0%). Always requests all four
  // content source types (contentSources isn't persisted on the syllabus, so
  // there's nothing role/user-specific to replay here).
  async regenerateRemainingModules(id) {
    const res = await http.post(`/${id}/regenerate`);
    return res.data;
  },

  // POST /api/roadmap-upgraded/{id}/clone -> RoadmapUpgradedResponseDto (201)
  // Deep-copies the roadmap's modules + resources under the CALLER as the new
  // owner, with all progress reset (only module 0 unlocked). Used for
  // "clone as batch template" (trainer) and similar reuse flows.
  async cloneAsTemplate(id) {
    const res = await http.post(`/${id}/clone`);
    return res.data;
  },

  // GET /api/roadmap-upgraded/admin/stats -> RoadmapUpgradedAdminStatsDto
  // ADMIN/TENANT_ADMIN only (403 otherwise). Scoped to the caller's own
  // organizationId (400 if the admin's token has no organizationId claim).
  async getAdminStats() {
    const res = await http.get("/admin/stats");
    return res.data;
  },

  // GET /api/roadmap-upgraded/super-admin/stats -> RoadmapUpgradedSuperAdminStatsDto
  // SUPER_ADMIN only (403 otherwise). Cross-org: totals, a per-org
  // breakdown (each shaped like an AdminStatsDto), plus null-org (unassigned)
  // students/trainers and a platform-wide top-users list.
  async getSuperAdminStats() {
    const res = await http.get("/super-admin/stats");
    return res.data;
  },

  // POST /api/roadmap-upgraded/mentor/ask -> RoadmapUpgradedMentorResponseDto
  // request: { syllabusId: number, message: string }
  // response: { reply: string, suggestedFollowUps: string[] }
  // Requires the same access as getRoadmapById (owner / same-org admin / super-admin).
  async askMentor(syllabusId, message) {
    const body = { syllabusId, message };
    const res = await http.post("/mentor/ask", body);
    return res.data;
  },

  // GET /api/roadmap-upgraded/mentor/{syllabusId}/history -> RoadmapUpgradedMentorMessageDto[]
  // Full chat history for this roadmap, oldest first: [{ id, sender: "USER"|"MENTOR", messageText, sentAt }]
  async getMentorHistory(syllabusId) {
    const res = await http.get(`/mentor/${syllabusId}/history`);
    return res.data;
  },

  // GET /api/roadmap-upgraded/{id}/export-pdf -> raw PDF bytes (application/pdf)
  // Whole-roadmap export (every module/topic/resource + completion state)
  // as ONE PDF - separate from getResourcePdfBlob above, which only ever
  // covers a single resource's own generated PDF. Fetched as a Blob so the
  // caller can trigger a real file download (unlike PdfModal, this one IS
  // meant to be saved/downloaded, not viewed inline).
  async exportRoadmapPdfBlob(id) {
    const res = await http.get(`/${id}/export-pdf`, {
      responseType: "blob",
    });
    return res.data;
  },

  // ===========================================================================
  //  EDIT / DELETE / EXPORT-DOC / MANUAL BUILD
  //  These endpoints must exist on RoadmapUpgradedController (see the backend
  //  spec). Until they do, the calls reject with 404/405 and the UI shows a
  //  readable error toast instead of failing silently.
  //  Every mutation below returns the FULL updated RoadmapUpgradedResponseDto
  //  (same convention as markResourceComplete) unless noted.
  // ===========================================================================

  // GET /{id}/export-docx -> Word (.docx) bytes
  async exportRoadmapDocxBlob(id) {
    const res = await http.get(`/${id}/export-docx`, { responseType: "blob" });
    return res.data;
  },

  // PUT /{id}  body: { targetRole, domain?, durationValue?, durationUnit? }
  async updateRoadmap(id, body) {
    const res = await http.put(`/${id}`, body);
    return res.data;
  },

  // DELETE /{id} -> 204
  async deleteRoadmap(id) {
    await http.delete(`/${id}`);
    return true;
  },

  // ---- modules ----
  // POST /{id}/modules  body: { title }
  async addModule(roadmapId, body) {
    const res = await http.post(`/${roadmapId}/modules`, body);
    return res.data;
  },
  // PUT /module/{id}  body: { title }
  async updateModule(moduleId, body) {
    const res = await http.put(`/module/${moduleId}`, body);
    return res.data;
  },
  // DELETE /module/{id}
  async deleteModule(moduleId) {
    const res = await http.delete(`/module/${moduleId}`);
    return res.data;
  },

  // ---- topics ----
  // POST /module/{moduleId}/topics  body: { title, description? }
  async addTopic(moduleId, body) {
    const res = await http.post(`/module/${moduleId}/topics`, body);
    return res.data;
  },
  // PUT /topic/{id}  body: { title, description? }
  async updateTopic(topicId, body) {
    const res = await http.put(`/topic/${topicId}`, body);
    return res.data;
  },
  // DELETE /topic/{id}
  async deleteTopic(topicId) {
    const res = await http.delete(`/topic/${topicId}`);
    return res.data;
  },

  // ---- resources ----
  // multipart/form-data: part "data" = JSON { title, type, sourceUrl?, durationOrLength?, contentBody? },
  // optional part "file" = video (mp4/webm) or PDF upload.
  _resourceForm(data, file, onProgress) {
    const fd = new FormData();
    fd.append("data", new Blob([JSON.stringify(data)], { type: "application/json" }));
    if (file) fd.append("file", file);
    return {
      fd,
      cfg: {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: onProgress
          ? (e) => e.total && onProgress(Math.round((e.loaded * 100) / e.total))
          : undefined,
      },
    };
  },
  // POST /topic/{topicId}/resources
  async addResource(topicId, data, file, onProgress) {
    const { fd, cfg } = this._resourceForm(data, file, onProgress);
    const res = await http.post(`/topic/${topicId}/resources`, fd, cfg);
    return res.data;
  },
  // PUT /resource/{id}
  async updateResource(resourceId, data, file, onProgress) {
    const { fd, cfg } = this._resourceForm(data, file, onProgress);
    const res = await http.put(`/resource/${resourceId}`, fd, cfg);
    return res.data;
  },
  // DELETE /resource/{id}
  async deleteResource(resourceId) {
    const res = await http.delete(`/resource/${resourceId}`);
    return res.data;
  },
};

export default roadmapService;
