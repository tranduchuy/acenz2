import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

/**
 * One row per accepted forgot-password request (AZ-59). A row with `userId`/`tokenHash` null means
 * the email had no eligible account: it still counts toward the daily limit, so the limit does not
 * reveal which emails exist. AZ-209 reads and updates this table.
 */
@Entity("password_reset_requests")
@Index("IDX_password_reset_requests_email_created_at", ["email", "createdAt"])
export class PasswordResetRequest {
  /** bigint `GENERATED ALWAYS AS IDENTITY`; the pg driver returns it as a string. Never set on insert. */
  @PrimaryGeneratedColumn("identity", { type: "bigint", generatedIdentity: "ALWAYS" })
  id: string;

  /** The email as typed, trimmed. Stored for every request, including unknown emails. */
  @Column({ type: "text" })
  email: string;

  /** bigint like `users.id` (returned as a string); null when no eligible account. */
  @Column({ name: "user_id", type: "bigint", nullable: true })
  userId: string | null;

  /** SHA-256 hex of the reset token; the token itself is never stored. Null when no eligible account. */
  @Index("UQ_password_reset_requests_token_hash", { unique: true })
  @Column({ name: "token_hash", type: "text", nullable: true })
  tokenHash: string | null;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt: Date;

  /** Set by AZ-209 when the link is used; null while unused. */
  @Column({ name: "used_at", type: "timestamptz", nullable: true })
  usedAt: Date | null;

  @Column({ name: "created_at", type: "timestamptz", default: () => "now()" })
  createdAt: Date;
}
