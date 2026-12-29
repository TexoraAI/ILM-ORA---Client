"use client";

// Public /join page: join an organization with an invite link.
// The token is read once, removed from the address bar and kept only in React state. It is never logged.
import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "@/lib/routerCompat";
import { lookupInvite, signupWithInvite, redeemInviteLink } from "@/members/membersApi";
import { mapMemberError } from "@/members/messages";
import {
  getJoinedTarget,
  getMainSiteUrl,
  hasSession,
  isEligibleInvitee,
  isOnMainSite,
  storeLoginResponse,
} from "@/members/session";
import JoinedPanel from "./JoinedPanel";
import WrongAddressNotice from "@/members/WrongAddressNotice";
import styles from "./joinInvite.module.css";

const PENDING_KEY = "join_pending_token";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Reads token + mode once, then removes the token from the address bar.
function readBoot() {
  let token = "";
  let mode = "";
  try {
    const url = new URL(window.location.href);
    token = (url.searchParams.get("token") || "").trim();
    mode = (url.searchParams.get("mode") || "").trim();
    if (url.searchParams.has("token")) {
      url.searchParams.delete("token");
      const qs = url.searchParams.toString();
      window.history.replaceState(
        window.history.state,
        "",
        url.pathname + (qs ? "?" + qs : "") + url.hash,
      );
    }
  } catch (_) {
    /* ignore */
  }
  if (!token) {
    try {
      token = (sessionStorage.getItem(PENDING_KEY) || "").trim();
      sessionStorage.removeItem(PENDING_KEY);
    } catch (_) {
      /* ignore */
    }
  }
  return { token, mode };
}

function roleLabel(role) {
  const r = String(role || "").toUpperCase();
  if (r === "STUDENT") return "Employee";
  if (r === "TRAINER") return "Trainer";
  return "";
}

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// Same password rules and wording as the existing signup (SignupModal).
function validate(form) {
  const e = {};
  const name = form.name.trim();
  if (!name) e.name = "Name is required.";
  else if (name.length > 150) e.name = "Name must be 150 characters or fewer.";
  const email = form.email.trim();
  if (!email || !EMAIL_RE.test(email) || email.length > 255) {
    e.email = "Enter a valid email address.";
  }
  const pw = form.password;
  if (!pw) {
    e.password = "Password is required.";
  } else if (
    pw.length < 8 ||
    !/[A-Z]/.test(pw) ||
    !/[a-z]/.test(pw) ||
    !/[0-9]/.test(pw) ||
    !/[^A-Za-z0-9]/.test(pw)
  ) {
    e.password =
      "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.";
  }
  if (!form.confirm) e.confirm = "Please confirm your password.";
  else if (form.confirm !== pw) e.confirm = "Passwords do not match.";
  return e;
}

function buildMainSiteJoinUrl(token) {
  try {
    const u = new URL("/join", getMainSiteUrl());
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    u.searchParams.set("token", token);
    u.searchParams.set("mode", "existing");
    return u.toString();
  } catch (_) {
    return "";
  }
}

function Logo() {
  return (
    <div className={styles.logo} aria-label="ILM ORA">
      <span className={styles.logoIlm}>ILM</span>
      <span className={styles.logoOra}>ORA</span>
    </div>
  );
}

export default function JoinInvite() {
  const navigate = useNavigate();

  // boot: token/mode read once (ref survives React strict-mode double effects)
  const bootRef = useRef(null);
  const [boot, setBoot] = useState({ done: false, token: "", mode: "" });
  const [choice, setChoice] = useState(null); // null | "new" | "existing"
  const [attempt, setAttempt] = useState(0);
  const [lookup, setLookup] = useState({ status: "loading" }); // loading | ready | invalid | missing
  const [session, setSession] = useState({ checked: false, loggedIn: false, eligible: false, onMain: true });

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [existingError, setExistingError] = useState("");
  const [existingWrong, setExistingWrong] = useState(false);
  const [formWrong, setFormWrong] = useState(false);
  const [joined, setJoined] = useState(null);

  const refreshSession = useCallback(() => {
    setSession({
      checked: true,
      loggedIn: hasSession(),
      eligible: isEligibleInvitee(),
      onMain: isOnMainSite(),
    });
  }, []);

  useEffect(() => {
    if (!bootRef.current) bootRef.current = readBoot();
    const b = bootRef.current;
    setBoot({ done: true, token: b.token, mode: b.mode });
    setChoice(b.mode === "existing" ? "existing" : null);
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (!boot.done) return undefined;
    if (!boot.token) {
      setLookup({ status: "missing" });
      return undefined;
    }
    let cancelled = false;
    setLookup({ status: "loading" });
    lookupInvite(boot.token)
      .then((d) => {
        if (cancelled) return;
        const org = d && typeof d.organizationName === "string" ? d.organizationName.trim() : "";
        if (!org) {
          setLookup({ status: "invalid", message: mapMemberError(null).message, retry: true });
          return;
        }
        setLookup({ status: "ready", data: { organizationName: org, role: d.role, expiresAt: d.expiresAt } });
      })
      .catch((err) => {
        if (cancelled) return;
        const m = mapMemberError(err, "join");
        setLookup({
          status: "invalid",
          message: m.message,
          retry: m.kind === "network" || m.kind === "generic",
          wrong: m.kind === "wrong_address",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [boot.done, boot.token, attempt]);

  const finishJoin = (data, organizationName) => {
    const stored = storeLoginResponse(data);
    // If the answer had no token we could not sign the person in: send them to /login.
    const target = stored ? getJoinedTarget(data) : { mode: "tenant", url: "/login" };
    setJoined({ organizationName, target });
  };

  const setField = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((er) => (er[key] ? { ...er, [key]: undefined } : er));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (busyRef.current) return;
    setFormError("");
    setFormWrong(false);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const data = await signupWithInvite({
        token: boot.token,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      setForm((f) => ({ ...f, password: "", confirm: "" }));
      finishJoin(data, lookup.data.organizationName);
    } catch (err) {
      const m = mapMemberError(err, "join");
      if (m.kind === "email_exists") {
        setNotice(m.message);
        setExistingError("");
        setForm((f) => ({ ...f, password: "", confirm: "" }));
        setChoice("existing");
        refreshSession();
      } else {
        setFormError(m.message);
        setFormWrong(m.kind === "wrong_address");
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleRedeem = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setExistingError("");
    setExistingWrong(false);
    try {
      const data = await redeemInviteLink(boot.token);
      finishJoin(data, lookup.data.organizationName);
    } catch (err) {
      const m = mapMemberError(err, "join");
      setExistingError(m.message);
      setExistingWrong(m.kind === "wrong_address");
      refreshSession();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleGoMainSite = () => {
    const url = buildMainSiteJoinUrl(boot.token);
    if (!url) {
      setExistingError(mapMemberError(null).message);
      return;
    }
    window.location.assign(url);
  };

  const handleLogin = () => {
    try {
      sessionStorage.setItem(PENDING_KEY, boot.token);
    } catch (_) {
      /* ignore */
    }
    navigate("/login");
  };

  /* ───────── render ───────── */
  let body;

  if (joined) {
    body = <JoinedPanel organizationName={joined.organizationName} target={joined.target} />;
  } else if (!boot.done || lookup.status === "loading") {
    body = (
      <div role="status" aria-busy="true" aria-live="polite">
        <p className={styles.subtitle}>Checking your invitation…</p>
        <div className={styles.skel} style={{ width: "70%" }} />
        <div className={styles.skel} style={{ width: "50%" }} />
      </div>
    );
  } else if (lookup.status === "missing") {
    body = (
      <>
        <h1 className={styles.title}>Invitation not found</h1>
        <p className={styles.subtitle}>This invitation link is missing or incomplete.</p>
        <a className={styles.homeLink} href="/">Go to the home page</a>
      </>
    );
  } else if (lookup.status === "invalid") {
    body = (
      <>
        <h1 className={styles.title}>Invitation unavailable</h1>
        {lookup.wrong ? <WrongAddressNotice /> : <p className={styles.alert} role="alert">{lookup.message}</p>}
        {lookup.retry && (
          <button type="button" className={styles.secondaryBtn} onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        )}
        <div style={{ textAlign: "center" }}>
          <a className={styles.homeLink} href="/">Go to the home page</a>
        </div>
      </>
    );
  } else {
    const { organizationName, role, expiresAt } = lookup.data;
    const rl = roleLabel(role);
    const expiry = formatDate(expiresAt);
    const orgText = role ? `${rl ? " as " + rl : ""}` : "";

    body = (
      <>
        <h1 className={styles.title}>
          Join {organizationName}
          {orgText}
        </h1>
        {expiry && <p className={styles.subtitle}>This invitation is valid until {expiry}.</p>}

        <div className={styles.choiceRow}>
          <button
            type="button"
            className={`${styles.choiceBtn} ${choice === "new" ? styles.choiceBtnActive : ""}`}
            aria-pressed={choice === "new"}
            disabled={busy}
            onClick={() => {
              setChoice("new");
              setNotice("");
            }}
          >
            Create a new account
          </button>
          <button
            type="button"
            className={`${styles.choiceBtn} ${choice === "existing" ? styles.choiceBtnActive : ""}`}
            aria-pressed={choice === "existing"}
            disabled={busy}
            onClick={() => {
              setChoice("existing");
              refreshSession();
            }}
          >
            I already have an account
          </button>
        </div>

        {choice === "new" && (
          <form className={styles.form} onSubmit={handleSignup} noValidate aria-busy={busy}>
            {formError && formWrong && <WrongAddressNotice />}
            {formError && !formWrong && (
              <p className={styles.alert} role="alert">{formError}</p>
            )}
            <div className={styles.field}>
              <label className={styles.label} htmlFor="join-name">Full name</label>
              <input
                id="join-name"
                className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
                type="text"
                autoComplete="name"
                maxLength={150}
                value={form.name}
                onChange={setField("name")}
                disabled={busy}
                aria-invalid={!!errors.name}
              />
              {errors.name && <p className={styles.fieldError}>{errors.name}</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="join-email">Email</label>
              <input
                id="join-email"
                className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
                type="email"
                autoComplete="email"
                maxLength={255}
                value={form.email}
                onChange={setField("email")}
                disabled={busy}
                aria-invalid={!!errors.email}
              />
              {errors.email && <p className={styles.fieldError}>{errors.email}</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="join-password">Password</label>
              <div className={styles.pwWrap}>
                <input
                  id="join-password"
                  className={`${styles.input} ${errors.password ? styles.inputError : ""}`}
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={setField("password")}
                  disabled={busy}
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className={styles.fieldError}>{errors.password}</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="join-confirm">Confirm password</label>
              <input
                id="join-confirm"
                className={`${styles.input} ${errors.confirm ? styles.inputError : ""}`}
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                value={form.confirm}
                onChange={setField("confirm")}
                disabled={busy}
                aria-invalid={!!errors.confirm}
              />
              {errors.confirm && <p className={styles.fieldError}>{errors.confirm}</p>}
            </div>
            <button type="submit" className={styles.primaryBtn} disabled={busy}>
              {busy ? (
                <>
                  <span className={styles.spinner} />
                  Creating your account…
                </>
              ) : (
                "Create account and join"
              )}
            </button>
          </form>
        )}

        {choice === "existing" && (
          <div>
            {notice && <p className={styles.notice} role="status">{notice}</p>}
            {existingError && existingWrong && <WrongAddressNotice />}
            {existingError && !existingWrong && <p className={styles.alert} role="alert">{existingError}</p>}

            {!session.checked && <div className={styles.skel} style={{ width: "60%" }} />}

            {session.checked && !session.onMain && (
              <>
                <p className={styles.subtitle}>
                  An existing account has to join on the main ILM ORA site. We will take you there to continue.
                </p>
                <button type="button" className={styles.primaryBtn} onClick={handleGoMainSite}>
                  Continue on the main site
                </button>
              </>
            )}

            {session.checked && session.onMain && session.eligible && (
              <>
                <p className={styles.subtitle}>
                  You are signed in. Join {organizationName}
                  {rl ? ` as ${rl}` : ""} with your current account?
                </p>
                <button type="button" className={styles.primaryBtn} onClick={handleRedeem} disabled={busy}>
                  {busy ? (
                    <>
                      <span className={styles.spinner} />
                      Joining…
                    </>
                  ) : (
                    `Join ${organizationName}`
                  )}
                </button>
              </>
            )}

            {session.checked && session.onMain && !session.loggedIn && (
              <>
                <p className={styles.subtitle}>Log in with your existing account, then you will come back here to finish joining.</p>
                <button type="button" className={styles.primaryBtn} onClick={handleLogin}>
                  Log in to continue
                </button>
              </>
            )}

            {session.checked && session.onMain && session.loggedIn && !session.eligible && (
              <p className={styles.alert} role="alert">This account cannot join this organization.</p>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <Logo />
        {body}
      </div>
    </main>
  );
}
