// Teaching-request API calls (read only, trainer reviewer). apiClient adds the "/api" base and the token.
// Both endpoints answer 404 while product routing is switched off (and the detail also when the lead is not a teaching lead).
import apiClient from "@/services/apiClient";

const PATH = "/auth/sales/teaching-leads";

// GET /auth/sales/teaching-leads?page=&size= -> { content, page, size, totalElements, totalPages } (lead list rows)
export async function listTeachingLeads({ page = 0, size = 20 } = {}) {
  const res = await apiClient.get(PATH, { params: { page, size } });
  return res.data;
}

// GET /auth/sales/teaching-leads/{id} -> the lead detail (fields, contacts, activities)
export async function getTeachingLead(id) {
  const res = await apiClient.get(`${PATH}/${encodeURIComponent(String(id))}`);
  return res.data;
}
