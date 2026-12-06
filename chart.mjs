export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = WEEK_MS / 7;
const MAX_DATE = 8.64e15;

export function weekStart(date = new Date()) {
  const day = new Date(0);
  day.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return day.getTime() - ((day.getUTCDay() + 6) % 7) * DAY_MS;
}

export function assignmentsFor({ start, people, chores }, week) {
  const count = people.length;
  if (!count) return [];

  const elapsed = (week - start) / WEEK_MS;
  const offset = ((elapsed % count) + count) % count;
  return chores.map((chore, index) => ({ chore, person: people[(index + offset) % count] }));
}

export function encodeChart({ start, people, chores, week }) {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, start, people, chores, week }));
  const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join('');
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function isNameList(list) {
  return Array.isArray(list) && list.every(name =>
    typeof name === 'string' && name.length > 0 && name.length <= 80 && name === name.trim());
}

function isMonday(value) {
  return Number.isSafeInteger(value) && Math.abs(value) <= MAX_DATE &&
    value % DAY_MS === 0 && new Date(value).getUTCDay() === 1;
}

export function hasName(list, candidate) {
  const normalized = candidate.trim().toLowerCase();
  return list.some(name => name.toLowerCase() === normalized);
}

export function decodeChart(code) {
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(code)) return null;
    const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const { v, start, people, chores, week } = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (
      v !== 1 || !isMonday(start) ||
      (week !== undefined && (!isMonday(week) || week + 6 * DAY_MS > MAX_DATE)) ||
      !isNameList(people) || !isNameList(chores)
    ) return null;

    return week === undefined ? { start, people, chores } : { start, people, chores, week };
  } catch {
    return null;
  }
}
