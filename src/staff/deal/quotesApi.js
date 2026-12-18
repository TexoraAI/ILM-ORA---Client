// Quote, payment link and trial API calls for the lead detail screen (task F5).
// apiClient already adds the "/api" base and the token, so paths start at "/auth/sales".
// Errors are NOT caught here: the full axios error is thrown and the dialogs turn it into a message with
// getServerMessage / getApiErrorMessage. Nothing here writes to the console or to storage (a payment link
// must never be logged or stored).
// Exact paths and JSON field names were taken from backend_ref (QuoteController, QuotePaymentController,
// ProvisioningController and QuoteDtos). isStaleConflict / getServerMessage live in ../leads/leadsApi.
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { getErrorStatus, getServerMessage, isStaleConflict } from "../leads/leadsApi";

const SALES_PATH = "/auth/sales";

const enc = (id) => encodeURIComponent(String(id));
const leadPath = (leadId) => `${SALES_PATH}/leads/${enc(leadId)}`;
const quotePath = (quoteId) => `${SALES_PATH}/quotes/${enc(quoteId)}`;

// GET /auth/sales/leads/{id}/quotes -> [QuoteItem] (newest first, latest 200). Needs quotes:view.
export async function listLeadQuotes(leadId) {
  const res = await apiClient.get(`${leadPath(leadId)}/quotes`);
  return res.data;
}

// GET /auth/sales/quotes/{id} -> QuoteItem
export async function getQuote(id) {
  const res = await apiClient.get(quotePath(id));
  return res.data;
}

// POST /auth/sales/leads/{id}/quotes { planCode, seats, amountPaise, validUntil, notes } -> QuoteItem (DRAFT)
export async function createQuote(leadId, body) {
  const res = await apiClient.post(`${leadPath(leadId)}/quotes`, body);
  return res.data;
}

// PATCH /auth/sales/quotes/{id}: a key that is present is changed, an absent key is kept. DRAFT only (else 409).
export async function updateQuote(id, body) {
  const res = await apiClient.patch(quotePath(id), body);
  return res.data;
}

// POST /auth/sales/quotes/{id}/send { contactId, templateCode?, note? } -> { quote, emailId, emailStatus }
// emailStatus is DRY_RUN or SENT; a FAILED email is a 502 and the quote stays DRAFT.
export async function sendQuote(id, body) {
  const res = await apiClient.post(`${quotePath(id)}/send`, body || {});
  return res.data;
}

// Discount approval (needs quotes:edit; the server checks the manager's limit).
export async function approveQuote(id) {
  const res = await apiClient.post(`${quotePath(id)}/approve`);
  return res.data;
}

export async function rejectQuote(id, reason) {
  const res = await apiClient.post(`${quotePath(id)}/reject`, reason ? { reason } : {});
  return res.data;
}

// POST /auth/sales/quotes/{id}/withdraw -> QuoteItem (WITHDRAWN). Only DRAFT or SENT quotes.
export async function withdrawQuote(id) {
  const res = await apiClient.post(`${quotePath(id)}/withdraw`);
  return res.data;
}

// POST /auth/sales/quotes/{id}/payment-link { sendEmail, contactId, note }
//   -> { quoteId, paymentLinkUrl, expiresAt, emailStatus }  (emailStatus is null when no email was asked)
// The quote must be SENT. A second call returns the same link.
export async function createPaymentLink(id, body) {
  const res = await apiClient.post(`${quotePath(id)}/payment-link`, body || {});
  return res.data;
}

// POST /auth/sales/leads/{id}/start-trial { trialDays, contactId } -> { jobId, status }  (managers only)
export async function startTrial(leadId, body) {
  const res = await apiClient.post(`${leadPath(leadId)}/start-trial`, body || {});
  return res.data;
}

// ----- error helper (the server answers { message } for every error) -----

// One readable sentence for any error of the calls above. The server message is used when there is one;
// 429 and 502 get their own wording because their server texts are short.
export function dealErrorMessage(error) {
  const status = getErrorStatus(error);
  const server = getServerMessage(error);
  if (status === 429) {
    return "The daily email limit has been reached (or there were too many requests). Please try again later.";
  }
  if (status === 502) {
    return "The email could not be sent. Please try again in a moment.";
  }
  if (status === 409 && /unsubscribed/i.test(server)) {
    return "This contact has unsubscribed from emails. Choose another contact.";
  }
  if (status === 409 && !server) {
    return "This quote can no longer be changed this way. Reload the page to see how it stands now.";
  }
  return server || getApiErrorMessage(error);
}

export { getErrorStatus, getServerMessage, isStaleConflict };
