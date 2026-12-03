// Trainer trash route. The trainer layout already guards it (TRAINER, ADMIN).
export const dynamic = "force-dynamic";

import TrashPage from "@/components/trash/TrashPage";

export default function TrainerTrashPage() {
  return <TrashPage />;
}
