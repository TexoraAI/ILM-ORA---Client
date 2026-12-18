"use client";

import axios from "axios";
import { blockForGroupAdmin } from "@/utils/groupAdmin";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/pricing",
];

const apiClient = axios.create({ baseURL: API_BASE_URL });
apiClient.interceptors.request.use(blockForGroupAdmin);

// REQUEST: attach Bearer token, unless the call opts out with config.noAuth
// (same convention as authService.js).
apiClient.interceptors.request.use(
  (config) => {
    if (config.noAuth) {
      if (config.headers) delete config.headers.Authorization;
      return config;
    }
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("lms_token");
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// RESPONSE: on 401 drop the token and go to /login (never to "/").
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMsg = String(error?.response?.data?.message || "");
    const isInfraError = /redis/i.test(serverMsg);
    if (error?.response?.status === 401 && typeof window !== "undefined" && !isInfraError && process.env.NEXT_PUBLIC_STAFF_MOCK !== "true") {
      localStorage.removeItem("lms_token");
      if (!PUBLIC_PATHS.includes(window.location.pathname)) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

const GENERIC_MESSAGE = "Something went wrong, please try again";
const MAX_SERVER_MESSAGE = 160;

export function getApiErrorMessage(error) {
  const res = error?.response;
  // Network error / no response (this also covers 411/413 from the gateway,
  // which carry no CORS headers, so the browser only sees a network error).
  if (!res) return GENERIC_MESSAGE;

  const status = res.status;
  if (status === 411 || status === 413) return GENERIC_MESSAGE;

  const serverMessage = res.data?.message;
  if (
    typeof serverMessage === "string" &&
    serverMessage.trim() &&
    serverMessage.length <= MAX_SERVER_MESSAGE
  ) {
    return serverMessage.trim();
  }

  switch (status) {
    case 401:
      return "Please sign in again";
    case 403:
      return "You do not have access to this";
    case 404:
      return "Not found";
    case 429:
      return "Too many requests, please wait a moment and try again";
    default:
      return GENERIC_MESSAGE;
  }
}

export default apiClient;
