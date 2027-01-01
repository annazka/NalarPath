import { Pool } from "pg";
import { mkdirSync } from "node:fs";

const schema = `
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE,role TEXT,salt TEXT,password TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS classes(id INTEGER PRIMARY KEY,owner INTEGER,title TEXT,code TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS members(cid INTEGER,uid INTEGER,PRIMARY KEY(cid,uid));
CREATE TABLE IF NOT EXISTS quizzes(id INTEGER PRIMARY KEY,owner INTEGER,title TEXT,body TEXT,cid INTEGER);
CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY,qid INTEGER,uid INTEGER,score INTEGER,answers TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(qid,uid));`;
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
async function connect() {
  if (!url) {
    if (process.env.VERCEL) throw Error("DATABASE_URL required");
    const { DatabaseSync } = await import("node:sqlite");
    const dir = process.env.NALAR_DATA_DIR || "data";
    mkdirSync(dir, { recursive: true });
    const db = new DatabaseSync(dir + "/school.db");
    db.exec("PRAGMA journal_mode=WAL;" + schema);
    return (statement: string) => db.prepare(statement);
  }
  const pool = new Pool({
    connectionString: url,
    max: 3,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
  });
  const tables = schema
    .replaceAll("id INTEGER PRIMARY KEY", "id SERIAL PRIMARY KEY")
    .replace("expires INTEGER", "expires BIGINT")
    .replace("created TEXT", "created TIMESTAMPTZ");
  try {
    await pool.query(
      "BEGIN; SELECT pg_advisory_xact_lock(823512);CREATE SCHEMA IF NOT EXISTS nalarpath; SET LOCAL search_path=nalarpath;" +
        tables +
        "COMMIT;",
    );
  } catch (error) {
    await pool.end();
    throw error;
  }
  return (statement: string) => {
    let index = 0;
    const query =
      statement
        .replace(
          /\b(users|sessions|classes|members|quizzes|results)\b/g,
          "nalarpath.$1",
        )
        .replace(/\?/g, () => "$" + ++index)
        .replace("INSERT OR IGNORE", "INSERT") +
      (statement.startsWith("INSERT OR IGNORE")
        ? " ON CONFLICT DO NOTHING"
        : "");
    return {
      get: async (...args: unknown[]) =>
        (await pool.query(query, args)).rows[0],
      all: async (...args: unknown[]) => (await pool.query(query, args)).rows,
      run: async (...args: unknown[]) => ({
        changes: (await pool.query(query, args)).rowCount,
      }),
    };
  };
}
let connection: ReturnType<typeof connect>;
export function database() {
  return (connection ??= connect().catch((error) => {
    connection = undefined;
    throw error;
  }));
}
