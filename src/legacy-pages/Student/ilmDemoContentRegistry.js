
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// ILM DEMO â€” REAL CONTENT REGISTRY
//
// Every component below is lazy-loaded from the exact same file App.jsx
// already routes to at /student/*, /trainer/*, /admin/* â€” nothing here is
// rebuilt, recreated, or a placeholder. IlmOraDemoPage.jsx renders
// whichever one this file resolves to, inside its own header/sidebar,
// instead of navigating away from /onboarding.
//
// "Business & Partnership" always normalizes to the "admin" role in
// IlmOraDemoPage.jsx (see normalizeAppRole/featureRoleKey) â€” there is no
// separate Business dashboard in this app, by design, so ROLE_HOME and
// SECTION maps below only cover student / trainer / admin.
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

"use client";

import { lazy } from "react";

// â”€â”€â”€ Dynamic Trainer Classroom â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const TrainerClassroomComponent = lazy(() =>
  import("../../Trainer/TrainerClassroomPage.jsx"),
);

// --- Student Practice Quiz: dynamic id routes (attempt / result) ---
const PracticeAttemptComponent = lazy(() =>
  import("../../Student/practice/PracticeAttempt.jsx"),
);
const PracticeResultComponent = lazy(() =>
  import("../../Student/practice/PracticeResult.jsx"),
);

// --- Student Course View: dynamic id route (/student/course/:id) ---
const StudentCourseViewComponent = lazy(() =>
  import("../../Student/StudentCourseView.jsx"),
);

// --- Student course-plan problem solver: /student/course/:courseId/problem/:problemId ---
// Reuses the existing student coding solver (StudentCompilerPage) in batch-less mode.
const StudentCourseProblemComponent = lazy(() =>
  import("../../Student/StudentCompilerPage.jsx"),
);

// --- Trainer Quiz Templates: dynamic id route (edit) ---
const TemplateEditComponent = lazy(() =>
  import("../../Trainer/templates/TemplateEditor.jsx"),
);

// --- Trainer Roadmap Upgraded: /new (wizard) and /:id (detail) ---
const TrainerRoadmapWizardComponent = lazy(() =>
  import("../../Trainer/TrainerRoadmapUpgradedWizard.jsx"),
);
const TrainerRoadmapDetailComponent = lazy(() =>
  import("../../Trainer/TrainerRoadmapUpgradedDetail.jsx"),
);

// --- Student Roadmap Upgraded: /new (wizard) and /:id (detail) ---
const StudentRoadmapWizardComponent = lazy(() =>
  import("../../Student/StudentRoadmapUpgradedWizard.jsx"),
);
const StudentRoadmapDetailComponent = lazy(() =>
  import("../../Student/StudentRoadmapUpgradedDetail.jsx"),
);

// â”€â”€â”€ Migration status note â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Task 6 (Admin module) has landed â€” src/Admin/* now exists in this
// project, so AdminSections below is live, matching StudentSections and
// TrainerSections.

/* â”€â”€â”€ Role home dashboards â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const RoleHome = {
  student: lazy(() => import("../../Student/DashboardPage.jsx")),
  trainer: lazy(() => import("../../Trainer/Dashboard.jsx")),
  admin: lazy(() => import("../../Admin/AdminDashboard")),
};

export function getRoleHomeComponent(roleKey) {
  return RoleHome[roleKey] || RoleHome.student;
}

/* â”€â”€â”€ Student sidebar items â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const StudentSections = {
  "/student": RoleHome.student,
    "/student/workspace": lazy(() =>
    import("../../Student/StudentMeetings.jsx"),
  ),
  "/student/calendar": lazy(() =>
    import("./CalendryProduct.jsx"),
  ),
  "/student/live-classes": lazy(() =>
    import("../../Student/LiveClasses.jsx"),
  ),
  "/student/recorded-classes": lazy(() =>
    import("../../Student/RecordedClasses.jsx"),
  ),
  "/student/videos": lazy(() =>
    import("../../Student/videolecctures.jsx"),
  ),
  "/student/documents": lazy(() =>
    import("../../Student/Documents.jsx"),
  ),
  "/student/courses": lazy(() =>
    import("../../Student/MyCourses.jsx"),
  ),
  "/student/assessments": lazy(() =>
    import("../../Student/Assessments.jsx"),
  ),
  "/student/assignments": lazy(() =>
    import("../../Student/StudentAssignments.jsx"),
  ),
  "/student/my-quizzes": lazy(() =>
    import("../../Student/MyQuizHistory"),
  ),
  "/student/practice": lazy(() =>
    import("../../Student/practice/PracticeHub.jsx"),
  ),
  "/student/attendance": lazy(() =>
    import("../../Student/Attendance.jsx"),
  ),
  "/student/skill-map": lazy(() =>
    import("../../Student/SkillMap.jsx"),
  ),
  "/student/certificates": lazy(() =>
    import("../../Student/certificates.jsx"),
  ),
  "/student/notebook": lazy(() =>
    import("../../Student/StudentNotebook.jsx"),
  ),
  "/student/resume-builder": lazy(() =>
    import("../../Student/ResumeBuilder.jsx"),
  ),
  "/student/doubts": lazy(() =>
    import("../../Student/Doubts.jsx"),
  ),
  "/student/feedback": lazy(() =>
    import("../../Student/Studentfeedback.jsx"),
  ),
  "/student/compiler": lazy(() =>
    import("../../Student/StudentCompilerPage.jsx"),
  ),
  "/student/study-plan": lazy(() =>
    import("../../Student/StudentStudyPlanPage.jsx"),
  ),
  "/student/roadmap-upgraded": lazy(() =>
    import("../../Student/StudentRoadmapUpgraded.jsx"),
  ),
};

/* â”€â”€â”€ Trainer sidebar items â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const TrainerSections = {
  "/trainer": RoleHome.trainer,
  "/trainer/batches": lazy(() =>
    import("../../Trainer/TrainerBatchesPage.jsx"),
  ),
  "/trainer/workspace": lazy(() =>
    import("../../Trainer/TrainerMeetings.jsx"),
  ),
  "/trainer/upload-videos": lazy(() =>
    import("../../Trainer/UploadVideos.jsx"),
  ),
     "/trainer/course-management": lazy(() =>
    import("../../Trainer/TrainerCourseManagement.jsx"),
  ),
  "/trainer/trash": lazy(() =>
    import("@/components/trash/TrashPage.jsx"),
  ),
    "/trainer/trash": lazy(() =>
    import("@/components/trash/TrashPage.jsx"),
  ),
  "/trainer/assessments": lazy(() =>
    import("../../Trainer/Assessments.jsx"),
  ),
  "/trainer/templates": lazy(() =>
    import("../../Trainer/templates/MyTemplates.jsx"),
  ),
  "/trainer/templates/new": lazy(() =>
    import("../../Trainer/templates/TemplateEditor.jsx"),
  ),
  "/trainer/attendance": lazy(() =>
    import("../../Trainer/Attendance.jsx"),
  ),
  "/trainer/doubts-management": lazy(() =>
    import("../../Trainer/DoubtsManagement.jsx"),
  ),
  "/trainer/feedback": lazy(() =>
    import("../../Trainer/Trainerfeedback.jsx"),
  ),
  "/trainer/live": lazy(() =>
    import("../../Trainer/TrainerLiveClasses.jsx"),
  ),
  "/trainer/whiteboard": lazy(() =>
    import("../../Trainer/WhiteboardPanel.jsx"),
  ),
  "/trainer/ai-companion": lazy(() =>
    import("../../Trainer/AiCompanionPanel.jsx"),
  ),
  "/trainer/student-reports": lazy(() =>
    import("../../Trainer/StudentReports.jsx"),
  ),
  "/trainer/batch-reports": lazy(() =>
    import("../../Trainer/BatchReports.jsx"),
  ),
  "/trainer/performance": lazy(() =>
    import("../../Trainer/PerformanceAnalysis.jsx"),
  ),
  "/trainer/skill-analytics": lazy(() =>
    import("../../Trainer/TrainerSkillMap.jsx"),
  ),
  "/trainer/compiler": lazy(() =>
    import("../../Trainer/TrainerCompilerPage.jsx"),
  ),
  "/trainer/study-plan": lazy(() =>
    import("../../Trainer/TrainerStudyPlanPage.jsx"),
  ),
  "/trainer/roadmap-upgraded": lazy(() =>
    import("../../Trainer/TrainerRoadmapUpgraded.jsx"),
  ),
};

/* â”€â”€â”€ Admin ("Business & Partnership") sidebar items â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const AdminSections = {
  "/admin": RoleHome.admin,
  // "/admin/workspace": lazy(() =>
  //   import("../../Admin/AdminMeetings.jsx"),
  // ),
    "/admin/workspace": lazy(() =>
    import("../../Admin/AdminMeetings.jsx"),
  ),
  "/admin/calendar": lazy(() =>
    import("./CalendryProduct.jsx"),
  ),
  "/admin/organisation-overview": lazy(() =>
    import("../../Admin/OrganisationOverview"),
  ),
  "/admin/batches": lazy(() =>
    import("../../batches/list/BatchesPage"),
  ),
  "/admin/members": lazy(() =>
    import("../../members/admin/MembersHub"),
  ),
  "/admin/batch-templates": lazy(() =>
    import("../../batches/templates/BatchTemplatesPage"),
  ),
  "/admin/assessment-system": lazy(() =>
    import("../../Admin/AdminAssessmentSystem"),
  ),
  "/admin/access-control": lazy(() =>
    import("../../Admin/AccessControlPage"),
  ),
  "/admin/courses": lazy(() =>
    import("../../Admin/AllCourses"),
  ),
  "/admin/videos": lazy(() =>
    import("../../Admin/AdminVideos"),
  ),
  "/admin/files": lazy(() =>
    import("../../Admin/AdminFiles"),
  ),
  "/admin/live-sessions": lazy(() =>
    import("../../Admin/AdminLiveSessions"),
  ),
  "/admin/certificates": lazy(() =>
    import("../../Admin/CertificatesAdmin"),
  ),
  "/admin/reports": lazy(() =>
    import("../../Admin/OrgReports"),
  ),
  "/admin/usage": lazy(() =>
    import("../../Admin/UsageAnalytics"),
  ),
  "/admin/skill-analytics": lazy(() =>
    import("../../Admin/AdminSkillDashboard.jsx"),
  ),
  "/admin/feedback-review": lazy(() =>
    import("../../Admin/Adminfeedback.jsx"),
  ),
  "/admin/attendance": lazy(() =>
    import("../../Admin/AdminAttendance"),
  ),
  "/admin/settings": lazy(() =>
    import("../../Admin/OrgSettings"),
  ),
  "/admin/roadmap-upgraded": lazy(() =>
    import("../../Admin/AdminRoadmapUpgraded.jsx"),
  ),
};

const SECTIONS_BY_ROLE = {
  student: StudentSections,
  trainer: TrainerSections,
  admin: AdminSections,
};

/**
 * Returns the real production component for a given role + sidebar path.
 *
 * Static paths are resolved from SECTIONS_BY_ROLE.
 *
 * Dynamic Trainer Classroom:
 *   /trainer/batches/:id/students
 *
 * This remains inside the /onboarding shell and is resolved through
 * ?section=/trainer/batches/:id/students.
 */
export function getSectionComponent(roleKey, path) {
  // Dynamic "Open Classroom" section.
  if (
    roleKey === "trainer" &&
    /^\/trainer\/batches\/[^/]+\/students$/.test(path)
  ) {
    return TrainerClassroomComponent;
  }

    // Trainer Roadmap Upgraded: "new" pehle, phir :id
  if (roleKey === "trainer") {
    if (/^\/trainer\/roadmap-upgraded\/new\/?$/.test(path)) {
      return TrainerRoadmapWizardComponent;
    }
    if (/^\/trainer\/roadmap-upgraded\/[^/?#]+\/?$/.test(path)) {
      return TrainerRoadmapDetailComponent;
    }
  }

  // Dynamic Quiz Template edit page: /trainer/templates/:id ("new" stays a static entry).
  if (
    roleKey === "trainer" &&
    /^\/trainer\/templates\/(?!new\/?$)[^/?#]+\/?$/.test(path)
  ) {
    return TemplateEditComponent;
  }

    // Dynamic Practice Quiz sections (the page reads the id from ?section=).
  if (roleKey === "student") {
    // Roadmap Upgraded: "new" pehle check hota hai, phir :id
    if (/^\/student\/roadmap-upgraded\/new\/?$/.test(path)) {
      return StudentRoadmapWizardComponent;
    }
    if (/^\/student\/roadmap-upgraded\/[^/?#]+\/?$/.test(path)) {
      return StudentRoadmapDetailComponent;
    }
    if (/^\/student\/practice\/attempt\/[^/?#]+\/?$/.test(path)) {
      return PracticeAttemptComponent;
    }
    if (/^\/student\/practice\/result\/[^/?#]+\/?$/.test(path)) {
      return PracticeResultComponent;
    }
    // Course-plan problem solver (no batch needed). Must stay a distinct pattern from
    // the course page rule below (that one is anchored and has no /problem/ segment).
    if (/^\/student\/course\/[^/?#]+\/problem\/[^/?#]+\/?$/.test(path)) {
      return StudentCourseProblemComponent;
    }
    // Course page: the view reads the id from ?section= (or the pathname).
    if (/^\/student\/course\/[^/?#]+\/?$/.test(path)) {
      return StudentCourseViewComponent;
    }
  }

  const sections =
    SECTIONS_BY_ROLE[roleKey] || SECTIONS_BY_ROLE.student;

  return sections[path] || null;
}
