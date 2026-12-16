import { describe, expect, it, vi } from "vitest";
import { env, exitOnInvalidEnv, loadEnv } from "./env";

const BASE = {
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  JWT_SECRET: "a-test-secret-that-is-at-least-32-chars",
};

describe("loadEnv", () => {
  it("loadEnv parses valid env", () => {
    const env = loadEnv({
      ...BASE,
      API_PORT: "4000",
      JWT_EXPIRES_IN_SECONDS: "60",
      NODE_ENV: "production",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "ACENZ <no-reply@acenz.test>",
      WEB_APP_URL: "https://app.acenz.test",
    });
    expect(env).toEqual({
      ...BASE,
      API_PORT: 4000,
      JWT_EXPIRES_IN_SECONDS: 60,
      NODE_ENV: "production",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "ACENZ <no-reply@acenz.test>",
      WEB_APP_URL: "https://app.acenz.test",
    });
  });

  it("loadEnv applies defaults", () => {
    const env = loadEnv(BASE);
    expect(env.API_PORT).toBe(3000);
    expect(env.JWT_EXPIRES_IN_SECONDS).toBe(3600);
    expect(env.NODE_ENV).toBe("development");
  });

  it("loadEnv throws listing missing keys", () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({})).toThrow(/JWT_SECRET/);
  });

  it("loadEnv rejects a short JWT_SECRET", () => {
    expect(() => loadEnv({ ...BASE, JWT_SECRET: "short" })).toThrow(/JWT_SECRET/);
  });

  it("loadEnv defaults the email settings", () => {
    const env = loadEnv(BASE);
    expect(env.RESEND_API_KEY).toBe("");
    expect(env.EMAIL_FROM).toBe("");
    expect(env.WEB_APP_URL).toBe("http://localhost:5173");
  });

  it("loadEnv removes a trailing slash from WEB_APP_URL", () => {
    expect(loadEnv({ ...BASE, WEB_APP_URL: "https://app.acenz.test/" }).WEB_APP_URL).toBe(
      "https://app.acenz.test",
    );
  });

  it("loadEnv requires RESEND_API_KEY and EMAIL_FROM in production", () => {
    expect(() => loadEnv({ ...BASE, NODE_ENV: "production" })).toThrow(/RESEND_API_KEY/);
    expect(() => loadEnv({ ...BASE, NODE_ENV: "production", RESEND_API_KEY: "re_x" })).toThrow(
      /EMAIL_FROM/,
    );
  });

  it("loadEnv requires WEB_APP_URL in production, so emailed links never point at localhost", () => {
    const prod = { ...BASE, NODE_ENV: "production", RESEND_API_KEY: "re_x", EMAIL_FROM: "a@acenz.test" };
    expect(() => loadEnv(prod)).toThrow(/WEB_APP_URL/);
    expect(loadEnv({ ...prod, WEB_APP_URL: "https://app.acenz.test" }).WEB_APP_URL).toBe(
      "https://app.acenz.test",
    );
  });

  it("loadEnv lets development and test run without a Resend key", () => {
    expect(loadEnv({ ...BASE, NODE_ENV: "test" }).RESEND_API_KEY).toBe("");
    expect(loadEnv({ ...BASE, NODE_ENV: "development" }).RESEND_API_KEY).toBe("");
  });

  it("loadEnv asks for EMAIL_FROM as soon as a key is set", () => {
    expect(() => loadEnv({ ...BASE, RESEND_API_KEY: "re_x" })).toThrow(/EMAIL_FROM/);
  });
});

describe("exitOnInvalidEnv", () => {
  it("logs only the message and exits 1 for an invalid env", () => {
    const exit = vi.fn() as unknown as (code: number) => never;
    const log = vi.fn();
    exitOnInvalidEnv({}, exit, log);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^Invalid environment variables: .*DATABASE_URL/));
    expect(exit).toHaveBeenCalledWith(1);
  });

  it("returns the parsed env when valid", () => {
    expect(exitOnInvalidEnv(BASE, vi.fn() as never, vi.fn()).API_PORT).toBe(3000);
  });
});

describe("env", () => {
  it("is parsed from the test environment", () => {
    expect(env.JWT_SECRET).toBe("a-test-secret-that-is-at-least-32-chars");
  });
});
