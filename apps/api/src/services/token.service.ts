import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { LoginUser } from "../repositories/user.repository";

export type TokenClaims = { sub: string; email: string | null };

/** Signs an HS256 JWT: `sub` is the user id, `email` is informational, `exp` comes from the env. */
function issue(user: LoginUser): string {
  return jwt.sign({ email: user.email }, env.JWT_SECRET, {
    algorithm: "HS256",
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN_SECONDS,
  });
}

/** Returns the claims of a valid, unexpired token signed with `JWT_SECRET`, otherwise null. */
function verify(token: string): TokenClaims | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string" || typeof payload.sub !== "string") return null;
    return { sub: payload.sub, email: typeof payload.email === "string" ? payload.email : null };
  } catch {
    return null;
  }
}

export const tokenService = { issue, verify };
