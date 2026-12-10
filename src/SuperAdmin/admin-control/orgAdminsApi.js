// API calls for the super admin "Admins" section of an organization.
// Same API family as src/members/admins/adminsApi.js (GET /auth/org-members/admins),
// but with ?organizationId=<uuid> (super admin may read any organization, closed ones too).
import apiClient from "@/services/apiClient";
import authService from "@/services/authService";

const BASE = "/auth/org-members/admins";

// -> array of { id, name, email, primary, blocked }  (field names as read in AdminsPage.jsx;
//    for this super admin call the shape is NOT VERIFIED)
export const listOrgAdmins = (organizationId) =>
  apiClient
    .get(BASE, { params: { organizationId } })
    .then((r) => r.data);

// Block / unblock: existing authService call (PATCH /auth/users/{id}/block?blocked=true|false)
export const setOrgAdminBlocked = (userId, blocked) =>
  authService.toggleUserBlock(userId, blocked);

// Delete: existing authService call (DELETE /auth/users/{id})
export const deleteOrgAdmin = (userId) => authService.deleteUser(userId);

// Set Primary (super admin only): PUT /auth/org-members/admins/primary {organizationId, userId}
export const setOrgPrimaryAdmin = (organizationId, userId) =>
  apiClient
    .put(`${BASE}/primary`, { organizationId, userId })
    .then((r) => r.data);
