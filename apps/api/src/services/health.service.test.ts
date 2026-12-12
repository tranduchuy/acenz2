import { describe, expect, it, vi } from "vitest";
import { healthService } from "./health.service";
import { healthRepository } from "../repositories/health.repository";

vi.mock("../repositories/health.repository");

describe("healthService.isDbUp", () => {
  it.each([true, false])("returns what the ping returns (%s)", async (up) => {
    vi.mocked(healthRepository.ping).mockResolvedValue(up);
    await expect(healthService.isDbUp()).resolves.toBe(up);
  });
});
