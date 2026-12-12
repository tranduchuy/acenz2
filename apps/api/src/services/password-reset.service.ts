import { AUTH_ERROR, type AuthErrorCode } from "@acenz/shared";
import { env } from "../config/env";
import {
  PASSWORD_RESET_REQUESTS_PER_EMAIL_LIMIT,
  PASSWORD_RESET_TOKEN_TTL_MS,
  PASSWORD_RESET_WINDOW_MS,
} from "../constants/auth.constants";
import { passwordResetRepository } from "../repositories/password-reset.repository";
import { userRepository } from "../repositories/user.repository";
import { generateResetToken, hashResetToken } from "../utils/reset-token";
import { mailerService } from "./mailer.service";

export type ForgotPasswordResult = { ok: true } | { ok: false; code: AuthErrorCode };

const OK: ForgotPasswordResult = { ok: true };
const LIMIT_EXCEEDED: ForgotPasswordResult = { ok: false, code: AUTH_ERROR.RESET_LIMIT_EXCEEDED };

async function forgotPassword(rawEmail: string): Promise<ForgotPasswordResult> {
  const email = rawEmail.trim();
  const now = new Date();

  // Counts every stored request for this email, with or without an account, so the limit
  // gives the same answer for known and unknown emails. A blocked request is not stored.
  const since = new Date(now.getTime() - PASSWORD_RESET_WINDOW_MS);
  if ((await passwordResetRepository.countSince(email, since)) >= PASSWORD_RESET_REQUESTS_PER_EMAIL_LIMIT) {
    return LIMIT_EXCEEDED;
  }

  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);
  const user = await userRepository.findByEmail(email);

  // A deleted user never comes back from findByEmail. A locked user or an unknown email
  // is stored (it counts toward the limit) but gets no token and no mail, and the same answer.
  if (!user || user.isLocked) {
    await passwordResetRepository.create({ email, userId: null, tokenHash: null, expiresAt });
    return OK;
  }

  const token = generateResetToken();
  await passwordResetRepository.create({ email, userId: user.id, tokenHash: hashResetToken(token), expiresAt });

  // Not awaited: waiting for Resend only for real accounts would make this endpoint slower for
  // them, and the response time would reveal which emails exist. A failure is only logged,
  // with a plain message: never the token or the link.
  void mailerService.sendResetEmail(email, `${env.WEB_APP_URL}/reset-password?token=${token}`).catch((err: unknown) => {
    console.error(`Could not send the password reset email: ${err instanceof Error ? err.message : "unknown error"}`);
  });
  return OK;
}

export const passwordResetService = { forgotPassword };
