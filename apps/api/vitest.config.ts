import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Modules read `env` at import time; tests never use the real .env.
    env: {
      DATABASE_URL: "postgres://test:test@localhost:5432/test",
      JWT_SECRET: "a-test-secret-that-is-at-least-32-chars",
      JWT_EXPIRES_IN_SECONDS: "3600",
      NODE_ENV: "test",
    },
  },
});
