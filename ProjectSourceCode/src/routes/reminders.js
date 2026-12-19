// Reminding a roommate about a task

const { displayName } = require('../demo');
const { dueText, todayFor } = require('../dates');
const inHousehold = require('./in-household');

function addReminderRoutes(app, { reminders, notifications }) {
  app.get('/remind', inHousehold(async (req, res) => {
    const today = todayFor(req);
    const tasks = await reminders.findTasksToRemindAbout(req.session.groupId, req.session.user, today);
    res.render('pages/remind', {
      pushKey: notifications.publicKey,
      tasks: tasks.map(task => ({ ...task, due: dueText(task.due, today) }))
    });
  }));

  app.post('/remind/:taskId(\\d{1,9})', inHousehold(async (req, res) => {
    const task = await reminders.send(req.params.taskId, req.session.groupId, req.session.user);
    if (task) {
      // Waits until it's sent, because Vercel can pause the app as soon as the page is sent
      await notifications.send(task.assigned_user, `${displayName(req.session.user)} reminded you`, task.task_name)
        .catch(err => console.error('Could not send notifications:', err.message));
    }
    res.redirect('/remind');
  }));

  app.post('/dismiss-reminder/:taskId(\\d{1,9})', inHousehold(async (req, res) => {
    await reminders.dismiss(req.params.taskId, req.session.user);
    res.redirect('/tasks');
  }));
}

module.exports = addReminderRoutes;
