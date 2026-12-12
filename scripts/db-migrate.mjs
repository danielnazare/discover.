#!/usr/bin/env node
// One-off migration runner: applies supabase/migrations/*.sql in order
// against POSTGRES_URL_NON_POOLING. No Supabase CLI is linked locally, so
// this is the most direct, verifiable path — see the plan referenced in
// the project's memory for context.
//
// Usage: node --env-file=.env.local scripts/db-migrate.mjs [file.sql ...]
// With file names, applies only those (0001 is not re-runnable: its
// `create policy` statements fail if they already exist).

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

const url = process.env.POSTGRES_URL_NON_POOLING;
if (!url) {
  console.error("POSTGRES_URL_NON_POOLING is not set. Run with --env-file=.env.local.");
  process.exit(1);
}

const migrationsDir = path.join(import.meta.dirname, "..", "supabase", "migrations");
const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
const only = process.argv.slice(2);
const selected = only.length ? files.filter((f) => only.includes(f)) : files;

const sql = postgres(url, { max: 1 });

try {
  for (const file of selected) {
    const contents = await readFile(path.join(migrationsDir, file), "utf8");
    console.log(`Applying ${file}...`);
    await sql.unsafe(contents);
    console.log(`  done.`);
  }
} finally {
  await sql.end();
}
