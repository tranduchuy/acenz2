import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HealthResponseSchema } from "@acenz/shared";
import { healthRouter } from "./health.routes";
import { healthService } from "../services/health.service";

vi.mock("../services/health.service");

beforeEach(() => vi.resetAllMocks());

const app = () => express().use("/api", healthRouter);

describe("GET /api/health", () => {
  it("returns 200 ok when db is up", async () => {
    vi.mocked(healthService.isDbUp).mockResolvedValue(true);
    const res = await request(app()).get("/api/health");
    expect(res.status).toBe(200);
    expect(HealthResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.db).toBe("up");
    expect(res.body.status).toBe("ok");
  });

  it("returns 503 when db check fails", async () => {
    vi.mocked(healthService.isDbUp).mockResolvedValue(false);
    const res = await request(app()).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body.status).toBe("degraded");
    expect(res.body.db).toBe("down");
  });

  it("returns 503 when db check throws", async () => {
    vi.mocked(healthService.isDbUp).mockRejectedValue(new Error("connection refused"));
    const res = await request(app()).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body.db).toBe("down");
  });
});
