// CRM settings API calls. apiClient adds the "/api" base and the token. All values are strings.
import apiClient from "@/services/apiClient";

const PATH = "/auth/sales/settings";

// GET /auth/sales/settings -> { key: "value", ... } (staff and super admin)
export async function getCrmSettings() {
  const res = await apiClient.get(PATH);
  return res.data && typeof res.data === "object" ? res.data : {};
}

// PUT /auth/sales/settings { changedKey: "value" } (super admin) -> the full map. Send only changed keys.
// A refused change answers 400 { message }, for example when routing is switched on while staff have no product.
export async function updateCrmSettings(changes) {
  const res = await apiClient.put(PATH, changes);
  return res.data && typeof res.data === "object" ? res.data : {};
}
