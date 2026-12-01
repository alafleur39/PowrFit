// Google and Apple sign-in through Firebase Auth.
//
// Website: Firebase's own pop-up. iOS app: a capacitor:// page can't use
// that pop-up (see firebase.ts), so the native Google and Apple sheets
// (@capgo/capacitor-social-login) give us an ID token, and Firebase signs in
// with it. Either way the account is a normal Firebase user whose email
// Google or Apple has already confirmed.

import { Capacitor } from "@capacitor/core";
import {
  GoogleAuthProvider,
  OAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  revokeAccessToken,
  signInWithCredential,
  signInWithPopup,
  type AuthCredential,
  type User,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

import { randomNonce, sha256Hex, type SocialProvider } from "./social";

const APPLE = "apple.com";

function webProvider(provider: SocialProvider): GoogleAuthProvider | OAuthProvider {
  if (provider === "google") {
    const google = new GoogleAuthProvider();
    google.setCustomParameters({ prompt: "select_account" });
    return google;
  }
  const apple = new OAuthProvider(APPLE);
  apple.addScope("email");
  return apple;
}

let initialized: Promise<void> | null = null;

async function nativePlugin() {
  const { SocialLogin } = await import("@capgo/capacitor-social-login");
  initialized ??= SocialLogin.initialize({
    google: {
      iOSClientId: process.env.NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID,
      iOSServerClientId: process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    },
    // Sign in with Apple on iOS is handled by the system; '' means no redirect.
    // The proper exchange returns Apple's authorization code, which deleting
    // the account needs to revoke PowrFit's access (App Store rule 5.1.1).
    apple: { redirectUrl: "", useProperTokenExchange: true },
  }).catch((err) => {
    initialized = null;
    throw err;
  });
  await initialized;
  return SocialLogin;
}

type NativeResult = { credential: AuthCredential; appleCode?: string };

async function nativeCredential(provider: SocialProvider): Promise<NativeResult> {
  const SocialLogin = await nativePlugin();
  if (provider === "google") {
    const { result } = await SocialLogin.login({ provider: "google", options: { scopes: ["email", "profile"] } });
    const idToken = "idToken" in result ? result.idToken : null;
    if (!idToken) throw new Error("Google didn't return an ID token");
    return { credential: GoogleAuthProvider.credential(idToken) };
  }
  const rawNonce = randomNonce();
  const { result } = await SocialLogin.login({
    provider: "apple",
    options: { scopes: ["email"], nonce: await sha256Hex(rawNonce) },
  });
  if (!("idToken" in result) || !result.idToken) throw new Error("Apple didn't return an ID token");
  const appleCode = "authorizationCode" in result ? result.authorizationCode : undefined;
  return { credential: new OAuthProvider(APPLE).credential({ idToken: result.idToken, rawNonce }), appleCode };
}

/** Signs in (or creates the account) with Google or Apple. */
export async function signInWithSocial(provider: SocialProvider): Promise<User> {
  if (Capacitor.isNativePlatform()) {
    const { credential } = await nativeCredential(provider);
    return (await signInWithCredential(auth, credential)).user;
  }
  return (await signInWithPopup(auth, webProvider(provider))).user;
}

/** Which way this user signs in: a password, Google or Apple. */
export function signInMethod(user: User): "password" | SocialProvider {
  const ids = user.providerData.map((info) => info.providerId);
  if (ids.includes("password")) return "password";
  if (ids.includes(APPLE)) return "apple";
  return "google";
}

/**
 * Asks Google or Apple again (Firebase only deletes a login after a recent
 * sign-in). For Apple, returns a function that revokes PowrFit's access,
 * to call while still signed in.
 */
export async function reauthenticateWithSocial(
  user: User,
  provider: SocialProvider
): Promise<{ revoke?: () => Promise<void> }> {
  if (Capacitor.isNativePlatform()) {
    const { credential, appleCode } = await nativeCredential(provider);
    await reauthenticateWithCredential(user, credential);
    return appleCode ? { revoke: () => revokeAppleCode(user, appleCode) } : {};
  }
  const result = await reauthenticateWithPopup(user, webProvider(provider));
  const accessToken = provider === "apple" ? OAuthProvider.credentialFromResult(result)?.accessToken : undefined;
  return accessToken ? { revoke: () => revokeAccessToken(auth, accessToken) } : {};
}

/**
 * The iOS sheet gives an authorization code, not an access token, and the
 * web SDK's revokeAccessToken only sends access tokens. This is the same
 * Identity Toolkit call Firebase's iOS SDK makes for a code.
 */
async function revokeAppleCode(user: User, code: string): Promise<void> {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=${encodeURIComponent(auth.config.apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerId: APPLE, tokenType: "CODE", token: code, idToken: await user.getIdToken() }),
    }
  );
  if (!response.ok) throw new Error(`Revoking Apple access failed (${response.status})`);
}
