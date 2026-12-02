import assert from 'node:assert/strict';
import test from 'node:test';
import { relativeTime } from './time.js';

const clock = '2026-12-02T12:00:00Z';

test('compares instants including their UTC offset', t => {
  t.mock.method(Date, 'now', () => Date.parse(clock));
  assert.equal(relativeTime('2026-12-02T20:00:00+08:00'), 'now');
  assert.equal(relativeTime(clock, 'BM'), 'sekarang');
});

test('reports elapsed time in English and Malay', t => {
  t.mock.method(Date, 'now', () => Date.parse(clock));
  const earlier = '2026-12-02T09:58:00Z';
  assert.equal(relativeTime(earlier), '2 hours ago');
  assert.equal(relativeTime(earlier, 'bm'), '2 jam lalu');
  assert.equal(relativeTime(earlier, 'ms-MY'), '2 jam lalu');
});

test('switches units at the threshold and handles future dates', t => {
  t.mock.method(Date, 'now', () => Date.parse(clock));
  assert.equal(relativeTime('2026-12-02T11:59:01Z'), '59 seconds ago');
  assert.equal(relativeTime('2026-12-02T11:59:00Z'), '1 minute ago');
  assert.equal(relativeTime('2026-12-04T12:00:00Z'), 'in 2 days');
});

test('returns a localized fallback when the timestamp is missing or invalid', () => {
  assert.equal(relativeTime(undefined), 'Unknown date');
  assert.equal(relativeTime('invalid', 'bm'), 'Tarikh tidak diketahui');
});
