import { WorkshopsManagementView } from '../../../../src/SuperAdmin/cms-management/workshops-management';

export const metadata = { title: 'Workshops Management | ILM ORA' };

// /superadmin/workshops-management            -> overview
// /superadmin/workshops-management/payments   -> payments ... (sub-sidebar ke sab links)
export default async function Page({ params }) {
  const p = await params; // Next 14 aur 15 dono me chalta hai
  const section = p?.section?.[0] || 'overview';
  return <WorkshopsManagementView section={section} />;
}
