"use client";
// The existing super admin staff screen needs the Super Admin ThemeProvider, which is not mounted under /staff.
// This wrapper supplies it from the browser's light/dark setting. In sample mode the screen shows the sample table.
import { useEffect, useState } from "react";
import { ThemeProvider } from "@/SuperAdmin/context/ThemeContext";
import StaffUsersPage from "@/SuperAdmin/staffadmin/StaffUsersPage";

export default function StaffScreen() {
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => setTheme(mq.matches ? "dark" : "light");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return (
    <ThemeProvider theme={theme} toggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}>
      <StaffUsersPage />
    </ThemeProvider>
  );
}
