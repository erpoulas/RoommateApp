// Reminding a roommate about a task

const { dueText, todayFor } = require('../dates');
const inHousehold = require('./in-household');

function addReminderRoutes(app, { reminders }) {
  app.get('/remind', inHousehold(async (req, res) => {
    const today = todayFor(req);
    const tasks = await reminders.tasksToRemindAbout(req.session.groupId, req.session.user, today);
    res.render('pages/remind', {
      tasks: tasks.map(task => ({ ...task, due: dueText(task.due, today) }))
    });
  }));

  app.post('/remind/:taskId(\\d{1,9})', inHousehold(async (req, res) => {
    await reminders.send(req.params.taskId, req.session.groupId, req.session.user);
    res.redirect('/remind');
  }));

  app.post('/dismiss-reminder/:taskId(\\d{1,9})', inHousehold(async (req, res) => {
    await reminders.dismiss(req.params.taskId, req.session.user);
    res.redirect('/tasks');
  }));
}

module.exports = addReminderRoutes;
