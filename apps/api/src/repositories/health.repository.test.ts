import { describe, expect, it, vi } from "vitest";
import { healthRepository } from "./health.repository";

const fake = vi.hoisted(() => {
  const ds = {
    isInitialized: false,
    initCalls: 0,
    failInit: false,
    async initialize() {
      ds.initCalls++;
      await new Promise((r) => setTimeout(r, 20));
      if (ds.failInit) throw new Error("connection refused");
      ds.isInitialized = true;
      return ds;
    },
    async query() {
      return [{ "?column?": 1 }];
    },
  };
  return ds;
});

vi.mock("../db/data-source", () => ({ dataSource: fake }));
// The real shared initialiser, bound to the fake DataSource, so concurrency and retry are exercised for real.
vi.mock("../db/ensure-initialized", async (importOriginal) => {
  const m = await importOriginal<typeof import("../db/ensure-initialized")>();
  return { ...m, ensureInitialized: m.createEnsureInitialized(fake as never) };
});

describe("healthRepository.ping", () => {
  it("returns false when initialize fails, and retries on the next call", async () => {
    fake.failInit = true;
    await expect(healthRepository.ping()).resolves.toBe(false);
    await expect(healthRepository.ping()).resolves.toBe(false);
    expect(fake.initCalls).toBe(2);
  });

  it("returns true for concurrent calls while initialize is in flight", async () => {
    fake.failInit = false;
    fake.initCalls = 0;
    const results = await Promise.all([healthRepository.ping(), healthRepository.ping(), healthRepository.ping()]);
    expect(results).toEqual([true, true, true]);
    expect(fake.initCalls).toBe(1);
  });
});
