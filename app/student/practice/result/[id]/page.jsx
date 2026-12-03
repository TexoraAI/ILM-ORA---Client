export const dynamic = "force-dynamic"; // student dashboard pages are client-rendered (localStorage/auth) throughout

import PracticeResult from "@/Student/practice/PracticeResult";

export default function Page({ params }) {
  return <PracticeResult attemptId={params?.id} />;
}
