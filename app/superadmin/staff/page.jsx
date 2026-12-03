export const dynamic = "force-dynamic"; // superadmin dashboard pages are client-rendered (localStorage/auth) throughout

import StaffUsersPage from "@/SuperAdmin/staffadmin/StaffUsersPage";

export default function Page() {
  return <StaffUsersPage />;
}
