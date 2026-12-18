// Step 10b read-only lists under /auth/sales. Every one is a GET and answers
// { content, page, size, totalElements, totalPages }. Amounts are in paise. 403 means the role may not read it.
import apiClient from "@/services/apiClient";

const BASE = "/auth/sales";
export const getInsight = (path, page = 0, size = 20) =>
  apiClient.get(`${BASE}${path}`, { params: { page, size } }).then((r) => r.data);

export const PATHS = {
  wonDeals: "/finance/won-deals",
  mismatches: "/finance/mismatches",
  discounts: "/finance/discounts",
  executives: "/reports/executives",
  products: "/reports/products",
  team: "/team",
  health: "/health-checks",
};
