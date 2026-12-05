import { describe, expect, it } from "vitest";
import { IsNull } from "typeorm";
import {
  createCountResetRequestsSince,
  createCreateResetRequest,
} from "./password-reset.repository";

describe("createCountResetRequestsSince", () => {
  function fakes(opts: { failInit?: boolean; count?: number } = {}) {
    const calls: string[] = [];
    const queries: unknown[] = [];
    const ds = {
      getRepository: () => ({
        count: async (q: unknown) => {
          calls.push("count");
          queries.push(q);
          return opts.count ?? 0;
        },
      }),
    };
    const ensureInitialized = async () => {
      calls.push("ensureInitialized");
      if (opts.failInit) throw new Error("db down");
    };
    return { calls, queries, count: createCountResetRequestsSince(ds as never, ensureInitialized) };
  }

  it("initialises the data source before counting", async () => {
    const { calls, count } = fakes();
    await count("a@x.com", new Date());
    expect(calls).toEqual(["ensureInitialized", "count"]);
  });

  it("rejects without counting when initialisation fails", async () => {
    const { calls, count } = fakes({ failInit: true });
    await expect(count("a@x.com", new Date())).rejects.toThrow("db down");
    expect(calls).toEqual(["ensureInitialized"]);
  });

  it("returns the number the repository counted", async () => {
    const { count } = fakes({ count: 2 });
    await expect(count("a@x.com", new Date())).resolves.toBe(2);
  });

  it("filters on the exact email as given", async () => {
    const { queries, count } = fakes();
    await count("a@x.com", new Date());
    expect(queries[0]).toMatchObject({ where: { email: "a@x.com" } });
  });
});

describe("createCreateResetRequest", () => {
  const EXPIRES = new Date("2026-12-05T10:30:00Z");
  const ELIGIBLE = { email: "a@x.com", userId: "42", tokenHash: "abc123", expiresAt: EXPIRES };
  const NO_ACCOUNT = { email: "nobody@x.com", userId: null, tokenHash: null, expiresAt: EXPIRES };

  function fakes(opts: { failInit?: boolean } = {}) {
    const calls: string[] = [];
    const updates: unknown[][] = [];
    const inserts: unknown[][] = [];
    const manager = {
      update: async (...args: unknown[]) => {
        calls.push("update");
        updates.push(args);
      },
      insert: async (...args: unknown[]) => {
        calls.push("insert");
        inserts.push(args);
      },
    };
    const ds = {
      // Like TypeORM: run the callback with an entity manager, resolve with its result.
      transaction: async (work: (m: typeof manager) => Promise<unknown>) => {
        calls.push("transaction");
        return work(manager);
      },
    };
    const ensureInitialized = async () => {
      calls.push("ensureInitialized");
      if (opts.failInit) throw new Error("db down");
    };
    return {
      calls,
      updates,
      inserts,
      create: createCreateResetRequest(ds as never, ensureInitialized),
    };
  }

  it("initialises the data source first, then runs one transaction", async () => {
    const { calls, create } = fakes();
    await create(ELIGIBLE);
    expect(calls.slice(0, 2)).toEqual(["ensureInitialized", "transaction"]);
  });

  it("rejects without opening a transaction when initialisation fails", async () => {
    const { calls, create } = fakes({ failInit: true });
    await expect(create(ELIGIBLE)).rejects.toThrow("db down");
    expect(calls).toEqual(["ensureInitialized"]);
  });

  it("for an account: marks the user's earlier unused requests as used, then inserts", async () => {
    const { calls, updates, create } = fakes();
    await create(ELIGIBLE);
    expect(calls).toEqual(["ensureInitialized", "transaction", "update", "insert"]);
    const [, criteria, change] = updates[0] as [
      unknown,
      Record<string, unknown>,
      Record<string, unknown>,
    ];
    expect(criteria.userId).toBe("42");
    expect(criteria.usedAt).toEqual(IsNull());
    expect(change.usedAt).toBeInstanceOf(Date);
  });

  it("inserts the given columns and no id or createdAt", async () => {
    const { inserts, create } = fakes();
    await create(ELIGIBLE);
    expect(inserts[0]![1]).toEqual({
      email: "a@x.com",
      userId: "42",
      tokenHash: "abc123",
      expiresAt: EXPIRES,
    });
  });

  it("with no account: only inserts, nothing to invalidate", async () => {
    const { calls, inserts, create } = fakes();
    await create(NO_ACCOUNT);
    expect(calls).toEqual(["ensureInitialized", "transaction", "insert"]);
    expect(inserts[0]![1]).toEqual({
      email: "nobody@x.com",
      userId: null,
      tokenHash: null,
      expiresAt: EXPIRES,
    });
  });
});
