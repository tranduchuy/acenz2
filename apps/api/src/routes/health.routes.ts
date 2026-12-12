import { Router } from "express";
import { healthController } from "../controllers/health.controller";

/** Mounted at `/api`. */
export const healthRouter: Router = Router();

healthRouter.get("/health", healthController.get);
