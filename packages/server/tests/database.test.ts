import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { runner } from "node-pg-migrate";
import { migrate } from "../dist/db/migrate.js";
import { createPool } from "../dist/db/project-lock.js";
import { parseNomosHttpConfig, startNomosHttpServer } from "../dist/http.js";
import { connect, needsDatabase, withDatabase } from "./support/pg.ts";

const MIGRATIONS = path.resolve(import.meta.dirname, "../migrations");
const ALL = readdirSync(MIGRATIONS).sort().map((file) => ({ name: path.basename(file, ".sql") }));

test("migrations: servers that start together migrate an empty database once", needsDatabase, () => withDatabase(async (pool) => {
  await Promise.all([migrate(pool), migrate(pool), migrate(pool)]);
  const { rows } = await pool.query("SELECT name FROM pgmigrations ORDER BY id");
  assert.deepEqual(rows, ALL);
}));

test("migrations: an upgrade keeps the data, and the previous release still starts on the new schema", needsDatabase, () => withDatabase(async (pool) => {
  await migrate(pool);
  await pool.query("INSERT INTO projects (name) VALUES ('kept')");
  const next = mkdtempSync(path.join(tmpdir(), "nomos-migrations-"));
  cpSync(MIGRATIONS, next, { recursive: true });
  writeFileSync(path.join(next, "9999_next.sql"), "-- Up Migration\nALTER TABLE projects ADD COLUMN note text;\n");
  await migrate(pool, next);
  await migrate(pool);
  assert.deepEqual((await pool.query("SELECT name, note FROM projects")).rows, [{ name: "kept", note: null }]);
}));

test("migrations: a broken one is an error and leaves nothing behind", needsDatabase, () => withDatabase(async (pool) => {
  const broken = mkdtempSync(path.join(tmpdir(), "nomos-migrations-"));
  writeFileSync(path.join(broken, "0001_broken.sql"), "-- Up Migration\nCREATE TABLE half (id int);\nSELECT no_such_function();\n");
  await assert.rejects(migrate(pool, broken), /no_such_function/);
  assert.equal((await pool.query("SELECT to_regclass('half') AS t")).rows[0].t, null);
}));

test("migrations: 0029 and 0030 roll back to the schema of 0028 and apply again", needsDatabase, () => withDatabase(async (pool) => {
  const dir = mkdtempSync(path.join(tmpdir(), "nomos-migrations-"));
  for (const file of readdirSync(MIGRATIONS).filter((f) => f < "0031")) cpSync(path.join(MIGRATIONS, file), path.join(dir, file));
  const schema = async () => (await pool.query(`SELECT to_regclass('project_card_templates') IS NOT NULL AS cards,
    (SELECT string_agg(pg_get_constraintdef(oid), ' ' ORDER BY conname) FROM pg_constraint WHERE conname IN ('notifications_item_kind_check', 'transition_executions_item_type_check')) AS checks`)).rows[0];
  await migrate(pool, dir);
  const upgraded = await schema();
  assert.ok(upgraded.cards);
  assert.match(upgraded.checks, /epic.*issue.*epic.*issue/);
  const client = await pool.connect();
  try {
    await runner({ dbClient: client, dir, direction: "down", count: 2, migrationsTable: "pgmigrations", log: () => {} });
  } finally {
    client.release();
  }
  const previous = await schema();
  assert.equal(previous.cards, false);
  assert.doesNotMatch(previous.checks, /epic|issue/);
  assert.match(previous.checks, /task.*story.*task.*story/);
  await migrate(pool, dir);
  assert.deepEqual(await schema(), upgraded);
}));

async function freePort() {
  const probe = createServer().listen(0, "127.0.0.1");
  await new Promise((resolve) => probe.once("listening", resolve));
  const { port } = probe.address() as AddressInfo;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

test("the server migrates before it opens the port, then /readyz reports the database", needsDatabase, () => withDatabase(async (_pool, db) => {
  const port = await freePort();
  const server = spawn(process.execPath, [path.resolve(import.meta.dirname, "../dist/http-index.js")], { env: { ...process.env, DATABASE_URL: db.url, NOMOS_HTTP_PORT: String(port) }, stdio: ["ignore", "ignore", "pipe"] });
  try {
    await new Promise<void>((resolve, reject) => {
      server.stderr.on("data", (chunk) => { if (String(chunk).includes("listening")) resolve(); });
      server.once("exit", (code) => reject(new Error(`the server exited with ${code}`)));
    });
    const client = await connect(db.url);
    assert.equal((await client.query("SELECT count(*)::int AS n FROM pgmigrations")).rows[0].n, ALL.length);
    await client.end();
    assert.equal((await (await fetch(`http://127.0.0.1:${port}/readyz`)).json()).database, "ok");
  } finally {
    server.kill();
  }
}));

test("a database that is down turns /readyz red and leaves /livez green", async () => {
  const pool = createPool(`postgres://nomos@127.0.0.1:${await freePort()}/nomos`);
  const http = await startNomosHttpServer(parseNomosHttpConfig({ NOMOS_HTTP_PORT: "0", NOMOS_BUILD: "v2026.12.000001" }), undefined, () => pool.query("SELECT 1"));
  const base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  try {
    const ready = await fetch(`${base}/readyz`);
    assert.equal(ready.status, 503);
    assert.deepEqual(await ready.json(), { status: "unavailable", database: "down", build: "v2026.12.000001", commit: "unknown" });
    assert.equal((await fetch(`${base}/livez`)).status, 200);
  } finally {
    http.close();
    await pool.end();
  }
});
