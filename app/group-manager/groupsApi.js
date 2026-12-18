import apiClient from "@/services/apiClient";
import { normalizeBatch } from "@/batches/list/batchView";

const EMPTY = "__EMPTY__";
const TRAINER_SKILLS_KEY = "trainerSkills";
const clean = (v) => (typeof v === "string" && v.trim() !== EMPTY ? v.trim() : "");

export async function listGroups() {
  const { data } = await apiClient.get("/batch/admin/batches");
  const list = Array.isArray(data) ? data : data?.content;
  if (!Array.isArray(list)) throw new Error("Unexpected group list answer");
  // groupSkills is copied from the server's item, whatever normalizeBatch keeps.
  return list
    .map((item) => {
      const group = normalizeBatch(item);
      return group && { ...group, groupSkills: item?.groupSkills };
    })
    .filter(Boolean);
}

// Answer shape: { trainerEmail: [employeeEmail, ...], trainerSkills: [{ key, name, parentName }] }
// "trainerSkills" is not a trainer email: it is read apart and skipped in the trainers loop.
// Returns { rows: [{ trainer, employees }], trainerSkills }.
export async function getGroupPeople(id) {
  const { data } = await apiClient.get(
    `/batch/admin/batches/${encodeURIComponent(id)}/trainer-students`,
  );
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Unexpected people answer");
  }
  const rows = Object.entries(data)
    .filter(([trainer]) => trainer !== TRAINER_SKILLS_KEY)
    .map(([trainer, list]) => ({
      trainer: clean(trainer),
      employees: [...new Set((Array.isArray(list) ? list : []).map(clean).filter(Boolean))],
    }))
    .filter((row) => row.trainer || row.employees.length);
  return { rows, trainerSkills: Array.isArray(data[TRAINER_SKILLS_KEY]) ? data[TRAINER_SKILLS_KEY] : [] };
}
