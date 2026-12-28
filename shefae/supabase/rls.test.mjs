/** Runs the migration in a throwaway Postgres (PGlite) and checks who can reach what. Never touches Supabase. */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const sql = await readFile(new URL('./migrations/20261225_accounts.sql', import.meta.url), 'utf8')
const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b'
async function fresh() {
  const db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    insert into auth.users values ('${A}'), ('${B}');`)
  return db
}
const as = async (db, role, uid, q) => { await db.exec(`reset role; select set_config('app.uid', '${uid ?? ''}', false); set role ${role}`); return (await db.query(q)).rows }
const denied = (p) => assert.rejects(p, /permission denied|row-level security/)

test('journal, profile and membership stay private', async () => {
  const db = await fresh(); await db.exec(sql)
  await as(db, 'authenticated', A, `insert into journal_entries (prompt, body) values ('p', 'secret')`)
  await as(db, 'authenticated', A, `insert into profiles (id, display_name) values ('${A}', 'a') on conflict (id) do update set id = excluded.id, display_name = excluded.display_name`)
  await as(db, 'authenticated', A, `insert into profiles (id, display_name) values ('${A}', 'a2') on conflict (id) do update set id = excluded.id, display_name = excluded.display_name`)
  assert.equal((await as(db, 'authenticated', A, 'select * from journal_entries')).length, 1)
  assert.equal((await as(db, 'authenticated', A, 'select * from profiles'))[0].display_name, 'a2')
  for (const t of ['journal_entries', 'profiles']) assert.equal((await as(db, 'authenticated', B, `select * from ${t}`)).length, 0)
  assert.equal((await as(db, 'authenticated', B, `update journal_entries set body = 'x' returning id`)).length, 0)
  assert.equal((await as(db, 'authenticated', B, 'delete from journal_entries returning id')).length, 0)
  await denied(as(db, 'authenticated', B, `insert into profiles (id) values ('${A}')`))
  await denied(as(db, 'authenticated', B, `insert into journal_entries (user_id, body) values ('${A}', 'x')`))
  for (const t of ['journal_entries', 'profiles', 'memberships']) await denied(as(db, 'anon', null, `select * from ${t}`))
  await denied(as(db, 'anon', null, `insert into journal_entries (body) values ('x')`))
})
test('nobody can grant herself a membership', async () => {
  const db = await fresh(); await db.exec(sql)
  await denied(as(db, 'authenticated', A, `insert into memberships (user_id, active, expires_at) values ('${A}', true, now() + interval '1 day')`))
  await as(db, 'service_role', null, `insert into memberships (user_id, active, expires_at) values ('${A}', false, now())`)
  await denied(as(db, 'authenticated', A, 'update memberships set active = true'))
  assert.equal((await as(db, 'authenticated', A, 'select active from memberships'))[0].active, false)
  assert.equal((await as(db, 'authenticated', B, 'select * from memberships')).length, 0)
})
test('an existing table with the same name is left untouched', async () => {
  const db = await fresh()
  await db.exec(`create table public.journal_entries (note text); insert into public.journal_entries values ('keep')`)
  await assert.rejects(db.exec(sql), /already exists/); await db.exec('rollback')
  assert.deepEqual((await db.query('select * from public.journal_entries')).rows, [{ note: 'keep' }])
  assert.equal((await db.query(`select to_regclass('public.profiles') t`)).rows[0].t, null)
})
test('visitors can send a message and nothing else', async () => {
  const db = await fresh(); await db.exec(sql)
  await as(db, 'anon', null, `insert into messages (name, message) values ('a', 'hello')`)
  await denied(as(db, 'anon', null, 'select * from messages'))
  await denied(as(db, 'authenticated', A, 'select * from messages'))
  await denied(as(db, 'anon', null, `insert into messages (name, message, created_at) values ('a', 'b', now())`))
  await denied(as(db, 'anon', null, 'delete from messages'))
  await assert.rejects(as(db, 'anon', null, `insert into messages (name, message) values (' ', 'b')`), /check constraint/)
})
test('a saved marriage match belongs to one account', async () => {
  const db = await fresh(); await db.exec(await readFile(new URL('./migrations/20261228_marriage.sql', import.meta.url), 'utf8'))
  const save = (who, uid, sign, match) => as(db, 'authenticated', who, `insert into marriage_matches (user_id, sign, match) values ('${uid}', ${sign}, ${match}) on conflict (user_id) do update set user_id = excluded.user_id, sign = excluded.sign, match = excluded.match`)
  await save(A, A, 0, 4); await save(A, A, 1, 3)
  assert.deepEqual(await as(db, 'authenticated', A, 'select sign, match from marriage_matches'), [{ sign: 1, match: 3 }])
  assert.equal((await as(db, 'authenticated', B, 'select * from marriage_matches')).length, 0)
  assert.equal((await as(db, 'authenticated', B, 'update marriage_matches set sign = 5 returning sign')).length, 0)
  await denied(save(B, A, 2, 6)); await denied(as(db, 'anon', null, 'select * from marriage_matches'))
  await assert.rejects(save(A, A, 12, 3), /check constraint/)
})
