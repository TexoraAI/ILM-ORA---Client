// Team messages (Step 9A). All under /auth/sales/messages. A 404 from any of these means the switch is off.
import apiClient from "@/services/apiClient";

const BASE = "/auth/sales/messages";
const enc = (id) => encodeURIComponent(String(id));
const data = (p) => p.then((r) => r.data);

export const getRecipients = () => data(apiClient.get(`${BASE}/recipients`)); // { people, roles, products }
export const sendMessage = (body) => data(apiClient.post(BASE, body));
export const listInbox = (page = 0) => data(apiClient.get(`${BASE}/inbox`, { params: { page, size: 20 } }));
export const listSent = (page = 0) => data(apiClient.get(`${BASE}/sent`, { params: { page, size: 20 } }));
export const getUnreadCount = () => data(apiClient.get(`${BASE}/unread-count`)); // { count }
export const getMessage = (id) => data(apiClient.get(`${BASE}/${enc(id)}`)); // { message, messages }
export const markMessageRead = (id) => data(apiClient.post(`${BASE}/${enc(id)}/read`));
export const replyMessage = (id, body) => data(apiClient.post(`${BASE}/${enc(id)}/reply`, body));

// The sidebar number listens for this.
export const MESSAGES_CHANGED = "staff-messages-changed";
export const announceMessagesChanged = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MESSAGES_CHANGED));
};

export const SUBJECT_MAX = 200;
export const BODY_MAX = 5000;
export const PRIORITY_LABELS = { NORMAL: "Normal", HIGH: "High", URGENT: "Urgent" };
