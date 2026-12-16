import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes as 64 hex characters. This is the value that goes in the link. */
export const generateResetToken = (): string => randomBytes(32).toString("hex");

/** SHA-256 of a token, as hex. Only this is stored; the token itself never reaches the database. */
export const hashResetToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");
