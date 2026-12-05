import { Resend } from "resend";
import type { SendResetEmail } from "./password-reset.service";

export const RESET_EMAIL_SUBJECT = "Đặt lại mật khẩu ACENZ";

export function resetEmailText(link: string): string {
  return [
    "Xin chào,",
    "",
    "Bạn vừa yêu cầu đặt lại mật khẩu ACENZ. Bấm vào link bên dưới để đặt mật khẩu mới:",
    link,
    "",
    "Link có hiệu lực trong 30 phút.",
    "Nếu bạn không yêu cầu, hãy bỏ qua email này.",
  ].join("\n");
}

/** Sends through Resend. Resend reports API errors in the result instead of throwing, so turn them into a throw. */
export function createResendMailer(opts: { apiKey: string; from: string }): SendResetEmail {
  const resend = new Resend(opts.apiKey);
  return async (to, link) => {
    const { error } = await resend.emails.send({
      from: opts.from,
      to,
      subject: RESET_EMAIL_SUBJECT,
      text: resetEmailText(link),
    });
    if (error) throw new Error(`Resend rejected the email (${error.name}): ${error.message}`);
  };
}

/** Development/test without a key: print the link instead of sending anything. */
export function createConsoleMailer(log: (message: string) => void = console.log): SendResetEmail {
  return async (to, link) => {
    log(`[mail not sent: no RESEND_API_KEY] Password reset for ${to}: ${link}`);
  };
}
