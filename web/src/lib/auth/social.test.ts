import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { enabledProviders, isCancelled, randomNonce, sha256Hex, socialErrorMessage } from "./social";

describe("enabledProviders", () => {
  it("shows nothing until it's set up", () => {
    expect(enabledProviders(undefined)).toEqual([]);
    expect(enabledProviders("")).toEqual([]);
  });

  it("reads the list, ignoring case, spaces and unknown names, Apple first", () => {
    expect(enabledProviders("google")).toEqual(["google"]);
    expect(enabledProviders(" Google , APPLE,facebook")).toEqual(["apple", "google"]);
  });
});

describe("nonces", () => {
  it("makes long random nonces", () => {
    const a = randomNonce();
    expect(a).toHaveLength(32);
    expect(randomNonce()).not.toBe(a);
  });

  it("hashes like SHA-256 hex", async () => {
    expect(await sha256Hex("powrfit")).toBe(createHash("sha256").update("powrfit").digest("hex"));
  });
});

describe("errors", () => {
  it("treats closing the sheet as a cancel", () => {
    expect(isCancelled({ code: "auth/popup-closed-by-user" })).toBe(true);
    expect(isCancelled({ message: "The user canceled the sign-in flow." })).toBe(true);
    expect(isCancelled({ message: "The operation couldn’t be completed. (com.apple.AuthenticationServices.AuthorizationError error 1001.)" })).toBe(true);
    expect(isCancelled({ code: "auth/network-request-failed" })).toBe(false);
  });

  it("explains an email that already has a password account", () => {
    expect(socialErrorMessage({ code: "auth/account-exists-with-different-credential" }, "apple")).toMatch(
      /already a PowrFit account/
    );
  });

  it("names the provider in the fallback", () => {
    expect(socialErrorMessage(new Error("?"), "google")).toBe("Signing in with Google didn't work. Please try again.");
    expect(socialErrorMessage({ code: "auth/operation-not-allowed" }, "apple")).toMatch(/Apple sign-in isn't available/);
  });
});
