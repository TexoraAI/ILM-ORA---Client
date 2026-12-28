"use client";

import { internHomeFor } from "@/interns/roles";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import authService from "../../services/authService";
import { getRoleHomeRoute } from "@/utils/roleHomeRedirect";
import { getSpecialErrorMessage } from "@/utils/signupErrors";
import { consumeProductRoute } from "@/utils/productContext";
import { restoreIntentFromOAuthState } from "@/services/landingIntent";
export default function GithubCallback() {
  const router = useRouter();
  const ran = useRef(false);

    const redirectByRole = (role, roleCodes) => {
      const internHome = internHomeFor(role);
      if (internHome) return window.location.replace(internHome);
   const home = getRoleHomeRoute(role, roleCodes);
    router.replace(home === "/staff" ? home : consumeProductRoute(role, home));
  };

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    // Pending landing program (Start/Choose click) comes back in `state`.
    restoreIntentFromOAuthState(params.get("state"));

    if (!code) {
      alert("GitHub login failed — no code received.");
      router.replace("/");
      return;
    }

    (async () => {
      try {
        localStorage.removeItem("lms_token");
        localStorage.removeItem("lms_user");
        localStorage.removeItem("role");

        const check = await authService.checkGithubUser({ code });

        if (check.emailMissing) {
          alert(
            "Your GitHub account has no public email. Please use Google or email/password login, or make your GitHub email public and try again.",
          );
          router.replace("/");
          return;
        }

        if (check.isNewUser === false && check.token && check.role) {
          const role = check.role.toUpperCase();
                    localStorage.setItem("lms_token", check.token);
          localStorage.setItem("role", role);
          if (check.organizationId) {
            localStorage.setItem("organizationId", check.organizationId);
          } else {
            localStorage.removeItem("organizationId");
          }
          localStorage.setItem(
            "lms_user",
            JSON.stringify({
              name: check.name,
              email: check.email,
              role: ["TENANT_ADMIN", "ADMIN", "BUSINESS"].includes(role)
                ? "admin"
                : role.toLowerCase(),
              isGithubUser: true,
              // Workspace/Calendar users keep their real profile state;
              // all other roles behave exactly as before.
              profileCompleted: check.product ? !!check.profileCompleted : true,
              organizationId: check.organizationId || null,
            }),
          );
          redirectByRole(role, check.roleCodes);
          return;
        }

        // Brand new user — same Step 4 role-selection flow as Google
        sessionStorage.setItem("ilmora_github_code", code);
        localStorage.setItem(
          "lms_user",
          JSON.stringify({
            name: check.name || "",
            email: check.email || "",
            isGithubUser: true,
            isNewUser: true,
            profileCompleted: false,
          }),
        );
        router.replace("/onboarding");
      } catch (err) {
        const message =
          getSpecialErrorMessage(err) ||
          err?.response?.data?.message ||
          err?.message ||
          "GitHub login failed. Please try again.";
        alert(message);
        router.replace("/");
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Signing you in with GitHub…</p>
    </div>
  );
}
