// Texts and small pure helpers for the Members tab (Remove / Block dialogs).
// No React, no network, no logging.

export const REMOVE_BODY =
  "He loses access to your batches and organization courses. Pending invitations are cancelled. " +
  "His account stays active, so he can be invited again or join another organization. " +
  "Content he created in your organization stays with your organization.";

export const REMOVE_CONFIRM_LABEL = "Remove";

export const BLOCK_BODY =
  "He will not be able to sign in while he is blocked. You can unblock him at any time.";
export const UNBLOCK_BODY = "He will be able to sign in again.";

export function displayName(member) {
  if (!member) return "this member";
  const name = typeof member.name === "string" ? member.name.trim() : "";
  const email = typeof member.email === "string" ? member.email.trim() : "";
  return name || email || "this member";
}

function normEmail(v) {
  return typeof v === "string" ? v.trim().toLowerCase() : "";
}

// The batches answer is a plain array today. An object with "content" is accepted too.
export function batchListFrom(res) {
  const data = res && res.data !== undefined ? res.data : res;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.content)) return data.content;
  return null;
}

// Counts the batches this trainer teaches (matched by trainerEmail). Ended or inactive
// batches are not counted.
export function countTrainerBatches(list, email) {
  const e = normEmail(email);
  if (!e || !Array.isArray(list)) return 0;
  let n = 0;
  for (const b of list) {
    if (!b || typeof b !== "object") continue;
    if (normEmail(b.trainerEmail) !== e) continue;
    const status = typeof b.status === "string" ? b.status.toUpperCase() : "";
    if (b.active === false || status === "ENDED" || status === "INACTIVE") continue;
    n += 1;
  }
  return n;
}

// Returns "" when there is nothing to warn about.
export function trainerBatchWarning(count) {
  const n = Number(count);
  if (!Number.isFinite(n) || n <= 0) return "";
  return n === 1
    ? "He teaches 1 batch. He will be removed from it."
    : `He teaches ${n} batches. He will be removed from them.`;
}

export function removedMessage(member, accountReleased) {
  const who = displayName(member);
  return accountReleased === true
    ? `${who} was removed from your organization. Their account stays active.`
    : `${who} was removed from your organization.`;
}
