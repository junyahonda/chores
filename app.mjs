import { assignmentsFor, decodeChart, encodeChart, hasName, weekStart, WEEK_MS } from './chart.mjs';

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
const LAST_CHART_KEY = 'chore-chart:last-chart';

let chart;
let isNewChart;
let linkedWeek;
let selectedWeek = null;

function readLastChart() {
  try {
    const code = localStorage.getItem(LAST_CHART_KEY);
    return code ? decodeChart(code) : null;
  } catch {
    return null;
  }
}

function rememberChart() {
  try {
    localStorage.setItem(LAST_CHART_KEY, encodeChart(chart));
  } catch {
    // The URL still works if browser storage is unavailable.
  }
}

function loadChart() {
  const code = location.hash.slice(1);
  const restored = code ? decodeChart(code) : readLastChart();
  const { week, ...loadedChart } = restored ?? { start: weekStart(), people: [], chores: [] };
  chart = loadedChart;
  isNewChart = !restored;
  linkedWeek = code ? week : undefined;
  selectedWeek = linkedWeek ?? null;
  if (code && restored) rememberChart();
  notice.hidden = !code || Boolean(restored);
  notice.textContent = notice.hidden ? '' : 'This link isn’t a valid chore chart. You can still start a new one below.';
  resetShare();
  render();
}

function chartUrl(week) {
  const url = new URL(location.href);
  url.hash = encodeChart({ ...chart, week });
  return url.href;
}

function saveChart() {
  if (isNewChart) chart.start = weekStart();
  isNewChart = false;
  history.replaceState(null, '', chartUrl(linkedWeek));
  rememberChart();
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
  const error = byId(`${inputId}-error`);
  const row = input.closest('.input-row');
  let frame;

  const revealRow = () => {
    if (document.activeElement !== input) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (document.activeElement !== input) return;
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const { top, bottom } = row.getBoundingClientRect();
      if (top < viewportTop + 12 || bottom > viewportTop + viewportHeight - 12) {
        row.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    });
  };

  input.addEventListener('focus', revealRow);
  window.visualViewport?.addEventListener('resize', revealRow);
  input.addEventListener('input', () => {
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    error.textContent = '';
  });
  byId(`${kind}-form`).addEventListener('submit', event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity('Enter a name.');
      input.reportValidity();
      return;
    }
    if (hasName(chart[kind], name)) {
      input.setAttribute('aria-invalid', 'true');
      error.textContent = kind === 'people' ? 'That person is already in the chart.' : 'That chore is already in the chart.';
      return;
    }
    input.removeAttribute('aria-invalid');
    error.textContent = '';
    chart[kind].push(name);
    input.value = '';
    saveChart();
  });
}

function clearLinkedWeek() {
  if (linkedWeek === undefined) return;
  linkedWeek = undefined;
  history.replaceState(null, '', chartUrl());
}

function goToWeek(step) {
  const current = weekStart();
  const target = (selectedWeek ?? current) + step * WEEK_MS;
  selectedWeek = target === current ? null : target;
  if (selectedWeek === null) clearLinkedWeek();
  resetShare();
  renderSchedule();
}

function resetShare() {
  shareStatus.textContent = '';
  manualLink.hidden = true;
}

async function copyLink() {
  const url = chartUrl(selectedWeek ?? weekStart());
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
  clearLinkedWeek();
  resetShare();
  renderSchedule();
  byId('next-week').focus();
});
byId('copy-link').addEventListener('click', copyLink);
shareButton.hidden = typeof navigator.share !== 'function';
shareButton.addEventListener('click', async () => {
  resetShare();
  try {
    await navigator.share({ title: 'Chore Chart', url: chartUrl(selectedWeek ?? weekStart()) });
  } catch (error) {
    if (error.name !== 'AbortError') await copyLink();
  }
});
window.addEventListener('hashchange', loadChart);
window.addEventListener('focus', renderSchedule);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) renderSchedule();
});
loadChart();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => {
    console.warn('Offline setup failed:', error);
  });
}
