import { describe, expect, it, vi } from "vitest";
import { createConsoleMailer, createResendMailer, resetEmailText } from "./mailer.service";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

describe("resetEmailText", () => {
  it("contains the link, the 30 minutes and the ignore line", () => {
    const text = resetEmailText("https://app.acenz.test/reset-password?token=abc");
    expect(text).toContain("https://app.acenz.test/reset-password?token=abc");
    expect(text).toContain("30 phút");
    expect(text).toContain("bỏ qua");
  });
});

describe("createResendMailer", () => {
  it("sends the subject, sender and recipient it was given", async () => {
    send.mockResolvedValueOnce({ data: { id: "1" }, error: null });
    await createResendMailer({ apiKey: "re_x", from: "ACENZ <no-reply@acenz.test>" })(
      "a@x.com",
      "https://l",
    );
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
    const mailer = createResendMailer({ apiKey: "re_x", from: "x" });
    await expect(mailer("a@x.com", "https://l")).rejects.toThrow(/bad domain/);
  });
});

describe("createConsoleMailer", () => {
  it("prints the link and does not send anything", async () => {
    const log = vi.fn();
    await createConsoleMailer(log)("a@x.com", "https://l");
    expect(log).toHaveBeenCalledWith(expect.stringContaining("https://l"));
  });
});
