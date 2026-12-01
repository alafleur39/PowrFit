"use client";

// Deleting an account (Phase 5, P5-05, decision D31): every document the
// user owns, then the login itself. Needs a connection: the list of
// documents comes from the server, not the cache, so nothing is missed.

import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDocsFromServer,
  query,
  where,
  writeBatch,
  type DocumentReference,
} from "firebase/firestore";

import { reauthenticateWithSocial } from "@/lib/auth/social-sign-in";
import type { SocialProvider } from "@/lib/auth/social";
import { db } from "@/lib/firebase";

/**
 * Collections under users/{uid} that can be listed, including the retired
 * Phase 0 ones. settings holds one document, deleted by its path below.
 */
export const USER_COLLECTIONS = [
  "workoutLogs",
  "routines",
  "dashboard",
  "goals",
  "upcomingSessions",
  "workoutSessions",
] as const;

/** Firestore's limit on writes in one batch. */
const BATCH_LIMIT = 500;

/** Deletes everything stored under users/{uid}, and the user's price reports. */
export async function deleteUserData(uid: string): Promise<void> {
  const refs: DocumentReference[] = [];
  for (const name of USER_COLLECTIONS) {
    const snapshot = await getDocsFromServer(collection(db, "users", uid, name));
    refs.push(...snapshot.docs.map((item) => item.ref));
  }
  // The rules allow the settings documents by path only (no listing).
  refs.push(doc(db, "users", uid, "settings", "preferences"));
  refs.push(doc(db, "users", uid, "settings", "profile"));
  // Price reports record their sender (Phase 8); approved prices don't.
  // reportLimits/{uid} stays: it holds only a time, and deleting it would let
  // anyone skip the 30 second wait.
  const reports = await getDocsFromServer(query(collection(db, "gymPriceReports"), where("uid", "==", uid)));
  refs.push(...reports.docs.map((item) => item.ref));
  const flags = await getDocsFromServer(query(collection(db, "priceFlags"), where("uid", "==", uid)));
  refs.push(...flags.docs.map((item) => item.ref));

  for (let start = 0; start < refs.length; start += BATCH_LIMIT) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(start, start + BATCH_LIMIT)) batch.delete(ref);
    await batch.commit();
  }
}

/** How the person proves it's them: their password, or Google/Apple again. */
export type DeleteConfirmation = { password: string } | { provider: SocialProvider };

/**
 * Confirms it's them (Firebase only deletes a login after a recent
 * sign-in), deletes the user's data, then the login. For Sign in with
 * Apple it also revokes PowrFit's access, as the App Store requires.
 */
export async function deleteAccount(
  user: User,
  confirmation: DeleteConfirmation,
  /** Runs after the data is gone, while the user is still signed in. */
  onDataDeleted: () => void
): Promise<void> {
  let revoke: (() => Promise<void>) | undefined;
  if ("password" in confirmation) {
    if (!user.email) throw new Error("This account has no email address");
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, confirmation.password));
  } else {
    ({ revoke } = await reauthenticateWithSocial(user, confirmation.provider));
  }
  await deleteUserData(user.uid);
  onDataDeleted();
  // Best effort: a failed revoke mustn't leave a half-deleted account.
  if (revoke) await revoke().catch((err) => console.error("Revoking Sign in with Apple failed", err));
  await deleteUser(user);
}
