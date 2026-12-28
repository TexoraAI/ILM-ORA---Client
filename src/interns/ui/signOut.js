"use client";
import auth from "@/auth";

// The app's existing logout, then the login page.
export function signOut() {
  auth.logout();
  window.location.replace("/login");
}
