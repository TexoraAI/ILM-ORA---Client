// API calls for the staff "Add to batch" action (batch-service, /api/batch/staff/**).
// apiClient already adds the "/api" base and the token, so paths start at "/batch/staff".
// Errors are NOT caught here: the panel turns them into messages.
import apiClient from "@/services/apiClient";

const enc = (value) => encodeURIComponent(String(value));

// GET /batch/staff/landing/{landingCourseId}/batches
// -> [{ id, batchName, startDate, endDate, status, capacity, studentCount, seatsLeft, trainers: [email, ...] }]
// Platform batches only (no organization), active, not ended, ordered by start date.
// capacity and seatsLeft are null when the batch has no seat limit.
export async function listLandingBatches(landingCourseId) {
  const res = await apiClient.get(`/batch/staff/landing/${enc(landingCourseId)}/batches`);
  return Array.isArray(res.data) ? res.data : [];
}

// POST /batch/staff/batches/{batchId}/students  body { studentEmail, trainerEmail? }
// -> { assigned: true, batchId, trainerEmail, alreadyAssigned }
// Errors: { code, message } with 400 TRAINER_NOT_IN_BATCH, 404 STUDENT_NOT_FOUND,
// 409 BATCH_NOT_AVAILABLE | STUDENT_IN_ORGANIZATION | NO_TRAINER | BATCH_FULL, 403 { message }.
export async function addStudentToBatch(batchId, studentEmail, trainerEmail) {
  const body = { studentEmail: String(studentEmail || "").trim() };
  const trainer = typeof trainerEmail === "string" ? trainerEmail.trim() : "";
  if (trainer) body.trainerEmail = trainer;
  const res = await apiClient.post(`/batch/staff/batches/${enc(batchId)}/students`, body);
  return res.data;
}
