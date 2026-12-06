import type { PasswordResetService } from "../services/password-reset.service";
// Test-only fixtures. `FIXTURE_HASH_2Y` is a `$2y$10$` bcrypt hash of `FIXTURE_PASSWORD`,
// the same shape as the hashes migrated from the legacy PHP system.
export const FIXTURE_PASSWORD = "Passw0rd!";
export const FIXTURE_HASH_2Y = "$2y$10$AEJx23ZjEJDfbRzko1QDg.som1R9Eof71xSysj52fRDXvPMzV1cpu";
export const NOOP_PASSWORD_RESET: PasswordResetService = {
  forgotPassword: async () => ({ ok: true }),
};
