import { IsNull } from "typeorm";
import { dataSource } from "../db/data-source";
import { User } from "../db/entities/User";
import { ensureInitialized } from "../db/ensure-initialized";

export type LoginUser = Pick<User, "id" | "email" | "passwordHash" | "isLocked">;
export type NewUser = { email: string; passwordHash: string; firstName: string; phone: string };
export type CreateUserResult = { ok: true; user: LoginUser } | { ok: false; reason: "email-exists" };

/** The unique index on `lower(email)`; it also counts soft-deleted users. */
const EMAIL_UNIQUE_INDEX = "users_email_lower_key";

const isEmailTaken = (err: unknown): boolean => {
  const driverError = (err as { driverError?: { code?: string; constraint?: string } } | null)?.driverError;
  return driverError?.code === "23505" && driverError.constraint === EMAIL_UNIQUE_INDEX;
};

/**
 * A fresh error with only the message and the Postgres code. TypeORM's own error also carries the query
 * parameters, which include the password hash, and Node prints them when the error is logged.
 */
const insertFailure = (err: unknown): Error => {
  const driverError = (err as { driverError?: { code?: string; message?: string } } | null)?.driverError;
  const message = err instanceof Error ? err.message : (driverError?.message ?? "unknown error");
  return new Error(`Could not create the user${driverError?.code ? ` (Postgres ${driverError.code})` : ""}: ${message}`);
};

/** Exact-match lookup of a non-deleted user. Initialises the DataSource first if needed. */
async function findByEmail(email: string): Promise<LoginUser | null> {
  await ensureInitialized();
  return dataSource.getRepository(User).findOne({
    where: { email, deletedAt: IsNull() },
    select: { id: true, email: true, passwordHash: true, isLocked: true },
  });
}

/**
 * Inserts a student account (`role = 'student'`, not locked). The database generates the id.
 * A violation of the email unique index becomes `{ ok: false, reason: "email-exists" }`, which is
 * what makes two simultaneous registrations with one email safe; any other failure is rethrown as a
 * clean error (see `insertFailure`) so the hash never reaches the logs.
 */
async function create({ email, passwordHash, firstName, phone }: NewUser): Promise<CreateUserResult> {
  await ensureInitialized();
  try {
    const result = await dataSource
      .getRepository(User)
      .insert({ email, passwordHash, firstName, phone, role: "student", isLocked: false });
    const id = String((result.identifiers[0] as { id: string | number }).id);
    return { ok: true, user: { id, email, passwordHash, isLocked: false } };
  } catch (err) {
    if (isEmailTaken(err)) return { ok: false, reason: "email-exists" };
    throw insertFailure(err);
  }
}

export const userRepository = { findByEmail, create };
