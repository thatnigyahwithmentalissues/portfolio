import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, at, basket, cleanPhone, clock, freeTimes, local } from '../src/lib/schedule.js';
import { salon, services, staff } from '../src/data/salon.js';
import { NOW, DAY } from './helpers.js';

test('salon data is consistent', () => {
  for (const s of services) { assert.equal(s.mins % 15, 0, s.id); }
  assert.equal(new Set(staff.map((p) => p.id)).size, staff.length);
  assert.equal(new Set(Object.values(salon.hours).map(String)).size, 1, 'same hours every day');
});
test('India time conversion and labels', () => {
  assert.equal(new Date(at('2026-12-24', 660)).toISOString(), '2026-12-24T05:30:00.000Z');
  assert.deepEqual(local(Date.parse('2026-12-23T20:00:00Z')), { date: '2026-12-24', min: 90 });
  assert.equal(clock(720), '12:00 pm'); assert.equal(clock(0), '12:00 am'); assert.equal(clock(795), '1:15 pm');
});
test('totals add up, bad baskets are refused', () => {
  const b = basket(['cut', 'shave']);
  assert.equal(b.price, 370); assert.equal(b.mins, 45);
  for (const bad of [[], ['nope'], ['cut', 'cut'], 'cut', null]) assert.equal(basket(bad), null);
});
test('breaks and closing time are respected', () => {
  const t = freeTimes({ date: DAY, mins: 45, now: NOW });
  assert.ok(t.includes(13 * 60 + 15)); assert.ok(!t.includes(13 * 60 + 30)); assert.ok(!t.includes(14 * 60 + 45)); assert.ok(t.includes(15 * 60));
  assert.equal(t.at(-1), 19 * 60 + 15);
});
test('closed days, past times and far dates give nothing', () => {
  const open = salon.hours[4]; salon.hours[4] = [];
  assert.deepEqual(freeTimes({ date: DAY, mins: 15, now: NOW }), []); salon.hours[4] = open;
  assert.deepEqual(freeTimes({ date: '2026-12-22', mins: 15, now: NOW }), []);
  assert.deepEqual(freeTimes({ date: '2027-01-06', mins: 15, now: NOW }), []);
  assert.deepEqual(freeTimes({ date: '2026-02-31', mins: 15, now: NOW }), []);
  assert.equal(freeTimes({ date: '2026-12-23', mins: 15, now: at('2026-12-23', 16 * 60) })[0], 16 * 60 + 30);
});
test('every day offers the same times', () => {
  const days = Array.from({ length: 13 }, (_, i) => String(freeTimes({ date: addDays('2026-12-24', i), mins: 30, now: NOW })));
  assert.equal(new Set(days).size, 1); assert.ok(days[0].length);
});
test('phone numbers', () => {
  for (const p of ['9876543210', '+91 98765 43210', '098765-43210']) assert.equal(cleanPhone(p), '919876543210');
  for (const p of ['12345', '5876543210', '', null]) assert.equal(cleanPhone(p), null);
});
