import { getOrgId } from "@/utils/orgLogo";

// Organisation members see "EMPLOYEE PORTAL" where others see "STUDENT PORTAL",
// including a default name already saved in localStorage or on the server.
// Custom portal names are returned unchanged. Display only: role keys and
// routes stay "student".
export function portalTitle(name, roleKey) {
  if (roleKey !== "student" || !/^\s*(student|employee) portal\s*$/i.test(name || "")) return name;
  return getOrgId() ? "EMPLOYEE PORTAL" : "STUDENT PORTAL";
}
