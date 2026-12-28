"use client";
import { useState } from "react";
import { Badge, Button } from "@/design-system";
import { getAdminCourse, listAdminCourses, listCompetencies, LEVELS } from "../api/internApi";
import { Box, Loaded } from "../ui/data";
import ModuleList from "../ui/ModuleList";
import { PageHeader } from "../ui/parts";
import { Empty } from "../ui/states";

function Course({ course, name }) {
  const [shown, setShown] = useState(false);
  return (
    <Box title={`${name}, version ${course.version}`}>
      <p className="mt-0 text-sm"><Badge tone={course.status === "DRAFT" ? "warning" : "success"}>{course.status === "DRAFT" ? "Draft" : "Published"}</Badge> {LEVELS[course.level]}</p>
      <Button size="sm" variant="secondary" aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? "Hide modules" : "Show modules"}</Button>
      {shown && <Loaded k={`admin-course-${course.id}`} load={() => getAdminCourse(course.id)}>{(full) => <ModuleList modules={full.modules} />}</Loaded>}
    </Box>
  );
}

export default function Courses() {
  return (
    <>
      <PageHeader title="Courses" subtitle="Read only. Intern Managers write and publish courses." />
      <Loaded k="admin-courses" load={() => Promise.all([listAdminCourses(), listCompetencies()])}>
        {([courses, competencies]) => (!courses.length ? <Empty title="No courses yet" text="A course appears when a manager generates one." />
          : courses.map((c) => <Course key={c.id} course={c} name={competencies.find((x) => x.id === c.competencyId)?.name || "Course"} />))}
      </Loaded>
    </>
  );
}
