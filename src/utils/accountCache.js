// Browser-cached name and trainer branding belong to one account.
// Call before reading them: if the signed-in account changed (whichever
// login path was used), the previous account's values are removed.
const OWNER_KEY = "ilmora_cache_owner";
const ACCOUNT_KEYS = [
  "userName",
  "ilmora_full_name:trainer",
  "ilmora_brand_logo:trainer",
  "ilmora_brand_logo:admin",
  "ilmora_brand_logo:student",
  "ilmora_portal_name:trainer",
];

export function syncAccountCache() {
  if (typeof window === "undefined") return;
  try {
    const user = JSON.parse(localStorage.getItem("lms_user") || "{}");
    const owner = (user.email || localStorage.getItem("lms_token") || "").toLowerCase();
    if (!owner || localStorage.getItem(OWNER_KEY) === owner) return;
    ACCOUNT_KEYS.forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(OWNER_KEY, owner);
  } catch {}
}
