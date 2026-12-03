export const dynamic = "force-dynamic"; // student dashboard pages are client-rendered (localStorage/auth) throughout

import PracticeHub from "@/Student/practice/PracticeHub";

export default function Page() {
  return <PracticeHub />;
}
