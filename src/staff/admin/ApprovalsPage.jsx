"use client";
// Discounts above 20% waiting for the super admin. The lead drawer has the Approve button.
import ListPage from "../shared/ListPage";
import { needsSuperAdmin } from "../data/mock/admin";

export default function ApprovalsPage() {
  return <ListPage title="Approvals" columns={["Company", "Discount", "Owner"]} filter={needsSuperAdmin} />;
}
