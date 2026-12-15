import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

export type DbHandle = ReturnType<typeof drizzle<typeof schema>>;

export function createDb(databaseUrl: string): {
  db: DbHandle;
  pool: pg.Pool;
} {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  const db = drizzle(pool, { schema });
  return { db, pool };
}
