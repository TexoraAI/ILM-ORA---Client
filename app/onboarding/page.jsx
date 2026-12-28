// Next.js port of App.jsx's /onboarding route:
//   <Route path="/onboarding" element={<ProtectedRoute><IlmOraDemoPage /></ProtectedRoute>} />
// No RoleGuard on this route in the original app either — any authenticated
// role can land here (it's the shared post-login landing page).
export const dynamic = "force-dynamic"; // page reads localStorage/auth, same as the student pages

import ProtectedRoute from "@/components/ProtectedRoute";
import TrainerShellGuard from "@/components/TrainerShellGuard";
import IlmOraDemoPage from "@/legacy-pages/Student/IlmOraDemoPage";

export default function Page() {
  return (
    <ProtectedRoute>
      <TrainerShellGuard>
        <IlmOraDemoPage />
      </TrainerShellGuard>
    </ProtectedRoute>
  );
}
