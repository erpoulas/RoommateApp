// The group calendar

const { daysOfMonth } = require('../calendar');
const { addMonths, endOfMonth, format, isDay, rangeText, shortDate, todayFor } = require('../dates');
const { displayName } = require('../demo');
const inHousehold = require('./in-household');

const KINDS = ['guest', 'bill', 'event'];
const REPEATS = ['never', 'weekly', 'monthly'];

// "Dec 20 – Dec 22", "every Thursday" or "every month, from Dec 1"
function whenText({ start, end, repeats }) {
  if (repeats === 'weekly') return `every ${format(start, { weekday: 'long' })}`;
  if (repeats === 'monthly') return `every month, from ${shortDate(start)}`;
  return rangeText(start, end);
}

// Someone's time off, in the same shape as an event
const asEvent = ({ username, reason, start, end }) =>
  ({ title: `Away: ${displayName(username)} (${reason})`, kind: 'away', start, end, repeats: 'never' });

function addCalendarRoutes(app, { tasks, events, hearts }) {
  app.get('/calendar', inHousehold(async (req, res) => {
    const today = todayFor(req);
    const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(req.query.month) ? req.query.month : today.slice(0, 7);
    const firstDay = `${month}-01`;
    const period = [req.session.groupId, firstDay, endOfMonth(firstDay)];
    const monthEvents = await events.findBetween(...period);
    const timeOff = (await hearts.findBetween(...period)).map(asEvent);
    const days = daysOfMonth({ month, today, tasks: await tasks.findForCalendar(...period), events: [...timeOff, ...monthEvents] });

    res.render('pages/calendar', {
      title: format(firstDay, { month: 'long', year: 'numeric' }),
      previous: addMonths(month, -1),
      next: addMonths(month, 1),
      days,
      isEmpty: days.every(day => day.isEmpty),
      events: monthEvents.map(event => ({ ...event, when: whenText(event) })),
      today,
      pageClass: 'light-page'
    });
  }));

  app.post('/events', inHousehold(async (req, res) => {
    const { kind, start, end, repeats } = req.body;
    const title = String(req.body.title || '').trim().slice(0, 100);
    if (!title || !isDay(start) || !KINDS.includes(kind) || !REPEATS.includes(repeats)) {
      return res.status(400).send('Please fill in a name and a date.');
    }
    // Guests can stay several days. Bills and events last one day but can repeat.
    const isGuest = kind === 'guest';
    await events.add({
      groupId: req.session.groupId,
      title,
      kind,
      start,
      end: isGuest && isDay(end) && end > start ? end : start,
      repeats: isGuest ? 'never' : repeats
    });
    res.redirect(`/calendar?month=${start.slice(0, 7)}`);
  }));

  app.post('/remove-event/:eventId(\\d{1,9})', inHousehold(async (req, res) => {
    await events.remove(req.params.eventId, req.session.groupId);
    res.redirect('/calendar');
  }));
}

module.exports = addCalendarRoutes;
