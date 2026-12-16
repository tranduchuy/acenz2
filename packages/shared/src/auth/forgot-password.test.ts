import { describe, expect, it } from "vitest";
import { ForgotPasswordRequestSchema } from "./forgot-password";

const codeOf = (body: unknown): string | null => {
  const r = ForgotPasswordRequestSchema.safeParse(body);
  return r.success ? null : (r.error.issues[0]?.message ?? null);
};

describe("ForgotPasswordRequestSchema", () => {
  it("accepts a valid email and trims it", () => {
    expect(ForgotPasswordRequestSchema.parse({ email: " a@x.com " })).toEqual({ email: "a@x.com" });
  });

  it.each([undefined, null, "x", [], {}])("reports AUTH_EMAIL_REQUIRED for the body %j", (body) => {
    expect(codeOf(body)).toBe("AUTH_EMAIL_REQUIRED");
  });

  it.each([
    ["", "AUTH_EMAIL_REQUIRED"],
    ["   ", "AUTH_EMAIL_REQUIRED"],
    [5, "AUTH_EMAIL_REQUIRED"],
    [null, "AUTH_EMAIL_REQUIRED"],
    [undefined, "AUTH_EMAIL_REQUIRED"],
    ["abc", "AUTH_EMAIL_INVALID"],
    ["a@", "AUTH_EMAIL_INVALID"],
    ["@x.com", "AUTH_EMAIL_INVALID"],
    ["a b@x.com", "AUTH_EMAIL_INVALID"],
  ])("with email = %j the code is %s", (email, code) => {
    expect(codeOf({ email })).toBe(code);
  });
});
