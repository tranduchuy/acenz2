import express, { Router } from "express";
import { authController } from "../controllers/auth.controller";

/** Mounted at `/api/auth`. Parses its own JSON so body errors map to auth codes, not the app's generic 500. */
export const authRouter: Router = Router();

authRouter.use(express.json());
authRouter.post("/login", authController.login);
authRouter.post("/register", authController.register);
authRouter.post("/forgot-password", authController.forgotPassword);
authRouter.use(authController.handleError);
