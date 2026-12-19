import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { DatabaseSync as NodeDatabaseSync } from "node:sqlite";
import { SQLITE_SCHEMA_SQL } from "./schema";

export type SqlParam = string | number | null | boolean | Buffer | Uint8Array;

interface SqliteModule {
  DatabaseSync: new (location: string) => NodeDatabaseSync;
}

let sqliteInstance: NodeDatabaseSync | null = null;
let initialized = false;

function getSqliteModule(): SqliteModule {
  const getBuiltin = (
    process as unknown as { getBuiltinModule?: (id: string) => unknown }
  ).getBuiltinModule;
  if (!getBuiltin) {
    throw new Error(
      "Node built-in node:sqlite requires Node.js >= 22.5 (process.getBuiltinModule)."
    );
  }
  return getBuiltin("node:sqlite") as SqliteModule;
}

export function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.VERCEL
  );
}

export function getDbPath(): string {
  if (process.env.EPACK_DATA_DIR) {
    fs.mkdirSync(process.env.EPACK_DATA_DIR, { recursive: true });
    return path.join(process.env.EPACK_DATA_DIR, "epack-academy.db");
  }
  if (isServerlessRuntime()) {
    const tmpDir = path.join(os.tmpdir(), "epack-academy-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.join(tmpDir, "epack-academy.db");
  }
  const dataDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    return path.join(dataDir, "epack-academy.db");
  } catch {
    const tmpDir = path.join(os.tmpdir(), "epack-academy-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.join(tmpDir, "epack-academy.db");
  }
}

function normalizeParam(val: SqlParam): string | number | null | Uint8Array {
  if (typeof val === "boolean") return val ? 1 : 0;
  if (val === undefined) return null;
  return val;
}

export function getRawDb(): NodeDatabaseSync {
  if (!sqliteInstance) {
    const { DatabaseSync } = getSqliteModule();
    sqliteInstance = new DatabaseSync(getDbPath());
    sqliteInstance.exec("PRAGMA busy_timeout = 15000;");
    sqliteInstance.exec("PRAGMA journal_mode = WAL;");
    sqliteInstance.exec("PRAGMA foreign_keys = ON;");
  }
  return sqliteInstance;
}

export function ensureDatabaseReady(): NodeDatabaseSync {
  const db = getRawDb();
  if (!initialized) {
    db.exec("BEGIN IMMEDIATE;");
    try {
      db.exec(SQLITE_SCHEMA_SQL);
      const row = db
        .prepare("SELECT COUNT(*) as cnt FROM roles")
        .get() as { cnt: number } | undefined;
      if (!row || row.cnt === 0) {
        if (seederFn) {
          seederFn(db);
        }
      }
      db.exec("COMMIT;");
      initialized = true;
    } catch (err) {
      try {
        db.exec("ROLLBACK;");
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }
  return db;
}

let seederFn: ((db: NodeDatabaseSync) => void) | null = null;

export function registerSeeder(fn: (db: NodeDatabaseSync) => void) {
  seederFn = fn;
}

function toPlainRow<T>(row: unknown): T {
  if (row && typeof row === "object") {
    return Object.assign({}, row) as T;
  }
  return row as T;
}

export function dbAll<T = Record<string, unknown>>(
  sql: string,
  params: SqlParam[] = []
): T[] {
  const db = ensureDatabaseReady();
  const stmt = db.prepare(sql);
  const rows = stmt.all(...params.map(normalizeParam));
  return rows.map((r) => toPlainRow<T>(r));
}

export function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: SqlParam[] = []
): T | undefined {
  const db = ensureDatabaseReady();
  const stmt = db.prepare(sql);
  const row = stmt.get(...params.map(normalizeParam));
  return row === undefined ? undefined : toPlainRow<T>(row);
}

export function dbRun(
  sql: string,
  params: SqlParam[] = []
): { changes: number | bigint; lastInsertRowid: number | bigint } {
  const db = ensureDatabaseReady();
  const stmt = db.prepare(sql);
  return stmt.run(...params.map(normalizeParam));
}

export function dbTransaction<T>(fn: () => T): T {
  const db = ensureDatabaseReady();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string") {
    if (raw !== null && raw !== undefined && typeof raw === "object") {
      return raw as T;
    }
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
