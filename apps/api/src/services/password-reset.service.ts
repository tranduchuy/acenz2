import { AUTH_ERROR, type AuthErrorCode } from "@acenz/shared";
import {
  PASSWORD_RESET_REQUESTS_PER_EMAIL_LIMIT,
  PASSWORD_RESET_TOKEN_TTL_MS,
  PASSWORD_RESET_WINDOW_MS,
} from "../constants/auth.constants";
import type {
  CountResetRequestsSince,
  CreateResetRequest,
} from "../repositories/password-reset.repository";
import type { FindUserByEmail } from "../repositories/user.repository";

export type ForgotPasswordResult = { ok: true } | { ok: false; code: AuthErrorCode };
export type ForgotPasswordFn = (email: string) => Promise<ForgotPasswordResult>;
export type SendResetEmail = (to: string, link: string) => Promise<void>;

export interface PasswordResetServiceDeps {
  findUserByEmail: FindUserByEmail;
  countResetRequestsSince: CountResetRequestsSince;
  createResetRequest: CreateResetRequest;
  generateToken: () => string;
  hashToken: (token: string) => string;
  sendResetEmail: SendResetEmail;
  /** Gets only a plain message; never pass it a token or a link. */
  logError: (message: string) => void;
  /** `WEB_APP_URL`, without a trailing slash. */
  webAppUrl: string;
  now: () => Date;
}

export interface PasswordResetService {
  forgotPassword: ForgotPasswordFn;
}

const OK: ForgotPasswordResult = { ok: true };
const LIMIT_EXCEEDED: ForgotPasswordResult = {
  ok: false,
  code: AUTH_ERROR.RESET_LIMIT_EXCEEDED,
};

export function createPasswordResetService(deps: PasswordResetServiceDeps): PasswordResetService {
  const forgotPassword: ForgotPasswordFn = async (rawEmail) => {
    const email = rawEmail.trim();
    const now = deps.now();

    // Counts every stored request for this email, with or without an account, so the limit
    // gives the same answer for known and unknown emails. A blocked request is not stored.
    const since = new Date(now.getTime() - PASSWORD_RESET_WINDOW_MS);
    if (
      (await deps.countResetRequestsSince(email, since)) >= PASSWORD_RESET_REQUESTS_PER_EMAIL_LIMIT
    ) {
      return LIMIT_EXCEEDED;
    }

    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);
    const user = await deps.findUserByEmail(email);

    // A deleted user never comes back from findUserByEmail. A locked user or an unknown email
    // is stored (it counts toward the limit) but gets no token and no mail, and the same answer.
    if (!user || user.isLocked) {
      await deps.createResetRequest({ email, userId: null, tokenHash: null, expiresAt });
      return OK;
    }

    const token = deps.generateToken();
    await deps.createResetRequest({
      email,
      userId: user.id,
      tokenHash: deps.hashToken(token),
      expiresAt,
    });

    // Not awaited: waiting for Resend only for real accounts would make this endpoint slower for
    // them, and the response time would reveal which emails exist. A failure is only logged.
    void deps
      .sendResetEmail(email, `${deps.webAppUrl}/reset-password?token=${token}`)
      .catch((err: unknown) => {
        deps.logError(
          `Could not send the password reset email: ${err instanceof Error ? err.message : "unknown error"}`,
        );
      });
    return OK;
  };

  return { forgotPassword };
}
