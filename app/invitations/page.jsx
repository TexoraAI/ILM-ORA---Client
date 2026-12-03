import { Suspense } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import InvitationsPage from "@/members/invitations/InvitationsPage";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Your invitations – ILM ORA",
  robots: { index: false, follow: false },
};

export default function InvitationsRoute() {
  return (
    <Suspense fallback={null}>
      <ProtectedRoute>
        <InvitationsPage />
      </ProtectedRoute>
    </Suspense>
  );
}
