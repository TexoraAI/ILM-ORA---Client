"use client";
import Link from "next/link";
import { useState } from "react";
import RoleGuard from "@/components/RoleGuard";
import OrgLogo from "@/components/OrgLogo";
import auth from "@/auth";
import authService from "@/services/authService";
import { getApiErrorMessage } from "@/services/apiClient";

const field = "block w-full rounded border border-gray-300 px-3 py-2";

function ChangePassword() {
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const save = async (e) => {
    e.preventDefault();
    if (next !== again) return setMessage("The passwords do not match.");
    setBusy(true);
    setMessage("");
    try {
      await authService.changePassword(next, again);
      setNext("");
      setAgain("");
      setMessage("Password changed.");
    } catch (err) {
      setMessage(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="mb-6 max-w-sm space-y-3 rounded border border-gray-200 p-4">
      <label className="block">New password
        <input type="password" required autoComplete="new-password" className={field} value={next} onChange={(e) => setNext(e.target.value)} />
      </label>
      <label className="block">Repeat new password
        <input type="password" required autoComplete="new-password" className={field} value={again} onChange={(e) => setAgain(e.target.value)} />
      </label>
      <button type="submit" disabled={busy} className="rounded bg-gray-900 px-4 py-2 text-white disabled:opacity-50">
        {busy ? "Saving…" : "Save password"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}

export default function GroupManagerLayout({ children }) {
  const [showPassword, setShowPassword] = useState(false);
  const logout = () => {
    auth.logout();
    window.location.replace("/login");
  };

  return (
    <RoleGuard allowedRoles={["GROUP_ADMIN"]} strict>
      <div className="min-h-screen bg-white text-gray-900">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <Link href="/group-manager" className="flex items-center gap-3 font-semibold">
            <OrgLogo fallback={<span className="font-serif text-lg font-bold"><span className="text-green-600">ILM</span> <span className="text-orange-500">ORA</span></span>} />
            <span>Group Manager</span>
          </Link>
          <div className="flex gap-4">
            <button type="button" aria-expanded={showPassword} onClick={() => setShowPassword((v) => !v)}>Change password</button>
            <button type="button" onClick={logout}>Logout</button>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6">
          {showPassword && <ChangePassword />}
          {children}
        </main>
      </div>
    </RoleGuard>
  );
}
