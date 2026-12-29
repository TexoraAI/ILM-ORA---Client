"use client";
// Shared by the super admin's view-only lead screens. GET requests only.
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { useStaff } from "@/staff/StaffContext";
import StaffGate from "@/staff/StaffGate";
import shared from "../leads/leads.module.css";
import { getErrorStatus, getServerMessage } from "../leads/leadsApi";
import { stageLabel, stageTone } from "../leads/leadConstants";

const PATH = "/auth/sales/all-leads";
const get = async (url, params) => (await apiClient.get(url, { params })).data;
export const listAllLeads = (params) => get(PATH, params);
export const getSummary = () => get(`${PATH}/summary`);
export const getAnyLead = (id) => get(`${PATH}/${encodeURIComponent(String(id))}`);

export function errorText(error) {
  const status = getErrorStatus(error);
  if (status === 403) return "Only the super admin can see this.";
  if (status === 404) return "This was not found. It may have been removed or merged.";
  return getServerMessage(error) || getApiErrorMessage(error);
}

// Times with an offset are shown in the viewer's zone. Times without one are shown as the server wrote them.
export function when(value) {
  if (!value) return "-";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", dateOnly ? { dateStyle: "medium" } : { dateStyle: "medium", timeStyle: "short" });
}

// "IN_PROGRESS" -> "In progress"
export const words = (value) => (value ? String(value).charAt(0) + String(value).slice(1).toLowerCase().replace(/_/g, " ") : "-");

export const StageBadge = ({ stage }) => (
  <span className={`${shared.badge} ${shared[`tone_${stageTone(stage)}`] || ""}`}>{stageLabel(stage)}</span>
);

function Only({ children }) {
  const { isSuperAdmin } = useStaff();
  if (isSuperAdmin) return children;
  return <p className={shared.emptyBox} role="alert">Only the super admin can see this page.</p>;
}

// StaffGate waits for the real user first; Only then narrows it to the super admin.
export const SuperAdminOnly = ({ children }) => (
  <StaffGate permission="leads:view"><Only>{children}</Only></StaffGate>
);
