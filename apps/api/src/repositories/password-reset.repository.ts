import { IsNull, MoreThan } from "typeorm";
import { dataSource } from "../db/data-source";
import { PasswordResetRequest } from "../db/entities/PasswordResetRequest";
import { ensureInitialized } from "../db/ensure-initialized";

export type NewResetRequest = {
  email: string;
  /** null when no eligible account. */
  userId: string | null;
  /** SHA-256 hex of the token; null when no eligible account. */
  tokenHash: string | null;
  expiresAt: Date;
};

/**
 * How many requests this email (exact match, as typed) made after `since`. Counts every stored row,
 * including emails with no account, so the daily limit does not reveal which emails exist.
 */
async function countSince(email: string, since: Date): Promise<number> {
  await ensureInitialized();
  return dataSource.getRepository(PasswordResetRequest).count({ where: { email, createdAt: MoreThan(since) } });
}

/**
 * Stores one request. For an eligible user it first marks that user's earlier unused requests as used,
 * in the same transaction, so only the newest link works.
 */
async function create({ email, userId, tokenHash, expiresAt }: NewResetRequest): Promise<void> {
  await ensureInitialized();
  await dataSource.transaction(async (manager) => {
    if (userId !== null) {
      await manager.update(PasswordResetRequest, { userId, usedAt: IsNull() }, { usedAt: new Date() });
    }
    await manager.insert(PasswordResetRequest, { email, userId, tokenHash, expiresAt });
  });
}

export const passwordResetRepository = { countSince, create };
