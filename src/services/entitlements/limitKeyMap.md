# limitKeyMap.md (UI-8B)

Status: WRITTEN, NOT RUN in the app. Documentation only. No app code uses this file.
Sources: planFeatures.js (as uploaded), samples/phase8-sample-admin.json and phase8-sample-trainer.json (26 Nov 2026), plan-catalog-inventory.md, V20/V21 SQL, backend files in the zip.
Keys below exist in phase8-sample-admin.json. No key was invented.
Old value order: free / pro / premium (individual) or trial / starter / growth (org). `-1` = unlimited. Bytes shown as GB/MB (checked against raw bytes).
"old id": planFeatures.js has NO id field on any entry. Ref (I-, R-, O-) is only my row number: I = INDIVIDUAL_CATEGORIES, R = RESUME_CATEGORIES (legacy), O = ORG_CATEGORIES.
Group 1 = value comes from the catalog. Group 2 = stays in the frontend.

## A. Classification table (all 43 entries: 36 individual + 2 legacy resume + 5 org)

| Ref | Label | Old id | Audience | Old value | Catalog key | Unit | Period | Group | Notes |
|---|---|---|---|---|---|---|---|---|---|
| I-01 | Courses you can create | none | TRAINER | 2 / 5 / 10 | `course.max_courses` | NULL | NULL | 1 |  |
| I-02 | Modules per course | none | TRAINER | 8 / 14 / 20 | `course.max_modules_per_course` | NULL | PER_COURSE | 1 |  |
| I-03 | Courses visible to you | none | STUDENT | 10 / 25 / -1 | `course.student_visible_count` | COUNT | NULL | 1 |  |
| I-04 | Video library storage | none | TRAINER | 1 GB / 3 GB / 6 GB | `video.storage_bytes` | BYTES | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-05 | Max video file size | none | TRAINER | 100 MB / 200 MB / 300 MB | `video.max_video_size_bytes` | BYTES | PER_VIDEO | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-06 | Videos you can upload | none | TRAINER | 5 / 20 / 35 | `video.max_video_count` | COUNT | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-07 | Videos visible to you | none | STUDENT | 10 / 25 / -1 | `video.student_visible_count` | COUNT | NULL | 1 |  |
| I-08 | Course video storage | none | TRAINER | 1 GB / 8 GB / 40 GB | `video.course_content_storage_bytes` | BYTES | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-09 | Max course video size | none | TRAINER | 50 MB / 100 MB / 200 MB | `video.course_content_max_size_bytes` | BYTES | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-10 | File storage | none | TRAINER | 1 GB / 3 GB / 6 GB | `file.storage_bytes` | BYTES | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-11 | Max file size | none | TRAINER | 100 MB / 200 MB / 300 MB | `file.max_file_size_bytes` | BYTES | PER_FILE | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-12 | Files you can upload | none | TRAINER | 5 / 20 / 35 | `file.max_file_count` | COUNT | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-13 | Files visible to you | none | STUDENT | 10 / 25 / -1 | `file.student_visible_count` | COUNT | NULL | 1 |  |
| I-14 | Course material storage | none | TRAINER | 1 GB / 8 GB / 40 GB | `file.course_content_storage_bytes` | BYTES | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-15 | Max course material size | none | TRAINER | 50 MB / 100 MB / 200 MB | `file.course_content_max_size_bytes` | BYTES | NULL | 1 | video and file have the same numbers: matched by name, a swap would not show in a value check |
| I-16 | Live classes per month | none | TRAINER | 3 / 15 / -1 | `live_session.max_classes` | NULL | MONTH | 1 |  |
| I-17 | AI Companion | none | TRAINER/STUDENT | no / yes / yes | `live_session.ai_companion_enabled` | NULL | NULL | 1 |  |
| I-18 | AI Companion sessions per month | none | TRAINER/STUDENT | 0 / 15 / -1 | `live_session.ai_companion_max_sessions` | NULL | MONTH | 1 |  |
| I-19 | Recording storage | none | TRAINER | 1 GB / 5 GB / 20 GB | `live_session.storage_bytes` | BYTES | NULL | 1 | Matched by inventory (live-session recordings 1/5/20 GB) |
| I-20 | Max recording length | none | TRAINER/STUDENT | 30 / 90 / -1 | `live_session.max_recording_minutes` | MINUTES | NULL | 1 |  |
| I-21 | Whiteboard | none | TRAINER/STUDENT | no / yes / yes | `live_session.whiteboard_enabled` | NULL | NULL | 1 |  |
| I-22 | Meetings per month | none | TRAINER | 5 / 25 / -1 | `live_session.max_meetings` | NULL | MONTH | 1 |  |
| I-23 | Google Calendar sync | none | TRAINER | no / yes / yes | `live_session.calendar_sync_enabled` | NULL | NULL | 1 |  |
| I-24 | Calendar resyncs per month | none | TRAINER | 0 / 3 / -1 | `live_session.calendar_resync_max` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL (inventory: none stated) |
| I-25 | Dashboard emails per month | none | TRAINER | 10 / 50 / -1 | `live_session.max_emails` | NULL | MONTH | 1 |  |
| I-26 | AI Notebook generations | none | TRAINER/STUDENT | 3 / 30 / -1 | `chat.monthly_limit` | NULL | MONTH | 1 | Key prefix is chat, UI label is AI Notebook (NotebookUsageLimits) |
| I-27 | AI Roadmap generations | none | STUDENT | 3 / 8 / -1 | `progress.monthly_limit` | NULL | MONTH | 1 | Key prefix is progress, UI label is AI Roadmap (RoadmapUsageLimits) |
| I-28 | AI resume generations | none | STUDENT | 3 / 15 / -1 | `user.monthly_limit` | NULL | MONTH | 1 | Key prefix is user, UI label is AI resume (ResumeAiUsageLimits) |
| I-29 | Resume templates | none | STUDENT | 3 / 5 / 10 | `user.template_count` | COUNT | NULL | 1 | Premium 10 = size of ALL_TEMPLATES in backend, not a fixed number |
| I-30 | Quizzes you can create | none | TRAINER | 3 / 15 / -1 | `assessment.quiz_create` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL |
| I-31 | Quiz attempts | none | STUDENT | 5 / 25 / -1 | `assessment.quiz_attempt` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL |
| I-32 | Assignments you can create | none | TRAINER | 3 / 15 / -1 | `assessment.assignment_create` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL |
| I-33 | Assignment submissions | none | STUDENT | 5 / 25 / -1 | `assessment.assignment_submit` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL |
| I-34 | Coding challenges you can create | none | TRAINER | 2 / 10 / -1 | `assessment.coding_create` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL |
| I-35 | Coding challenges you can solve | none | STUDENT | 5 / 20 / -1 | `assessment.coding_solve` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL |
| I-36 | Study plans you can create | none | TRAINER/STUDENT | 3 / 8 / -1 | `assessment.study_plan_create` | NULL | NULL | 1 | UNSURE (period only): label says per month, catalog period is NULL |
| R-01 | AI resume generations | none | STUDENT | 3 / 15 / -1 | `user.monthly_limit` | NULL | MONTH | 1 | LEGACY block (RESUME_CATEGORIES), same key as I-28. Still reachable, see H. Key prefix is user, UI label is AI resume (ResumeAiUsageLimits) |
| R-02 | Resume templates | none | STUDENT | 3 / 5 / 10 | `user.template_count` | COUNT | NULL | 1 | LEGACY block (RESUME_CATEGORIES), same key as I-29. Still reachable, see H. Premium 10 = size of ALL_TEMPLATES in backend, not a fixed number |
| O-01 | Students | none | ORG_ADMIN | 20 / 50 / 150 | `auth.max_students` | NULL | NULL | 1 | Plan default. Org record can differ (sample: maxStudents 10, starter default 50) |
| O-02 | Trainers | none | ORG_ADMIN | 3 / 10 / 25 | `auth.max_trainers` | NULL | NULL | 1 | Plan default. Org record is the real seat count |
| O-03 | Departments | none | ORG_ADMIN | 1 / 2 / 5 | `auth.max_departments` | NULL | NULL | 1 |  |
| O-04 | Branches per department | none | ORG_ADMIN | 2 / 3 / 5 | `auth.max_branches_per_dept` | NULL | PER_DEPT | 1 |  |
| O-05 | Batches per branch | none | ORG_ADMIN | 2 / 3 / 5 | `auth.max_batches_per_branch` | NULL | PER_BRANCH | 1 |  |

Unit and Period columns: value is the catalog field in the sample (NULL = null in the catalog, i.e. not stated).
All 43 entries are group 1. The 3 on/off items are I-17 (AI Companion), I-21 (Whiteboard) and I-23 (Google Calendar sync).

## B. Group 2: stays in the frontend (not from the catalog)

- All labels (`label`) and category names, and category `icon` names.
- `audience` tags (TRAINER, STUDENT, ORG_ADMIN). The catalog has no audience per limit key.
- `type` (count, storage, minutes, boolean) and the `unit` display strings ("/ month", "templates").
- Helpers: GB, MB, formatBytes, formatCount, formatMinutes, formatFeatureValue.
- PLAN_TIERS and PLAN_TIER_LABELS (tier order and display names).
- INDIVIDUAL_CATEGORIES, ORG_CATEGORIES and RESUME_CATEGORIES structure (order of rows and categories), CATEGORY_SETS.
- getFeatureCategories, getComparisonMatrix, getComparisonRows, and the "improved" logic (-1 and boolean rules). These must keep working on the same shape.
- The legacy resume block (RESUME_CATEGORIES). See section H: it is still reachable.

## C. Unit check (group 1)

Old value type against catalog unit (from the sample):

- storage (bytes), 9 items: I-04, I-05, I-08, I-09, I-10, I-11, I-14, I-15, I-19 (video x4, file x4, recording storage). Old = bytes, catalog unit = BYTES. MATCH.
- minutes, 1 item: I-20 (Max recording length). Old = minutes, catalog unit = MINUTES. MATCH.
- boolean, 3 items: I-17, I-21, I-23. Old = true/false. Catalog = valueType BOOLEAN, value 1 or 0, unlimited=false. MISMATCH IN SHAPE (not a unit). Needs a 1/0 to true/false conversion.
- unlimited, 21 keys on premium: old = -1, catalog = unlimited=true and value -1 in the seed (the /entitlements/me and /plans samples show unlimited true). Shape differs. toLegacyValue() handles it (from step A).
- count, catalog unit COUNT (match): course.student_visible_count, file.student_visible_count, video.student_visible_count, file.max_file_count, video.max_video_count, user.template_count.
- count, catalog unit NULL (unit not stated by the backend, so cannot be checked): course.max_courses, course.max_modules_per_course, all assessment.* (7 mapped), chat.monthly_limit, progress.monthly_limit, user.monthly_limit, live_session.max_classes, max_meetings, max_emails, ai_companion_max_sessions, calendar_resync_max, and the 5 auth.* org keys.
- PERIOD mismatches (label says per month, catalog period NULL), 8 items: the 7 assessment items I-30 to I-36 (quiz create, quiz attempt, assignment create, assignment submit, coding create, coding solve, study plan) and I-24 (Calendar resyncs per month, key live_session.calendar_resync_max). UNSURE: the backend does not state the period. The inventory says the same (section 6, point 1).
- Period matches: max_classes, ai_companion_max_sessions, max_meetings, max_emails, chat.monthly_limit, progress.monthly_limit, user.monthly_limit are MONTH. max_modules_per_course is PER_COURSE. Org branch and batch keys are PER_DEPT and PER_BRANCH.

## D. Value comparison (old value against catalog)

Method: I loaded the real planFeatures.js in Node (my sandbox) and compared every entry to /plans in phase8-sample-admin.json for all 6 plans, with -1 against unlimited=true and true/false against value 1/0.
Compared: 43 entries x 3 plans = 129 comparisons (free, pro, premium: 36 individual + 2 legacy resume; trial, starter, growth: 5 org).
Result: 0 differences. PASS (on the sample files).
Extra checks (also run): phase8-sample-trainer.json /plans is identical to the admin one; the 129 rows of V21__plan_catalog_seed.sql equal the 129 catalog rows in the sample (value, unlimited, unit, period, valueType): 0 differences.
Limit of this check: the samples are one snapshot. A Super Admin edit later would show as a difference. Overrides (tenant_limit_overrides) are not in /plans; only /entitlements/me shows them (origin OVERRIDE). None seen in the samples (all origin PLAN).

## E. Catalog keys with no row in planFeatures.js

2 keys (43 catalog keys in the sample, 41 are mapped):
- `assessment.playground_run`: free 5, pro 30, premium unlimited. No UI row.
- `assessment.save_code_file`: free 5, pro 30, premium unlimited. No UI row.
Note: the brief says "41 limit keys". The sample has 43 distinct keys (38 individual + 5 org). 41 is the number of keys that have a UI row. UNSURE which one was meant.

## F. Backend: what is wired to the catalog

Seen in the backend files:
- auth-service has GET /plans, GET /entitlements/me, internal GET /internal/entitlements/... and /internal plans (X-Internal-Key), and admin endpoints (AdminPlanCatalogController, AdminLimitOverridesController).
- EntitlementClient.java is a copy-paste client for OTHER services. It is on only when property `entitlements.enabled=true` (default false). It never throws; if disabled, unreachable or applies=false it returns empty and "the caller then keeps using its old constants".
- PlanCatalogConsistencyCheck only logs differences between auth-service Java constants (PlanLimits, DefaultOrgLimits) and the table at start. It does not enforce.
- PlanUpgradeService still uses the Java PlanLimits enum and IndividualPlanLimits for upgrade previews and prices (not the catalog).
- Resolver rule: an expired plan is reported (planExpired), not enforced.

NOT found: any OFF / SHADOW / ENFORCE switch. I searched all backend files in the zip for SHADOW, ENFORCE, OFF and "mode": no hit. Mode names: UNCONFIRMED.
NOT found: which services call EntitlementClient or enforce catalog limits. Only auth-service is in the zip. The doc `docs/entitlement-client.md` is named in a comment but is not in the zip. Enforcement per service: UNCONFIRMED.
Seats: PlanUpgradeService and SeatLimitExceededException work on the organization record, not the plan table (inventory says the same).

## G. Org seat finding (from the sample)

phase8-sample-admin.json organization (plan starter): maxStudents 10, maxTrainers 10, maxDepartments 2, maxBranchesPerDept 3, maxBatchesPerBranch 3, currentStudents 5, currentTrainers 1.
Catalog starter: students 50, trainers 10, departments 2, branches 3, batches 3.
So students differ: organization record 10, plan default 50. The org record is the real limit for that org. The 5 org rows show plan DEFAULTS only.

## H. Values and names hard-coded in UpgradeModal.jsx and planErrorHandler.js (reference only, not changed)

planFeatures numbers (limit values): NONE are hard-coded in either file.
UpgradeModal.jsx:
- Imports only getComparisonMatrix and PLAN_TIER_LABELS from planFeatures.js. planHighlights() builds the card bullets from getComparisonMatrix, so the values stay in planFeatures.js.
- Plan names as keys for icons: pro, premium, starter, growth, free, trial.
- Duration list 1, 6, 12 months with badges "Save 15%" and "Save 30%" (lines 69 to 71). These match backend PlanDurationLimits (discount 0.85 for 6, 0.70 for 12). Pricing, not in the catalog.
- planType values "org", "individual", "resume" choose the preview endpoint. Price display uses preview.price / 100.
- A comment example text "all 3 AI resume generations" (comment only, line 38).
planErrorHandler.js:
- No numbers. ERROR_CODE_META maps backend error codes to planType and a message.
- Messages say "this month" for roadmap, notebook, live classes, AI Companion sessions, meetings, emails and resume generations. This matches catalog period MONTH for those keys.
- TEMPLATE_LOCKED and AI_GENERATION_LIMIT_REACHED return planType "resume". UpgradeModal then calls getComparisonMatrix("resume", ...), so the legacy RESUME_CATEGORIES block IS still used today, even though the comment in planFeatures.js says it is legacy.
- ASSESSMENT_USAGE_LIMIT_EXCEEDED builds its message from the response body (currentCount, maxAllowed, action, period). Nothing hard-coded.
- planEntitlementService.js (extra): resume plan override (free | pro | premium) per user. The backend resolver can take the higher of org tier and the override. The catalog alone will not show that (inventory section 6, point 11).
