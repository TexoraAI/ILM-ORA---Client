// All data functions. Screens call only these.
// Paths and field names follow API-CONTRACT.md 1.2. Fields of sections 11C and 11D are optional.
// The server does all KRA and scope work. Nothing is calculated here.
import apiClient from "@/services/apiClient";
import { contentTypeOf } from "../ui/fileRules";
import { errorText } from "../ui/errors";
import { adminHref, peopleHref, roleHref } from "../routes";
import { ADMIN_ROLE, NEW_ROLES, getStoredRole } from "../roles";

const I = "/batch/intern";
const A = `${I}/admin`;
const M = `${I}/manager`;
const OB = `${I}/observer`;
const ME = `${I}/me`;
const C = `${I}/common`;
const id = encodeURIComponent;

async function call(method, url, data, params) {
  const res = await apiClient({ method, url, data, params });
  // Menu counts listen for this.
  if (method !== "get" && typeof window !== "undefined") window.dispatchEvent(new Event("im:changed"));
  return res.data;
}
const get = (url, params) => call("get", url, undefined, params);
const post = (url, body) => call("post", url, body);

// Reads every page of a list. Also accepts a plain list or { items }.
async function all(url, params) {
  let out = [];
  for (let page = 0; ; page += 1) {
    const d = await get(url, { ...params, page, size: 100 });
    if (Array.isArray(d)) return d;
    out = out.concat(d?.items || []);
    if (page + 1 >= (d?.totalPages || 0)) return out;
  }
}
// null when the server says there is nothing to show.
const optional = async (promise, statuses = [404]) => {
  try { return await promise; } catch (e) {
    if (statuses.includes(e?.response?.status) && e?.response?.data?.code !== "ACCOUNT_DEACTIVATED") return null;
    throw e;
  }
};

const getMe = () => get("/auth/interns/me");
// The intern's own user id and name come from /auth/interns/me.
export const getMyUserId = async () => (await getMe()).userId;
export const getMyName = async () => (await getMe()).name;
export const getProfile = () => getMe();
// ASSUMPTION: auth-service takes { name }. It is read back, so a change that was ignored is not reported as saved.
export async function saveMyName(name) {
  await call("patch", "/auth/me/profile", { name });
  if ((await getMe()).name !== name) throw { response: { data: { message: "The server did not save the name." } } };
}
// ASSUMPTION: the field names are currentPassword and newPassword.
export const changePassword = (body) => post("/auth/change-password", body);

// { deactivated, unlocked }. Anything unclear stays locked.
export async function getAccount(area) {
  try {
    const me = await getMe();
    if (me?.active !== true) return { deactivated: true, unlocked: false };
    if (me.role !== NEW_ROLES[area]) throw new Error("ROLE_MISMATCH");
    if (area !== "intern") return { deactivated: false, unlocked: true };
    const { status, unlocked } = await get(`${ME}/status`);
    return { deactivated: status === "DEACTIVATED", unlocked: unlocked === true };
  } catch (error) {
    if (error?.response?.data?.code === "ACCOUNT_DEACTIVATED") return { deactivated: true, unlocked: false };
    throw error;
  }
}

export async function getMenuCounts(area) {
  if (area !== "admin" && area !== "manager") return {};
  const d = await get(`${C}/menu-counts`);
  return { requests: d.openRequests, review: d.waitingReviews };
}

const DASHBOARD = { admin: `${A}/dashboard`, manager: `${M}/dashboard`, observer: `${OB}/dashboard`, intern: `${ME}/dashboard` };

const card = (label, value, link) => ({ label, value, link });
const cols = (...c) => c.map(([key, label], i) => ({ key, label, primary: i === 0 }));
const openLink = (link) => ({ label: "Open", link });

export const SIGNALS = { LATE_WORK: "Late work", NO_CHECKIN: "No check-in", PROBLEM_OPEN: "Problem open", FLAG_OPEN: "Flag open", NO_OBSERVER: "No observer", NO_MODULES: "No modules assigned" };
export const STATUS = { INVITED: "Invited", CHOOSING_COMPETENCY: "Choosing competency", TEST_PENDING: "Entry test pending", TEST_IN_PROGRESS: "Test in progress", RESULT_ON_HOLD: "Result being checked", TEST_NOT_PASSED: "Test not passed", NEEDS_ADMIN_APPROVAL: "Needs Admin approval", WAITING_COMPETENCY_APPROVAL: "Waiting for competency approval", WAITING_LIST: "Waiting list (no seat)", WORKING: "Working", DEACTIVATED: "Deactivated" };
export const ROLE_NAMES = { TENANT_ADMIN: "Admin", INTERN_MANAGER: "Intern Manager", OBSERVER: "Observer", INTERN: "Intern" };
export const LEVELS = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" };

const attentionBox = (area, title, list = []) => ({
  id: "attention", title,
  columns: cols(["intern", "Intern"], ["status", "Status"], ["flag", "Needs attention"], ["open", "Open"]),
  rows: list.map((r) => {
    const signals = (r.signals || []).map((x) => SIGNALS[x] || x);
    return {
      id: r.internUserId, intern: r.internName, status: STATUS[r.status] || r.status,
      flag: signals.length ? { label: signals.join(", "), tone: "warning" } : { label: "On track", tone: "success" },
          open: openLink(`${roleHref(area, "my-interns")}?intern=${encodeURIComponent(r.internUserId)}`),
    };
  }),
});

export const when = (iso) => String(iso || "").slice(0, 16).replace("T", " ") + " UTC";

const builders = {
  admin: (d) => {
    const step = (n, name, count, link) => ({ id: `s${n}`, step: `${n}. ${name}`, count, open: openLink(link) });
    const comp = adminHref("competencies");
    return {
      title: "Overview",
      subtitle: "What needs you today, and the set-up order.",
      cards: [
        card("Requests to decide", d.requestsToDecide, adminHref("requests")),
        card("Draft competencies", d.draftCompetencies, comp),
        card("Active interns", d.activeInterns, peopleHref("interns")),
        card("Certificates waiting", d.certificatesWaiting, `${adminHref("kra")}?tab=certificates`),
        card("Blocked actions", d.blockedActions, `${adminHref("reports")}?tab=history`),
      ],
      boxes: [
        { id: "comp", title: "Competency requests", hideWhenEmpty: true,
          columns: cols(["competency", "Competency"], ["intern", "Intern"], ["open", "Open"]),
          rows: (d.competencyRequests || []).map((r) => ({ id: r.requestId, competency: r.competencyName, intern: r.internName, open: openLink(adminHref("requests")) })) },
        { id: "setup", title: "Set-up steps", noSr: true,
          columns: cols(["step", "Step"], ["count", "Done"], ["open", "Open"]),
          rows: [
            step(1, "Competencies", d.setup?.readyCompetencies, comp),
            step(2, "Intern Managers", d.setup?.activeManagers, peopleHref("managers")),
            step(3, "Intern Teams", d.setup?.teams, peopleHref("teams")),
            step(4, "Observers", d.setup?.activeObservers, peopleHref("observers")),
            step(5, "Interns", d.setup?.interns, peopleHref("interns")),
          ] },
        { id: "actions", title: "Latest actions", empty: "No actions yet",
          columns: cols(["when", "When"], ["who", "Who"], ["action", "Action"], ["intern", "Intern"], ["before", "Before"], ["after", "After"]),
          rows: (d.latestActions || []).slice(0, 8).map((e) => ({
            id: e.id, when: when(e.at), who: `${e.actorName || "-"} (${ROLE_NAMES[e.actorRole] || e.actorRole})`,
            action: e.blocked ? { label: `BLOCKED: ${e.message}`, tone: "danger" } : e.message,
            intern: e.internName || "-", before: e.before ?? "", after: e.after ?? "",
          })) },
      ],
    };
  },
  manager: (d) => {
    const to = (s) => roleHref("manager", s);
    return {
      title: "Dashboard",
      cards: [
        card("My interns", d.myInterns, to("my-interns")),
        card("Waiting reviews", d.waitingReviews, to("review-content")),
        card("Requests", d.openRequests, to("requests")),
        card("Open tasks", d.openTasks, to("tasks")),
        card("Task suggestions", d.taskSuggestions, `${to("tasks")}?tab=suggested`),
        card("Open flags", d.openFlags, to("observers")),
      ],
      boxes: [attentionBox("manager", "Needs attention", d.interns)],
    };
  },
  observer: (d) => {
    const to = (s) => roleHref("observer", s);
    return {
      title: "Dashboard",
      cards: [
        card("My interns", d.myInterns, to("my-interns")),
        card("Late work", d.lateWork, to("tasks")),
        card("No check-in", d.noCheckIn, to("check-ins")),
        card("Daily report", d.dailyReport === "SENT" ? "Sent" : "Due", `${to("reports")}?tab=daily`),
        card("Weekly report", d.weeklyReport === "SENT" ? "Sent" : "Due", `${to("reports")}?tab=weekly`),
      ],
      boxes: [attentionBox("observer", "Who needs help", d.interns)],
    };
  },
  // Only these fields are read. Notes and flags are never shown to an intern.
  intern: (d) => {
    const to = (s) => roleHref("intern", s);
    return {
      title: "Dashboard",
      cards: [
        card("Returned to fix", d.returnedToFix, to("my-courses")),
        card("Waiting for review", d.waitingReview, to("my-activity")),
        card("Open tasks", d.openTasks, to("my-tasks")),
        card("KRA", d.kra ?? "n/a", to("my-kra")),
      ],
      summary: {
        items: [
          { label: "Competency", value: d.competencyName || "n/a" },
          { label: "Team", value: d.teamName || "n/a" },
          { label: "Entry test", value: d.testScore == null ? "n/a" : `${d.testScore}%${LEVELS[d.level] ? ` (${LEVELS[d.level]})` : ""}` },
        ],
        progress: { label: "Module progress", percent: d.moduleProgressPercent },
      },
      reminders: (d.reminders || []).map((n) => ({ id: n.id, text: `${n.date}: ${n.text} (${n.byName})` })),
      boxes: [],
    };
  },
};

export const getDashboard = async (area) => builders[area](await get(DASHBOARD[area]));

// ---------- Admin ----------
export const getSeats = () => get("/auth/interns/seats");
export const listCompetencies = () => all(`${A}/competencies`);
export const getCompetency = (cid) => get(`${A}/competencies/${id(cid)}`);
export const generateCompetencies = (body) => post(`${A}/competencies/generate`, body);
export const createCompetency = (body) => post(`${A}/competencies`, body);
export const updateCompetency = (cid, body) => call("patch", `${A}/competencies/${id(cid)}`, body);
export const approveCompetency = (cid, force) => post(`${A}/competencies/${id(cid)}/approve`, force ? { force: true } : undefined);
export const deleteCompetency = (cid) => call("delete", `${A}/competencies/${id(cid)}`);
export const archiveCompetency = (cid, on) => post(`${A}/competencies/${id(cid)}/${on ? "archive" : "unarchive"}`);
export const getSkillSuggestions = (name, domain) => all(`${A}/competencies/skill-suggestions`, { name, domain });
export const getQuestions = (cid) => all(`${A}/competencies/${id(cid)}/questions`);
export const getCommonQuestions = () => all(`${A}/questions/common`);

export const listAdminCourses = () => all(`${A}/courses`);
export const getAdminCourse = (cid) => get(`${A}/courses/${id(cid)}`);
export const getSettings = () => get(`${A}/settings`);
export const saveSettings = (body) => call("put", `${A}/settings`, body);
export const listManagers = () => all(`${A}/managers`);
export const createManager = (body) => post(`${A}/managers`, body);
export const reactivateManager = (uid) => post(`${A}/managers/${id(uid)}/reactivate`);
// kind: "managers" | "observers" | "interns"
export const resendInvite = (kind, uid) => post(`${A}/${kind}/${id(uid)}/resend-invite`);
export const resendMyInvite = (kind, uid) => post(`${M}/${kind}/${id(uid)}/resend-invite`);
export const addManagerCompetency = (uid, competencyId) => post(`${A}/managers/${id(uid)}/competencies`, { competencyId });
export const deactivateManager = (uid, handoverToUserId) => post(`${A}/managers/${id(uid)}/deactivate`, { handoverToUserId });

export const listTeams = () => all(`${A}/teams`);
export const createTeam = (body) => post(`${A}/teams`, body);
export const setTeamCapacity = (tid, capacity) => call("patch", `${A}/teams/${id(tid)}`, { capacity });

// Contract 11E. The backend may not have these yet, so say that clearly.
async function newCall(promise, inUse) {
  try { return await promise; } catch (e) {
    const { status, data } = e?.response || {};
    const message = data?.code === "IN_USE" ? inUse
      : [404, 405, 500, 501].includes(status) && data?.code !== "NOT_FOUND" ? "The server could not do this. It may not be ready yet. Nothing was changed." : "";
    if (!message) throw e;
    throw { response: { status, data: { message } } };
  }
}
export const updateManager = (uid, body) => newCall(call("patch", `${A}/managers/${id(uid)}`, body), "One of his teams uses a competency you removed. Keep it and save again.");
// An old server may answer OK and ignore the new fields. If it sends the team back, check it.
export async function updateTeam(tid, body) {
  const saved = await newCall(call("patch", `${A}/teams/${id(tid)}`, body), "This change is not allowed because the team is in use.");
  if (Object.keys(body).some((k) => saved?.[k] !== undefined && saved[k] !== body[k])) {
    throw { response: { data: { message: "The server did not save all changes. It may not be ready yet." } } };
  }
  return saved;
}
export const deleteTeam = (tid) => newCall(call("delete", `${A}/teams/${id(tid)}`), "This team has interns or history, so it cannot be deleted.");

export const listObservers = () => all(`${A}/observers`);
export const createObserver = (body) => post(`${A}/observers`, body);
export const setObserverActive = (uid, active) => post(`${A}/observers/${id(uid)}/${active ? "reactivate" : "deactivate"}`);
export const renameObserver = (uid, name) => newCall(call("patch", `${A}/observers/${id(uid)}`, { name }), "");
export const renameIntern = (uid, name) => newCall(call("patch", `${A}/interns/${id(uid)}`, { name }), "");
export const listFlags = () => all(`${C}/flags`);

export const listInterns = () => all(`${C}/interns`);
export const getIntern = (uid) => get(`${C}/interns/${id(uid)}`);
export const createIntern = (body) => post(`${A}/interns`, body);
export const setInternActive = (uid, active) => post(`${A}/interns/${id(uid)}/${active ? "reactivate" : "deactivate"}`);
export const setInternObserver = (uid, observerUserId) => call("put", `${A}/interns/${id(uid)}/observer`, { observerUserId });
export const changeInternCompetency = (uid, competencyId) => post(`${A}/interns/${id(uid)}/change-competency`, { competencyId });
export const promoteIntern = (uid) => post(`${A}/interns/${id(uid)}/promote`);
export const listCertificates = () => all(`${A}/certificates`);
export const getTestResult = async (uid) => (await optional(get(`${C}/interns/${id(uid)}/test-result`))) || { items: [] };
export const getNotes = (uid) => all(`${C}/interns/${id(uid)}/notes`);
export const getInternHistory = (uid) => all(`${C}/interns/${id(uid)}/history`);

export const listRequests = () => all(`${C}/requests`);
export const decideRequest = (rid, body) => post(`${A}/requests/${id(rid)}/decide`, body);
export const approveCompetencyRequest = (rid, body) => post(`${A}/requests/${id(rid)}/approve-competency`, body);
export const refuseCompetencyRequest = (rid) => post(`${A}/requests/${id(rid)}/refuse-competency`);

// ---------- Content and review ----------
export async function getContent(cid) {
  const base = `${C}/content/${id(cid)}`;
  const item = await get(base);
  if (!item.file) return { item, file: null };
  try {
    return { item, file: await get(`${base}/file-access`, { disposition: "inline" }) };
  } catch (e) {
    return { item, file: null, fileError: errorText(e) };
  }
}
export const getReviews = () => all(`${M}/reviews`, { tab: "ALL" });
export const approveContent = (cid, score) => post(`${M}/reviews/${id(cid)}/approve`, { score });
export const rejectContent = (cid, reason) => post(`${M}/reviews/${id(cid)}/reject`, { reason });

// ---------- Roadmaps: the server writes the course; the screen asks and waits ----------
const MC = `${M}/courses`;
const course = (cid, tail = "") => `${MC}/${id(cid)}${tail}`;
export const getCourse = (cid) => get(course(cid));
export async function getRoadmaps() {
  const [list, competencies] = await Promise.all([all(MC), all(`${C}/competencies`)]);
  // While a course is being written, ask for that course itself.
  const courses = await Promise.all(list.map(async (c) => (c.generationStatus === "RUNNING" ? { ...c, ...(await getCourse(c.id).catch(() => ({}))) } : c)));
  return { courses, competencies };
}
export const generateCourse = (body) => post(MC, body);
export const publishCourse = (cid) => post(course(cid, "/publish"));
export const discardCourse = (cid) => call("delete", course(cid));
export const newCourseVersion = (cid, addModules) => post(course(cid, "/new-version"), { addModules });
export const saveModule = (cid, mid, body) => call("patch", course(cid, `/modules/${id(mid)}`), body);

// ---------- Assign Work ----------
const MA = `${M}/assignments`;
export async function getAssignData() {
  const [base, people, assignments] = await Promise.all([getRoadmaps(), all(`${C}/interns`), all(MA)]);
  // Module numbers are not in an assignment, so read the courses that are used.
  const used = (await Promise.all([...new Set(assignments.map((a) => a.courseId))].map((c) => getCourse(c).catch(() => null)))).filter(Boolean);
  return { competencies: base.competencies, courses: base.courses.map((c) => used.find((u) => u.id === c.id) || c), people, assignments };
}
export const getAssignable = (competencyId) => get(`${M}/assignable-modules`, { competencyId });
export const assignWork = (body) => post(MA, body);
export const cancelAssignment = (aid) => post(`${MA}/${id(aid)}/cancel`);

// ---------- Tasks ----------
export async function getTasks(group) {
  const [tasks, people] = await Promise.all([all(`${C}/tasks`, { group }), all(`${C}/interns`)]);
  return { tasks, people };
}
export const giveTask = (body) => post(`${M}/tasks`, body);
export const decideTask = (tid, action) => post(`${M}/tasks/${id(tid)}/${action}`);

// ---------- Manager: interns, observers, check-ins, requests ----------
const one = (uid, tail = "") => `${C}/interns/${id(uid)}${tail}`;
export async function getMyInterns() {
  const [people, competencies, teams] = await Promise.all([all(`${C}/interns`), all(`${C}/competencies`), all(`${M}/teams`)]);
  return { people, competencies, teams };
}
export const addMyIntern = (body) => post(`${M}/interns`, body);
export const setMyInternActive = (uid, on) => post(`${M}/interns/${id(uid)}/${on ? "reactivate" : "deactivate"}`);
export async function getMyIntern(uid) {
  const [intern, observers] = await Promise.all([get(one(uid)), all(`${M}/observers`)]);
  return { intern, observers };
}
export const setMyObserver = (uid, observerUserId) => call("put", `${M}/interns/${id(uid)}/observer`, { observerUserId });

// Module titles: a manager reads his course; Admin tries the 11C endpoint. Otherwise a count.
export async function getInternModules(uid, managerCourses) {
  const list = await all(one(uid, "/assignments"));
  const base = managerCourses ? MC : getStoredRole() === ADMIN_ROLE ? `${A}/courses` : null;
  const used = base ? await Promise.all([...new Set(list.map((a) => a.courseId))].map((c) => get(`${base}/${id(c)}`).catch(() => null))) : [];
  return list.map((a) => {
    const found = used.find((c) => c?.id === a.courseId);
    const count = a.moduleIds?.length || 0;
    const titles = found && (a.moduleIds || []).map((m) => found.modules?.find((x) => x.moduleId === m)?.title);
    return { ...a, modules: titles?.every(Boolean) ? titles.join(", ") : `${count} ${count === 1 ? "module" : "modules"}` };
  });
}
export const getInternContent = async (uid) => (await all(one(uid, "/content"))).filter((i) => getStoredRole() !== "OBSERVER" || !i.hidden);
// The contract takes one group at a time, so ask for all three.
export async function getInternTasks(uid) {
  const lists = await Promise.all(["ACTIVE", "SUGGESTED", "COMPLETED"].map((group) => all(`${C}/tasks`, { internUserId: uid, group })));
  return [...new Map(lists.flat().map((t) => [t.id, t])).values()];
}
export const getInternCheckins = (uid) => all(`${C}/checkins`, { internUserId: uid });
// Staff see the sheet only after the intern has a team. Correct answers are removed here too.
export async function getInternTest(uid) {
  const data = await optional(get(one(uid, "/test-result")), [403, 404, 409]);
  return { interest: data?.interest || null, items: (data?.items || []).map(({ correctAnswer, ...rest }) => rest) };
}
export const getInternNotes = (uid) => all(one(uid, "/notes"));
export const addMyNote = (internUserId, text) => post(`${M}/notes`, { internUserId, text });
export const getMyInternHistory = (uid) => all(one(uid, "/history"));

export async function getMyObserverData() {
  const [observers, people, flags] = await Promise.all([all(`${M}/observers`), all(`${C}/interns`), all(`${C}/flags`)]);
  return { observers, people, flags };
}
export const addMyObserver = (body) => post(`${M}/observers`, body);
export const setMyObserverActive = (uid, on) => post(`${M}/observers/${id(uid)}/${on ? "reactivate" : "deactivate"}`);
export const closeFlag = (nid) => post(`${M}/notes/${id(nid)}/close`);
export const getCheckins = (uid) => all(`${C}/checkins`, { internUserId: uid || undefined });
export const solveProblem = (cid) => post(`${M}/checkins/${id(cid)}/solve-problem`);
export const getMyRequests = () => all(`${C}/requests`);
export const decideMyRequest = (rid, approve) => post(`${M}/requests/${id(rid)}/decide`, { approve });
export const getMyPermissions = async () => (await get(`${C}/permissions/mine`)).keys || [];

// ---------- Intern ----------
export async function getMyCheckinPage() {
  const [options, rows] = await Promise.all([get(`${ME}/checkin/options`), all(`${C}/checkins`)]);
  return { options, rows };
}
export const sendCheckin = (body) => post(`${ME}/checkins`, body);

export async function getMyCourses() {
  const [courses, content, status, requests] = await Promise.all([all(`${ME}/courses`), all(`${ME}/content`), get(`${ME}/status`).catch(() => null), all(`${C}/requests`).catch(() => [])]);
  return { courses, content, competencyName: status?.competencyName || null, asked: requests.filter((r) => r.status === "OPEN" && r.contentId).map((r) => r.contentId) };
}
export const submitContent = (cid) => post(`${ME}/content/${id(cid)}/submit`);
export const withdrawContent = (cid) => post(`${ME}/content/${id(cid)}/withdraw`);
export const sendContentRequest = (body) => post(`${ME}/requests`, body);
// The upload link is short-life. No login token is sent to it.
const put = (ticket, file, onProgress) => new Promise((resolve, reject) => {
  const x = new XMLHttpRequest();
  const fail = () => reject({ response: { data: { message: "Upload failed. Check your connection. Your file is still chosen." } } });
  x.open(ticket.method || "PUT", ticket.uploadUrl);
  Object.entries(ticket.headers || {}).forEach(([k, v]) => x.setRequestHeader(k, v));
  x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
  x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject({ response: { data: { message: `Upload failed (the file service answered ${x.status}). Your file is still chosen. Try again.` } } }));
  x.onerror = fail;
  x.send(file);
});
export async function uploadContent({ meta, file, draftId, onDraft, onProgress }) {
  let cid = draftId;
  if (cid) await call("patch", `${ME}/content/${id(cid)}`, { title: meta.title, note: meta.note });
  else { cid = (await post(`${ME}/content`, meta)).id; onDraft(cid); }
  const base = `${ME}/content/${id(cid)}`;
  const ticket = await post(`${base}/upload-ticket`, { fileName: file.name, contentType: contentTypeOf(file), sizeBytes: file.size });
  await put(ticket, file, onProgress);
  await post(`${base}/upload-complete`);
  await post(`${base}/submit`);
}

export async function getEntry() {
  const status = await get(`${ME}/status`);
  const options = status.nextStep === "CHOOSE_COMPETENCY" ? await all(`${ME}/competency-options`) : [];
  const test = status.competencyId ? await optional(get(`${ME}/test`), [404, 409]) : null;
  // Is a "another try" or "other competency" request already waiting? A failure here only hides the note.
  const openRequest = test && !test.passed && test.lastScore != null
    ? await all(`${C}/requests`).then((l) => l.some((r) => r.status === "OPEN" && (r.type === "RETEST" || r.type === "CHANGE_COMPETENCY")), () => false)
    : false;
  return { status, options, test, openRequest };
}
export const saveInterest = (body) => call("put", `${ME}/interest`, body);
export const clearInterest = () => call("delete", `${ME}/interest`);
export const chooseCompetency = (competencyId) => call("put", `${ME}/competency`, { competencyId });
export const requestCompetency = (name) => post(`${ME}/competency-request`, { name });
export const startTest = () => post(`${ME}/test/attempts`);
export const saveAnswers = (aid, answers) => call("put", `${ME}/test/attempts/${id(aid)}/answers`, { answers });
export const submitTest = (aid) => post(`${ME}/test/attempts/${id(aid)}/submit`);
export const sendTestRequest = (body) => post(`${ME}/requests`, body);

export const getMyTasks = (group) => all(`${C}/tasks`, { group });
export const updateMyTask = (tid, body) => call("patch", `${ME}/tasks/${id(tid)}`, body);
export async function getMyActivity() {
  const [activity, requests] = await Promise.all([get(`${ME}/activity`), all(`${C}/requests`)]);
  return { content: activity.content || [], tasks: activity.tasks || [], checkins: activity.checkins || [], requests };
}

// ---------- Observer ----------
export const getObservedInterns = () => all(`${C}/interns`);
export const getObservedIntern = (uid) => get(one(uid));
export const addObserverNote = (body) => post(`${OB}/notes`, body);
export async function getObserverActivity() {
  const d = await get(`${OB}/activity`);
  return { history: d.history?.items || d.history || [], uploads: d.uploads?.items || d.uploads || [] };
}
export const getObserverCheckins = () => all(`${C}/checkins`);
export const getObserverTasks = (group) => getTasks(group);
export const suggestTask = (body) => post(`${OB}/tasks/suggestions`, body);
export const getReportDraft = (type) => get(`${OB}/reports/draft`, { type });
export const sendReport = (body) => post(`${OB}/reports`, body);
export const getSentReports = () => all(`${OB}/reports`);

// ---------- Library, KRA, certificates, reports, history, permissions ----------
// Only "admin" and "manager" have library, reports and history. Anything else fails.
const staff = (area) => {
  if (area !== "admin" && area !== "manager") throw new Error("ROLE_NOT_ALLOWED");
  return `${I}/${area}`;
};
export const getLibraryCourses = (area, domain) => all(`${staff(area)}/library/courses`, { domain: domain || undefined });
export const getLibraryCourse = (area, cid) => get(`${staff(area)}/library/courses/${id(cid)}`);
export const hideContent = (cid, reason) => post(`${A}/content/${id(cid)}/hide`, { reason });
export const restoreContent = (cid) => post(`${A}/content/${id(cid)}/restore`);
export const setContentOfficial = (cid, official) => call("put", `${A}/content/${id(cid)}/official`, { official });
export const askContentDelete = (cid, reason) => post(`${M}/content/${id(cid)}/delete-request`, { reason });
export const getDownloadLink = (cid) => get(`${C}/content/${id(cid)}/file-access`, { disposition: "attachment" });

export const getKra = (uid) => get(one(uid, "/kra"));
export const saveWeeklyReview = (uid, week, body) => call("put", `${M}/interns/${id(uid)}/weekly-reviews/${id(week)}`, body);
export const getKraWeights = async () => (await get(`${A}/kra-weights`)).weights || {};
export const saveKraWeights = (weights) => call("put", `${A}/kra-weights`, { weights });

export const getEligibility = (uid) => get(one(uid, "/certificate-eligibility"));
export const recommendCertificate = (uid) => post(`${M}/interns/${id(uid)}/certificate/recommend`);
export const getCertificateSettings = async () => (await optional(get(`${A}/certificate-settings`))) || {};
export const saveCertificateSettings = (body) => call("put", `${A}/certificate-settings`, body);
export const issueCertificate = (uid) => post(`${A}/interns/${id(uid)}/certificate/issue`);
export const rejectCertificate = (uid, reason) => post(`${A}/interns/${id(uid)}/certificate/reject`, { reason });
// Also works for a promoted manager (contract 10).
export async function getOwnCertificate() {
  const c = await optional(get(`${C}/my-certificate`));
  return c?.status ? c : null;
}
// NOT_FOUND before any recommendation.
export async function getMyCertificate() {
  const c = await optional(get(`${ME}/certificate`));
  return c?.status ? c : null;
}
export const getCancelledWork = async (uid) => (await all(one(uid, "/assignments")))
  .filter((a) => a.status === "CANCELLED" && a.overdueAtCancel === true && a.waived !== true);
export const waiveAssignment = (aid, reason) => post(`${A}/assignments/${id(aid)}/waive`, { reason });

export const getReports = (area, filters) => get(`${staff(area)}/reports`, Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== "")));
export async function getReportFilters(area) {
  const [observers, people] = await Promise.all([all(`${staff(area)}/observers`), all(`${C}/interns`)]);
  return { observers, people };
}
// Only Admin history has a search field (q).
export const getHistory = (area, q, page) => get(`${staff(area)}/history`, { q: area === "admin" && q ? q : undefined, page, size: 20 });
export const getPermissions = () => all(`${A}/permissions`);
export const setPermission = (body) => call("put", `${A}/permissions`, body);
