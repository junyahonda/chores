import { assignmentsFor, decodeChart, encodeChart, weekStart, WEEK_MS } from './chart.mjs';

const byId = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const weekTitle = byId('week-title');
const weekDates = byId('week-dates');
const today = byId('today');
const chartEmpty = byId('chart-empty');
const chartFilled = byId('chart-filled');
const emptyHint = byId('empty-hint');
const assignments = byId('assignments');
const notice = byId('notice');
const shareStatus = byId('share-status');
const manualLink = byId('manual-link');
const shareButton = byId('share-link');

let chart;
let selectedWeek = null;

function loadChart() {
  const code = location.hash.slice(1);
  const decoded = code ? decodeChart(code) : null;
  chart = decoded ?? { start: weekStart(), people: [], chores: [] };
  notice.hidden = !code || Boolean(decoded);
  notice.textContent = notice.hidden ? '' : 'This link isn’t a valid chore chart. You can still start a new one below.';
  resetShare();
  render();
}

function chartUrl() {
  const url = new URL(location.href);
  url.hash = encodeChart(chart);
  return url.href;
}

function saveChart() {
  if (!location.hash || !notice.hidden) chart.start = weekStart();
  history.replaceState(null, '', chartUrl());
  notice.hidden = true;
  resetShare();
  render();
}

function renderSchedule() {
  const current = weekStart();
  const week = selectedWeek ?? current;
  const weeksAway = (week - current) / WEEK_MS;
  weekTitle.textContent = ({ '-1': 'Last week', 0: 'This week', 1: 'Next week' })[weeksAway] ?? 'Week of';
  weekDates.textContent = dateFormat.formatRange(week, week + WEEK_MS * 6 / 7);
  today.hidden = weeksAway === 0;

  const rows = assignmentsFor(chart, week);
  chartEmpty.hidden = rows.length > 0;
  chartFilled.hidden = !chartEmpty.hidden;
  emptyHint.textContent = chart.people.length
    ? 'Add a chore below to see who’s up this week.'
    : chart.chores.length
      ? 'Add a person below to give your chores to someone.'
      : 'Add people and chores below to see who’s up this week.';
  assignments.replaceChildren(...rows.map(({ chore, person }) => {
    const row = document.createElement('tr');
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = chore;
    const assignee = document.createElement('span');
    assignee.className = 'assignee';
    assignee.textContent = person;
    row.append(heading, document.createElement('td'));
    row.lastElementChild.append(assignee);
    return row;
  }));
}

function renderList(kind, inputId) {
  const list = byId(kind);
  list.replaceChildren(...chart[kind].map((name, index) => {
    const item = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove ${name}`);
    remove.addEventListener('click', () => {
      chart[kind].splice(index, 1);
      saveChart();
      const buttons = list.querySelectorAll('button');
      (buttons[index] ?? buttons[index - 1] ?? byId(inputId)).focus();
    });
    item.append(label, remove);
    return item;
  }));
}

function render() {
  renderSchedule();
  renderList('people', 'person');
  renderList('chores', 'chore');
}

function setupForm(kind, inputId) {
  const input = byId(inputId);
  input.addEventListener('input', () => input.setCustomValidity(''));
  byId(`${kind}-form`).addEventListener('submit', event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity('Enter a name.');
      input.reportValidity();
      return;
    }
    chart[kind].push(name);
    input.value = '';
    saveChart();
  });
}

function goToWeek(step) {
  const current = weekStart();
  const target = (selectedWeek ?? current) + step * WEEK_MS;
  selectedWeek = target === current ? null : target;
  renderSchedule();
}

function resetShare() {
  shareStatus.textContent = '';
  manualLink.hidden = true;
}

async function copyLink() {
  const url = chartUrl();
  resetShare();
  try {
    await navigator.clipboard.writeText(url);
    shareStatus.textContent = 'Link copied.';
  } catch {
    shareStatus.textContent = 'Copy the selected link to share this chart.';
    manualLink.hidden = false;
    manualLink.value = url;
    manualLink.focus();
    manualLink.select();
  }
}

setupForm('people', 'person');
setupForm('chores', 'chore');
byId('previous-week').addEventListener('click', event => {
  goToWeek(-1);
  event.currentTarget.focus();
});
byId('next-week').addEventListener('click', event => {
  goToWeek(1);
  event.currentTarget.focus();
});
today.addEventListener('click', () => {
  selectedWeek = null;
  renderSchedule();
  byId('next-week').focus();
});
byId('copy-link').addEventListener('click', copyLink);
shareButton.hidden = typeof navigator.share !== 'function';
shareButton.addEventListener('click', async () => {
  resetShare();
  try {
    await navigator.share({ title: 'Chore Chart', url: chartUrl() });
  } catch (error) {
    if (error.name !== 'AbortError') await copyLink();
  }
});
window.addEventListener('hashchange', () => {
  selectedWeek = null;
  loadChart();
});
window.addEventListener('focus', renderSchedule);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) renderSchedule();
});
loadChart();
