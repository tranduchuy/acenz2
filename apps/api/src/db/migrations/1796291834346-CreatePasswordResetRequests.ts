import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePasswordResetRequests1796291834346 implements MigrationInterface {
  name = "CreatePasswordResetRequests1796291834346";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "password_reset_requests" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "email" text NOT NULL, "user_id" bigint, "token_hash" text, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_4aa83fc224280f3c94c3e214d65" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_password_reset_requests_token_hash" ON "password_reset_requests"  ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_password_reset_requests_email_created_at" ON "password_reset_requests"  ("email", "created_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_password_reset_requests_email_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_password_reset_requests_token_hash"`);
    await queryRunner.query(`DROP TABLE "password_reset_requests"`);
  }
}
