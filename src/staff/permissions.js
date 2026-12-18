// Role -> FULL permission list (today's permissions from the backend migrations + the new ones).
// This file is the spec the backend migration copies: keep the exact key names.

// Today's permissions. Do not drop any.
const EXISTING = {
  SALES_MANAGER: [
    "leads:view", "leads:create", "leads:edit",
    "quotes:view", "quotes:create", "quotes:edit",
    "tasks:view", "tasks:create", "tasks:edit",
    "reports:view", "tenants:view",
  ],
  SALES_EXECUTIVE: [
    "leads:view", "leads:create", "leads:edit",
    "quotes:view", "quotes:create",
    "tasks:view", "tasks:create", "tasks:edit",
  ],
  TRAINER_REVIEWER: ["trainer_applications:view", "trainer_applications:edit", "waitlist:view"],
  CONTENT_MANAGER: [
    "courses:view", "courses:create", "courses:edit",
    "catalog:view", "catalog:create", "catalog:edit",
    "batch_templates:view", "batch_templates:create", "batch_templates:edit",
    "waitlist:view",
  ],
  FINANCE: ["payments:view", "leads:view", "quotes:view", "reports:view"],
};

// Permissions to ADD.
export const ADDED_PERMISSIONS = {
  SALES_MANAGER: ["leads:manage", "messages:view", "demos:manage", "team_tasks:manage"],
  SALES_EXECUTIVE: ["messages:view"],
  DEMO_PERSON: ["demos:view", "messages:view", "tasks:view", "tasks:edit"],
  ONBOARDING_MANAGER: ["onboarding:view", "onboarding:manage", "messages:view", "tasks:view", "tasks:edit", "team_tasks:manage"],
  ONBOARDING_AGENT: ["onboarding:view", "messages:view", "tasks:view", "tasks:edit"],
  SERVICE_MANAGER: ["issues:view", "issues:manage", "messages:view", "tasks:view", "tasks:edit", "team_tasks:manage"],
  SERVICE_AGENT: ["issues:view", "messages:view", "tasks:view", "tasks:edit"],
  FINANCE: ["finance:view"],
};

export const NEW_ROLE_CODES = [
  "DEMO_PERSON",
  "ONBOARDING_MANAGER",
  "ONBOARDING_AGENT",
  "SERVICE_MANAGER",
  "SERVICE_AGENT",
];

export const ALL_ROLE_CODES = [
  "SALES_MANAGER",
  "SALES_EXECUTIVE",
  ...NEW_ROLE_CODES,
  "FINANCE",
  "TRAINER_REVIEWER",
  "CONTENT_MANAGER",
];

export const ROLE_PERMISSIONS = Object.fromEntries(
  ALL_ROLE_CODES.map((code) => [
    code,
    [...(EXISTING[code] || []), ...(ADDED_PERMISSIONS[code] || [])],
  ]),
);

// True only when the user has at least one role and every one of them is a new role.
export function hasOnlyNewRoles(roleCodes) {
  return (
    Array.isArray(roleCodes) &&
    roleCodes.length > 0 &&
    roleCodes.every((code) => NEW_ROLE_CODES.includes(code))
  );
}
