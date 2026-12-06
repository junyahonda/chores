import assert from 'node:assert/strict';
import test from 'node:test';
import { assignmentsFor, decodeChart, encodeChart, hasName, WEEK_MS, weekStart } from './chart.mjs';

process.env.TZ = 'America/New_York';

const start = Date.UTC(2025, 11, 29);
const people = ['Joomya', '鈴木', 'Alex'];
const chores = ['Dishes', 'Clean the bath', 'Recycling ♻️', 'Sweep'];
const chart = { start, people, chores };
const assignees = week => assignmentsFor(chart, week).map(row => row.person);

test('ISO weeks start on Monday in local time, including across years', () => {
  assert.equal(weekStart(new Date(2026, 0, 4, 23, 59)), start);
  assert.equal(weekStart(new Date(2026, 0, 5)), start + WEEK_MS);
});

test('local Monday dates stay one week apart across daylight saving changes', () => {
  const before = weekStart(new Date(2026, 2, 2, 12));
  const after = weekStart(new Date(2026, 2, 9, 12));
  assert.equal(after - before, WEEK_MS);
});

test('round robin rotates forward and backward, then returns to the start', () => {
  assert.deepEqual(assignees(start), ['Joomya', '鈴木', 'Alex', 'Joomya']);
  assert.deepEqual(assignees(start + WEEK_MS), ['鈴木', 'Alex', 'Joomya', '鈴木']);
  assert.deepEqual(assignees(start - WEEK_MS), ['Alex', 'Joomya', '鈴木', 'Alex']);
  assert.deepEqual(assignees(start + 3 * WEEK_MS), assignees(start));
  assert.deepEqual(assignmentsFor(chart, start).map(row => row.chore), chores);
});

test('no rows without both people and chores', () => {
  assert.deepEqual(assignmentsFor({ ...chart, people: [] }, start), []);
  assert.deepEqual(assignmentsFor({ ...chart, chores: [] }, start), []);
});

test('a URL fragment preserves the whole chart, including Unicode', () => {
  const encoded = encodeChart(chart);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/);
  const link = new URL(`https://chores.junyahonda.com/#${encoded}`);
  assert.deepEqual(decodeChart(link.hash.slice(1)), chart);
});

test('invalid links are rejected', () => {
  assert.equal(decodeChart('%%%'), null);
  assert.equal(decodeChart('bm90IGpzb24'), null);
  assert.equal(decodeChart(encodeChart({ ...chart, start: start + 1 })), null);
  assert.equal(decodeChart(encodeChart({ ...chart, people: [' '] })), null);
  assert.equal(decodeChart(encodeChart({ ...chart, chores: [3] })), null);
});

test('a share link includes the viewed Monday without changing the rotation start', () => {
  const week = start + WEEK_MS;
  const restored = decodeChart(encodeChart({ ...chart, week }));
  assert.deepEqual(restored, { ...chart, week });
  assert.equal(assignmentsFor(restored, restored.week)[0].person, '鈴木');
  assert.equal(decodeChart(encodeChart({ ...chart, week: week + WEEK_MS / 7 })), null);
});

test('duplicate names match without surrounding whitespace or case', () => {
  assert.equal(hasName(['Ada'], ' ada '), true);
  assert.equal(hasName(['Sweep'], 'SWEEP'), true);
  assert.equal(hasName(['Sweep'], 'Sweep stairs'), false);
  assert.equal(hasName([], 'Ada'), false);
});
