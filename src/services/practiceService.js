"use client";

// practiceService.js — Practice Quiz API (student, admin, super admin).
// Same axios setup as assessmentService.js (separate file on purpose, so the
// old service does not grow). baseURL is "/api" by default, so every path
// below ends up as /api/practice/...  (see BACKEND_REPORT.md).
//
// Backend B2–B8 were not built when this file was written, so the exact JSON
// of the responses is [confirm]. All guessing is kept in the normalizers at
// the bottom — if the backend names a field differently, fix it there once.
import axios from "axios";

/* ================= API SETUP (same pattern as assessmentService.js) ================= */
const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

API.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("lms_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("jwt");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* ================= STUDENT ================= */

/** GET /practice/meta → { used, limit, remaining, unlimited, tier, raw } */
export const getPracticeMeta = async () => {
  const res = await API.get("/practice/meta");
  return normalizeMeta(res.data);
};

/**
 * POST /practice/start
 * @param {{mode:"TOPIC"|"EXAM"|"IMPORTANT", examType:string, subject:string,
 *   topic:string, difficulty:string, questionCount:number,
 *   timerEnabled:boolean, timerMinutes:number|null}} body
 * @returns {Promise<{attemptId:string|number}>}
 */
export const startPractice = async (body) => {
  const res = await API.post("/practice/start", body);
  const d = res.data || {};
  const attemptId = d.attemptId ?? d.id ?? d.attempt?.id ?? null;
  return { attemptId, raw: d };
};

/** POST /practice/attempts/{id}/submit — answers: [{questionId, selectedOptionId?, answerText?}] */
export const submitPracticeAttempt = async (id, answers) => {
  const res = await API.post(`/practice/attempts/${id}/submit`, { answers });
  return res.data;
};

/**
 * GET /practice/attempts/my → { items, page, size, totalPages, totalItems }
 * Optional filters: examType, mode, difficulty, result (PASSED|FAILED|IN_PROGRESS), q, from, to.
 * Empty / "ALL" values are not sent. One place builds the query (buildHistoryParams).
 */
export const buildHistoryParams = ({ page = 0, size = 10, examType, mode, difficulty, result, q, from, to } = {}) => {
  const params = { page, size };
  const put = (k, v) => {
    const x = typeof v === "string" ? v.trim() : v;
    if (x && x !== "ALL") params[k] = x;
  };
  put("examType", examType);
  put("mode", mode);
  put("difficulty", difficulty);
  put("result", result);
  put("q", q);
  put("from", from);
  put("to", to);
  return params;
};

export const getMyPracticeAttempts = async (opts = {}) => {
  const res = await API.get("/practice/attempts/my", { params: buildHistoryParams(opts) });
  return normalizePage(res.data, normalizeAttemptSummary);
};

/** GET /practice/attempts/my/summary → { totalAttempts, submittedAttempts, averagePercentage, byExamType[], byMode[] } */
export const getMyPracticeSummary = async () => {
  const res = await API.get("/practice/attempts/my/summary");
  return normalizeSummary(res.data);
};

/** GET /practice/attempts/{id} → normalized attempt (in progress or submitted) */
export const getPracticeAttempt = async (id) => {
  const res = await API.get(`/practice/attempts/${id}`);
  return normalizeAttempt(res.data);
};

/** DELETE /practice/attempts/{id} — soft hide (BACKEND_REPORT: pq_attempt.hidden) */
export const hidePracticeAttempt = (id) => API.delete(`/practice/attempts/${id}`);

/** POST /practice/questions/{id}/report */
export const reportPracticeQuestion = (questionId, reason) =>
  API.post(`/practice/questions/${questionId}/report`, { reason: reason || null });

/* ================= ADMIN (own organization — scope enforced by backend) ================= */

export const getAdminPracticeAttempts = async (params = {}) => {
  const res = await API.get("/practice/admin/attempts", { params });
  return normalizePage(res.data, normalizeAttemptSummary);
};

export const getAdminPracticeAudit = async (params = {}) => {
  const res = await API.get("/practice/admin/audit", { params });
  return normalizePage(res.data, normalizeAuditRow);
};

/* ================= SUPER ADMIN ================= */

export const getSuperPracticeAttempts = async (params = {}) => {
  const res = await API.get("/practice/superadmin/attempts", { params });
  return normalizePage(res.data, normalizeAttemptSummary);
};

export const getSuperPracticeAudit = async (params = {}) => {
  const res = await API.get("/practice/superadmin/audit", { params });
  return normalizePage(res.data, normalizeAuditRow);
};

/** POST /practice/superadmin/papers (multipart: file, exam, subject, year) */
export const uploadPracticePaper = async ({ file, exam, subject, year }) => {
  const form = new FormData();
  form.append("file", file);
  form.append("exam", exam);
  form.append("subject", subject);
  if (year) form.append("year", String(year));
  const res = await API.post("/practice/superadmin/papers", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const getPracticePaperDrafts = async () => {
  const res = await API.get("/practice/superadmin/papers/drafts");
  return Array.isArray(res.data) ? res.data : res.data?.content || res.data?.items || [];
};

export const publishPracticePaper = (id) => API.post(`/practice/superadmin/papers/${id}/publish`);

export const disablePracticeQuestion = (id) => API.post(`/practice/superadmin/questions/${id}/disable`);

/* ========================================================= */
/* ===================== NORMALIZERS ======================= */
/* ========================================================= */

const num = (v, fallback = null) => {
  const n = typeof v === "string" && v.trim() === "" ? NaN : Number(v);
  return Number.isFinite(n) ? n : fallback;
};

function normalizeMeta(raw) {
  const r = raw || {};
  const u =
    r.usage?.PRACTICE_START ||
    r.usage?.practiceStart ||
    r.practiceStart ||
    r.start ||
    r.usage ||
    {};
  const used = num(u.used ?? u.currentCount ?? r.startsUsed ?? r.used, 0);
  const rawLimit = num(u.limit ?? u.maxAllowed ?? r.startsLimit ?? r.limit, null);
  const unlimited = rawLimit === null || rawLimit < 0;
  return {
    used,
    limit: unlimited ? null : rawLimit,
    unlimited,
    remaining: unlimited ? null : Math.max(0, rawLimit - used),
    tier: r.tier || r.plan || r.planTier || null,
    raw: r,
  };
}

function normalizeOption(o, i) {
  if (o && typeof o === "object") {
    return { id: o.id ?? o.optionId ?? String(i), text: o.text ?? o.label ?? "" };
  }
  return { id: String(i), text: String(o ?? "") };
}

function normalizeQuestion(q, i) {
  const type = String(q.type || q.questionType || "MCQ").toUpperCase();
  let options = Array.isArray(q.options) ? q.options.map(normalizeOption) : [];
  let synthetic = false;
  // True/False questions may come without options — give the student two.
  if (type === "TRUE_FALSE" && options.length === 0) {
    options = [
      { id: "True", text: "True" },
      { id: "False", text: "False" },
    ];
    synthetic = true;
  }
  const label = (v) => {
    if (v === null || v === undefined || v === "") return null;
    const hit = options.find((o) => String(o.id) === String(v));
    return hit ? hit.text : String(v);
  };
  const yourRaw = q.yourAnswer ?? q.selectedAnswer ?? q.answerText ?? q.selectedOptionId ?? null;
  const correctRaw = q.correctAnswer ?? q.correctText ?? q.correctOptionId ?? null;
  const isCorrect = q.isCorrect ?? q.correct ?? null;
  return {
    id: q.questionId ?? q.id,
    position: q.position ?? i + 1,
    text: q.text ?? q.question ?? "",
    type,
    options,
    synthetic,
    yourAnswer: label(yourRaw),
    correctAnswer: label(correctRaw),
    isCorrect: typeof isCorrect === "boolean" ? isCorrect : null,
    explanation: q.explanation || null,
    reported: !!q.reported,
  };
}

function normalizeAttempt(raw) {
  const r = raw || {};
  const questions = (r.questions || []).map(normalizeQuestion);
  const status = String(r.status || (r.submittedAt ? "SUBMITTED" : "IN_PROGRESS")).toUpperCase();
  const total = num(r.total ?? r.totalQuestions ?? r.questionCount, questions.length);
  const score = num(r.score ?? r.correctCount, null);
  let percentage = num(r.percentage ?? r.percent, null);
  if (percentage === null && score !== null && total) percentage = Math.round((score / total) * 1000) / 10;
  const timerMinutes = num(r.timerMinutes ?? r.timeLimitMinutes, null);
  return {
    id: r.attemptId ?? r.id,
    status,
    mode: String(r.mode || "TOPIC").toUpperCase(),
    examType: r.examType || "GENERAL",
    subject: r.subject || "",
    topic: r.topic || "",
    difficulty: r.difficulty || "MEDIUM",
    questionCount: num(r.questionCount, questions.length),
    timerEnabled: r.timerEnabled ?? (timerMinutes !== null && timerMinutes > 0),
    timerMinutes,
    remainingSeconds: num(r.remainingSeconds, null),
    score,
    total,
    percentage,
    startedAt: r.startedAt || r.createdAt || null,
    submittedAt: r.submittedAt || null,
    questions,
  };
}

function normalizeAttemptSummary(r) {
  const total = num(r.total ?? r.totalQuestions ?? r.questionCount, null);
  const score = num(r.score ?? r.correctCount, null);
  let percentage = num(r.percentage ?? r.percent, null);
  if (percentage === null && score !== null && total) percentage = Math.round((score / total) * 1000) / 10;
  return {
    id: r.attemptId ?? r.id,
    status: String(r.status || (r.submittedAt ? "SUBMITTED" : "IN_PROGRESS")).toUpperCase(),
    mode: String(r.mode || "TOPIC").toUpperCase(),
    examType: r.examType ? String(r.examType).toUpperCase() : null,
    difficulty: r.difficulty ? String(r.difficulty).toUpperCase() : null,
    subject: r.subject || "",
    topic: r.topic || "",
    score,
    total,
    percentage,
    submittedAt: r.submittedAt || null,
    startedAt: r.startedAt || r.createdAt || null,
    studentEmail: r.studentEmail || r.email || null,
    studentName: r.studentName || null,
    organizationId: r.organizationId ?? null,
  };
}

function normalizeSummary(raw) {
  const r = raw || {};
  const list = (a) => (Array.isArray(a) ? a : []);
  return {
    totalAttempts: num(r.totalAttempts, 0),
    submittedAttempts: num(r.submittedAttempts, 0),
    averagePercentage: num(r.averagePercentage, 0),
    byExamType: list(r.byExamType).map((x) => ({
      examType: String(x.examType || "").toUpperCase(),
      attempts: num(x.attempts, 0),
      averagePercentage: num(x.averagePercentage, 0),
      bestPercentage: num(x.bestPercentage, 0),
    })),
    byMode: list(r.byMode).map((x) => ({
      mode: String(x.mode || "").toUpperCase(),
      attempts: num(x.attempts, 0),
      averagePercentage: num(x.averagePercentage, 0),
    })),
  };
}

function normalizeAuditRow(r) {
  return {
    id: r.id,
    action: r.action || "",
    actor: r.actorEmail || r.actor || r.studentEmail || "",
    target: r.targetId ?? r.questionId ?? r.attemptId ?? "",
    detail: r.detail || r.details || r.message || "",
    createdAt: r.createdAt || r.at || null,
  };
}

/** Accepts a Spring Page ({content,totalPages,number,...}), our own shape, or a bare array. */
function normalizePage(raw, mapRow) {
  if (Array.isArray(raw)) {
    return { items: raw.map(mapRow), page: 0, size: raw.length, totalPages: 1, totalItems: raw.length };
  }
  const r = raw || {};
  const list = r.content || r.items || r.data || [];
  const size = num(r.size, list.length || 10);
  const totalItems = num(r.totalElements ?? r.totalItems ?? r.total, list.length);
  return {
    items: list.map(mapRow),
    page: num(r.number ?? r.page, 0),
    size,
    totalPages: num(r.totalPages, Math.max(1, Math.ceil(totalItems / (size || 1)))),
    totalItems,
  };
}
