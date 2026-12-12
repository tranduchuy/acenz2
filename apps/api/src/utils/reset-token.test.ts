import { describe, expect, it } from "vitest";
import { generateResetToken, hashResetToken } from "./reset-token";

describe("generateResetToken", () => {
  it("returns 64 hex characters", () => {
    expect(generateResetToken()).toMatch(/^[0-9a-f]{64}$/);
  });

  it("returns a different token every time", () => {
    expect(generateResetToken()).not.toBe(generateResetToken());
  });
});

describe("hashResetToken", () => {
  it("returns the SHA-256 of the token as hex", () => {
    expect(hashResetToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("is stable and is not the token itself", () => {
    const token = generateResetToken();
    expect(hashResetToken(token)).toBe(hashResetToken(token));
    expect(hashResetToken(token)).not.toBe(token);
  });
});
