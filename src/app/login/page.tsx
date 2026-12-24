"use client";

import { useEffect, useRef, useState } from "react";
import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Fingerprint, Loader2, LockKeyhole, LockKeyholeOpen, Mail, Smartphone } from "lucide-react";
import { LoginBadge, LoginShell, loginButton, loginEyebrow, loginField, loginInput, loginLabel, loginLink } from "@/components/LoginShell";
import { Turnstile } from "@/components/Turnstile";
import { useClientValue } from "@/components/ui";
import { forgetDeviceCopy } from "@/lib/store";
import { rememberLogin, rememberedLogin } from "@/lib/rememberLogin";
import { ADMIN_IDLE_MINUTES } from "@/lib/site";

type Status = "idle" | "checking" | "error" | "success";

/** Only a path on this site: "/\\evil.com" or "/\tevil.com" would leave it. */
function safeNext(next: string | null) {
  if (!next) return "/";
  try {
    const u = new URL(next, window.location.origin);
    return u.origin === window.location.origin ? u.pathname + u.search + u.hash : "/";
  } catch {
    return "/";
  }
}

const goNext = () => safeNext(new URLSearchParams(window.location.search).get("next"));

const field = loginField;
const inputCls = loginInput;
const linkBtn = loginLink;
/** A button in a top corner of the card. */
const corner = "absolute top-5 inline-flex h-11 items-center gap-1.5 rounded-2xl px-3.5 text-[14px] font-extrabold transition active:scale-[0.97] disabled:opacity-50";

interface Answer {
  ok?: boolean;
  error?: string;
  message?: string;
  next?: "code" | "new-password";
  ticket?: string;
  appWorks?: boolean;
  recoveryLeft?: number;
  app?: boolean;
  email?: boolean;
  emailTo?: string;
  emailSent?: boolean;
  sent?: boolean;
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [remember, setRemember] = useState(false); // "Remember me": this device fills in the email next time
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [siteKey, setSiteKey] = useState(""); // Cloudflare's human check, when it is set up
  const [human, setHuman] = useState("");
  const [resetHuman, setResetHuman] = useState(0);
  // two-step login: after a right password, the code from the app (or a recovery code)
  const [ticket, setTicket] = useState("");
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [methods, setMethods] = useState({ app: false, email: false, emailTo: "" }); // which second steps are on
  const [viaEmail, setViaEmail] = useState(false); // typing the code that was emailed
  // the first login with the old PIN: a real password is chosen before getting in
  const [setpw, setSetpw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const codeInput = useRef<HTMLInputElement>(null);
  // "Forgot password?": a reset link sent to the owner's email
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState("");
  const passkeys = useClientValue(() => browserSupportsWebAuthn(), false); // this browser can use passkeys
  // the panel logged itself out after ADMIN_IDLE_MINUTES without use
  const idle = useClientValue(() => new URLSearchParams(window.location.search).get("idle") === "1", false);

  useEffect(() => {
    const saved = rememberedLogin("admin");
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load from localStorage after hydration
    setEmail(saved);
    setRemember(true);
    input.current?.focus(); // the email is there: straight to the password
  }, []);

  useEffect(() => {
    // already logged in on this device (a link from another site arrives without the login cookie): carry on
    fetch("/api/login", { cache: "no-store" })
      .then((r) => r.json())
      .then((b: { authed?: boolean; turnstile?: string | null }) => {
        if (b.authed) return window.location.replace(goNext());
        forgetDeviceCopy(); // logged out: no shop data stays in this browser
        if (b.turnstile) setSiteKey(b.turnstile);
      })
      .catch(() => null);
  }, []);

  const busy = status === "checking" || status === "success";

  const finish = () => {
    setStatus("success");
    navigator.vibrate?.(30);
    setTimeout(() => window.location.replace(goNext()), 650);
  };

  const fail = (message: string) => {
    setStatus("error");
    setError(message);
    navigator.vibrate?.([60, 40, 60]);
    setTimeout(() => setStatus((s) => (s === "error" ? "idle" : s)), 550);
  };

  const post = async (body: Record<string, unknown>) => {
    setStatus("checking");
    setError("");
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const b = res ? ((await res.json().catch(() => ({}))) as Answer) : null;
    return { res, b };
  };

  const backToPassword = (message = "") => {
    setTicket("");
    setCode("");
    setRecovery(false);
    setViaEmail(false);
    setSetpw("");
    setNewPw("");
    setNewPw2("");
    setPassword("");
    if (siteKey) setResetHuman((n) => n + 1);
    if (message) fail(message);
    else setStatus("idle");
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !email.trim() || !password) return;
    if (siteKey && !human) return fail("Please tick “Verify you are human” first.");
    const { res, b } = await post({ email: email.trim(), password, turnstile: human });
    if (siteKey) setResetHuman((n) => n + 1); // each pass works once
    if (res?.ok && (b?.ok || b?.ticket)) rememberLogin("admin", email, remember); // the password was right
    if (res?.ok && b?.ok) return finish();
    if (res?.ok && b?.next === "new-password" && b.ticket) {
      setSetpw(b.ticket);
      setStatus("idle");
      return;
    }
    if (res?.ok && toCodeStep(b)) return;
    setPassword("");
    input.current?.focus();
    fail(b?.message ?? (res ? "Wrong email or password. Try again." : "Can't connect. Check your internet."));
  };

  /** Moves on to the two-step code, when that's what the server asked for. */
  const toCodeStep = (b: Answer | null) => {
    if (b?.next !== "code" || !b.ticket) return false;
    setSetpw("");
    setTicket(b.ticket);
    setMethods({ app: !!b.app, email: !!b.email, emailTo: b.emailTo ?? "" });
    setViaEmail(!!b.emailSent);
    setRecovery(!b.app && !b.emailSent);
    setStatus("idle");
    setTimeout(() => codeInput.current?.focus(), 50);
    return true;
  };

  const submitNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (newPw.length < 12) return fail("Use at least 12 characters.");
    if (newPw !== newPw2) return fail("The two passwords don't match.");
    const { res, b } = await post({ ticket: setpw, newPassword: newPw });
    if (res?.ok && b?.ok) return finish();
    if (res?.ok && toCodeStep(b)) return;
    if (b?.error === "expired") return backToPassword(b.message ?? "Please log in again.");
    fail(b?.message ?? (res ? "Something went wrong. Try again." : "Can't connect. Check your internet."));
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !code.trim()) return;
    const { res, b } = await post({ ticket, code });
    if (res?.ok && b?.ok) return finish();
    if (b?.error === "expired") return backToPassword(b.message ?? "Please log in again.");
    setCode("");
    codeInput.current?.focus();
    fail(b?.message ?? (res ? "That code isn't right." : "Can't connect. Check your internet."));
  };

  const showForgot = (on: boolean) => {
    setForgot(on);
    setSent("");
    setError("");
    setHuman(""); // the other form has its own human check
    setStatus("idle");
  };

  const sendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (siteKey && !human) return fail("Please tick “Verify you are human” first.");
    setStatus("checking");
    setError("");
    const res = await fetch("/api/login/forgot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turnstile: human }) }).catch(() => null);
    const b = res ? ((await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; message?: string; to?: string }) : null;
    if (siteKey) setResetHuman((n) => n + 1);
    if (b?.ok) {
      setStatus("idle");
      return setSent(`A reset link was sent to your ${b.to}. It works for 20 minutes.`);
    }
    if (b?.error === "nochannel") {
      setStatus("idle");
      return setSent(
        "No reset email is set up yet, so a link can't be sent. Whoever manages the website can change APP_PASSWORD in Vercel: log in with that once, then choose a new password.",
      );
    }
    fail(b?.message ?? (res ? "Something went wrong. Try again." : "Can't connect. Check your internet."));
  };

  /** Emails a login code (instead of the app's, or again). */
  const emailCode = async () => {
    if (busy) return;
    const { res, b } = await post({ ticket, send: "email" });
    if (b?.sent) {
      setViaEmail(true);
      setRecovery(false);
      setCode("");
      setStatus("idle");
      setTimeout(() => codeInput.current?.focus(), 30);
      return;
    }
    if (b?.error === "expired") return backToPassword(b.message ?? "Please log in again.");
    fail(b?.message ?? (res ? "The email couldn't be sent." : "Can't connect. Check your internet."));
  };

  const switchWay = (way: "app" | "recovery") => {
    setRecovery(way === "recovery");
    setViaEmail(false);
    setCode("");
    setError("");
    setTimeout(() => codeInput.current?.focus(), 30);
  };

  /** Logs in with a passkey: the device asks for a fingerprint, face or screen lock. */
  const passkeyLogin = async () => {
    if (busy) return;
    setStatus("checking");
    setError("");
    const post2 = (body: unknown) =>
      fetch("/api/login/passkey", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        .then((r) => r.json() as Promise<Answer & { options?: Parameters<typeof startAuthentication>[0]["optionsJSON"]; token?: string }>)
        .catch(() => null);
    const o = await post2({ step: "options" });
    if (!o?.options) return fail(o?.message ?? "Can't connect. Check your internet.");
    let response;
    try {
      response = await startAuthentication({ optionsJSON: o.options });
    } catch {
      setStatus("idle");
      return; // cancelled
    }
    const v = await post2({ step: "verify", token: o.token, response });
    if (v?.ok) return finish();
    fail(v?.message ?? "That passkey didn't work. Try again or use your password.");
  };

  const Lock = status === "success" ? LockKeyholeOpen : status === "idle" && ticket ? (viaEmail ? Mail : Smartphone) : LockKeyhole;
  const title =
    status === "success"
      ? "Welcome back!"
      : ticket
        ? recovery
          ? "Recovery code"
          : viaEmail
            ? "Check your email"
            : "Enter your code"
        : setpw
          ? "New password"
          : forgot
            ? "Forgot password?"
            : "Admin login";
  const hint =
    status === "success"
      ? "Unlocking…"
      : ticket
        ? recovery
          ? "Type one of the recovery codes you saved"
          : viaEmail
            ? `We emailed a 6-digit code to ${methods.emailTo || "your email"}. It works for 3 minutes.`
          : "Open your authenticator app and type the 6‑digit code"
        : setpw
          ? "The PIN is retired. Choose a password to log in with from now on."
          : forgot
          ? "We'll send a reset link to the shop owner's email"
          : "Enter the admin email and password to continue";

  return (
    <LoginShell lit={status === "success"}>
        <LoginBadge error={status === "error"} halo={status === "idle"} className={status === "success" ? "animate-pin-unlock" : status === "error" ? "animate-pin-wobble" : ""}>
          <Lock className="size-7" strokeWidth={2.2} />
        </LoginBadge>

        <div className={loginEyebrow}>{ticket ? "Step 2 of 2" : "Restricted access"}</div>
        <h1 className="text-center font-[family-name:var(--font-bricolage)] text-3xl font-extrabold tracking-[-0.02em]">{title}</h1>
        <p className="mt-1.5 text-balance text-center text-[14px] text-[#cfe5da]">{hint}</p>
        {idle && !ticket && status !== "success" && (
          <p role="status" className="mx-auto mt-3 max-w-xs rounded-xl bg-white/5 px-3 py-2 text-center text-[13px] text-[#b9d8c9]">
            You were logged out after {ADMIN_IDLE_MINUTES} minutes without using the panel.
          </p>
        )}

        {ticket ? (
          <form onSubmit={submitCode} className="mt-7">
            <label htmlFor="code" className={loginLabel}>
              {recovery ? "Recovery code" : "6-digit code"}
            </label>
            <div className={recovery ? `${field} ${status === "error" ? "animate-pin-shake border-red-400" : "border-white/15"}` : `group relative ${status === "error" ? "animate-pin-shake" : ""}`}>
              {!recovery && <CodeBoxes code={code} error={status === "error"} />}
              <input
                ref={codeInput}
                id="code"
                name="code"
                key={recovery ? "recovery" : "app"}
                inputMode={recovery ? "text" : "numeric"}
                autoComplete="one-time-code"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                required
                maxLength={recovery ? 20 : 7}
                value={code}
                disabled={busy}
                onChange={(e) => {
                  setCode(recovery ? e.target.value : e.target.value.replace(/\D/g, ""));
                  setError("");
                }}
                // the 6-digit code shows in the boxes; the real field lies over them, unseen, so pasting and autofill work as usual
                className={recovery ? `${inputCls} text-center font-mono text-[22px] tracking-[0.3em]` : "absolute inset-0 size-full cursor-text text-[16px] opacity-0"}
                placeholder={recovery ? "xxxxx-xxxxx" : undefined}
              />
            </div>
            <div className="min-h-7 pt-2.5 text-center text-[13px] font-semibold text-red-300" role="alert">
              {error}
            </div>
            <SubmitButton status={status} disabled={busy || !code.trim()} label="Verify" />
            <div className="mt-4 flex items-start justify-between gap-3">
              <button type="button" className={`${linkBtn} inline-flex items-center gap-1`} onClick={() => backToPassword()}>
                <ArrowLeft className="size-3.5" /> Back
              </button>
              <div className="flex flex-col items-end gap-1.5 text-right">
                {methods.email && (
                  <button type="button" className={`${linkBtn} inline-flex items-center gap-1.5`} onClick={emailCode} disabled={busy}>
                    <Mail className="size-3.5" /> {viaEmail ? "Send the code again" : "Email me a code"}
                  </button>
                )}
                {methods.app && (viaEmail || recovery) && (
                  <button type="button" className={linkBtn} onClick={() => switchWay("app")}>
                    Use the app code
                  </button>
                )}
                {!recovery && (
                  <button type="button" className={linkBtn} onClick={() => switchWay("recovery")}>
                    Use a recovery code
                  </button>
                )}
              </div>
            </div>
          </form>
        ) : setpw ? (
          <form onSubmit={submitNewPassword} className="mt-6 grid gap-4">
            <p className="text-center text-[13px] leading-relaxed text-[#b9d8c9]/75">At least 12 characters. A short sentence of 4 or 5 words is easy to remember and very hard to guess.</p>
            <div>
              <label htmlFor="new-password" className={loginLabel}>
                New password
              </label>
              <div className={`${field} ${status === "error" ? "animate-pin-shake border-red-400" : "border-white/15"}`}>
                <input
                  id="new-password"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  autoFocus
                  required
                  value={newPw}
                  disabled={busy}
                  onChange={(e) => {
                    setNewPw(e.target.value);
                    setError("");
                  }}
                  className={inputCls}
                />
                <button type="button" onClick={() => setShow((v) => !v)} className="grid h-14 w-12 shrink-0 place-items-center text-white/50 transition hover:text-white" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
              <p className={`mt-1.5 text-right text-[12px] font-semibold ${newPw.length >= 12 ? "text-[#8cc556]" : "text-white/40"}`}>{newPw.length}/12</p>
            </div>
            <div>
              <label htmlFor="new-password-2" className={loginLabel}>
                Again
              </label>
              <div className={`${field} border-white/15`}>
                <input
                  id="new-password-2"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={newPw2}
                  disabled={busy}
                  onChange={(e) => {
                    setNewPw2(e.target.value);
                    setError("");
                  }}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="min-h-5 text-center text-[13px] font-semibold text-red-300" role="alert">
              {error}
            </div>
            <SubmitButton status={status} disabled={busy || newPw.length < 12 || !newPw2} label="Save and log in" />
            <button type="button" className={`${linkBtn} inline-flex items-center justify-center gap-1`} onClick={() => backToPassword()}>
              <ArrowLeft className="size-3.5" /> Back
            </button>
          </form>
        ) : forgot ? (
          <form onSubmit={sendReset} className="mt-7">
            {sent ? (
              <p className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5 text-[14px] leading-relaxed text-[#d7ebe1]">{sent}</p>
            ) : (
              <>
                <p className="text-[13.5px] leading-relaxed text-[#b9d8c9]/80">
                  The link only goes to the owner&apos;s own email set up in the website settings - never to an address typed here.
                </p>
                <div className="min-h-7 pt-2.5 text-center text-[13px] font-semibold text-red-300" role="alert">
                  {error}
                </div>
                {siteKey && (
                  <div className="mb-3">
                    <Turnstile siteKey={siteKey} action="admin-forgot" onToken={setHuman} reset={resetHuman} />
                  </div>
                )}
                <SubmitButton status={status} disabled={busy || (!!siteKey && !human)} label="Send reset link" />
              </>
            )}
            <div className="mt-4 text-center">
              <button type="button" className={`${linkBtn} inline-flex items-center gap-1`} onClick={() => showForgot(false)}>
                <ArrowLeft className="size-3.5" /> Back to login
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={submitPassword} className="mt-7">
            <label htmlFor="email" className={loginLabel}>
              Email
            </label>
            <div className={`${field} mb-4 ${status === "error" ? "animate-pin-shake border-red-400" : "border-white/15"}`}>
              <input
                id="email"
                name="username"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                required
                maxLength={200}
                value={email}
                disabled={busy}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                className={inputCls}
              />
            </div>
            <label htmlFor="password" className={loginLabel}>
              Password
            </label>
            <div className={`${field} ${status === "error" ? "animate-pin-shake border-red-400" : "border-white/15"}`}>
              <input
                ref={input}
                id="password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                disabled={busy}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                className={inputCls}
                placeholder="••••••••••••"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="grid h-14 w-12 shrink-0 place-items-center text-white/50 transition hover:text-white"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pt-3">
              <label className="flex cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#cfe5da]">
                <input type="checkbox" checked={remember} disabled={busy} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-[#8cc556]" />
                Remember me
              </label>
              <button type="button" className={`${linkBtn} shrink-0`} onClick={() => showForgot(true)}>
                Forgot password?
              </button>
            </div>
            <p className="min-h-6 pt-1.5 text-[13px] font-semibold text-red-300" role="alert">
              {error}
            </p>

            {siteKey && (
              <div className="mb-3">
                <Turnstile siteKey={siteKey} action="admin-login" onToken={setHuman} reset={resetHuman} />
              </div>
            )}


            {passkeys && (
              <>
                <div className="my-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white/35">
                  <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
                </div>
                <button
                  type="button"
                  onClick={passkeyLogin}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] py-3.5 text-[15px] font-bold text-white transition hover:border-[#8cc556]/50 hover:bg-white/[0.1] active:scale-[0.98] disabled:opacity-50"
                >
                  <Fingerprint className="size-5 text-[#8cc556]" /> Log in with a passkey
                </button>
              </>
            )}
            <button type="submit" disabled={busy || !password || (!!siteKey && !human)} className={`${corner} right-5 bg-gradient-to-r from-[#8cc556] to-aqua text-[#0b231d] shadow-lg shadow-[#63c9a5]/25 hover:brightness-110`}>
              Log in {status === "checking" ? <Loader2 className="size-[18px] animate-spin" /> : <ArrowRight className="size-[18px]" />}
            </button>
          </form>
        )}
    </LoginShell>
  );
}

/** Six boxes that show the code as it is typed. */
function CodeBoxes({ code, error }: { code: string; error: boolean }) {
  return (
    <div className="grid grid-cols-6 gap-2" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={i}
          className={`grid h-16 place-items-center rounded-2xl border-2 bg-[#04151180] text-[26px] font-bold transition ${
            error ? "border-red-400" : `border-white/15 ${i === Math.min(code.length, 5) ? "group-focus-within:border-[#8cc556] group-focus-within:ring-4 group-focus-within:ring-[#8cc556]/15" : ""}`
          }`}
        >
          {code[i]}
        </span>
      ))}
    </div>
  );
}

function SubmitButton({ status, disabled, label }: { status: Status; disabled: boolean; label: string }) {
  return (
    <button type="submit" disabled={disabled} className={loginButton}>
      {status === "checking" ? <Loader2 className="size-5 animate-spin" /> : null}
      {status === "checking" ? "Checking…" : label}
      {status === "idle" || status === "error" ? <ArrowRight className="size-5" /> : null}
    </button>
  );
}
