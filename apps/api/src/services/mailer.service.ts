import { Resend } from "resend";
import { env } from "../config/env";
import { PASSWORD_RESET_TOKEN_TTL_MS } from "../constants/auth.constants";

export type SendResetEmail = (to: string, link: string) => Promise<void>;

export const RESET_EMAIL_SUBJECT = "Đặt lại mật khẩu ACENZ";

export function resetEmailText(link: string): string {
  const hours = PASSWORD_RESET_TOKEN_TTL_MS / (60 * 60 * 1000);
  return [
    "Xin chào,",
    "",
    "Bạn vừa yêu cầu đặt lại mật khẩu ACENZ. Bấm vào link bên dưới để đặt mật khẩu mới:",
    link,
    "",
    `Link có hiệu lực trong ${hours} giờ.`,
    "Nếu bạn không yêu cầu, hãy bỏ qua email này.",
  ].join("\n");
}

/** Sends through Resend. Resend reports API errors in the result instead of throwing, so turn them into a throw. */
function resendSender(apiKey: string, from: string): SendResetEmail {
  const resend = new Resend(apiKey);
  return async (to, link) => {
    const { error } = await resend.emails.send({ from, to, subject: RESET_EMAIL_SUBJECT, text: resetEmailText(link) });
    if (error) throw new Error(`Resend rejected the email (${error.name}): ${error.message}`);
  };
}

/** Development/test without a key: print the link instead of sending anything. */
const consoleSender: SendResetEmail = async (to, link) => {
  console.log(`[mail not sent: no RESEND_API_KEY] Password reset for ${to}: ${link}`);
};

/** The transport is chosen once, from `env`: Resend when `RESEND_API_KEY` is set, otherwise the console. */
const sendResetEmail: SendResetEmail = env.RESEND_API_KEY
  ? resendSender(env.RESEND_API_KEY, env.EMAIL_FROM)
  : consoleSender;

export const mailerService = { sendResetEmail };
