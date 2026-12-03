"use client";

import apiClient from "./apiClient";

// Student waitlist for landing courses ("Request access").
// apiClient baseURL already includes /api.
// Join: 200 {"joined":true,"status":"REQUESTED|GRANTED|DECLINED"}. Join is idempotent; a DECLINED request
// becomes REQUESTED again, a GRANTED one stays GRANTED.
export const joinWaitlist = (landingCourseId) =>
  apiClient.post(`/course/v1/waitlist/${landingCourseId}`);

// Cancel: 200 {"joined":false}. Idempotent. A GRANTED request is kept by the server.
export const leaveWaitlist = (landingCourseId) =>
  apiClient.delete(`/course/v1/waitlist/${landingCourseId}`);

// -> [ { landingCourseId, createdAt, status, decidedAt?, decisionNote? } ]
export const getMyWaitlist = () => apiClient.get("/course/v1/waitlist/mine");

const waitlistService = { joinWaitlist, leaveWaitlist, getMyWaitlist };
export default waitlistService;
