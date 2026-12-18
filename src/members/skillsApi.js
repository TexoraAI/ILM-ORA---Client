// API calls for trainer skills (Phase 4A). Same conventions as membersApi.js.
// Do NOT add these paths to the Group Manager allow list (src/utils/groupAdmin.js).
import apiClient from "@/services/apiClient";

const TAGS = "/auth/org-skills";
const memberPath = (userId) => `/auth/org-members/${encodeURIComponent(String(userId))}/skills`;
const BAD_ANSWER = "Unexpected skills answer";

export const MAX_SKILLS = 20;

const label = (name, parentName) => (parentName ? `${parentName} > ${name}` : name);

// Returns { tags, skills: [{ key, label, active }] }.
// An answer that cannot be read is an error, never an empty list.
export async function getSkillCatalog() {
  const { data } = await apiClient.get(TAGS, { params: { includeInactive: true } });
  if (!data || !Array.isArray(data.platformSkills) || !Array.isArray(data.tags)) throw new Error(BAD_ANSWER);
  const platform = data.platformSkills.map((p) => {
    const code = p?.code || String(p?.key || "").replace(/^PLATFORM:/, "");
    if (!code) throw new Error(BAD_ANSWER);
    const name = p.name || code;
    const parentName = p.parentName || "";
    return { key: `PLATFORM:${code}`, name, parentName, isGroup: !parentName, label: label(name, parentName), active: p.active !== false };
  });
  const org = data.tags.map((t) => ({
    key: `ORG:${t.id}`,
    name: t.name,
    parentName: t.parentName || "",
    isGroup: !t.parentId,
    label: label(t.name, t.parentName),
    active: t.active !== false,
  }));
  const skills = [...platform, ...org].sort((a, b) => a.label.localeCompare(b.label));
  return { tags: data.tags, skills };
}

export const createSkillTag = (body) => apiClient.post(TAGS, body).then((r) => r.data);
export const updateSkillTag = (id, body) =>
  apiClient.put(`${TAGS}/${encodeURIComponent(String(id))}`, body).then((r) => r.data);

// Returns an array of keys. Saving replaces the whole list, so an unreadable
// answer must fail here and never look like "no skills".
export async function getMemberSkills(userId) {
  const { data } = await apiClient.get(memberPath(userId));
  const list = Array.isArray(data) ? data : data?.skills;
  if (!Array.isArray(list)) throw new Error(BAD_ANSWER);
  return list.map((item) => {
    const key = typeof item === "string" ? item : item?.key;
    if (!/^(PLATFORM|ORG):.+/.test(key || "")) throw new Error(BAD_ANSWER);
    return key;
  });
}

export const saveMemberSkills = (userId, skills) =>
  apiClient.put(memberPath(userId), { skills }).then((r) => r.data);

function readTrainers(data) {
  const list = data?.trainers;
  if (!Array.isArray(list)) throw new Error(BAD_ANSWER);
  return list.map((t) => {
    if (!t || t.userId === undefined || t.userId === null || !Array.isArray(t.skills)) throw new Error(BAD_ANSWER);
    return {
      userId: t.userId,
      email: typeof t.email === "string" ? t.email : "",
      name: typeof t.name === "string" ? t.name : "",
      blocked: t.blocked === true,
      skills: t.skills.filter((s) => s && s.key && s.name),
    };
  });
}

// Trainers of one tag. For a top-level tag the server includes the child tags.
export const getTagTrainers = (id) =>
  apiClient.get(`${TAGS}/${encodeURIComponent(String(id))}/trainers`).then((r) => readTrainers(r.data));
// All trainers of the organization, also those without skills.
export const getOrgTrainers = () => apiClient.get(`${TAGS}/trainers`).then((r) => readTrainers(r.data));

// The server's own message for 400 and 409, otherwise "".
export function skillServerMessage(error) {
  const res = error?.response;
  if (!res || (res.status !== 400 && res.status !== 409)) return "";
  const message = res.data?.message;
  return typeof message === "string" ? message.trim().slice(0, 300) : "";
}
