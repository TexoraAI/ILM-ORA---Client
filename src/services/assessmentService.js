// "use client";

// import axios from "axios";

// /* ================= API SETUP ================= */
// const API = axios.create({
//   baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",
//   headers: {
//     "Content-Type": "application/json",
//   },
// });

// /* ================= AUTH INTERCEPTOR ================= */
// API.interceptors.request.use((config) => {
//   const token =
//     localStorage.getItem("lms_token") ||
//     localStorage.getItem("token") ||
//     localStorage.getItem("accessToken") ||
//     localStorage.getItem("jwt");

//   if (token) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }
//   return config;
// });

// /* ========================================================= */
// /* ======================= QUIZ ============================= */
// /* ========================================================= */

// export const createQuiz = (quiz) => API.post("/quizzes", quiz);

// export const getQuizById = (id) => API.get(`/quizzes/${id}`);

// export const getAllQuizzes = () => API.get("/quizzes");

// export const deleteQuiz = (id) => API.delete(`/quizzes/${id}`);

// export const getTrainerQuizzes = () => API.get("/quizzes/trainer");

// export const getStudentQuizzes = () => API.get("/quizzes/student");

// /* ================= QUESTION ================= */

// export const addQuestion = ({ quizId, text }) =>
//   API.post("/questions", {
//     quizId,
//     text,
//   });

// /* ================= OPTION ================= */

// export const addOption = ({ questionId, text, correct }) =>
//   API.post("/options", {
//     questionId,
//     text,
//     correct,
//   });

// /* ========================================================= */
// /* 🔥 NEW: BULK QUIZ UPLOAD (IMPORTANT) */
// /* ========================================================= */

// export const uploadBulkQuiz = async (file) => {
//   const formData = new FormData();
//   formData.append("file", file);

//   const res = await API.post("/quizzes/upload-bulk", formData, {
//     headers: {
//       "Content-Type": "multipart/form-data",
//     },
//   });

//   return res.data;
// };

// /* ========================================================= */
// /* ===================== ATTEMPTS =========================== */
// /* ========================================================= */

// export const submitQuizAttempt = (attempt) =>
//   API.post("/attempts/submit", attempt);

// export const getAttemptById = (id) => API.get(`/attempts/${id}`);

// export const hasAttempted = (quizId) =>
//   API.get(`/attempts/has-attempted/${quizId}`);

// /**
//  * Student (P4Z2): read-only attempts counter for one quiz.
//  * GET /attempts/attempts-left/:quizId -> { quizId, used, max, remaining, unlimited }
//  * The endpoint is added by task P4H2 and may not be live yet: callers MUST treat any
//  * failure (404, 403, network, bad shape) as "unknown" and render nothing. Never block a page on it.
//  */
// export const getQuizAttemptsLeft = (quizId) =>
//   API.get(`/attempts/attempts-left/${quizId}`);

// export const getMyQuizHistory = () => API.get("/attempts/my");

// /**
//  * Admin/Trainer: get every attempt (studentEmail + score) for one quiz.
//  * GET /attempts/quiz/:quizId
//  */
// export const getQuizAttemptsByQuizId = (quizId) =>
//   API.get(`/attempts/quiz/${quizId}`);

// /**
//  * Trainer: usage preview for quiz creation this month.
//  * GET /quizzes/usage/create -> { action, tier, used, limit, period }
//  */
// export const getQuizCreateUsage = () => API.get("/quizzes/usage/create");

// /**
//  * Student: usage preview for quiz attempts this month.
//  * GET /attempts/usage/attempt -> { action, tier, used, limit, period }
//  */
// export const getQuizAttemptUsage = () => API.get("/attempts/usage/attempt");

// /* ========================================================= */
// /* ===================== ASSIGNMENTS ======================== */
// /* ========================================================= */

// export const createAssignment = (assignment) =>
//   API.post("/assignments", assignment);

// export const getAssignmentsByBatch = (batchId) =>
//   API.get(`/assignments/batch/${batchId}`);

// export const getTrainerAssignments = () => API.get("/assignments/trainer");

// export const updateAssignment = (id, assignment) =>
//   API.put(`/assignments/${id}`, assignment);

// export const deleteAssignment = (id) => API.delete(`/assignments/${id}`);

// export const uploadAssignmentFile = (assignmentId, file) => {
//   const formData = new FormData();
//   formData.append("file", file);

//   return API.post(`/assignment-files/${assignmentId}`, formData, {
//     headers: {
//       "Content-Type": "multipart/form-data",
//     },
//   });
// };

// export const getAssignmentFiles = (assignmentId) =>
//   API.get(`/assignment-files/${assignmentId}`);

// /**
//  * Trainer: usage preview for assignment creation this month.
//  * GET /assignments/usage/create -> { action, tier, used, limit, period }
//  */
// export const getAssignmentCreateUsage = () =>
//   API.get("/assignments/usage/create");

// /**
//  * Student: usage preview for assignment submissions this month.
//  * GET /submissions/usage/submit -> { action, tier, used, limit, period }
//  */
// export const getAssignmentSubmitUsage = () =>
//   API.get("/submissions/usage/submit");

// export const submitAssignment = (assignmentId, file) => {
//   const formData = new FormData();
//   formData.append("file", file);

//   return API.post(`/submissions/${assignmentId}`, formData, {
//     headers: {
//       "Content-Type": "multipart/form-data",
//     },
//   });
// };

// export const getSubmissionsByAssignment = (assignmentId) =>
//   API.get(`/submissions/${assignmentId}`);

// export const getStudentAssignments = () => API.get("/assignments/student");

// export const getMySubmissions = () => API.get("/submissions/my");

// export const evaluateSubmission = (submissionId, marks) =>
//   API.put(`/submissions/evaluate/${submissionId}?marks=${marks}`);

// /* ========================================================= */
// /* 🔥 DOWNLOAD ASSIGNMENT FILE (FIXED) */
// /* ========================================================= */

// export const downloadAssignmentFileBlob = async (fileId) => {
//   const res = await API.get(`/assignment-files/download/${fileId}`, {
//     responseType: "blob",
//   });

//   return res.data;
// };

// // ========= 🖥️  PHASE 1 — CODE EXECUTION (FREE RUN) ======= */
// /* ========================================================= */

// /**
//  * Run any code freely (no problem attached).
//  * POST /v1/code/run
//  * Body: { batchId, language, code }
//  * Returns: CodeExecutionResponse
//  */
// // export const runCode = (batchId, language, code) =>
// //   API.post("/v1/code/run", { batchId, language, code });

// // To this:
// export const runCode = (batchId, language, code, sampleInput = "") =>
//   API.post("/v1/code/run", {
//     ...(batchId != null && batchId !== "" ? { batchId } : {}),
//     language,
//     code,
//     sampleInput,
//   });
// /**
//  * Student: get own submission history for a batch.
//  * GET /v1/code/submissions/student?batchId=...
//  */
// export const getMyCodeSubmissions = (batchId) =>
//   API.get("/v1/code/submissions/student", { params: { batchId } });

// /**
//  * Trainer: get ALL student submissions for a batch.
//  * GET /v1/code/submissions/batch/:batchId
//  */
// export const getBatchCodeSubmissions = (batchId) =>
//   API.get(`/v1/code/submissions/batch/${batchId}`);

// /* ========================================================= */
// /* ========= 🧩  PHASE 2 — PROBLEM MANAGEMENT (TRAINER) ==== */
// /* ========================================================= */

// /**
//  * Trainer: create a new coding problem with test cases.
//  * POST /v1/problems
//  * Body: CodingProblemRequest
//  */
// export const createCodingProblem = (problemData) =>
//   API.post("/v1/problems", problemData);

// /**
//  * Trainer: update an existing problem.
//  * PUT /v1/problems/:problemId
//  */
// export const updateCodingProblem = (problemId, problemData) =>
//   API.put(`/v1/problems/${problemId}`, problemData);

// /**
//  * Trainer: soft-delete a problem.
//  * DELETE /v1/problems/:problemId
//  */
// export const deleteCodingProblem = (problemId) =>
//   API.delete(`/v1/problems/${problemId}`);

// /**
//  * Trainer: get all problems created by them.
//  * GET /v1/problems/my
//  */
// export const getMyProblems = () => API.get("/v1/problems/my");

// /**
//  * Trainer: get full problem details including all test cases.
//  * GET /v1/problems/:problemId
//  */
// export const getProblemById = (problemId) =>
//   API.get(`/v1/problems/${problemId}`);

// /**
//  * Trainer: add a test case to an existing problem.
//  * POST /v1/problems/:problemId/testcases
//  */
// export const addTestCase = (problemId, testCaseData) =>
//   API.post(`/v1/problems/${problemId}/testcases`, testCaseData);

// /**
//  * Trainer: get all test cases for a problem.
//  * GET /v1/problems/:problemId/testcases
//  */
// export const getTestCases = (problemId) =>
//   API.get(`/v1/problems/${problemId}/testcases`);

// /* ========================================================= */
// /* ========= 🎯  PHASE 2 — PROBLEM ASSIGNMENTS ============= */
// /* ========================================================= */

// /**
//  * Trainer: assign a problem to a batch.
//  * POST /v1/assignments
//  * Body: { problemId, batchId, dueDate? }
//  */
// export const assignProblemToBatch = (assignmentData) =>
//   API.post("/v1/assignments", assignmentData);

// /**
//  * Trainer: remove a problem assignment from a batch.
//  * DELETE /v1/assignments/:assignmentId
//  */
// export const unassignProblem = (assignmentId) =>
//   API.delete(`/v1/assignments/${assignmentId}`);

// /**
//  * Trainer: see all assigned problems for a batch.
//  * GET /v1/assignments/batch/:batchId
//  */
// export const getAssignmentsByBatchForTrainer = (batchId) =>
//   API.get(`/v1/assignments/batch/${batchId}`);

// /**
//  * Student: get all active coding problems for their batch.
//  * GET /v1/assignments/student/problems?batchId=...
//  */
// export const getStudentProblems = (batchId) =>
//   API.get("/v1/assignments/student/problems", { params: { batchId } });

// /**
//  * Student: open a specific problem (hidden test cases masked).
//  * GET /v1/assignments/student/problems/:problemId
//  */
// export const getStudentProblemById = (problemId) =>
//   API.get(`/v1/assignments/student/problems/${problemId}`);

// /**
//  * Student: submit code against a problem — judge runs all test cases.
//  * POST /v1/assignments/student/problems/:problemId/submit?batchId=...&language=...
//  * Body: raw code string (text/plain)
//  */
// export const submitCodeForJudge = (problemId, batchId, language, code) =>
//   API.post(`/v1/assignments/student/problems/${problemId}/submit`, code, {
//     // batchId is optional: it is omitted entirely (never "undefined"/"null") when absent,
//     // e.g. course-plan problems opened without a batch.
//     params: { ...(batchId != null && batchId !== "" ? { batchId } : {}), language },
//     headers: { "Content-Type": "text/plain" },
//   });

// export const getMySQLState = () => API.get(`/v1/code/mysql/state`);

// export const resetMySQLDatabase = () => API.delete(`/v1/code/mysql/reset`);

// /* ========================================================= */
// /* ========= 📁 CODE FILE MANAGEMENT ======================= */
// /* ========================================================= */

// /**
//  * Save or overwrite a code file
//  * POST /v1/code-files
//  */
// export const saveCodeFile = (data) => API.post("/v1/code-files", data);

// /**
//  * Get all files of logged-in student (by batch)
//  * GET /v1/code-files/my?batchId=...
//  */
// export const getMyCodeFiles = (batchId) =>
//   API.get("/v1/code-files/my", {
//     params: { batchId },
//   });

// /**
//  * Get single file by ID
//  * GET /v1/code-files/:id
//  */
// export const getCodeFileById = (id) => API.get(`/v1/code-files/${id}`);

// /**
//  * Update file (rename or change code)
//  * PUT /v1/code-files/:id
//  */
// export const updateCodeFile = (id, data) =>
//   API.put(`/v1/code-files/${id}`, data);

// /**
//  * Delete file
//  * DELETE /v1/code-files/:id
//  */
// export const deleteCodeFile = (id) => API.delete(`/v1/code-files/${id}`);

// //* ========= 📚 STUDY PLAN — TRAINER ======================= */
// /* ========================================================= */

// /**
//  * Trainer: Create a new study plan
//  * POST /v1/study-plans
//  * Body: { title, description, batchId, thumbnailColor, icon, dueDate?, sections[] }
//  */
// export const createStudyPlan = (planData) =>
//   API.post("/v1/study-plans", planData);

// /**
//  * Trainer: Get all plans created by logged-in trainer
//  * GET /v1/study-plans/my
//  */
// export const getMyStudyPlans = () => API.get("/v1/study-plans/my");

// /**
//  * Trainer: Get a single plan by ID (must own it)
//  * GET /v1/study-plans/:id
//  */
// export const getStudyPlanById = (id) => API.get(`/v1/study-plans/${id}`);

// /**
//  * Trainer: Update an existing plan
//  * PUT /v1/study-plans/:id
//  */
// export const updateStudyPlan = (id, planData) =>
//   API.put(`/v1/study-plans/${id}`, planData);

// /**
//  * Trainer: Delete a plan
//  * DELETE /v1/study-plans/:id
//  */
// export const deleteStudyPlan = (id) => API.delete(`/v1/study-plans/${id}`);

// /**
//  * Trainer: Toggle plan active/inactive
//  * PATCH /v1/study-plans/:id/toggle-active
//  */
// export const toggleStudyPlanActive = (id) =>
//   API.patch(`/v1/study-plans/${id}/toggle-active`);

// /* ========================================================= */
// /* ========= 📚 STUDY PLAN — STUDENT ======================= */
// /* ========================================================= */

// /**
//  * Student: Get all active plans for their batch (with progress)
//  * GET /v1/study-plans/student?batchId=...
//  */
// export const getStudentStudyPlans = (batchId) =>
//   API.get("/v1/study-plans/student", { params: { batchId } });

// /**
//  * Student: Get a single plan with full section/item progress
//  * GET /v1/study-plans/student/:id
//  */
// export const getStudentStudyPlanById = (id) =>
//   API.get(`/v1/study-plans/student/${id}`);

// /**
//  * Student: Mark a study plan item as complete
//  * POST /v1/study-plans/progress/mark
//  * Body: { studyPlanItemId, batchId, problemId, marksObtained }
//  */
// export const markStudyPlanProgress = (progressData) =>
//   API.post("/v1/study-plans/progress/mark", progressData);

// /**
//  * Trainer: usage preview for study plan creation this month.
//  * GET /v1/study-plans/usage/create -> { action, tier, used, limit, period }
//  */
// export const getStudyPlanCreateUsage = () =>
//   API.get("/v1/study-plans/usage/create");

// /**
//  * Trainer: usage preview for coding problem creation this month.
//  * GET /v1/problems/usage/create -> { action, tier, used, limit, period }
//  */
// export const getCodingCreateUsage = () => API.get("/v1/problems/usage/create");

// /**
//  * Student: usage preview for coding solve/submit this month.
//  * GET /v1/assignments/usage/solve -> { action, tier, used, limit, period }
//  */
// export const getCodingSolveUsage = () => API.get("/v1/assignments/usage/solve");

// /* ========================================================= */
// /* ========= 📊 ADMIN / SUPER ADMIN REPORTS ================ */
// /* ========================================================= */

// /**
//  * Tenant Admin: quiz report scoped to their org
//  * GET /quizzes/admin
//  */
// export const getQuizAdminReport = () => API.get("/quizzes/admin");

// /**
//  * Super Admin: quiz report for standalone (no-org) trainers/students
//  * GET /quizzes/superadmin
//  */
// export const getQuizSuperAdminReport = () => API.get("/quizzes/superadmin");

// /**
//  * Tenant Admin: assignment report scoped to their org
//  * GET /assignments/admin
//  */
// export const getAssignmentAdminReport = () => API.get("/assignments/admin");

// /**
//  * Super Admin: assignment report for standalone (no-org) trainers/students
//  * GET /assignments/superadmin
//  */
// export const getAssignmentSuperAdminReport = () =>
//   API.get("/assignments/superadmin");

// /**
//  * Tenant Admin: coding problem report scoped to their org
//  * GET /v1/problems/admin
//  */
// export const getCodingProblemAdminReport = () => API.get("/v1/problems/admin");

// /**
//  * Super Admin: coding problem report for standalone (no-org) trainers/students
//  * GET /v1/problems/superadmin
//  */
// export const getCodingProblemSuperAdminReport = () =>
//   API.get("/v1/problems/superadmin");

// /**
//  * Tenant Admin: study plan report scoped to their org
//  * GET /v1/study-plans/admin
//  */
// export const getStudyPlanAdminReport = () => API.get("/v1/study-plans/admin");

// /**
//  * Super Admin: study plan report for standalone (no-org) trainers/students
//  * GET /v1/study-plans/superadmin
//  */
// export const getStudyPlanSuperAdminReport = () =>
//   API.get("/v1/study-plans/superadmin");

// //searet
// /**
//  * Admin/Trainer: see all batches a coding problem is assigned to.
//  * GET /v1/assignments/problem/:problemId
//  */
// export const getAssignmentsByProblemId = (problemId) =>
//   API.get(`/v1/assignments/problem/${problemId}`);

// /**
//  * Tenant Admin: get a study plan's full sections/items (bypasses trainer-ownership check).
//  * GET /v1/study-plans/admin/:id/items
//  */
// export const getStudyPlanItemsAdmin = (id) =>
//   API.get(`/v1/study-plans/admin/${id}/items`);

// export const getAssignmentsByProblemIdSuperAdmin = (problemId) =>
//   API.get(`/v1/assignments/superadmin/problem/${problemId}`);

// export const getStudyPlanItemsSuperAdmin = (id) =>
//   API.get(`/v1/study-plans/superadmin/${id}/items`);

// /**
//  * Student: usage preview for playground code runs this month.
//  * GET /v1/code/usage/run -> { action, tier, used, limit, period }
//  */
// export const getPlaygroundRunUsage = () => API.get("/v1/code/usage/run");

// /**
//  * Student: usage preview for saved code files (all-time, not monthly).
//  * GET /v1/code-files/usage/save -> { action, tier, used, limit }
//  */
// export const getSaveFileUsage = () => API.get("/v1/code-files/usage/save");
// /* ========================================================= */
// /* ========= 🚩 ASSESSMENT FEATURE FLAGS =================== */
// /* ========================================================= */

// /**
//  * Org-scoped: get feature flags for an organization.
//  * Used by OrganizationDetailsPage -> FeatureControlsTab
//  * GET /assessment-feature-flags/org/:organizationId
//  */
// export const getAssessmentOrgFeatureFlags = (organizationId) =>
//   API.get(`/assessment-feature-flags/org/${organizationId}`);

// /**
//  * Org-scoped: update feature flags for an organization.
//  * Body: { enabled, features: { create_quiz: true, attempt_quiz: false, ... } }
//  * PUT /assessment-feature-flags/org/:organizationId
//  */
// export const updateAssessmentOrgFeatureFlags = (organizationId, dto) =>
//   API.put(`/assessment-feature-flags/org/${organizationId}`, dto);

// /**
//  * Individual-scoped: get feature flags for an org-less trainer/student.
//  * GET /assessment-feature-flags/individual?email=...
//  */
// export const getAssessmentIndividualFeatureFlags = (email) =>
//   API.get("/assessment-feature-flags/individual", { params: { email } });

// /**
//  * Individual-scoped: update feature flags for an org-less trainer/student.
//  * PUT /assessment-feature-flags/individual?email=...
//  */
// export const updateAssessmentIndividualFeatureFlags = (email, dto) =>
//   API.put("/assessment-feature-flags/individual", dto, { params: { email } });

// /**
//  * Admin-scoped: get/update per-user-in-org feature flags. organizationId is
//  * derived server-side from the caller's own JWT — never sent from the
//  * client — so an admin can only touch their own org's users.
//  * GET  /assessment-feature-flags/admin/user/:email
//  * PUT  /assessment-feature-flags/admin/user/:email
//  */
// export const getAdminUserAssessmentFeatureFlags = (email) =>
//   API.get(`/assessment-feature-flags/admin/user/${encodeURIComponent(email)}`);

// export const updateAdminUserAssessmentFeatureFlags = (email, dto) =>
//   API.put(
//     `/assessment-feature-flags/admin/user/${encodeURIComponent(email)}`,
//     dto,
//   );
// /* ========================================================= */
// /* 🔥 DEFAULT EXPORT (FIXED) */
// /* ========================================================= */

// export default {
//   createQuiz,
//   getQuizById,
//   getAllQuizzes,
//   deleteQuiz,
//   addQuestion,
//   addOption,
//   uploadBulkQuiz, // ✅ FIXED (THIS WAS MISSING)
//   submitQuizAttempt,
//   getAttemptById,
//   hasAttempted,
//   getQuizAttemptsLeft,
//   getMyQuizHistory,
//   getQuizAttemptsByQuizId,
//   getQuizCreateUsage,
//   getQuizAttemptUsage,
//   getTrainerQuizzes,
//   getStudentQuizzes,
//   createAssignment,
//   getAssignmentsByBatch,
//   getTrainerAssignments,
//   updateAssignment,
//   deleteAssignment,
//   uploadAssignmentFile,
//   getAssignmentFiles,
//   getAssignmentCreateUsage,
//   getAssignmentSubmitUsage,
//   submitAssignment,
//   getSubmissionsByAssignment,
//   getStudentAssignments,
//   getMySubmissions,
//   evaluateSubmission,
//   downloadAssignmentFileBlob,

//   // Phase 1 — Free Code Execution
//   runCode,
//   getMyCodeSubmissions,
//   getBatchCodeSubmissions,

//   // Phase 2 — Problem Management
//   createCodingProblem,
//   updateCodingProblem,
//   deleteCodingProblem,
//   getMyProblems,
//   getProblemById,
//   addTestCase,
//   getTestCases,

//   // Phase 2 — Problem Assignments
//   assignProblemToBatch,
//   unassignProblem,
//   getAssignmentsByBatchForTrainer,
//   getStudentProblems,
//   getStudentProblemById,
//   submitCodeForJudge,
//   getMySQLState,
//   resetMySQLDatabase,
//   saveCodeFile,
//   getMyCodeFiles,
//   getCodeFileById,
//   updateCodeFile,
//   deleteCodeFile,
//   getPlaygroundRunUsage,
//   getSaveFileUsage,

//   // ── Study Plans ──────────────────────────────────────────
//   createStudyPlan,
//   getMyStudyPlans,
//   getStudyPlanById,
//   updateStudyPlan,
//   deleteStudyPlan,
//   toggleStudyPlanActive,
//   getStudentStudyPlans,
//   getStudentStudyPlanById,
//   markStudyPlanProgress,
//   getStudyPlanCreateUsage,
//   getCodingCreateUsage,
//   getCodingSolveUsage,

//   // ── Admin / Super Admin Reports ─────────────────────────
//   getQuizAdminReport,
//   getQuizSuperAdminReport,
//   getAssignmentAdminReport,
//   getAssignmentSuperAdminReport,
//   getCodingProblemAdminReport,
//   getCodingProblemSuperAdminReport,
//   getStudyPlanAdminReport,
//   getStudyPlanSuperAdminReport,

//   //separet
//   getAssignmentsByProblemId,
//   getStudyPlanItemsAdmin,
//   getStudyPlanItemsSuperAdmin,
//   getAssignmentsByProblemIdSuperAdmin,

//   // ── Assessment Feature Flags ────────────────────────────
//   getAssessmentOrgFeatureFlags,
//   updateAssessmentOrgFeatureFlags,
//   getAssessmentIndividualFeatureFlags,
//   updateAssessmentIndividualFeatureFlags,
//   getAdminUserAssessmentFeatureFlags,
//   updateAdminUserAssessmentFeatureFlags,
// };




















"use client";

import axios from "axios";

/* ================= API SETUP ================= */
const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

/* ================= AUTH INTERCEPTOR ================= */
API.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("lms_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("jwt");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ========================================================= */
/* ======================= QUIZ ============================= */
/* ========================================================= */

export const createQuiz = (quiz) => API.post("/quizzes", quiz);

export const getQuizById = (id) => API.get(`/quizzes/${id}`);

export const getAllQuizzes = () => API.get("/quizzes");

export const deleteQuiz = (id) => API.delete(`/quizzes/${id}`);

export const getTrainerQuizzes = () => API.get("/quizzes/trainer");

export const getStudentQuizzes = () => API.get("/quizzes/student");

/* ================= QUESTION ================= */

export const addQuestion = ({ quizId, text }) =>
  API.post("/questions", {
    quizId,
    text,
  });

/* ================= OPTION ================= */

export const addOption = ({ questionId, text, correct }) =>
  API.post("/options", {
    questionId,
    text,
    correct,
  });

/* ========================================================= */
/* 🔥 NEW: BULK QUIZ UPLOAD (IMPORTANT) */
/* ========================================================= */

export const uploadBulkQuiz = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await API.post("/quizzes/upload-bulk", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data;
};

/* ========================================================= */
/* ===================== ATTEMPTS =========================== */
/* ========================================================= */

export const submitQuizAttempt = (attempt) =>
  API.post("/attempts/submit", attempt);

export const getAttemptById = (id) => API.get(`/attempts/${id}`);

export const hasAttempted = (quizId) =>
  API.get(`/attempts/has-attempted/${quizId}`);

/**
 * Student (P4Z2): read-only attempts counter for one quiz.
 * GET /attempts/attempts-left/:quizId -> { quizId, used, max, remaining, unlimited }
 * The endpoint is added by task P4H2 and may not be live yet: callers MUST treat any
 * failure (404, 403, network, bad shape) as "unknown" and render nothing. Never block a page on it.
 */
export const getQuizAttemptsLeft = (quizId) =>
  API.get(`/attempts/attempts-left/${quizId}`);

export const getMyQuizHistory = () => API.get("/attempts/my");

/**
 * Admin/Trainer: get every attempt (studentEmail + score) for one quiz.
 * GET /attempts/quiz/:quizId
 */
export const getQuizAttemptsByQuizId = (quizId) =>
  API.get(`/attempts/quiz/${quizId}`);

/**
 * Trainer: usage preview for quiz creation this month.
 * GET /quizzes/usage/create -> { action, tier, used, limit, period }
 */
export const getQuizCreateUsage = () => API.get("/quizzes/usage/create");

/**
 * Student: usage preview for quiz attempts this month.
 * GET /attempts/usage/attempt -> { action, tier, used, limit, period }
 */
export const getQuizAttemptUsage = () => API.get("/attempts/usage/attempt");

/* ========================================================= */
/* ===================== ASSIGNMENTS ======================== */
/* ========================================================= */

export const createAssignment = (assignment) =>
  API.post("/assignments", assignment);

export const getAssignmentsByBatch = (batchId) =>
  API.get(`/assignments/batch/${batchId}`);

export const getTrainerAssignments = () => API.get("/assignments/trainer");

export const updateAssignment = (id, assignment) =>
  API.put(`/assignments/${id}`, assignment);

export const deleteAssignment = (id) => API.delete(`/assignments/${id}`);

export const uploadAssignmentFile = (assignmentId, file) => {
  const formData = new FormData();
  formData.append("file", file);

  return API.post(`/assignment-files/${assignmentId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const getAssignmentFiles = (assignmentId) =>
  API.get(`/assignment-files/${assignmentId}`);

/**
 * Trainer: usage preview for assignment creation this month.
 * GET /assignments/usage/create -> { action, tier, used, limit, period }
 */
export const getAssignmentCreateUsage = () =>
  API.get("/assignments/usage/create");

/**
 * Student: usage preview for assignment submissions this month.
 * GET /submissions/usage/submit -> { action, tier, used, limit, period }
 */
export const getAssignmentSubmitUsage = () =>
  API.get("/submissions/usage/submit");

export const submitAssignment = (assignmentId, file) => {
  const formData = new FormData();
  formData.append("file", file);

  return API.post(`/submissions/${assignmentId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const getSubmissionsByAssignment = (assignmentId) =>
  API.get(`/submissions/${assignmentId}`);

export const getStudentAssignments = () => API.get("/assignments/student");

export const getMySubmissions = () => API.get("/submissions/my");

export const evaluateSubmission = (submissionId, marks) =>
  API.put(`/submissions/evaluate/${submissionId}?marks=${marks}`);

/* ========================================================= */
/* 🔥 DOWNLOAD ASSIGNMENT FILE (FIXED) */
/* ========================================================= */

export const downloadAssignmentFileBlob = async (fileId) => {
  const res = await API.get(`/assignment-files/download/${fileId}`, {
    responseType: "blob",
  });

  return res.data;
};

// ========= 🖥️  PHASE 1 — CODE EXECUTION (FREE RUN) ======= */
/* ========================================================= */

/**
 * Run any code freely (no problem attached).
 * POST /v1/code/run
 * Body: { batchId, language, code }
 * Returns: CodeExecutionResponse
 */
// export const runCode = (batchId, language, code) =>
//   API.post("/v1/code/run", { batchId, language, code });

// To this:
export const runCode = (batchId, language, code, sampleInput = "") =>
  API.post("/v1/code/run", {
    ...(batchId != null && batchId !== "" ? { batchId } : {}),
    language,
    code,
    sampleInput,
  });
/**
 * Student: get own submission history for a batch.
 * GET /v1/code/submissions/student?batchId=...
 */
export const getMyCodeSubmissions = (batchId) =>
  API.get("/v1/code/submissions/student", { params: { batchId } });

/**
 * Trainer: get ALL student submissions for a batch.
 * GET /v1/code/submissions/batch/:batchId
 */
export const getBatchCodeSubmissions = (batchId) =>
  API.get(`/v1/code/submissions/batch/${batchId}`);

/* ========================================================= */
/* ========= 🧩  PHASE 2 — PROBLEM MANAGEMENT (TRAINER) ==== */
/* ========================================================= */

/**
 * Trainer: create a new coding problem with test cases.
 * POST /v1/problems
 * Body: CodingProblemRequest
 */
export const createCodingProblem = (problemData) =>
  API.post("/v1/problems", problemData);

/**
 * Trainer: update an existing problem.
 * PUT /v1/problems/:problemId
 */
export const updateCodingProblem = (problemId, problemData) =>
  API.put(`/v1/problems/${problemId}`, problemData);

/**
 * Trainer: soft-delete a problem.
 * DELETE /v1/problems/:problemId
 */
export const deleteCodingProblem = (problemId) =>
  API.delete(`/v1/problems/${problemId}`);

/**
 * Trainer: get all problems created by them.
 * GET /v1/problems/my
 */
export const getMyProblems = () => API.get("/v1/problems/my");

/**
 * Trainer: get full problem details including all test cases.
 * GET /v1/problems/:problemId
 */
export const getProblemById = (problemId) =>
  API.get(`/v1/problems/${problemId}`);

/**
 * Trainer: add a test case to an existing problem.
 * POST /v1/problems/:problemId/testcases
 */
export const addTestCase = (problemId, testCaseData) =>
  API.post(`/v1/problems/${problemId}/testcases`, testCaseData);

/**
 * Trainer: get all test cases for a problem.
 * GET /v1/problems/:problemId/testcases
 */
export const getTestCases = (problemId) =>
  API.get(`/v1/problems/${problemId}/testcases`);

/* ========================================================= */
/* ========= 🎯  PHASE 2 — PROBLEM ASSIGNMENTS ============= */
/* ========================================================= */

/**
 * Trainer: assign a problem to a batch.
 * POST /v1/assignments
 * Body: { problemId, batchId, dueDate? }
 */
export const assignProblemToBatch = (assignmentData) =>
  API.post("/v1/assignments", assignmentData);

/**
 * Trainer: remove a problem assignment from a batch.
 * DELETE /v1/assignments/:assignmentId
 */
export const unassignProblem = (assignmentId) =>
  API.delete(`/v1/assignments/${assignmentId}`);

/**
 * Trainer: see all assigned problems for a batch.
 * GET /v1/assignments/batch/:batchId
 */
export const getAssignmentsByBatchForTrainer = (batchId) =>
  API.get(`/v1/assignments/batch/${batchId}`);

/**
 * Student: get all active coding problems for their batch.
 * GET /v1/assignments/student/problems?batchId=...
 */
export const getStudentProblems = (batchId) =>
  API.get("/v1/assignments/student/problems", { params: { batchId } });

/**
 * Student: open a specific problem (hidden test cases masked).
 * GET /v1/assignments/student/problems/:problemId
 */
export const getStudentProblemById = (problemId) =>
  API.get(`/v1/assignments/student/problems/${problemId}`);

/**
 * Student: submit code against a problem — judge runs all test cases.
 * POST /v1/assignments/student/problems/:problemId/submit?batchId=...&language=...
 * Body: raw code string (text/plain)
 */
export const submitCodeForJudge = (problemId, batchId, language, code) =>
  API.post(`/v1/assignments/student/problems/${problemId}/submit`, code, {
    // batchId is optional: it is omitted entirely (never "undefined"/"null") when absent,
    // e.g. course-plan problems opened without a batch.
    params: { ...(batchId != null && batchId !== "" ? { batchId } : {}), language },
    headers: { "Content-Type": "text/plain" },
  });

export const getMySQLState = () => API.get(`/v1/code/mysql/state`);

export const resetMySQLDatabase = () => API.delete(`/v1/code/mysql/reset`);

/* ========================================================= */
/* ========= 📁 CODE FILE MANAGEMENT ======================= */
/* ========================================================= */

/**
 * Save or overwrite a code file
 * POST /v1/code-files
 */
export const saveCodeFile = (data) => API.post("/v1/code-files", data);

/**
 * Get all files of logged-in student (by batch)
 * GET /v1/code-files/my?batchId=...
 */
export const getMyCodeFiles = (batchId) =>
  API.get("/v1/code-files/my", {
    params: { batchId },
  });

/**
 * Get single file by ID
 * GET /v1/code-files/:id
 */
export const getCodeFileById = (id) => API.get(`/v1/code-files/${id}`);

/**
 * Update file (rename or change code)
 * PUT /v1/code-files/:id
 */
export const updateCodeFile = (id, data) =>
  API.put(`/v1/code-files/${id}`, data);

/**
 * Delete file
 * DELETE /v1/code-files/:id
 */
export const deleteCodeFile = (id) => API.delete(`/v1/code-files/${id}`);

//* ========= 📚 STUDY PLAN — TRAINER ======================= */
/* ========================================================= */

/**
 * Trainer: Create a new study plan
 * POST /v1/study-plans
 * Body: { title, description, batchId, thumbnailColor, icon, dueDate?, sections[] }
 */
export const createStudyPlan = (planData) =>
  API.post("/v1/study-plans", planData);

/**
 * Trainer: Get all plans created by logged-in trainer
 * GET /v1/study-plans/my
 */
export const getMyStudyPlans = () => API.get("/v1/study-plans/my");

/**
 * Trainer: Get a single plan by ID (must own it)
 * GET /v1/study-plans/:id
 */
export const getStudyPlanById = (id) => API.get(`/v1/study-plans/${id}`);

/**
 * Trainer: Update an existing plan
 * PUT /v1/study-plans/:id
 */
export const updateStudyPlan = (id, planData) =>
  API.put(`/v1/study-plans/${id}`, planData);

/**
 * Trainer: Delete a plan
 * DELETE /v1/study-plans/:id
 */
export const deleteStudyPlan = (id) => API.delete(`/v1/study-plans/${id}`);

/**
 * Trainer: Toggle plan active/inactive
 * PATCH /v1/study-plans/:id/toggle-active
 */
export const toggleStudyPlanActive = (id) =>
  API.patch(`/v1/study-plans/${id}/toggle-active`);

/* ========================================================= */
/* ========= 📚 STUDY PLAN — STUDENT ======================= */
/* ========================================================= */

/**
 * Student: Get all active plans for their batch (with progress)
 * GET /v1/study-plans/student?batchId=...
 */
export const getStudentStudyPlans = (batchId) =>
  API.get("/v1/study-plans/student", { params: { batchId } });

/**
 * Student: Get a single plan with full section/item progress
 * GET /v1/study-plans/student/:id
 */
export const getStudentStudyPlanById = (id) =>
  API.get(`/v1/study-plans/student/${id}`);

/**
 * Student: Mark a study plan item as complete
 * POST /v1/study-plans/progress/mark
 * Body: { studyPlanItemId, batchId, problemId, marksObtained }
 */
export const markStudyPlanProgress = (progressData) =>
  API.post("/v1/study-plans/progress/mark", progressData);

/**
 * Trainer: usage preview for study plan creation this month.
 * GET /v1/study-plans/usage/create -> { action, tier, used, limit, period }
 */
export const getStudyPlanCreateUsage = () =>
  API.get("/v1/study-plans/usage/create");

/**
 * Trainer: usage preview for coding problem creation this month.
 * GET /v1/problems/usage/create -> { action, tier, used, limit, period }
 */
export const getCodingCreateUsage = () => API.get("/v1/problems/usage/create");

/**
 * Student: usage preview for coding solve/submit this month.
 * GET /v1/assignments/usage/solve -> { action, tier, used, limit, period }
 */
export const getCodingSolveUsage = () => API.get("/v1/assignments/usage/solve");

/* ========================================================= */
/* ========= 📊 ADMIN / SUPER ADMIN REPORTS ================ */
/* ========================================================= */

/**
 * Tenant Admin: quiz report scoped to their org
 * GET /quizzes/admin
 */
export const getQuizAdminReport = () => API.get("/quizzes/admin");

/**
 * Super Admin: quiz report for standalone (no-org) trainers/students
 * GET /quizzes/superadmin
 */
export const getQuizSuperAdminReport = () => API.get("/quizzes/superadmin");

/**
 * Tenant Admin: assignment report scoped to their org
 * GET /assignments/admin
 */
export const getAssignmentAdminReport = () => API.get("/assignments/admin");

/**
 * Super Admin: assignment report for standalone (no-org) trainers/students
 * GET /assignments/superadmin
 */
export const getAssignmentSuperAdminReport = () =>
  API.get("/assignments/superadmin");

/**
 * Tenant Admin: coding problem report scoped to their org
 * GET /v1/problems/admin
 */
export const getCodingProblemAdminReport = () => API.get("/v1/problems/admin");

/**
 * Super Admin: coding problem report for standalone (no-org) trainers/students
 * GET /v1/problems/superadmin
 */
export const getCodingProblemSuperAdminReport = () =>
  API.get("/v1/problems/superadmin");

/**
 * Tenant Admin: study plan report scoped to their org
 * GET /v1/study-plans/admin
 */
export const getStudyPlanAdminReport = () => API.get("/v1/study-plans/admin");

/**
 * Super Admin: study plan report for standalone (no-org) trainers/students
 * GET /v1/study-plans/superadmin
 */
export const getStudyPlanSuperAdminReport = () =>
  API.get("/v1/study-plans/superadmin");

//searet
/**
 * Admin/Trainer: see all batches a coding problem is assigned to.
 * GET /v1/assignments/problem/:problemId
 */
export const getAssignmentsByProblemId = (problemId) =>
  API.get(`/v1/assignments/problem/${problemId}`);

/**
 * Tenant Admin: get a study plan's full sections/items (bypasses trainer-ownership check).
 * GET /v1/study-plans/admin/:id/items
 */
export const getStudyPlanItemsAdmin = (id) =>
  API.get(`/v1/study-plans/admin/${id}/items`);

export const getAssignmentsByProblemIdSuperAdmin = (problemId) =>
  API.get(`/v1/assignments/superadmin/problem/${problemId}`);

export const getStudyPlanItemsSuperAdmin = (id) =>
  API.get(`/v1/study-plans/superadmin/${id}/items`);

/**
 * Student: usage preview for playground code runs this month.
 * GET /v1/code/usage/run -> { action, tier, used, limit, period }
 */
export const getPlaygroundRunUsage = () => API.get("/v1/code/usage/run");

/**
 * Student: usage preview for saved code files (all-time, not monthly).
 * GET /v1/code-files/usage/save -> { action, tier, used, limit }
 */
export const getSaveFileUsage = () => API.get("/v1/code-files/usage/save");
/* ========================================================= */
/* ========= 🚩 ASSESSMENT FEATURE FLAGS =================== */
/* ========================================================= */

/**
 * Org-scoped: get feature flags for an organization.
 * Used by OrganizationDetailsPage -> FeatureControlsTab
 * GET /assessment-feature-flags/org/:organizationId
 */
export const getAssessmentOrgFeatureFlags = (organizationId) =>
  API.get(`/assessment-feature-flags/org/${organizationId}`);

/**
 * Org-scoped: update feature flags for an organization.
 * Body: { enabled, features: { create_quiz: true, attempt_quiz: false, ... } }
 * PUT /assessment-feature-flags/org/:organizationId
 */
export const updateAssessmentOrgFeatureFlags = (organizationId, dto) =>
  API.put(`/assessment-feature-flags/org/${organizationId}`, dto);

/**
 * Individual-scoped: get feature flags for an org-less trainer/student.
 * GET /assessment-feature-flags/individual?email=...
 */
export const getAssessmentIndividualFeatureFlags = (email) =>
  API.get("/assessment-feature-flags/individual", { params: { email } });

/**
 * Individual-scoped: update feature flags for an org-less trainer/student.
 * PUT /assessment-feature-flags/individual?email=...
 */
export const updateAssessmentIndividualFeatureFlags = (email, dto) =>
  API.put("/assessment-feature-flags/individual", dto, { params: { email } });

/**
 * Admin-scoped: get/update per-user-in-org feature flags. organizationId is
 * derived server-side from the caller's own JWT — never sent from the
 * client — so an admin can only touch their own org's users.
 * GET  /assessment-feature-flags/admin/user/:email
 * PUT  /assessment-feature-flags/admin/user/:email
 */
export const getAdminUserAssessmentFeatureFlags = (email) =>
  API.get(`/assessment-feature-flags/admin/user/${encodeURIComponent(email)}`);

export const updateAdminUserAssessmentFeatureFlags = (email, dto) =>
  API.put(
    `/assessment-feature-flags/admin/user/${encodeURIComponent(email)}`,
    dto,
  );
/* ========================================================= */
/* 🔥 DEFAULT EXPORT (FIXED) */
/* ========================================================= */

export default {
  createQuiz,
  getQuizById,
  getAllQuizzes,
  deleteQuiz,
  addQuestion,
  addOption,
  uploadBulkQuiz, // ✅ FIXED (THIS WAS MISSING)
  submitQuizAttempt,
  getAttemptById,
  hasAttempted,
  getQuizAttemptsLeft,
  getMyQuizHistory,
  getQuizAttemptsByQuizId,
  getQuizCreateUsage,
  getQuizAttemptUsage,
  getTrainerQuizzes,
  getStudentQuizzes,
  createAssignment,
  getAssignmentsByBatch,
  getTrainerAssignments,
  updateAssignment,
  deleteAssignment,
  uploadAssignmentFile,
  getAssignmentFiles,
  getAssignmentCreateUsage,
  getAssignmentSubmitUsage,
  submitAssignment,
  getSubmissionsByAssignment,
  getStudentAssignments,
  getMySubmissions,
  evaluateSubmission,
  downloadAssignmentFileBlob,

  // Phase 1 — Free Code Execution
  runCode,
  getMyCodeSubmissions,
  getBatchCodeSubmissions,

  // Phase 2 — Problem Management
  createCodingProblem,
  updateCodingProblem,
  deleteCodingProblem,
  getMyProblems,
  getProblemById,
  addTestCase,
  getTestCases,

  // Phase 2 — Problem Assignments
  assignProblemToBatch,
  unassignProblem,
  getAssignmentsByBatchForTrainer,
  getStudentProblems,
  getStudentProblemById,
  submitCodeForJudge,
  getMySQLState,
  resetMySQLDatabase,
  saveCodeFile,
  getMyCodeFiles,
  getCodeFileById,
  updateCodeFile,
  deleteCodeFile,
  getPlaygroundRunUsage,
  getSaveFileUsage,

  // ── Study Plans ──────────────────────────────────────────
  createStudyPlan,
  getMyStudyPlans,
  getStudyPlanById,
  updateStudyPlan,
  deleteStudyPlan,
  toggleStudyPlanActive,
  getStudentStudyPlans,
  getStudentStudyPlanById,
  markStudyPlanProgress,
  getStudyPlanCreateUsage,
  getCodingCreateUsage,
  getCodingSolveUsage,

  // ── Admin / Super Admin Reports ─────────────────────────
  getQuizAdminReport,
  getQuizSuperAdminReport,
  getAssignmentAdminReport,
  getAssignmentSuperAdminReport,
  getCodingProblemAdminReport,
  getCodingProblemSuperAdminReport,
  getStudyPlanAdminReport,
  getStudyPlanSuperAdminReport,

  //separet
  getAssignmentsByProblemId,
  getStudyPlanItemsAdmin,
  getStudyPlanItemsSuperAdmin,
  getAssignmentsByProblemIdSuperAdmin,

  // ── Assessment Feature Flags ────────────────────────────
  getAssessmentOrgFeatureFlags,
  updateAssessmentOrgFeatureFlags,
  getAssessmentIndividualFeatureFlags,
  updateAssessmentIndividualFeatureFlags,
  getAdminUserAssessmentFeatureFlags,
  updateAdminUserAssessmentFeatureFlags,
};
