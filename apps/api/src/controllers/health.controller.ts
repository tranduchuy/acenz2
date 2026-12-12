import type { RequestHandler } from "express";
import { HealthResponseSchema, parseOrThrow, type HealthResponse } from "@acenz/shared";
import { healthService } from "../services/health.service";

/** 200 `ok` when the database answers, otherwise 503 `degraded` (a throwing check counts as down). */
const get: RequestHandler = async (_req, res) => {
  let dbUp: boolean;
  try {
    dbUp = await healthService.isDbUp();
  } catch {
    dbUp = false;
  }

  const body: HealthResponse = {
    status: dbUp ? "ok" : "degraded",
    db: dbUp ? "up" : "down",
    timestamp: new Date().toISOString(),
  };
  res.status(dbUp ? 200 : 503).json(parseOrThrow(HealthResponseSchema, body));
};

export const healthController = { get };
