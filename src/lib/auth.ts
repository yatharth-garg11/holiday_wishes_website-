import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type AuthCredential,
  type AuthError,
  type User,
} from "firebase/auth";
import { getFirebaseServices } from "./firebase/client";

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barColor: string;
  textColor: string;
  hint: string;
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return {
      score: 0,
      label: "",
      barColor: "bg-white/10",
      textColor: "text-[#9ea3c9]",
      hint: "Use 8+ characters with letters, numbers & symbols",
    };
  }

  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;

  if (password.length < 6) {
    return {
      score: 1,
      label: "Too short",
      barColor: "bg-rose-400",
      textColor: "text-rose-300",
      hint: "Minimum 6 characters required (8+ recommended)",
    };
  }

  if (points <= 1) {
    return {
      score: 1,
      label: "Weak",
      barColor: "bg-rose-400",
      textColor: "text-rose-300",
      hint: "Add uppercase letters, numbers, or a symbol",
    };
  }

  if (points === 2) {
    return {
      score: 2,
      label: "Fair",
      barColor: "bg-amber-300",
      textColor: "text-amber-200",
      hint: "Mix uppercase, numbers & symbols for stronger security",
    };
  }

  if (points === 3) {
    return {
      score: 3,
      label: "Good",
      barColor: "bg-[#38bdf8]",
      textColor: "text-[#7dd3fc]",
      hint: "Almost there — adding a symbol or extra length helps",
    };
  }

  return {
    score: 4,
    label: "Strong",
    barColor: "bg-emerald-400",
    textColor: "text-emerald-300",
    hint: "Great password",
  };
}

export function extractAuthCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as Partial<AuthError>).code;
    if (typeof code === "string") return code;
  }
  return "";
}

export function getAuthErrorMessage(err: unknown): string {
  const code = extractAuthCode(err);

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please try again or reset your password.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Please choose a stronger password (at least 6 characters).";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a minute and try again.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/popup-blocked":
      return "Pop-up was blocked by your browser. Please allow pop-ups and try again.";
    case "auth/account-exists-with-different-credential":
      return "This email is already registered with a password. Sign in below to link your Google account.";
    case "auth/provider-already-linked":
      return "This sign-in method is already linked to your account.";
    case "auth/credential-already-in-use":
      return "This credential is already linked to another account.";
    case "auth/operation-not-allowed":
      return "Email/password sign-in isn't enabled yet in Firebase Console.";
    case "auth/requires-recent-login":
      return "Please sign in again to complete this action.";
    default:
      if (err instanceof Error && err.message && !err.message.startsWith("Firebase:")) {
        return err.message;
      }
      return "Authentication failed. Please try again.";
  }
}

export function needsEmailVerification(user: User | null): boolean {
  if (!user) return false;
  if (user.emailVerified) return false;
  const usesPassword = user.providerData.some((p) => p.providerId === "password");
  return usesPassword;
}

function getActionCodeSettings() {
  if (typeof window === "undefined") return undefined;
  return { url: `${window.location.origin}/dashboard` };
}

export async function signUpWithEmailAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");

  const trimmedName = params.name.trim();
  const trimmedEmail = params.email.trim();

  const credential = await createUserWithEmailAndPassword(
    services.auth,
    trimmedEmail,
    params.password
  );

  if (trimmedName) {
    await updateProfile(credential.user, { displayName: trimmedName });
  }

  try {
    await sendEmailVerification(credential.user, getActionCodeSettings());
  } catch {
    // Allow account creation to succeed; user can click Resend in the verification screen.
  }

  return credential.user;
}

export async function logInWithEmailAccount(params: {
  email: string;
  password: string;
}): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");

  const credential = await signInWithEmailAndPassword(
    services.auth,
    params.email.trim(),
    params.password
  );
  return credential.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");

  await sendPasswordResetEmail(services.auth, email.trim(), getActionCodeSettings());
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user, getActionCodeSettings());
}

export async function signInWithGoogleAccount(): Promise<
  | { status: "ok"; user: User }
  | { status: "needs-link"; email: string; pendingCredential: AuthCredential }
> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");

  try {
    const result = await signInWithPopup(services.auth, services.googleProvider);
    return { status: "ok", user: result.user };
  } catch (err) {
    if (extractAuthCode(err) === "auth/account-exists-with-different-credential") {
      const pendingCredential = GoogleAuthProvider.credentialFromError(err as AuthError);
      const customData = (err as { customData?: { email?: string } }).customData;
      const email = customData?.email ?? "";
      if (pendingCredential && email) {
        return { status: "needs-link", email, pendingCredential };
      }
    }
    throw err;
  }
}

/**
 * Links an email/password credential onto an existing Google account while
 * preserving the original Firebase UID, skies, and wishes.
 */
export async function verifyGoogleAndLinkPassword(params: {
  email: string;
  password: string;
  name?: string;
}): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");

  const expectedEmail = params.email.trim().toLowerCase();
  const googleResult = await signInWithPopup(services.auth, services.googleProvider);
  const googleEmail = (googleResult.user.email ?? "").trim().toLowerCase();

  if (!googleEmail || googleEmail !== expectedEmail) {
    // Sign out the mismatched Google session so it cannot stay active or hijack the flow.
    await signOut(services.auth).catch(() => undefined);
    throw new Error(
      `Please select the Google account matching ${params.email.trim()} to link your password.`
    );
  }

  if (!googleResult.user.emailVerified) {
    await signOut(services.auth).catch(() => undefined);
    throw new Error("Please verify your email address with Google before linking a password.");
  }

  try {
    const emailCred = EmailAuthProvider.credential(params.email.trim(), params.password);
    await linkWithCredential(googleResult.user, emailCred);
  } catch (err) {
    if (extractAuthCode(err) !== "auth/provider-already-linked") {
      throw err;
    }
  }

  if (!googleResult.user.displayName && params.name?.trim()) {
    try {
      await updateProfile(googleResult.user, { displayName: params.name.trim() });
    } catch {
      // Non-fatal metadata update.
    }
  }

  return googleResult.user;
}

/**
 * Links a pending Google credential onto an existing email/password account
 * after verifying the user's password — preserving the original UID.
 */
export async function verifyPasswordAndLinkGoogle(params: {
  email: string;
  password: string;
  pendingCredential: AuthCredential;
}): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error("Firebase is not configured.");

  const expectedEmail = params.email.trim().toLowerCase();
  if (params.pendingCredential.providerId !== "google.com") {
    throw new Error("Only Google credentials can be linked through this flow.");
  }

  const userCred = await signInWithEmailAndPassword(
    services.auth,
    params.email.trim(),
    params.password
  );

  const accountEmail = (userCred.user.email ?? "").trim().toLowerCase();
  if (!accountEmail || accountEmail !== expectedEmail) {
    await signOut(services.auth).catch(() => undefined);
    throw new Error("The signed-in account does not match the Google email being linked.");
  }

  try {
    await linkWithCredential(userCred.user, params.pendingCredential);
  } catch (err) {
    if (extractAuthCode(err) !== "auth/provider-already-linked") {
      throw err;
    }
  }

  return userCred.user;
}
