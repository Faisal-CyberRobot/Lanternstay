import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

function open() {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "lanternstay.db");
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file, { timeout: 5000 });
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "server", "db", "migrations") });
  return db;
}

export type Db = ReturnType<typeof open>;
const globalDb = globalThis as unknown as { lanternstay?: Db };

/** Opened on first use so that building the app never touches the database. */
export function getDb(): Db {
  return (globalDb.lanternstay ??= open());
}
export { schema };
