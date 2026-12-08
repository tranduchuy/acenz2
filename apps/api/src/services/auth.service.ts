import { AUTH_ERROR, type AuthErrorCode } from "@acenz/shared";
import { DUMMY_HASH } from "../constants/auth.constants";
import { hashPassword, verifyPassword } from "../utils/password";
import { tokenService } from "./token.service";
import { userRepository } from "../repositories/user.repository";

export type LoginResult = { ok: true; token: string } | { ok: false; code: AuthErrorCode };

export type RegisterInput = { name: string; email: string; phone: string; password: string };

const INVALID: LoginResult = { ok: false, code: AUTH_ERROR.INVALID_CREDENTIALS };

const EMAIL_EXISTS: LoginResult = { ok: false, code: AUTH_ERROR.EMAIL_EXISTS };

async function login(email: string, password: string): Promise<LoginResult> {
  const user = await userRepository.findByEmail(email.trim());
  if (!user) {
    // Same bcrypt cost as a real check, so response time doesn't reveal which emails exist.
    await verifyPassword(password, DUMMY_HASH);
    return INVALID;
  }
  if (!(await verifyPassword(password, user.passwordHash))) return INVALID;
  // Checked after the password so the lock is only revealed to someone who knows it.
  if (user.isLocked) return { ok: false, code: AUTH_ERROR.ACCOUNT_LOCKED };
  return { ok: true, token: tokenService.issue(user) };
}

async function register({ name, email, phone, password }: RegisterInput): Promise<LoginResult> {
  if (await userRepository.findByEmail(email)) return EMAIL_EXISTS;
  const passwordHash = await hashPassword(password);
  const created = await userRepository.create({ email, passwordHash, firstName: name, phone });
  // Two simultaneous requests can both pass the lookup above; the email unique index decides, and the loser lands here.
  if (!created.ok) return EMAIL_EXISTS;
  return { ok: true, token: tokenService.issue(created.user) };
}

export const authService = { login, register };
