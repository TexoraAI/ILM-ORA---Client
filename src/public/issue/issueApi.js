// Public "Raise issue" call, no token. POST /api/auth/public/issues { email, product, text, captchaToken, fax }
import apiClient from "@/services/apiClient";

export const submitIssue = (body) => apiClient.post("/auth/public/issues", body, { noAuth: true }).then((r) => r.data);
