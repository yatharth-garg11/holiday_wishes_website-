"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { AuthCredential, User } from "firebase/auth";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  extractAuthCode,
  getAuthErrorMessage,
  getPasswordStrength,
  isValidEmail,
  logInWithEmailAccount,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithGoogleAccount,
  signUpWithEmailAccount,
  verifyGoogleAndLinkPassword,
  verifyPasswordAndLinkGoogle,
} from "@/lib/auth";

type AuthMode =
  | "login"
  | "signup"
  | "forgot"
  | "link-password-to-google"
  | "link-google-to-password";

interface AuthCardProps {
  variant?: "default" | "admin";
  onAuthenticated?: (user: User, meta?: { displayName?: string; isNewUser?: boolean }) => void;
  showDemoLink?: boolean;
}

function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

const INPUT_CLASS =
  "min-h-[48px] w-full rounded-xl border border-white/[0.13] bg-[#060516]/85 pl-11 pr-4 text-base text-[#f4f2ff] placeholder-[#7f85ab] outline-none transition-colors duration-200 focus:border-[#38bdf8]/70 focus:bg-[#07061d] focus:ring-2 focus:ring-[#38bdf8]/15";

const LABEL_CLASS =
  "block text-[15px] font-medium tracking-[0.01em] text-[#d5daf2]";

export function AuthCard({
  variant = "default",
  onAuthenticated,
  showDemoLink = false,
}: AuthCardProps) {
  const [mode, setMode] = useState<AuthMode>("login");

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Account linking state (strictly in-memory only)
  const [pendingGoogleCred, setPendingGoogleCred] = useState<AuthCredential | null>(null);
  const [pendingLinkEmail, setPendingLinkEmail] = useState("");
  const [pendingLinkPassword, setPendingLinkPassword] = useState("");
  const [pendingLinkName, setPendingLinkName] = useState("");

  // Status feedback
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isBusy = submitting || googleSubmitting;
  const strength = getPasswordStrength(password);
  const isAdmin = variant === "admin";

  const clearPendingLink = () => {
    setPendingGoogleCred(null);
    setPendingLinkEmail("");
    setPendingLinkPassword("");
    setPendingLinkName("");
  };

  // Clear any in-memory credentials if the auth card unmounts.
  useEffect(() => {
    return () => {
      setPendingGoogleCred(null);
      setPendingLinkPassword("");
    };
  }, []);

  const switchMode = (nextMode: AuthMode, keepEmail = true) => {
    const safeMode: AuthMode =
      isAdmin && (nextMode === "signup" || nextMode === "link-password-to-google")
        ? "login"
        : nextMode;
    setError(null);
    setNotice(null);
    setMode(safeMode);
    setShowPassword(false);
    setShowConfirmPassword(false);
    if (!keepEmail) setEmail("");
    setPassword("");
    setConfirmPassword("");
    if (safeMode !== "link-google-to-password" && safeMode !== "link-password-to-google") {
      clearPendingLink();
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await logInWithEmailAccount({ email, password });
      setPassword("");
      onAuthenticated?.(user);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAdmin) return;
    setError(null);
    setNotice(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await signUpWithEmailAccount({
        name: trimmedName,
        email,
        password,
      });
      setPassword("");
      setConfirmPassword("");
      onAuthenticated?.(user, { displayName: trimmedName, isNewUser: true });
    } catch (err) {
      if (extractAuthCode(err) === "auth/email-already-in-use") {
        setPendingLinkEmail(email.trim());
        setPendingLinkPassword(password);
        setPendingLinkName(trimmedName);
        setPassword("");
        setConfirmPassword("");
        setMode("link-password-to-google");
        setNotice(null);
        setError(null);
      } else {
        setError(getAuthErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isValidEmail(email)) {
      setError("Please enter the email address for your account.");
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setNotice(
        `If an account exists for ${email.trim()}, we've sent a password reset link.`
      );
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setError(null);
    setNotice(null);
    setGoogleSubmitting(true);
    try {
      const res = await signInWithGoogleAccount();
      if (res.status === "ok") {
        clearPendingLink();
        onAuthenticated?.(res.user);
      } else {
        setPendingGoogleCred(res.pendingCredential);
        setPendingLinkEmail(res.email);
        setEmail(res.email);
        setPassword("");
        setMode("link-google-to-password");
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleConfirmLinkPasswordToGoogle = async () => {
    if (isAdmin || !pendingLinkEmail || !pendingLinkPassword) {
      switchMode("login");
      return;
    }
    setError(null);
    setNotice(null);
    setGoogleSubmitting(true);
    try {
      const linkedUser = await verifyGoogleAndLinkPassword({
        email: pendingLinkEmail,
        password: pendingLinkPassword,
        name: pendingLinkName,
      });
      const resolvedName = pendingLinkName;
      clearPendingLink();
      onAuthenticated?.(linkedUser, { displayName: linkedUser.displayName ?? resolvedName });
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleConfirmLinkGoogleToPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!pendingGoogleCred || !pendingLinkEmail) {
      switchMode("login");
      return;
    }
    if (!password) {
      setError("Please enter your existing password to link Google.");
      return;
    }

    setSubmitting(true);
    try {
      const linkedUser = await verifyPasswordAndLinkGoogle({
        email: pendingLinkEmail,
        password,
        pendingCredential: pendingGoogleCred,
      });
      setPassword("");
      clearPendingLink();
      onAuthenticated?.(linkedUser);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isTabMode = mode === "login" || mode === "signup";

  return (
    <div className="mx-auto w-full max-w-[468px]">
      {/* Logo placed neatly above the authentication card */}
      <div className="mb-7 flex flex-col items-center text-center">
        <Link href="/" className="group inline-flex flex-col items-center gap-3">
          <BrandLogo className="h-12 w-12 transition-transform duration-300 group-hover:scale-105 sm:h-13 sm:w-13" />
          <span className="font-display text-2xl font-semibold tracking-tight text-[#f6f4ff] sm:text-[26px]">
            Midnight Wishes
          </span>
        </Link>

        {isAdmin && (
          <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#fde68a]/35 bg-[#fde68a]/[0.08] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#fde68a]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Owner Console
          </span>
        )}
      </div>

      {/* Centered glassmorphic card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.12] bg-[#0b0920]/78 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.58),0_0_48px_rgba(124,58,237,0.08)] backdrop-blur-xl sm:p-9">
        {/* Subtle champagne-gold hairline sheen at top edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fde68a]/45 to-transparent"
        />

        {/* Minimal Log In / Sign Up segmented switch (hidden on admin login) */}
        {isTabMode && !isAdmin && (
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="relative mb-7 grid grid-cols-2 rounded-xl border border-white/[0.09] bg-[#060516]/80 p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg border border-white/[0.12] bg-gradient-to-r from-[#7c3aed]/35 via-[#6366f1]/30 to-[#38bdf8]/25 shadow-[0_2px_12px_rgba(99,102,241,0.22)] transition-transform duration-300 ease-out"
              style={{
                transform: mode === "signup" ? "translateX(100%)" : "translateX(0%)",
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => switchMode("login")}
              disabled={isBusy}
              className={`relative z-10 min-h-[42px] rounded-lg text-[15px] font-semibold tracking-wide transition-colors duration-200 ${
                mode === "login" ? "text-[#f8f6ff]" : "text-[#a4aad0] hover:text-[#e4e7ff]"
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
              disabled={isBusy}
              className={`relative z-10 min-h-[42px] rounded-lg text-[15px] font-semibold tracking-wide transition-colors duration-200 ${
                mode === "signup" ? "text-[#f8f6ff]" : "text-[#a4aad0] hover:text-[#e4e7ff]"
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Inline alerts */}
        {error && (
          <div
            role="alert"
            className="animate-auth-enter mb-5 flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-sm leading-relaxed text-rose-100"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="animate-auth-enter mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-3 text-sm leading-relaxed text-emerald-100"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <span>{notice}</span>
          </div>
        )}

        {/* LOG IN MODE */}
        {mode === "login" && (
          <form key="login" onSubmit={handleLoginSubmit} noValidate className="animate-auth-enter space-y-5">
            <div className="mb-1 text-center">
              <h1 className="font-display text-[28px] font-semibold leading-tight text-[#f8f6ff] sm:text-[32px]">
                Welcome back
              </h1>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#b2b8dc]">
                {isAdmin
                  ? "Sign in with your authorized owner account."
                  : "Sign in to manage your midnight sky."}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="auth-login-email" className={LABEL_CLASS}>
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={isBusy}
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="auth-login-password" className={LABEL_CLASS}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  disabled={isBusy}
                  className="text-sm font-medium text-[#7dd3fc] transition hover:text-[#fde68a]"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={isBusy}
                  required
                  className={`${INPUT_CLASS} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#9198c2] transition hover:bg-white/[0.06] hover:text-[#e8ebff]"
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="btn-electric mt-2 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Logging in…
                </>
              ) : (
                "Log In"
              )}
            </button>
          </form>
        )}

        {/* SIGN UP MODE (disabled on admin console) */}
        {mode === "signup" && !isAdmin && (
          <form key="signup" onSubmit={handleSignupSubmit} noValidate className="animate-auth-enter space-y-4.5">
            <div className="mb-1 text-center">
              <h1 className="font-display text-[28px] font-semibold leading-tight text-[#f8f6ff] sm:text-[32px]">
                Create your account
              </h1>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#b2b8dc]">
                Start collecting sealed New Year wishes.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-signup-name" className={LABEL_CLASS}>
                Name
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-signup-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  placeholder="Your full name"
                  disabled={isBusy}
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-signup-email" className={LABEL_CLASS}>
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={isBusy}
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-signup-password" className={LABEL_CLASS}>
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  disabled={isBusy}
                  required
                  className={`${INPUT_CLASS} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#9198c2] transition hover:bg-white/[0.06] hover:text-[#e8ebff]"
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>

              {/* Password strength indicator */}
              {password.length > 0 && (
                <div className="pt-1.5">
                  <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((segment) => (
                      <span
                        key={segment}
                        className={`h-1.5 rounded-full transition-colors duration-300 ${
                          segment <= strength.score ? strength.barColor : "bg-white/[0.12]"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[13px]">
                    <span className="text-[#aeb4d8]">{strength.hint}</span>
                    <span className={`shrink-0 font-semibold ${strength.textColor}`}>
                      {strength.label}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-signup-confirm" className={LABEL_CLASS}>
                Confirm password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-signup-confirm"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  disabled={isBusy}
                  required
                  className={`${INPUT_CLASS} pr-12 ${
                    confirmPassword && confirmPassword !== password
                      ? "border-rose-400/50 focus:border-rose-400/80"
                      : ""
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#9198c2] transition hover:bg-white/[0.06] hover:text-[#e8ebff]"
                >
                  {showConfirmPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== password && (
                <p className="text-[13px] text-rose-300">Passwords do not match.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="btn-electric mt-2 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account…
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD MODE */}
        {mode === "forgot" && (
          <form key="forgot" onSubmit={handleForgotSubmit} noValidate className="animate-auth-enter space-y-5">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#b2b8dc] transition hover:text-[#f4f2ff]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Log In
            </button>

            <div>
              <h1 className="font-display text-[28px] font-semibold leading-tight text-[#f8f6ff] sm:text-[32px]">
                Reset password
              </h1>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#b2b8dc]">
                Enter your email and we&apos;ll send you a secure reset link.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="auth-reset-email" className={LABEL_CLASS}>
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={isBusy}
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="btn-electric inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending link…
                </>
              ) : (
                "Send Reset Link"
              )}
            </button>
          </form>
        )}

        {/* LINK PASSWORD ONTO EXISTING GOOGLE ACCOUNT (disabled on admin console) */}
        {mode === "link-password-to-google" && !isAdmin && (
          <div key="link-pw" className="animate-auth-enter space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#fde68a]/30 bg-[#fde68a]/10 text-[#fde68a]">
                <Link2 className="h-5 w-5" />
              </div>
              <h1 className="mt-3.5 font-display text-2xl font-semibold text-[#f8f6ff] sm:text-[26px]">
                Account already exists
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[#b2b8dc]">
                <span className="font-medium text-[#edf0ff]">{pendingLinkEmail}</span> is
                already registered. If you use Google, verify below to link your
                password while keeping your skies and wishes.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleConfirmLinkPasswordToGoogle()}
              disabled={isBusy}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#f4f2ff] px-4 text-[15px] font-semibold text-[#0b0820] transition hover:bg-white disabled:opacity-60"
            >
              {googleSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {googleSubmitting ? "Linking…" : "Verify with Google & Link"}
            </button>

            <div className="flex items-center justify-center gap-4 pt-1 text-sm">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="font-medium text-[#7dd3fc] transition hover:text-[#fde68a]"
              >
                Log in with password
              </button>
              <span className="text-white/25">·</span>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="text-[#b2b8dc] transition hover:text-[#f4f2ff]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* LINK GOOGLE ONTO EXISTING PASSWORD ACCOUNT */}
        {mode === "link-google-to-password" && (
          <form
            key="link-google"
            onSubmit={handleConfirmLinkGoogleToPassword}
            noValidate
            className="animate-auth-enter space-y-5"
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#38bdf8]/35 bg-[#38bdf8]/10 text-[#7dd3fc]">
                <Link2 className="h-5 w-5" />
              </div>
              <h1 className="mt-3.5 font-display text-2xl font-semibold text-[#f8f6ff] sm:text-[26px]">
                Link Google account
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[#b2b8dc]">
                Enter your password for{" "}
                <span className="font-medium text-[#edf0ff]">{pendingLinkEmail}</span> to
                connect Google sign-in without losing your skies or wishes.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="auth-link-password" className={LABEL_CLASS}>
                Existing password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#9198c2]" />
                <input
                  id="auth-link-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={isBusy}
                  required
                  className={`${INPUT_CLASS} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#9198c2] transition hover:bg-white/[0.06] hover:text-[#e8ebff]"
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="btn-electric inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Linking…
                </>
              ) : (
                "Sign In & Link Google"
              )}
            </button>

            <button
              type="button"
              onClick={() => switchMode("login")}
              className="w-full text-center text-sm text-[#b2b8dc] transition hover:text-[#f4f2ff]"
            >
              Cancel
            </button>
          </form>
        )}

        {/* Shared Google Sign-In option separated by subtle "or" divider */}
        {isTabMode && (
          <>
            <div className="my-5 flex items-center gap-3" aria-hidden="true">
              <div className="h-px flex-1 bg-white/[0.11]" />
              <span className="text-[13px] font-medium lowercase tracking-wider text-[#9ea4c9]">
                or
              </span>
              <div className="h-px flex-1 bg-white/[0.11]" />
            </div>

            <button
              type="button"
              onClick={() => void handleGoogleClick()}
              disabled={isBusy}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#f4f2ff] px-4 text-[15px] font-semibold text-[#0b0820] shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition duration-200 hover:bg-white active:scale-[0.99] disabled:opacity-60"
            >
              {googleSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#4f46e5]" />
              ) : (
                <GoogleIcon />
              )}
              {googleSubmitting ? "Connecting…" : "Continue with Google"}
            </button>
          </>
        )}
      </div>

      {showDemoLink && isTabMode && (
        <div className="mt-5 text-center">
          <Link
            href="/s/demo-aurora-2027"
            className="text-sm font-medium text-[#b5c7ea] transition hover:text-[#fde68a]"
          >
            Preview the Demo Sky first →
          </Link>
        </div>
      )}
    </div>
  );
}

interface EmailVerificationCardProps {
  user: User;
  onVerified: (user: User) => void;
  onSignOut: () => void;
}

export function EmailVerificationCard({
  user,
  onVerified,
  onSignOut,
}: EmailVerificationCardProps) {
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const handleCheckVerified = async () => {
    setError(null);
    setNotice(null);
    setChecking(true);
    try {
      await user.reload();
      if (user.emailVerified) {
        await user.getIdToken(true);
        onVerified(user);
      } else {
        setNotice("Not verified yet. Open the link in your inbox (or spam folder) and try again.");
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      await resendVerificationEmail(user);
      setCooldown(60);
      setNotice("Verification email sent. Please check your inbox and spam folder.");
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[468px]">
      <div className="mb-7 flex flex-col items-center text-center">
        <Link href="/" className="group inline-flex flex-col items-center gap-3">
          <BrandLogo className="h-12 w-12 transition-transform duration-300 group-hover:scale-105 sm:h-13 sm:w-13" />
          <span className="font-display text-2xl font-semibold tracking-tight text-[#f6f4ff] sm:text-[26px]">
            Midnight Wishes
          </span>
        </Link>
      </div>

      <div className="animate-auth-enter relative overflow-hidden rounded-3xl border border-white/[0.12] bg-[#0b0920]/78 p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.58)] backdrop-blur-xl sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fde68a]/45 to-transparent"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#fde68a]/30 bg-[#fde68a]/[0.08] text-[#fde68a]">
          <MailCheck className="h-6 w-6" />
        </div>

        <h1 className="mt-4 font-display text-[28px] font-semibold leading-tight text-[#f8f6ff] sm:text-[32px]">
          Verify your email
        </h1>
        <p className="mt-2.5 text-[15px] leading-relaxed text-[#b2b8dc]">
          We sent a verification link to{" "}
          <span className="font-medium text-[#edf0ff]">{user.email}</span>. Click it to
          activate your account.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-4 py-3 text-left text-sm text-rose-100"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#38bdf8]/35 bg-[#38bdf8]/10 px-4 py-3 text-left text-sm text-[#ccebff]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7dd3fc]" />
            <span>{notice}</span>
          </div>
        )}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={() => void handleCheckVerified()}
            disabled={checking}
            className="btn-electric inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking status…" : "I've verified — continue"}
          </button>

          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={resending || cooldown > 0}
            className="btn-ghost-glow inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#e6e9ff] disabled:opacity-55"
          >
            {resending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mail className="h-4 w-4 text-[#7dd3fc]" />
            )}
            {cooldown > 0
              ? `Resend email (${cooldown}s)`
              : resending
                ? "Sending…"
                : "Resend verification email"}
          </button>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#aeb4d8] transition hover:text-[#f4f2ff]"
        >
          <LogOut className="h-4 w-4" />
          Sign out &amp; use another account
        </button>
      </div>
    </div>
  );
}
