/**
 * Turns an axios/network error into a short, user-friendly message.
 * Used by Featured Programs save + image upload so raw text such as
 * "Request failed with status code 401" never reaches the admin.
 */
export function friendlyError(err, fallback = "Something went wrong. Please try again.") {
  const status = err?.response?.status;
  const data = err?.response?.data;

  if (status === 401)
    return "Your session has expired. Please log in again and retry.";
  if (status === 403)
    return "You don't have permission to do this action.";
  if (status === 413)
    return "The file is too large. Please choose a smaller file.";
  if (status === 409 && data?.message) return data.message;

  if (status === 400 || status === 422) {
    const fieldErrors = data?.errors;
    if (fieldErrors && typeof fieldErrors === "object") {
      const lines = Object.entries(fieldErrors)
        .slice(0, 5)
        .map(([field, msg]) => `${field}: ${msg}`);
      if (lines.length) return `Please fix the following:\n${lines.join("\n")}`;
    }
    if (data?.message) return data.message;
    return "Some values are invalid. Please check the form and try again.";
  }

  if (status >= 500)
    return data?.message && !/status code/i.test(data.message)
      ? data.message
      : "Server error. Please try again in a moment.";

  if (err?.code === "ERR_NETWORK" || (!err?.response && err?.request))
    return "Network error. Please check your connection and try again.";

  const m = err?.message;
  if (m && !/status code/i.test(m)) return m;
  return fallback;
}

export const isAuthError = (err) => err?.response?.status === 401;
