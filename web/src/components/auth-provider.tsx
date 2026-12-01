"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";

import * as Sentry from "@sentry/react";

import type { SocialProvider } from "@/lib/auth/social";
import { signInWithSocial } from "@/lib/auth/social-sign-in";
import { auth } from "@/lib/firebase";

// Port of the Expo app's src/auth/AuthProvider.tsx — same context shape so the
// rest of the app reads auth state identically to the native version.
type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (email: string, password: string) => Promise<User>;
  /** Google or Apple: signs in, or creates the account the first time. */
  signInWithProvider: (provider: SocialProvider) => Promise<User>;
  signOut: () => Promise<void>;
  /** Emails a reset link (P5-04, D29) from Firebase's built-in template. */
  resetPassword: (email: string) => Promise<void>;
  /** The signed-in email has been confirmed by tapping the emailed link. */
  emailVerified: boolean;
  /** Asks Firebase again (after the link was tapped); resolves to the new answer. */
  refreshVerification: () => Promise<boolean>;
  /** Sends the confirmation link again. */
  resendVerification: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // Kept apart from `user`: reload() changes the same User object, which
  // React wouldn't notice.
  const [emailVerified, setEmailVerified] = useState(false);

  useEffect(() => {
    // Keep listening for account changes so we always know who is signed in.
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      // Errors in Sentry show which account hit them: the id only, never the email.
      Sentry.setUser(nextUser ? { id: nextUser.uid } : null);
      setUser(nextUser);
      setEmailVerified(nextUser?.emailVerified ?? false);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    setUser(credential.user);
    return credential.user;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    setUser(credential.user);
    setEmailVerified(false);
    // Email verification: proves the address belongs to whoever signed up.
    // A failed send isn't fatal; the confirm screen can send it again.
    sendEmailVerification(credential.user).catch((err) => console.error("Sending the confirmation email failed", err));
    return credential.user;
  }, []);

  const signInWithProvider = useCallback(async (provider: SocialProvider) => {
    const signedIn = await signInWithSocial(provider);
    setUser(signedIn);
    setEmailVerified(signedIn.emailVerified);
    return signedIn;
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setUser(null);
  }, []);

  const resetPassword = useCallback((email: string) => sendPasswordResetEmail(auth, email), []);

  const refreshVerification = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return false;
    await current.reload();
    // A fresh token carries email_verified to the database rules and our APIs.
    if (current.emailVerified) await current.getIdToken(true);
    setEmailVerified(current.emailVerified);
    return current.emailVerified;
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      signIn,
      signUp,
      signInWithProvider,
      signOut,
      resetPassword,
      emailVerified,
      refreshVerification,
      resendVerification,
    }),
    [loading, signIn, signOut, signUp, signInWithProvider, resetPassword, user, emailVerified, refreshVerification, resendVerification]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
