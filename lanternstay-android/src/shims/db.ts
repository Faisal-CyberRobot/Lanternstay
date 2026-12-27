/** The database runs inside the app (SQLite compiled to WebAssembly) and is saved on the device. */
import initSqlJs, { type Database } from "sql.js";
import wasm from "sql.js/dist/sql-wasm.wasm?url";
import { drizzle, type SQLJsDatabase } from "drizzle-orm/sql-js";
import * as schema from "@web/server/db/schema";

const migrations = import.meta.glob("@web/server/db/migrations/*.sql", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

let sqlite: Database, db: SQLJsDatabase<typeof schema>;
export type Db = typeof db;
export const getDb = () => db;
export { schema };

function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("lanternstay", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("files", mode);
      const request = run(tx.objectStore("files"));
      tx.oncomplete = () => { open.result.close(); resolve(request.result); };
      tx.onerror = () => reject(tx.error);
    };
  });
}

export async function saveDb() {
  const bytes = sqlite.export();
  sqlite.run("PRAGMA foreign_keys = ON"); // export reopens the database, which resets this
  await store("readwrite", (s) => s.put(bytes, "db"));
}

export async function openDb() {
  const SQL = await initSqlJs({ locateFile: () => wasm });
  const saved = await store<Uint8Array | undefined>("readonly", (s) => s.get("db"));
  sqlite = new SQL.Database(saved);
  sqlite.run("PRAGMA foreign_keys = ON");
  if (!saved) for (const file of Object.keys(migrations).sort()) for (const statement of migrations[file].split("--> statement-breakpoint")) sqlite.run(statement);
  db = drizzle(sqlite, { schema });
}
