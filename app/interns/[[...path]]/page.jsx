"use client";
import { Suspense } from "react";
import InternPage from "@/interns/shell/InternPage";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <InternPage />
    </Suspense>
  );
}
