// Admin trash route. The admin layout already guards it (ADMIN).
export const dynamic = "force-dynamic";

import TrashPage from "@/components/trash/TrashPage";

export default function AdminTrashPage() {
  return <TrashPage />;
}
