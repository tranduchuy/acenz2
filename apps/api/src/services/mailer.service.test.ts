import { beforeEach, describe, expect, it, vi } from "vitest";
import { PASSWORD_RESET_TOKEN_TTL_MS } from "../constants/auth.constants";
import { resetEmailText } from "./mailer.service";

const { send, Resend } = vi.hoisted(() => {
  const send = vi.fn();
  const Resend = vi.fn(function (this: { emails: unknown }) {
    this.emails = { send };
  });
  return { send, Resend };
});
vi.mock("resend", () => ({ Resend }));

/** Loads a fresh mailerService for the given env: the transport is chosen once, at import. */
async function mailerWith(env: { RESEND_API_KEY: string; EMAIL_FROM: string }) {
  vi.resetModules();
  vi.doMock("../config/env", () => ({ env }));
  return (await import("./mailer.service.js")).mailerService;
}

beforeEach(() => {
  send.mockReset();
  Resend.mockClear();
});

describe("resetEmailText", () => {
  it("contains the link, the token lifetime and the ignore line", () => {
    const text = resetEmailText("https://app.acenz.test/reset-password?token=abc");
    expect(text).toContain("https://app.acenz.test/reset-password?token=abc");
    expect(text).toContain(`${PASSWORD_RESET_TOKEN_TTL_MS / 3_600_000} giờ`);
    expect(text).toContain("bỏ qua");
  });
});

describe("mailerService with RESEND_API_KEY", () => {
  const ENV = { RESEND_API_KEY: "re_x", EMAIL_FROM: "ACENZ <no-reply@acenz.test>" };

  it("sends through Resend with the key, subject, sender and recipient", async () => {
    send.mockResolvedValueOnce({ data: { id: "1" }, error: null });
    const mailer = await mailerWith(ENV);
    await mailer.sendResetEmail("a@x.com", "https://l");
    expect(Resend).toHaveBeenCalledWith("re_x");
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "ACENZ <no-reply@acenz.test>",
        to: "a@x.com",
        subject: "Đặt lại mật khẩu ACENZ",
      }),
    );
  });

  it("throws when Resend answers with an error", async () => {
    send.mockResolvedValueOnce({
      data: null,
      error: { name: "validation_error", message: "bad domain" },
    });
    const mailer = await mailerWith(ENV);
    await expect(mailer.sendResetEmail("a@x.com", "https://l")).rejects.toThrow(/bad domain/);
  });
});

describe("mailerService without RESEND_API_KEY", () => {
  it("prints the link and does not send anything", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const mailer = await mailerWith({ RESEND_API_KEY: "", EMAIL_FROM: "" });
    await mailer.sendResetEmail("a@x.com", "https://l");
    expect(log).toHaveBeenCalledWith(expect.stringContaining("https://l"));
    expect(Resend).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
