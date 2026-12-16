import { dataSource } from "../db/data-source";
import { ensureInitialized } from "../db/ensure-initialized";

/** True when the database answers `SELECT 1`; any failure (including a failed initialise) is false. */
async function ping(): Promise<boolean> {
  try {
    await ensureInitialized();
    await dataSource.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

export const healthRepository = { ping };
