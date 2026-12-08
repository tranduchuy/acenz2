import express, { type ErrorRequestHandler } from "express";
import { createAuthController } from "./controllers/auth.controller";
import type { AuthService } from "./services/auth.service";
import { createAuthRouter } from "./routes/auth.routes";
import { healthRouter } from "./routes/health.routes";
import type { PasswordResetService } from "./services/password-reset.service";

export function createApp(deps: {
  authService: AuthService;
  passwordResetService: PasswordResetService;
}): express.Express {
  const app = express();
  // Before the global JSON parser: the auth router parses its own body and maps errors to login codes.
  app.use(
    "/api/auth",
    createAuthRouter(createAuthController(deps.authService, deps.passwordResetService)),
  );
  app.use(express.json());
  app.use("/api", healthRouter);

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: "Internal Server Error" });
  };
  app.use(errorHandler);

  return app;
}
