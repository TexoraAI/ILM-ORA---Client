export const dynamic = "force-dynamic"; // trainer dashboard pages are client-rendered (localStorage/auth) throughout

import MyTemplates from "@/Trainer/templates/MyTemplates";

export default function Page() {
  return <MyTemplates />;
}
