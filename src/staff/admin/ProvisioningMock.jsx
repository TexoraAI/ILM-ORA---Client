"use client";
// Provisioning in sample mode: paid customers with the Account column.
import ListPage from "../shared/ListPage";
import { isPaid } from "../data/mock/admin";

export default function ProvisioningMock() {
  return <ListPage title="Provisioning" columns={["Company", "Interest", "Agent", "Checklist", "Account"]} filter={isPaid} />;
}
