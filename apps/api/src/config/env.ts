import { z } from "zod";

const DEV_WEB_APP_URL = "http://localhost:5173";

const EnvSchema = z
  .object({
    DATABASE_URL: z.string().min(1),
    API_PORT: z.coerce.number().int().positive().default(3000),
    JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
    JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(3600),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /** Resend API key. Empty in development/test: the reset link is printed to the console instead. */
    RESEND_API_KEY: z.string().default(""),
    /** Sender, e.g. `ACENZ <no-reply@acenz.vn>`. */
    EMAIL_FROM: z.string().default(""),
    /**
     * Base URL of the web app, used in emailed links. Required in production; elsewhere it falls
     * back to the Vite dev server. A trailing slash is removed.
     */
    WEB_APP_URL: z.url().optional(),
  })
  .superRefine((env, ctx) => {
    const production = env.NODE_ENV === "production";
    if (production && !env.WEB_APP_URL) {
      ctx.addIssue({ code: "custom", path: ["WEB_APP_URL"], message: "required in production" });
    }
    if (production && !env.RESEND_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["RESEND_API_KEY"], message: "required in production" });
    }
    if ((production || env.RESEND_API_KEY) && !env.EMAIL_FROM) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_FROM"],
        message: "required when sending email",
      });
    }
  })
  .transform((env) => ({
    ...env,
    WEB_APP_URL: (env.WEB_APP_URL ?? DEV_WEB_APP_URL).replace(/\/+$/, ""),
  }));

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(source: Record<string, string | undefined>): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((i) => String(i.path[0])))];
    throw new Error(`Invalid environment variables: ${keys.join(", ")}`);
  }
  return result.data;
}

/** Parses the environment; on failure prints only the message (no stack) and exits 1. */
export function exitOnInvalidEnv(
  source: Record<string, string | undefined>,
  exit: (code: number) => never = process.exit,
  log: (message: string) => void = console.error,
): Env {
  try {
    return loadEnv(source);
  } catch (err) {
    log((err as Error).message);
    return exit(1);
  }
}

export const env: Env = exitOnInvalidEnv(process.env);
