// Reads a failed create-batch call. This is the SAME detection the old Add Batch forms used
// (OrganisationOverview BatchForm.handleSave and CreateBatchModal.handleSubmit): the server message,
// or the raw string body, or "Something went wrong."; a message that contains "limit" or "max"
// (any case) is a plan limit and goes to the limit banner / limit modal. Pure function: it never
// throws, never logs and never stores anything.
export function readBatchError(err) {
  const msg =
    err?.response?.data?.message ||
    err?.response?.data ||
    "Something went wrong.";
  const text = typeof msg === "string" ? msg : "Something went wrong.";
  const lower = text.toLowerCase();
  return { text, isLimit: lower.includes("limit") || lower.includes("max") };
}
