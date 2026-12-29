// API calls for the organization admin "Batches" screen. apiClient adds the "/api" base and the token,
// so paths start at the service name (same convention as templatesApi.js). Errors are NOT caught here:
// the screens turn them into messages. Existing functions are reused, nothing is copied.
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import {
  assignStudentsToTrainer,
  assignTrainer,
  getAllBatches,
  getAvailableStudents,
  getAvailableTrainers,
  getTrainerStudents,
  removeStudentFromTrainer,
  removeTrainerFromBatch,
} from "@/services/batchService";

// Fields of UpdateBatchDetailsRequest this screen may send (STEP 0.3). "active" exists in the request
// class too, but this screen never activates or deactivates a batch, so it is not listed here.
const DETAIL_FIELDS = [
  "batchName",
  "landingCourseId",
  "courseId",
  "startDate",
  "endDate",
  "capacity",
  "mode",
  "description",
];

// Placeholder the backend stores as studentEmail for a trainer who has no student yet.
const EMPTY_MARKER = "__EMPTY__";

// GET /batch/admin/batches -> plain array of BatchResponseDTO for the caller's organization
// (an object with "content" is accepted too). Any other answer is an error for the screen to show.
export async function listBatches() {
  const res = await getAllBatches();
  const data = res && res.data !== undefined ? res.data : res;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.content)) return data.content;
  throw new Error("Unexpected batch list answer");
}

// Body for PUT .../details: only the allowed fields; undefined, null, NaN and blank strings are left out
// (the backend leaves a field that is not sent unchanged). 0 and false would be kept, strings are trimmed.
export function buildDetailsBody(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  DETAIL_FIELDS.forEach((key) => {
    const value = input[key];
    if (value === undefined || value === null) return;
    if (typeof value === "number") {
      if (Number.isNaN(value)) return;
      out[key] = value;
      return;
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) out[key] = trimmed;
      return;
    }
  });
  // A list is sent even when empty (empty = clear); not sent = no change.
  if (Array.isArray(input.groupSkills)) out.groupSkills = input.groupSkills;
  return out;
}

// The saved required skills of one batch, read from the admin list. Throws when they cannot be read,
// so that an unknown value is never treated as "no skills" (saving replaces the whole list).
export async function getGroupSkills(batchId) {
  const row = (await listBatches()).find((b) => b && String(b.id) === String(batchId));
  const list = row ? row.groupSkills : undefined;
  if (list === null) return [];
  if (!Array.isArray(list) || !list.every((s) => s && s.key)) throw new Error("Unexpected skills answer");
  return list;
}

// PUT /batch/admin/batches/{id}/details -> the updated BatchResponseDTO (status is computed by the server).
export async function updateBatchDetails(id, body) {
  const res = await apiClient.put(
    `/batch/admin/batches/${encodeURIComponent(String(id))}/details`,
    buildDetailsBody(body),
  );
  return res.data;
}

// ONE call for the trainer and the students of ONE batch: getTrainerStudents(batchId) from batchService.js
// (GET /batch/admin/batches/{id}/trainer-students). The server answers { trainerEmail: [studentEmail, ...] };
// a trainer without students carries the "__EMPTY__" placeholder, which is dropped here.
// Returns { trainers: [email], students: [email], rows: [{ student, trainer }] } (students without duplicates).
// "rows" says under WHICH trainer each student is stored: removing a student needs that exact trainer.
export async function getBatchPeople(batchId) {
  const map = await getTrainerStudents(batchId);
  const trainers = [];
  const students = [];
  const rows = [];
  const seen = new Set();
  if (map && typeof map === "object" && !Array.isArray(map)) {
    Object.keys(map).forEach((trainer) => {
      if (trainer === "trainerSkills") return; // extra key (the trainer's skills), not a trainer email
      const t = typeof trainer === "string" ? trainer.trim() : "";
      if (t && t !== EMPTY_MARKER) trainers.push(t);
      const list = Array.isArray(map[trainer]) ? map[trainer] : [];
      list.forEach((s) => {
        const e = typeof s === "string" ? s.trim() : "";
        if (!e || e === EMPTY_MARKER || seen.has(e)) return;
        seen.add(e);
        students.push(e);
        rows.push({ student: e, trainer: t });
      });
    });
  }
  return { trainers, students, rows };
}

// ---- People in a batch (BT2). Thin wrappers: the calls themselves are the ones in batchService.js. ----

// One person from the server (TrainerDTO / StudentDTO: email, displayName) to { email, name }.
// A row without an email, or the "__EMPTY__" placeholder, is dropped; the same email is listed once.
function toPeople(res) {
  const data = res && res.data !== undefined ? res.data : res;
  let list = [];
  if (Array.isArray(data)) list = data;
  else if (data && typeof data === "object" && Array.isArray(data.content)) list = data.content;
  else throw new Error("Unexpected people answer");
  const out = [];
  const seen = new Set();
  list.forEach((p) => {
    if (!p || typeof p !== "object") return;
    const email = typeof p.email === "string" ? p.email.trim() : "";
    if (!email || email === EMPTY_MARKER || seen.has(email)) return;
    seen.add(email);
    const name = typeof p.displayName === "string" ? p.displayName.trim() : "";
    out.push({ email, name });
  });
  return out;
}

// GET .../available-trainers: trainers of the caller's organization who are not yet in this batch.
export async function loadAvailableTrainers(batchId) {
  return toPeople(await getAvailableTrainers(batchId));
}

// GET .../trainers/{trainer}/available-students: students of the caller's organization who are in NO batch.
export async function loadAvailableStudents(batchId, trainerEmail) {
  return toPeople(await getAvailableStudents(batchId, trainerEmail));
}

// PUT .../trainers/{trainer}: puts an existing trainer into the batch.
export async function addTrainer(batchId, email) {
  await assignTrainer(batchId, email);
}

// POST .../trainers/{trainer}/students: puts existing students into the batch under that trainer.
// The placeholder and blank values are never sent.
export async function addStudents(batchId, trainerEmail, emails) {
  const list = (Array.isArray(emails) ? emails : []).filter(
    (e) => typeof e === "string" && e.trim() && e.trim() !== EMPTY_MARKER,
  );
  await assignStudentsToTrainer(batchId, trainerEmail, list);
}

// DELETE .../trainers/{trainer}/students/{student}: takes one student out of the batch (the person stays a member).
export async function removeStudent(batchId, trainerEmail, studentEmail) {
  await removeStudentFromTrainer(batchId, trainerEmail, studentEmail);
}

// DELETE .../trainer?trainerEmail=...: removeTrainerFromBatch. It takes the trainer out AND the students stored
// under that trainer (see TASK_FE_BT2_REPORT.md, STEP 0.2). The other function, removeTrainer, calls a URL that
// no controller method answers, so it is NOT used here.
export async function removeTrainerFromThisBatch(batchId, trainerEmail) {
  await removeTrainerFromBatch(batchId, trainerEmail);
}

// Text for a failed people call. The server text is shown when there is one (apiClient already limits its length).
// A 409 without a text while adding students is the capacity rule of the backend ("This batch is full").
// kind: "load" | "add" | "addStudents" | "remove". Never throws.
export function peopleErrorText(err, kind) {
  try {
    const res = err && err.response ? err.response : null;
    const serverText = res && res.data && typeof res.data.message === "string" ? res.data.message.trim() : "";
    if (res && res.status === 409 && kind === "addStudents" && !serverText) {
      return "This batch is full. Make the capacity bigger in Edit details, or add fewer employees.";
    }
    return getApiErrorMessage(err);
  } catch (ignored) {
    return "Something went wrong, please try again";
  }
}
