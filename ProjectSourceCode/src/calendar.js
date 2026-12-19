// Works out what goes on each day of the calendar.

const { addDays, endOfMonth, format, isOnDay, nextDueDate, startOfWeek } = require('./dates');

// An open task, plus a copy for each day it will repeat up to lastDay
function withRepeats(task, firstDay, lastDay, today) {
  if (task.completed) return [task];
  const all = [task];
  let due = nextDueDate(task.frequency, task.due, today);
  if (task.frequency === 'daily' && due < firstDay) due = firstDay; // no need to count every day until then
  for (; due <= lastDay; due = nextDueDate(task.frequency, due, today)) {
    all.push({ ...task, due, isRepeat: true });
  }
  return all;
}

// The days of a month ('YYYY-MM') in whole weeks, so the first and last week
// include a few days from the months around it
function daysOfMonth({ month, today, tasks, events }) {
  const firstDay = `${month}-01`;
  const lastDay = endOfMonth(firstDay);
  const allTasks = tasks.flatMap(task => withRepeats(task, firstDay, lastDay, today));

  const days = [];
  for (let day = startOfWeek(firstDay); day <= addDays(startOfWeek(lastDay), 6); day = addDays(day, 1)) {
    const isOutside = day.slice(0, 7) !== month;
    const dayTasks = isOutside ? [] : allTasks.filter(task => task.due === day);
    const dayEvents = isOutside ? [] : events.filter(event => isOnDay(event, day));
    days.push({
      number: Number(day.slice(8)),
      label: format(day, { weekday: 'long', month: 'short', day: 'numeric' }),
      isToday: day === today,
      isPast: day < today && month === today.slice(0, 7),
      isOutside,
      tasks: dayTasks,
      events: dayEvents,
      isEmpty: dayTasks.length + dayEvents.length === 0
    });
  }
  return days;
}

module.exports = { daysOfMonth };
