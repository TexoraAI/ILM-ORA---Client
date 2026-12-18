"use client";
// Who may open Alerts. Service roles are added only while their switches are on.
import StaffGate from "@/staff/StaffGate";
import { useStaff } from "@/staff/StaffContext";
import { useCrmFlags } from "@/staff/data/crmFlags";
import { hasServiceAlerts } from "@/staff/menu";

const BASE = ["leads:view", "tasks:view", "trainer_applications:view"];

export default function AlertsGate({ children }) {
  const { can } = useStaff();
  const flags = useCrmFlags();
  const service = hasServiceAlerts(flags) && can("issues:view");
  return <StaffGate anyOf={service ? [...BASE, "issues:view"] : BASE}>{children}</StaffGate>;
}
