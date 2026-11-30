import { describe, expect, it } from "vitest";

import { verifyErrorMessage } from "./verify-email";

describe("verifyErrorMessage", () => {
  it("explains rate limits and being offline", () => {
    expect(verifyErrorMessage({ code: "auth/too-many-requests" })).toMatch(/Too many emails/);
    expect(verifyErrorMessage({ code: "auth/network-request-failed" })).toMatch(/offline/);
  });

  it("tells a signed-out or removed user to sign in again", () => {
    expect(verifyErrorMessage({ code: "auth/user-token-expired" })).toMatch(/sign in again/);
    expect(verifyErrorMessage({ code: "auth/user-not-found" })).toMatch(/sign in again/);
  });

  it("falls back for anything else", () => {
    expect(verifyErrorMessage(new Error("boom"))).toBe("Something went wrong. Please try again.");
    expect(verifyErrorMessage(null)).toBe("Something went wrong. Please try again.");
  });
});
