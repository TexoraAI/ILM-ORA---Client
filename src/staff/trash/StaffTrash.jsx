"use client";

import { useStaff } from "@/staff/StaffContext";
import TrashPage from "@/components/trash/TrashPage";

export default function StaffTrash() {
  const { isSuperAdmin } = useStaff();
  return <TrashPage isSuperAdmin={isSuperAdmin === true} />;
}
