import "reflect-metadata";
import type { DataSource } from "typeorm";
import { env } from "../config/env";
import { createDataSource } from "./create-data-source";

/**
 * The app's only DataSource. Not connected on import: callers go through `ensureInitialized()`.
 * Also the TypeORM CLI entry (`typeorm -d dist/db/data-source.js ...`), which rejects a file that
 * exports more than one DataSource, so keep this the single export.
 */
export const dataSource: DataSource = createDataSource(env);
