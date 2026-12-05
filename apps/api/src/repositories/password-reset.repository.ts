import { IsNull, MoreThan, type DataSource } from "typeorm";
import { PasswordResetRequest } from "../db/entities/PasswordResetRequest";

export type CountResetRequestsSince = (email: string, since: Date) => Promise<number>;

/**
 * How many requests this email (exact match, as typed) made after `since`. Counts every stored row,
 * including emails with no account, so the daily limit does not reveal which emails exist.
 */
export function createCountResetRequestsSince(
  dataSource: Pick<DataSource, "getRepository">,
  ensureInitialized: () => Promise<void>,
): CountResetRequestsSince {
  return async (email, since) => {
    await ensureInitialized();
    return dataSource
      .getRepository(PasswordResetRequest)
      .count({ where: { email, createdAt: MoreThan(since) } });
  };
}

export type NewResetRequest = {
  email: string;
  /** null when no eligible account. */
  userId: string | null;
  /** SHA-256 hex of the token; null when no eligible account. */
  tokenHash: string | null;
  expiresAt: Date;
};
export type CreateResetRequest = (input: NewResetRequest) => Promise<void>;

/**
 * Stores one request. For an eligible user it first marks that user's earlier unused requests as used,
 * in the same transaction, so only the newest link works.
 */
export function createCreateResetRequest(
  dataSource: Pick<DataSource, "transaction">,
  ensureInitialized: () => Promise<void>,
): CreateResetRequest {
  return async ({ email, userId, tokenHash, expiresAt }) => {
    await ensureInitialized();
    await dataSource.transaction(async (manager) => {
      if (userId !== null) {
        await manager.update(
          PasswordResetRequest,
          { userId, usedAt: IsNull() },
          { usedAt: new Date() },
        );
      }
      await manager.insert(PasswordResetRequest, { email, userId, tokenHash, expiresAt });
    });
  };
}
