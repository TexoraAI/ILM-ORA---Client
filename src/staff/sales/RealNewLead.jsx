"use client";
// "New lead" on the real API: the same dialog the Leads list uses (POST /leads, duplicate check included).
// It opens at once. Closing it goes back to the Leads list; a created lead opens its own page.
import { useRouter } from "next/navigation";
import NewLeadDialog from "../leads/NewLeadDialog";
import { Head } from "../shared/apiUi";
import s from "../leads/leads.module.css";

export default function RealNewLead() {
  const router = useRouter();
  return (
    <div className={s.page}>
      <Head title="New lead" text="Add a lead yourself." />
      <NewLeadDialog
        onClose={() => router.push("/staff/leads")}
        onCreated={(lead) => router.push(lead && lead.id ? `/staff/leads/${encodeURIComponent(lead.id)}` : "/staff/leads")}
      />
    </div>
  );
}
