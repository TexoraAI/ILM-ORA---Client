// Super admin: Products. Sample mode keeps the sample table; otherwise the real cover list (GET /auth/staff/products).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import ProductsPage from "@/staff/admin/ProductsPage";
import RealProducts from "@/staff/admin/RealProducts";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>
        {STAFF_MOCK ? <ProductsPage /> : <RealProducts />}
      </SuperOnly>
    </StaffGate>
  );
}
