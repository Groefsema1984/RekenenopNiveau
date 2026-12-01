// Postgres in het geheugen (PGlite) met de Supabase-onderdelen die de migratie nodig heeft, plus de echte migratie.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
export async function maakDb() {
  const pg = new PGlite();
  await pg.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on all functions in schema auth to anon, authenticated;
    grant usage on schema public to anon, authenticated;
  `);
  const map = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(map).filter(f => f.endsWith('.sql')).sort()) await pg.exec(readFileSync(new URL(f, map), 'utf8'));
  const q = async (sql, p = []) => (await pg.query(sql, p)).rows;
  const db = { q, tx: fn => pg.transaction(tx => fn(async (sql, p = []) => (await tx.query(sql, p)).rows)) };
  return { pg, q, db };
}
