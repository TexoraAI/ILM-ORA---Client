// Maps an axios error from the members API to a short, safe message.
// Never puts a response body, token, email or CSV cell into the message.

export const GENERIC_MESSAGE = "Something went wrong, please try again";
export const EMAIL_EXISTS_MESSAGE =
  "An account with this email already exists. Log in to accept the invitation.";
export const WRONG_ADDRESS_MESSAGE = "Sign in is not available here";

// Server texts that are shown exactly as they are.
const SERVER_TEXTS = new Set([
  "Already a member of this organization",
  "An invitation is already pending",
  "This email cannot be added.",
  "No seats are available.",
  "This invitation was not found",
  "This invitation is no longer valid",
  EMAIL_EXISTS_MESSAGE,
  "No seats are available. Please contact your administrator.",
  WRONG_ADDRESS_MESSAGE,
  "Another import is running",
  "Not available",
]);

// Returns { message, kind }.
// kind: "network" | "unauthorized" | "wrong_address" | "email_exists" | "server" | "generic"
export function mapMemberError(error, context) {
  const res = error && error.response;

  // No response at all (network error; also 411/413/429 from the gateway,
  // which carry no CORS headers).
  if (!res) return { message: GENERIC_MESSAGE, kind: "network" };

  const status = res.status;

  if (status === 401) {
    // apiClient already clears the token.
    return { message: "Please sign in again", kind: "unauthorized" };
  }

  const data = res.data;
  const raw =
    data && typeof data === "object" && typeof data.message === "string"
      ? data.message.trim()
      : "";

  if (raw && SERVER_TEXTS.has(raw)) {
    if (status === 403 && raw === WRONG_ADDRESS_MESSAGE) {
      return { message: raw, kind: "wrong_address" };
    }
    if (raw === EMAIL_EXISTS_MESSAGE) {
      return { message: raw, kind: "email_exists" };
    }
    return { message: raw, kind: "server" };
  }

  if (context === "csv") {
    if (status === 413) {
      return { message: "The file is too large (limit 512 KB)", kind: "generic" };
    }
    if (status === 415) {
      return { message: "Please upload a CSV file", kind: "generic" };
    }
  }

  return { message: GENERIC_MESSAGE, kind: "generic" };
}
