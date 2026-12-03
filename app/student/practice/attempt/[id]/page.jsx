export const dynamic = "force-dynamic"; // student dashboard pages are client-rendered (localStorage/auth) throughout

import PracticeAttempt from "@/Student/practice/PracticeAttempt";

export default function Page({ params }) {
  return <PracticeAttempt attemptId={params?.id} />;
}
