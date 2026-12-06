import { describe, expect, it, vi } from "vitest";
import type { LoginUser } from "../repositories/user.repository";
import { createPasswordResetService } from "./password-reset.service";

const NOW = new Date("2026-12-05T10:00:00.000Z");
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const user = (over: Partial<LoginUser> = {}): LoginUser => ({
  id: "42",
  email: "a@x.com",
  passwordHash: "bcrypt-hash",
  isLocked: false,
  ...over,
});

// The mail is sent without waiting, so a failure is logged one tick later.
const flush = () => new Promise((resolve) => setImmediate(resolve));

function setup(
  opts: {
    found?: LoginUser | null;
    count?: number;
    sendFails?: boolean;
    createFails?: boolean;
  } = {},
) {
  const findUserByEmail = vi.fn(async (_email: string) =>
    opts.found === undefined ? user() : opts.found,
  );
  const countResetRequestsSince = vi.fn(async (_email: string, _since: Date) => opts.count ?? 0);
  const createResetRequest = vi.fn(async (_input: unknown) => {
    if (opts.createFails) throw new Error("db down");
  });
  const sendResetEmail = vi.fn(async (_to: string, _link: string) => {
    if (opts.sendFails) throw new Error("resend 500");
  });
  const logError = vi.fn((_message: string) => {});
  const { forgotPassword } = createPasswordResetService({
    findUserByEmail,
    countResetRequestsSince,
    createResetRequest,
    generateToken: () => "TOKEN",
    hashToken: () => "HASHED",
    sendResetEmail,
    logError,
    webAppUrl: "https://app.acenz.test",
    now: () => NOW,
  });
  return {
    forgotPassword,
    findUserByEmail,
    countResetRequestsSince,
    createResetRequest,
    sendResetEmail,
    logError,
  };
}

describe("forgotPassword", () => {
  it("for an eligible account: stores the hash, sends one mail with the link, answers ok", async () => {
    const s = setup();
    await expect(s.forgotPassword("a@x.com")).resolves.toEqual({ ok: true });
    expect(s.createResetRequest).toHaveBeenCalledWith({
      email: "a@x.com",
      userId: "42",
      tokenHash: "HASHED",
      expiresAt: new Date(NOW.getTime() + 30 * MINUTE),
    });
    expect(s.sendResetEmail).toHaveBeenCalledTimes(1);
    expect(s.sendResetEmail).toHaveBeenCalledWith(
      "a@x.com",
      "https://app.acenz.test/reset-password?token=TOKEN",
    );
  });

  it("never stores the token itself", async () => {
    const s = setup();
    await s.forgotPassword("a@x.com");
    expect(JSON.stringify(s.createResetRequest.mock.calls)).not.toContain("TOKEN");
  });

  it("works with the trimmed email", async () => {
    const s = setup();
    await s.forgotPassword("  a@x.com ");
    expect(s.findUserByEmail).toHaveBeenCalledWith("a@x.com");
    expect(s.countResetRequestsSince.mock.calls[0]![0]).toBe("a@x.com");
  });

  it("counts the requests of the last 24 hours", async () => {
    const s = setup();
    await s.forgotPassword("a@x.com");
    expect(s.countResetRequestsSince.mock.calls[0]![1]).toEqual(
      new Date(NOW.getTime() - 24 * HOUR),
    );
  });

  it("blocks the third request: limit code, nothing stored, no mail", async () => {
    const s = setup({ count: 2 });
    await expect(s.forgotPassword("a@x.com")).resolves.toEqual({
      ok: false,
      code: "AUTH_RESET_LIMIT_EXCEEDED",
    });
    expect(s.createResetRequest).not.toHaveBeenCalled();
    expect(s.sendResetEmail).not.toHaveBeenCalled();
  });

  it("allows the request when only one is inside the window", async () => {
    const s = setup({ count: 1 });
    await expect(s.forgotPassword("a@x.com")).resolves.toEqual({ ok: true });
    expect(s.sendResetEmail).toHaveBeenCalledTimes(1);
  });

  it("applies the limit to an email with no account too", async () => {
    const s = setup({ found: null, count: 2 });
    await expect(s.forgotPassword("nobody@x.com")).resolves.toEqual({
      ok: false,
      code: "AUTH_RESET_LIMIT_EXCEEDED",
    });
  });

  it("for an unknown email: stores a row without user or token, no mail, same answer", async () => {
    const s = setup({ found: null });
    await expect(s.forgotPassword("nobody@x.com")).resolves.toEqual({ ok: true });
    expect(s.createResetRequest).toHaveBeenCalledWith({
      email: "nobody@x.com",
      userId: null,
      tokenHash: null,
      expiresAt: new Date(NOW.getTime() + 30 * MINUTE),
    });
    expect(s.sendResetEmail).not.toHaveBeenCalled();
  });

  it("for a locked account: no token, no mail, same answer", async () => {
    const s = setup({ found: user({ isLocked: true }) });
    await expect(s.forgotPassword("a@x.com")).resolves.toEqual({ ok: true });
    expect(s.createResetRequest).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null, tokenHash: null }),
    );
    expect(s.sendResetEmail).not.toHaveBeenCalled();
  });

  it("sends a mail to an account that has no password yet", async () => {
    const s = setup({ found: user({ passwordHash: null }) });
    await s.forgotPassword("a@x.com");
    expect(s.sendResetEmail).toHaveBeenCalledTimes(1);
  });

  it("still answers ok when the mail fails, and logs it without the token or the link", async () => {
    const s = setup({ sendFails: true });
    await expect(s.forgotPassword("a@x.com")).resolves.toEqual({ ok: true });
    await flush();
    expect(s.logError).toHaveBeenCalledTimes(1);
    const message = s.logError.mock.calls[0]![0];
    expect(message).toContain("resend 500");
    expect(message).not.toContain("TOKEN");
    expect(message).not.toContain("reset-password");
  });

  it("lets a database failure through and sends nothing", async () => {
    const s = setup({ createFails: true });
    await expect(s.forgotPassword("a@x.com")).rejects.toThrow("db down");
    expect(s.sendResetEmail).not.toHaveBeenCalled();
  });
});
