"use client";

import axios from "axios";

const API_GATEWAY =
  process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

// ✅ Add this helper — used by all resume endpoints
function authHeader() {
  return {
    Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
  };
}

const userService = {
  // =========================
  // Admin: list users
  // =========================
  getUsers(page = 0, size = 20) {
    return axios.get(`${API_GATEWAY}/users`, {
      params: { page, size },
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  // =========================
  // Get user by ID
  // =========================
  getUserById(id) {
    return axios.get(`${API_GATEWAY}/users/${id}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  // =========================
  // Update user
  // =========================
  updateUser(id, data) {
    return axios.put(`${API_GATEWAY}/users/${id}`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  // =========================
  // ✅ ADMIN CREATE USER (ONLY THIS IS USED)
  // =========================
  createUser(data) {
    return axios.post(`${API_GATEWAY}/users`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  // =========================
  // 🔓 PUBLIC AUTH REGISTER (SIGNUP ONLY – NOT USED BY ADMIN)
  // =========================
  // createAuthUser(data) {
  //   return axios.post(`${API_GATEWAY}/auth/register`, {
  //     email: data.email,
  //     password: data.password,
  //     name: data.displayName,
  //     role: data.roles?.replace("ROLE_", "") || "STUDENT",
  //   });
  // },
  createAuthUser(data) {
    return axios.post(
      `${API_GATEWAY}/auth/register`,
      {
        email: data.email,
        password: data.password,
        name: data.displayName,
        role: data.roles?.replace("ROLE_", "") || "STUDENT",
        organizationId: data.organizationId, // ← add this
      },
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
        },
      },
    );
  },
  // =========================
  // Delete user
  // =========================
  deleteUser(id) {
    return axios.delete(`${API_GATEWAY}/users/${id}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  getMyProfile() {
    return axios.get(`${API_GATEWAY}/users/me`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  updateMyProfile(data) {
    return axios.put(`${API_GATEWAY}/users/me`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  // GET ALL USERS OF AN ORG (SuperAdmin: by-org, TENANT_ADMIN: my-org)
  // =========================
  // getUsersByOrg(orgId) {
  //   return axios
  //     .get(`${API_GATEWAY}/users/by-org/${orgId}`, {
  //       headers: {
  //         Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
  //       },
  //     })
  //     .then((res) => res.data);
  // },
  getUsersByOrg(orgId, page = 0, size = 100) {
    return (
      axios
        .get(`${API_GATEWAY}/users/by-org/${orgId}`, {
          params: { page, size },
          headers: {
            Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
          },
        })
        // FIX: extract content array from Page object so all callers get plain array
        .then((res) => res.data?.content ?? res.data ?? [])
    );
  },

  // One page of /users/by-org/{orgId}, returned RAW (the Page object with its
  // paging fields) so callers can read totalPages / totalElements / last.
  getUsersByOrgPage(orgId, page = 0, size = 100) {
    return axios
      .get(`${API_GATEWAY}/users/by-org/${orgId}`, {
        params: { page, size },
        headers: {
          Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
        },
      })
      .then((res) => res.data);
  },

  // Loads EVERY page of /users/by-org/{orgId} and returns one plain array.
  // Stops on the answer's own paging fields: `last === true`, or page >= totalPages - 1.
  // If the answer has no paging fields, stops when a page comes back shorter than `size`.
  async getAllUsersByOrg(orgId, size = 100) {
    const MAX_PAGES = 500; // safety cap against a loop
    const all = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const data = await userService.getUsersByOrgPage(orgId, page, size);
      // Old/plain-array answer: nothing to page through.
      if (Array.isArray(data)) return data;
      const content = Array.isArray(data?.content) ? data.content : [];
      all.push(...content);
      const totalPages = Number.isFinite(data?.totalPages) ? data.totalPages : null;
      if (data?.last === true) break;
      if (totalPages !== null && page >= totalPages - 1) break;
      if (data?.last === undefined && totalPages === null && content.length < size)
        break;
      if (content.length === 0) break;
    }
    return all;
  },

  getMyOrgUsers() {
    return axios
      .get(`${API_GATEWAY}/users/my-org`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
        },
      })
      .then((res) => res.data);
  },

  // =============================================================
  // =============================================================
  //  RESUME BUILDER ENDPOINTS  →  /api/v1/resume/{userId}
  // =============================================================

  // ✅ GET ALL RESUMES
  getMyResumes(userId) {
    return axios.get(`${API_GATEWAY}/v1/resume/${userId}`, {
      headers: authHeader(),
    });
  },

  // ✅ GET SINGLE RESUME
  getResumeById(userId, resumeId) {
    return axios.get(`${API_GATEWAY}/v1/resume/${userId}/${resumeId}`, {
      headers: authHeader(),
    });
  },

  // ✅ CREATE RESUME
  createResume(userId, resumeData) {
    return axios.post(`${API_GATEWAY}/v1/resume/${userId}`, resumeData, {
      headers: authHeader(),
    });
  },

  // ✅ UPDATE RESUME
  updateResume(userId, resumeId, resumeData) {
    return axios.put(
      `${API_GATEWAY}/v1/resume/${userId}/${resumeId}`,
      resumeData,
      {
        headers: authHeader(),
      },
    );
  },

  // ✅ DELETE RESUME
  deleteResume(userId, resumeId) {
    return axios.delete(`${API_GATEWAY}/v1/resume/${userId}/${resumeId}`, {
      headers: authHeader(),
    });
  },

  // ✅ DUPLICATE RESUME
  duplicateResume(userId, resumeId) {
    return axios.post(
      `${API_GATEWAY}/v1/resume/${userId}/${resumeId}/duplicate`,
      {},
      { headers: authHeader() },
    );
  },

  // ─── Resume AI ─────────────────────────────────────────────────────────────

  // aiGenerateResume(userId, jobTitle, yearsOfExperience, skills) {
  //   return axios.post(
  //     `${API_GATEWAY}/v1/resume/${userId}/ai/generate`,
  //     { jobTitle, yearsOfExperience, skills },
  //     { headers: authHeader() },
  //   );
  // },
  aiGenerateResume(
    userId,
    name,
    email,
    linkedinUrl,
    jobTitle,
    yearsOfExperience,
    skills,
    templateName = "classic",
  ) {
    return axios.post(
      `${API_GATEWAY}/v1/resume/${userId}/ai/generate`,
      {
        name,
        email,
        linkedinUrl,
        jobTitle,
        yearsOfExperience,
        skills,
        templateName,
      },
      { headers: authHeader() },
    );
  },

  aiParsePdf(userId, base64Pdf, fileName) {
    return axios.post(
      `${API_GATEWAY}/v1/resume/${userId}/ai/parse-pdf`,
      { base64Pdf, fileName },
      { headers: authHeader() },
    );
  },

  aiGetAtsTips(userId, resume) {
    return axios.post(
      `${API_GATEWAY}/v1/resume/${userId}/ai/ats-tips`,
      {
        jobTitle: resume.jobTitle,
        profileSummary: resume.profileSummary,
        skillNames: resume.skills.map((s) => s.skillName).join(", "),
        workExperienceCount: resume.workExperiences.length,
        educationCount: resume.educations.length,
        projectCount: resume.projects.length,
        certificationCount: resume.certifications.length,
        hasLinkedin: !!resume.linkedinUrl,
        hasGithub: !!resume.githubUrl,
      },
      { headers: authHeader() },
    );
  },

  linkedInScrape(
    userId,
    linkedInUrl,
    jobTitle = "",
    extraSkills = "",
    templateName = "classic",
    base64Pdf = "",
    fileName = "",
  ) {
    return axios.post(
      `${API_GATEWAY}/v1/resume/${userId}/linkedin/scrape`,
      { linkedInUrl, jobTitle, extraSkills, templateName, base64Pdf, fileName },
      { headers: authHeader() },
    );
  },
  aiWriteSection(userId, section, input) {
    return axios.post(
      `${API_GATEWAY}/v1/resume/${userId}/ai/write`,
      { section, input },
      { headers: authHeader() },
    );
  },

  /**
   * Quick URL validation check.
   * GET /api/v1/resume/{userId}/linkedin/validate?url=...
   */
  linkedInValidate(userId, url) {
    return axios.get(`${API_GATEWAY}/v1/resume/${userId}/linkedin/validate`, {
      params: { url },
      headers: authHeader(),
    });
  },

  // ── PLAN / QUOTA — Resume Builder ──
  getAiUsage(userId) {
    return axios.get(`${API_GATEWAY}/v1/resume/${userId}/ai/usage`, {
      headers: authHeader(),
    });
  },

  // ⚠️ Backend endpoint not confirmed to exist yet — see chat notes.
  getResumeTemplates(userId) {
    return axios.get(`${API_GATEWAY}/v1/resume/${userId}/templates`, {
      headers: authHeader(),
    });
  },
  // =========================
  // ✅ GET STUDENT PROFILE DETAILS
  // =========================
  getStudentProfile() {
    return axios.get(`${API_GATEWAY}/users/me/profile`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  // =========================
  // ✅ UPDATE STUDENT PROFILE DETAILS
  // =========================
  updateStudentProfile(data) {
    return axios.put(`${API_GATEWAY}/users/me/profile`, data, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
      },
    });
  },

  getStudentProfileByEmail(email) {
    return axios.get(`${API_GATEWAY}/users/profile/by-email/${email}`, {
      headers: authHeader(),
    });
  },

  updateStudentProfileByEmail(email, data) {
    return axios.put(`${API_GATEWAY}/users/profile/by-email/${email}`, data, {
      headers: authHeader(),
    });
  },
  // TRAINER PROFILE
  getTrainerProfile() {
    return axios.get(`${API_GATEWAY}/users/me/trainer-profile`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("lms_token")}` },
    });
  },
  // updateTrainerProfile(data) {
  //   return axios.put(`${API_GATEWAY}/users/me/trainer-profile`, data, {
  //     headers: { Authorization: `Bearer ${localStorage.getItem("lms_token")}` },
  //   });
  // },

  // TRAINER PROFILE
  getTrainerProfile() {
    return axios.get(`${API_GATEWAY}/users/me/trainer-profile`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("lms_token")}` },
    });
  },

  updateTrainerProfile(data) {
    return axios.put(`${API_GATEWAY}/users/me/trainer-profile`, data, {
      headers: { Authorization: `Bearer ${localStorage.getItem("lms_token")}` },
    });
  },

  // =====================================================
  // WORKSPACE PROFILE APIs
  // =====================================================

  getWorkspaceProfile() {
    return axios.get(`${API_GATEWAY}/users/me/workspace-profile`, {
      headers: authHeader(),
    });
  },

  updateWorkspaceProfile(data) {
    return axios.put(
      `${API_GATEWAY}/users/me/workspace-profile`,
      data,
      {
        headers: authHeader(),
      }
    );
  },

  // =====================================================
  // CALENDAR PROFILE APIs
  // =====================================================

  getCalendarProfile() {
    return axios.get(`${API_GATEWAY}/users/me/calendar-profile`, {
      headers: authHeader(),
    });
  },

  updateCalendarProfile(data) {
    return axios.put(
      `${API_GATEWAY}/users/me/calendar-profile`,
      data,
      {
        headers: authHeader(),
      }
    );
  },

  // // ADMIN PROFILE
  // getAdminProfile() {
  //   return axios.get(`${API_GATEWAY}/users/me/admin-profile`, {
  //     headers: { Authorization: `Bearer ${localStorage.getItem("lms_token")}` },
  //   });
  // },
  // updateAdminProfile(data) {
  //   return axios.put(`${API_GATEWAY}/users/me/admin-profile`, data, {
  //     headers: { Authorization: `Bearer ${localStorage.getItem("lms_token")}` },
  //   });
  // },

  getTrainerProfileByEmail(email) {
    return axios.get(`${API_GATEWAY}/users/trainer-profile/by-email/${email}`, {
      headers: authHeader(),
    });
  },
  updateTrainerProfileByEmail(email, data) {
    return axios.put(
      `${API_GATEWAY}/users/trainer-profile/by-email/${email}`,
      data,
      {
        headers: authHeader(),
      },
    );
  },
    // WORKSPACE PROFILE APIs
  getWorkspaceProfile() {
    return axios.get(`${API_GATEWAY}/users/me/workspace-profile`, {
      headers: authHeader(),
    });
  },

  updateWorkspaceProfile(data) {
    return axios.put(
      `${API_GATEWAY}/users/me/workspace-profile`,
      data,
      { headers: authHeader() },
    );
  },

  // CALENDAR PROFILE APIs
  getCalendarProfile() {
    return axios.get(`${API_GATEWAY}/users/me/calendar-profile`, {
      headers: authHeader(),
    });
  },

  updateCalendarProfile(data) {
    return axios.put(
      `${API_GATEWAY}/users/me/calendar-profile`,
      data,
      { headers: authHeader() },
    );
  },

  // Existing Admin profile methods remain commented.
  // getAdminProfileByEmail(email) {
  //   return axios.get(`${API_GATEWAY}/users/admin-profile/by-email/${email}`, {
  //     headers: authHeader(),
  //   });
  // },
};

export default userService;
