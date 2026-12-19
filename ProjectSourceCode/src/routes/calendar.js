// The group calendar

const { daysOfMonth } = require('../calendar');
const { addMonths, endOfMonth, format, todayFor } = require('../dates');
const inHousehold = require('./in-household');

function addCalendarRoutes(app, { tasks }) {
  app.get('/calendar', inHousehold(async (req, res) => {
    const today = todayFor(req);
    const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(req.query.month) ? req.query.month : today.slice(0, 7);
    const firstDay = `${month}-01`;
    const monthTasks = await tasks.forCalendar(req.session.groupId, firstDay, endOfMonth(firstDay));
    const days = daysOfMonth({ month, today, tasks: monthTasks });

    res.render('pages/calendar', {
      title: format(firstDay, { month: 'long', year: 'numeric' }),
      previous: addMonths(month, -1),
      next: addMonths(month, 1),
      days,
      isEmpty: days.every(day => day.isEmpty),
      isCurrentMonth: month === today.slice(0, 7)
    });
  }));
}

module.exports = addCalendarRoutes;
