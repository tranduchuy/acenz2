import express, { type ErrorRequestHandler } from "express";
import { authRouter } from "./routes/auth.routes";
import { healthRouter } from "./routes/health.routes";

/** A fresh app on each call (tests build their own); routers and their dependencies are module instances. */
export function createApp(): express.Express {
  const app = express();
  // Before the global JSON parser: the auth router parses its own body and maps errors to login codes.
  app.use("/api/auth", authRouter);
  app.use(express.json());
  app.use("/api", healthRouter);

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: "Internal Server Error" });
  };
  app.use(errorHandler);

  return app;
}
