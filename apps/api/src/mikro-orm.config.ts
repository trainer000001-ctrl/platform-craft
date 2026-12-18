import fs from 'node:fs';
import path from 'node:path';
import type { EntitySchema } from '@mikro-orm/core';
import { SqliteDriver, type Options } from '@mikro-orm/sqlite';

export interface CraftOrmOptions {
  entities: EntitySchema<any>[];
  dbName?: string;
}

/**
 * Resolves the SQLite database path safely inside the workspace `.data` directory
 * (or `:memory:` for unit tests) to prevent path traversal outside the app root.
 */
export function resolveSafeDbPath(requestedPath?: string): string {
  if (requestedPath === ':memory:') {
    return ':memory:';
  }
  const baseDataDir = path.resolve(process.cwd(), '.data');
  fs.mkdirSync(baseDataDir, { recursive: true });

  if (!requestedPath || !requestedPath.trim()) {
    return path.join(baseDataDir, 'craft-os.sqlite');
  }

  const candidate = path.resolve(baseDataDir, path.basename(requestedPath.trim()));
  if (!candidate.startsWith(baseDataDir + path.sep)) {
    throw new Error('Invalid CRAFT_DB_PATH: database path must stay within .data directory.');
  }
  return candidate;
}

/**
 * MikroORM configuration factory shared across AddonKernel and CLI/tests.
 * Swap `SqliteDriver` for `PostgreSqlDriver` (`@mikro-orm/postgresql`) when
 * deploying against an external PostgreSQL cluster (see ADR-0002).
 */
export function createMikroOrmConfig(options: CraftOrmOptions): Options {
  const dbName = resolveSafeDbPath(options.dbName ?? process.env.CRAFT_DB_PATH);
  return {
    driver: SqliteDriver,
    dbName,
    entities: options.entities,
    allowGlobalContext: true,
    debug: false,
  };
}
