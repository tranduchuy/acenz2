import { inspect } from "node:util";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { userRepository } from "./user.repository";

const db = vi.hoisted(() => ({ repo: {} as Record<string, unknown>, calls: [] as string[], failInit: false }));
vi.mock("../db/data-source", () => ({ dataSource: { getRepository: () => db.repo } }));
vi.mock("../db/ensure-initialized", () => ({
  ensureInitialized: async () => {
    db.calls.push("ensureInitialized");
    if (db.failInit) throw new Error("db down");
  },
}));

beforeEach(() => {
  db.repo = {};
  db.calls = [];
  db.failInit = false;
});

function fakes(opts: { failInit?: boolean } = {}) {
  db.failInit = !!opts.failInit;
  db.repo = {
    findOne: async () => {
      db.calls.push("findOne");
      return null;
    },
  };
  return { calls: db.calls, find: userRepository.findByEmail };
}

describe("userRepository.findByEmail", () => {
  it("initialises the data source before querying", async () => {
    const { calls, find } = fakes();
    await find("a@x.com");
    expect(calls).toEqual(["ensureInitialized", "findOne"]);
  });

  it("rejects without querying when initialisation fails", async () => {
    const { calls, find } = fakes({ failInit: true });
    await expect(find("a@x.com")).rejects.toThrow("db down");
    expect(calls).toEqual(["ensureInitialized"]);
  });
});

const NEW_USER = { email: "a@x.com", passwordHash: "hash", firstName: "Nguyen Van A", phone: "0901234567" };

function insertFakes(opts: { insert?: () => Promise<unknown>; failInit?: boolean } = {}) {
  db.failInit = !!opts.failInit;
  const inserted: unknown[] = [];
  db.repo = {
    insert: async (values: unknown) => {
      db.calls.push("insert");
      inserted.push(values);
      return opts.insert ? opts.insert() : { identifiers: [{ id: "42" }] };
    },
  };
  return { calls: db.calls, inserted, create: userRepository.create };
}

describe("userRepository.create", () => {
  it("initialises the data source, then inserts, and returns the new user", async () => {
    const { calls, create } = insertFakes();
    await expect(create(NEW_USER)).resolves.toEqual({
      ok: true,
      user: { id: "42", email: "a@x.com", passwordHash: "hash", isLocked: false },
    });
    expect(calls).toEqual(["ensureInitialized", "insert"]);
  });

  it("inserts a student with the given columns and no id", async () => {
    const { inserted, create } = insertFakes();
    await create(NEW_USER);
    expect(inserted).toEqual([
      { email: "a@x.com", passwordHash: "hash", firstName: "Nguyen Van A", phone: "0901234567", role: "student", isLocked: false },
    ]);
  });

  it("reports email-exists when the email unique index rejects the insert", async () => {
    const { create } = insertFakes({
      insert: () => Promise.reject({ driverError: { code: "23505", constraint: "users_email_lower_key" } }),
    });
    await expect(create(NEW_USER)).resolves.toEqual({ ok: false, reason: "email-exists" });
  });

  it("fails with an error naming the Postgres code for a unique violation of another constraint", async () => {
    const err = { driverError: { code: "23505", constraint: "users_slug_key", message: "duplicate key value" } };
    const { create } = insertFakes({ insert: () => Promise.reject(err) });
    await expect(create(NEW_USER)).rejects.toThrow(/23505/);
  });

  it("fails with the original message for any other failure", async () => {
    const { create } = insertFakes({ insert: () => Promise.reject(new Error("connection reset")) });
    await expect(create(NEW_USER)).rejects.toThrow(/connection reset/);
  });

  // TypeORM's QueryFailedError keeps the query parameters, and Node prints them when the error is logged.
  // The insert parameters include the bcrypt hash, so what is thrown must not carry them.
  it("never lets the password hash travel with a failed insert", async () => {
    const hash = "$2b$10$SECRETHASHSECRETHASHSECRETHASHSECRETHASHSECRETHASHSECRE";
    const failure = Object.assign(new Error("connection reset"), {
      query: "INSERT INTO users(...) VALUES ($1, $2)",
      parameters: ["a@x.com", hash],
      driverError: { code: "08006", parameters: [hash] },
    });
    const { create } = insertFakes({ insert: () => Promise.reject(failure) });
    const thrown = await create({ ...NEW_USER, passwordHash: hash }).catch((e: unknown) => e);
    expect(thrown).toBeInstanceOf(Error);
    expect(inspect(thrown, { depth: 10 })).not.toContain(hash);
    expect(JSON.stringify(thrown, Object.getOwnPropertyNames(thrown))).not.toContain(hash);
  });

  it("rejects without inserting when initialisation fails", async () => {
    const { calls, create } = insertFakes({ failInit: true });
    await expect(create(NEW_USER)).rejects.toThrow("db down");
    expect(calls).toEqual(["ensureInitialized"]);
  });
});
