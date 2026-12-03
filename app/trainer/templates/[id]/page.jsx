export const dynamic = "force-dynamic"; // trainer dashboard pages are client-rendered (localStorage/auth) throughout

import TemplateEditor from "@/Trainer/templates/TemplateEditor";

export default function Page({ params }) {
  return <TemplateEditor id={params?.id} />;
}
