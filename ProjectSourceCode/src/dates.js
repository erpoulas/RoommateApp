// Dates are handled as 'YYYY-MM-DD' text, so a due date never shifts with the server's time zone.

const DAY_MS = 24 * 60 * 60 * 1000;
const toDate = day => new Date(`${day}T00:00:00Z`);
const toDay = date => date.toISOString().slice(0, 10);

const addDays = (day, count) => toDay(new Date(toDate(day).getTime() + count * DAY_MS));
const format = (day, options) => toDate(day).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
const shortDate = day => format(day, { month: 'short', day: 'numeric' });

// Weeks run Monday to Sunday.
const startOfWeek = day => addDays(day, -((toDate(day).getUTCDay() + 6) % 7));

// 'YYYY-MM' moved by a number of months
function addMonths(month, count) {
  const [year, number] = month.split('-').map(Number);
  return toDay(new Date(Date.UTC(year, number - 1 + count, 1))).slice(0, 7);
}
const endOfMonth = day => addDays(`${addMonths(day.slice(0, 7), 1)}-01`, -1);

function isDay(text) {
  if (!/^20\d\d-\d\d-\d\d$/.test(text || '')) return false;
  const date = toDate(text);
  return !isNaN(date) && toDay(date) === text;
}

// The browser saves its time zone in a cookie (see layouts/main.hbs).
function timeZoneOf(req) {
  const match = /(?:^|; )tz=([^;]+)/.exec(req.headers.cookie || '');
  try {
    const timeZone = decodeURIComponent(match[1]);
    new Intl.DateTimeFormat('en-US', { timeZone });
    return /^[A-Za-z]/.test(timeZone) ? timeZone : 'UTC';
  } catch {
    return 'UTC';
  }
}
const todayFor = req => new Date().toLocaleDateString('en-CA', { timeZone: timeZoneOf(req) });

// When a task is due if nobody picks a date
const defaultDueDate = (frequency, today) =>
  ({ daily: today, weekly: addDays(startOfWeek(today), 6), monthly: endOfMonth(today) })[frequency];

// "due today", "due Dec 24" or "overdue since Dec 18"
function dueText(day, today) {
  if (day === today) return 'due today';
  return day < today ? `overdue since ${shortDate(day)}` : `due ${shortDate(day)}`;
}

module.exports = { addDays, addMonths, defaultDueDate, dueText, endOfMonth, format, isDay, shortDate, startOfWeek, timeZoneOf, todayFor };
