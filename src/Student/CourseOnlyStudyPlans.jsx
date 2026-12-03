"use client";

import React, { useEffect, useState } from "react";
import { studentOnboardingService } from "@/services/studentOnboardingService";
import { getMyCoursePlans } from "../services/courseStudyPlanService";
import CourseStudyPlanPanel from "./CourseStudyPlanPanel";
import { PageContainer, FONT_FAMILY } from "@/design-system";

// Study Plan page for a student without a batch: course study plans of the
// student's courses (my-learning), grouped by course title. Courses with no plans are hidden.
export default function CourseOnlyStudyPlans({ t, isDark }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    let courses = [];
    try {
      const r = await studentOnboardingService.getMyLearning();
      courses = Array.isArray(r?.data) ? r.data : [];
    } catch {
      courses = [];
    }
    const res = await Promise.all(
      courses.map(async (c) => {
        try {
          const list = await getMyCoursePlans(c.id);
          return { course: c, plans: Array.isArray(list) ? list : [] };
        } catch {
          return { course: c, plans: [] };
        }
      }),
    );
    setGroups(res.filter((g) => g.plans.length > 0));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <PageContainer mode={isDark ? "dark" : "light"} pageBg={t.pageBg} textColor={t.text}>
      <h1 style={{ fontFamily: FONT_FAMILY, fontSize: 22, fontWeight: 700, color: t.text, margin: "0 0 20px" }}>Study Plan</h1>
      {loading ? (
        <p style={{ fontFamily: FONT_FAMILY, fontSize: 13, color: t.textMuted }}>Loading...</p>
      ) : groups.length === 0 ? (
        <p style={{ fontFamily: FONT_FAMILY, fontSize: 13, color: t.textMuted }}>No study plan yet. Your trainer will add one for your course.</p>
      ) : (
        groups.map((g) => (
          <div key={g.course.id} style={{ marginBottom: 28 }}>
            <h2 style={{ fontFamily: FONT_FAMILY, fontSize: 15, fontWeight: 700, color: t.text, margin: "0 0 12px" }}>{g.course.title}</h2>
            <CourseStudyPlanPanel t={t} plans={g.plans} modules={[]} onChanged={load} courseId={g.course.id} returnTo="/onboarding?section=%2Fstudent%2Fstudy-plan" />
          </div>
        ))
      )}
    </PageContainer>
  );
}
