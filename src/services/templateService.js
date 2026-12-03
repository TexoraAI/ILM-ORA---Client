"use client";

// templateService.js — Trainer quiz templates API (/api/templates).
// Same axios setup as practiceService.js. baseURL is "/api" by default.
//
// The backend templates slice (B7) was NOT built when this was written, so the
// JSON of every request and response is [confirm]. All field-name guessing
// lives in the NORMALIZERS block at the bottom. If the backend names a field
// differently, change it there once.
import axios from "axios";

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

/* ================= TRAINER ================= */

/** GET /templates/usage → { templates, aiGenerations, assigns, tier } (each: {used, limit, remaining, unlimited}) */
export const getTemplateUsage = async () => {
  const res = await API.get("/templates/usage");
  return normalizeUsage(res.data);
};

/** GET /templates?page&size → { items, page, size, totalPages, totalItems } */
export const getTemplates = async ({ page = 0, size = 10 } = {}) => {
  const res = await API.get("/templates", { params: { page, size } });
  return normalizePage(res.data, normalizeTemplate);
};

/** GET /templates/{id} → template with questions */
export const getTemplate = async (id) => {
  const res = await API.get(`/templates/${encodeURIComponent(id)}`);
  return normalizeTemplate(res.data);
};

/** POST /templates (body: see toTemplateBody) → saved template */
export const createTemplate = async (template) => {
  const res = await API.post("/templates", toTemplateBody(template));
  return normalizeTemplate(res.data);
};

/** PUT /templates/{id} */
export const updateTemplate = async (id, template) => {
  const res = await API.put(`/templates/${encodeURIComponent(id)}`, toTemplateBody(template));
  return normalizeTemplate(res.data);
};

/** DELETE /templates/{id} */
export const deleteTemplate = (id) => API.delete(`/templates/${encodeURIComponent(id)}`);

/**
 * POST /templates/ai-generate  { topic, quizType, difficulty, count }
 * → preview { title, quizType, difficulty, category, questions[] } (NOT saved).
 */
export const aiGenerateTemplate = async ({ topic, quizType, difficulty, count }) => {
  const res = await API.post("/templates/ai-generate", { topic, quizType, difficulty, count });
  return normalizePreview(res.data, quizType);
};

/** POST /templates/upload (multipart: file) → preview, same shape as aiGenerateTemplate. */
export const uploadTemplateFile = async (file, fallbackType = "") => {
  const form = new FormData();
  form.append("file", file);
  // Let the browser set the multipart boundary.
  const res = await API.post("/templates/upload", form, { headers: { "Content-Type": undefined } });
  return normalizePreview(res.data, fallbackType);
};

/**
 * POST /templates/{id}/assign  { batchIds, force }
 * 409 = already assigned (when force is false).
 * Returns one result per batch: [{ batchId, status: "done"|"already"|"error", message }]
 */
export const assignTemplate = async (id, { batchIds, force = false }) => {
  try {
    // Backend batch ids are numbers; the dialog keeps them as strings ("10").
    const ids = (batchIds || []).map((b) => (/^\d+$/.test(String(b)) ? Number(b) : b));
    const res = await API.post(`/templates/${encodeURIComponent(id)}/assign`, { batchIds: ids, force });
    return normalizeAssignResults(res.data, batchIds, "done");
  } catch (err) {
    // 409 may still carry per-batch detail; otherwise mark every batch "already".
    if (err?.response?.status === 409) {
      return normalizeAssignResults(err.response.data, batchIds, "already");
    }
    throw err;
  }
};

/** GET /templates/admin?page&size&email&from&to (tenant admin) */
export const getAdminTemplates = async (params = {}) => {
  const res = await API.get("/templates/admin", { params });
  return normalizePage(res.data, normalizeAdminRow);
};

/** GET /templates/superadmin?page&size&email&from&to (super admin) */
export const getSuperTemplates = async (params = {}) => {
  const res = await API.get("/templates/superadmin", { params });
  return normalizePage(res.data, normalizeAdminRow);
};

/* =====================================================================
   NORMALIZERS — every guessed request/response field name is here.
   ===================================================================== */

// UI quiz type (same labels as Trainer/CreateQuiz.jsx) → question `type` sent to the API. [confirm]
export const QUESTION_TYPE_CODE = {
  "Multiple Choice": "MULTIPLE_CHOICE",
  "True / False": "TRUE_FALSE",
  "Fill in the Blank": "FILL_BLANK",
  "Short Answer": "SHORT_ANSWER",
};

const CODE_TO_QUIZ_TYPE = Object.fromEntries(
  Object.entries(QUESTION_TYPE_CODE).map(([label, code]) => [code, label]),
);

/** Accepts a label ("True / False"), an API code ("TRUE_FALSE") or loose text. Returns a UI label or "". */
export function toQuizTypeLabel(v) {
  if (!v) return "";
  const s = String(v).trim();
  if (QUESTION_TYPE_CODE[s]) return s;
  const code = s.toUpperCase().replace(/[\s/-]+/g, "_").replace(/_+/g, "_");
  if (CODE_TO_QUIZ_TYPE[code]) return CODE_TO_QUIZ_TYPE[code];
  if (code === "MCQ") return "Multiple Choice";
  if (code === "FILL_IN_THE_BLANK") return "Fill in the Blank";
  return "";
}

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function normalizeQuestion(q, fallbackType) {
  const type = toQuizTypeLabel(q?.type) || fallbackType || "Multiple Choice";
  let options = Array.isArray(q?.options)
    ? q.options.map((o) => (typeof o === "string" ? o : o?.text ?? o?.label ?? ""))
    : [];
  if (type === "True / False" && options.length !== 2) options = ["True", "False"];
  if (type === "Multiple Choice" && options.length === 0) options = ["", "", "", ""];
  const idx = num(q?.correctIndex);
  return {
    type,
    text: q?.text ?? q?.question ?? "",
    options: type === "Fill in the Blank" || type === "Short Answer" ? [] : options,
    correctIndex: idx !== null && idx >= 0 && idx < options.length ? idx : null,
    correctAnswerText: q?.correctAnswerText ?? q?.answer ?? "",
    explanation: q?.explanation ?? "",
  };
}

export function normalizeTemplate(d, fallbackType = "") {
  const quizType = toQuizTypeLabel(d?.quizType) || "";
  const questions = Array.isArray(d?.questions)
    ? d.questions.map((q) => normalizeQuestion(q, quizType || fallbackType))
    : [];
  const assigned = Array.isArray(d?.assignedBatches) ? d.assignedBatches : Array.isArray(d?.assignments) ? d.assignments : [];
  return {
    id: d?.id ?? d?.templateId ?? null,
    title: d?.title ?? "",
    quizType,
    difficulty: d?.difficulty ?? "",
    category: d?.category ?? "",
    timeLimit: d?.timeLimit ?? "",
    totalMarks: d?.totalMarks ?? "",
    instructions: d?.instructions ?? "",
    source: String(d?.source ?? "MANUAL").toUpperCase(), // MANUAL | UPLOAD | AI  [confirm]
    questionCount: num(d?.questionCount) ?? questions.length,
    // [{ batchId, batchName }]
    assignedBatches: assigned
      .map((a) =>
        typeof a === "object" && a !== null
          ? { batchId: a.batchId ?? a.id ?? null, batchName: a.batchName ?? a.name ?? "" }
          : { batchId: a, batchName: "" },
      )
      .filter((a) => a.batchId !== null && a.batchId !== undefined),
    updatedAt: d?.updatedAt ?? d?.createdAt ?? null,
    questions,
  };
}

function normalizePreview(d, fallbackType = "") {
  const t = normalizeTemplate(d?.template ?? d, fallbackType);
  return { ...t, id: null };
}

/** UI template → request body (the contract in PROMPT.md). */
function toTemplateBody(t) {
  return {
    title: String(t.title || "").trim(),
    quizType: t.quizType,
    difficulty: t.difficulty,
    category: t.category,
    timeLimit: t.timeLimit === "" || t.timeLimit == null ? null : Number(t.timeLimit),
    totalMarks: t.totalMarks === "" || t.totalMarks == null ? null : Number(t.totalMarks),
    instructions: t.instructions || "",
    source: t.source || "MANUAL",
    questions: (t.questions || []).map((q) => ({
      type: QUESTION_TYPE_CODE[q.type] || q.type,
      text: String(q.text || "").trim(),
      options: q.options || [],
      correctIndex: q.correctIndex,
      correctAnswerText: q.correctAnswerText || "",
      explanation: q.explanation || "",
    })),
  };
}

const limitOf = (o) => {
  const used = num(o?.used) ?? 0;
  const limit = num(o?.limit ?? o?.max);
  const unlimited = o?.unlimited === true || limit === null || limit < 0;
  const remaining = unlimited ? null : Math.max(0, num(o?.remaining) ?? limit - used);
  return { used, limit: unlimited ? null : limit, remaining, unlimited };
};

function normalizeUsage(d) {
  return {
    templates: limitOf(d?.templates ?? d?.templateCreate ?? d?.create),
    aiGenerations: limitOf(d?.aiGenerations ?? d?.aiGenerate ?? d?.ai),
    assigns: limitOf(d?.assigns ?? d?.assign ?? d?.templateAssign),
    tier: d?.tier ?? d?.plan ?? "free",
  };
}

function normalizePage(d, mapItem) {
  const raw = Array.isArray(d) ? d : d?.items ?? d?.content ?? [];
  const items = raw.map(mapItem);
  const totalItems = num(d?.totalItems ?? d?.totalElements) ?? items.length;
  const size = num(d?.size) ?? (items.length || 10);
  return {
    items,
    page: num(d?.page ?? d?.number) ?? 0,
    size,
    totalItems,
    totalPages: num(d?.totalPages) ?? Math.max(1, Math.ceil(totalItems / size)),
  };
}

function normalizeAdminRow(r) {
  return {
    id: r?.id ?? r?.templateId ?? `${r?.title}-${r?.trainerEmail}`,
    title: r?.title ?? "",
    trainerEmail: r?.trainerEmail ?? r?.trainer ?? r?.createdBy ?? "",
    quizType: toQuizTypeLabel(r?.quizType) || r?.quizType || "",
    difficulty: r?.difficulty ?? "",
    source: String(r?.source ?? "").toUpperCase(),
    questionCount: num(r?.questionCount) ?? 0,
    assignedBatchCount: num(r?.assignedBatchCount ?? r?.assignCount) ?? 0,
    organizationId: r?.organizationId ?? r?.orgId ?? null, // super admin only
    createdAt: r?.createdAt ?? null,
  };
}

function normalizeAssignResults(d, batchIds, defaultStatus) {
  const list = Array.isArray(d) ? d : d?.results ?? [];
  if (list.length) {
    return list.map((r) => {
      const s = String(r?.status ?? "").toLowerCase();
      const status = s.includes("already") || s === "conflict" ? "already" : s.includes("err") || s === "failed" ? "error" : "done";
      return { batchId: r?.batchId ?? r?.id, status, message: r?.message ?? "" };
    });
  }
  return batchIds.map((batchId) => ({ batchId, status: defaultStatus, message: "" }));
}
