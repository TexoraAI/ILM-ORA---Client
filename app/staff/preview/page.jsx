// Sample-data preview of the shared pieces. Not in the menu.
export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Preview from "@/staff/shared/Preview";

export default function StaffPreviewPage() {
  if (process.env.NEXT_PUBLIC_STAFF_MOCK !== "true") notFound();
  return <Preview />;
}
