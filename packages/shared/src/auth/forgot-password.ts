import { z } from "zod";
import { AUTH_ERROR } from "./login";
import { EmailSchema } from "./register";

export const ForgotPasswordRequestSchema = z.object(
  { email: EmailSchema },
  { error: AUTH_ERROR.EMAIL_REQUIRED },
);

export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;
