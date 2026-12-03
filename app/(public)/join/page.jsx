import { Suspense } from "react";
import JoinInvite from "@/members/join/JoinInvite";

// The invite token must never be cached or indexed or sent as a referrer.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Join your organization – ILM ORA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <JoinInvite />
    </Suspense>
  );
}
