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

// Same day next month, or that month's last day if it's shorter. Month ends stay month ends.
function nextMonth(day) {
  const lastDay = endOfMonth(`${addMonths(day.slice(0, 7), 1)}-01`);
  const sameDay = lastDay.slice(0, 8) + day.slice(8);
  return day === endOfMonth(day) || sameDay > lastDay ? lastDay : sameDay;
}

// The first repeat of a task that falls after "today", so a late task skips the days it missed
function nextDueDate(frequency, due, today) {
  if (frequency === 'daily') return addDays(due > today ? due : today, 1);
  do {
    due = frequency === 'weekly' ? addDays(due, 7) : nextMonth(due);
  } while (due <= today);
  return due;
}

// A repeat can be done from the start of its own day, week or month
const availableOn = (frequency, due) =>
  ({ daily: due, weekly: startOfWeek(due), monthly: `${due.slice(0, 7)}-01` })[frequency];

// "Dec 20" or "Dec 20 – Dec 22"
const rangeText = (start, end) => (start === end ? shortDate(start) : `${shortDate(start)} – ${shortDate(end)}`);

// Whether a guest, bill or event is on this day
function isOnDay({ start, end, repeats }, day) {
  if (day < start) return false;
  if (repeats === 'weekly') return toDate(day).getUTCDay() === toDate(start).getUTCDay();
  if (repeats === 'monthly') return day.slice(8) === start.slice(8) || (day === endOfMonth(day) && day.slice(8) < start.slice(8));
  return day <= end;
}

// "due today", "due Dec 24" or "overdue since Dec 18"
function dueText(day, today) {
  if (day === today) return 'due today';
  return day < today ? `overdue since ${shortDate(day)}` : `due ${shortDate(day)}`;
}

module.exports = { addDays, addMonths, availableOn, defaultDueDate, dueText, endOfMonth, format, isDay, isOnDay, nextDueDate, rangeText, shortDate, startOfWeek, timeZoneOf, todayFor };
