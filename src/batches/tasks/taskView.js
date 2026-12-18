// Pure helpers for the group Tasks section. They never throw and never store anything.
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];
export const PRIORITY_LABELS = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" };
export const STATUS_LABELS = { PENDING: "Pending", IN_PROGRESS: "In progress", DONE: "Done", CANCELLED: "Cancelled" };
export const TYPE_LABELS = { TRAINER: "Trainer", EMPLOYEE: "Employee", GROUP_MANAGER: "Group Manager" };
export const TARGET_LABELS = { ONE: "One person", ALL_TRAINERS: "All trainers", ALL_EMPLOYEES: "All employees" };

export const sameEmail = (a, b) =>
  typeof a === "string" && typeof b === "string" && a.trim() !== "" && a.trim().toLowerCase() === b.trim().toLowerCase();

export const isCancelled = (t) => String(t?.status || "").toUpperCase() === "CANCELLED";

// Who may edit, reassign or cancel a task. Admin: any task that is not cancelled.
// Group Manager: only a task they created (email compared without case), and never a cancelled one.
export function canChange(task, role, viewerEmail) {
  if (!task || isCancelled(task)) return false;
  if (role === "GROUP_MANAGER") return sameEmail(task.creatorEmail, viewerEmail);
  return true;
}

// The signed-in user's email, same source as Trainer/Dashboard.jsx.
export function readViewerEmail() {
  try {
    const email = JSON.parse(localStorage.getItem("lms_user") || "{}")?.email;
    return typeof email === "string" ? email : "";
  } catch {
    return "";
  }
}

// Name where the page already has it, otherwise the email.
export function personLabel(email, names) {
  if (!email) return "";
  const hit = names && typeof names === "object" ? names[String(email).toLowerCase()] : "";
  return typeof hit === "string" && hit.trim() ? hit.trim() : email;
}

export const pickValue = (type, email) => `${type}|${email}`;
export function splitPick(value) {
  const i = String(value).indexOf("|");
  return i < 0 ? null : { assigneeType: value.slice(0, i), assigneeEmail: value.slice(i + 1) };
}
