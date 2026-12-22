import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { at } from '../src/lib/schedule.js';

/** A small stand-in for Cloudflare D1, backed by real SQLite. */
export function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8'));
  const run = (sql, args) => {
    const s = db.prepare(sql);
    if (/^\s*SELECT|RETURNING/i.test(sql)) return { results: s.all(...args), meta: { changes: 0 } };
    return { results: [], meta: { changes: Number(s.run(...args).changes) } };
  };
  const prep = (sql, args = []) => ({ bind: (...a) => prep(sql, a), exec: () => run(sql, args), all: async () => run(sql, args), run: async () => run(sql, args), first: async () => run(sql, args).results[0] ?? null });
  return {
    prepare: (sql) => prep(sql),
    batch: async (list) => { db.exec('BEGIN'); try { const r = list.map((s) => s.exec()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } },
  };
}
export const NOW = at('2026-12-23', 9 * 60); // Wednesday, 9 am in India
export const DAY = '2026-12-24'; // Thursday: Joy is off
export const makeEnv = (extra = {}) => ({ DB: d1(), DRY_RUN: '1', LINK_SECRET: 'test-only-secret-test-only-secret-1234', GOOGLE_CLIENT_ID: 'client-1',
  STAFF_CONTACTS: JSON.stringify({ owner: { phone: '911', calendar: 'owner@x' }, imran: { phone: '912', calendar: 'imran@x' }, rekha: { phone: '913', calendar: 'rekha@x' }, joy: { phone: '914', calendar: 'joy@x' } }), ...extra });
let n = 0;
export const order = (o = {}) => ({ requestId: `request-number-${String(++n).padStart(6, '0')}`, name: 'Asha Das', phone: `98${String(10000000 + n)}`, services: ['cut'], staff: 'imran', date: DAY, start: 660, ...o });
export const count = async (env, table, where = '1=1') => (await env.DB.prepare(`SELECT COUNT(*) n FROM ${table} WHERE ${where}`).first()).n;
