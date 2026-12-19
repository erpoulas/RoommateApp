// The task list

const { defaultDueDate, dueText, isDay, shortDate, todayFor } = require('../dates');
const inHousehold = require('./in-household');

const FREQUENCIES = ['daily', 'weekly', 'monthly'];

function addTaskRoutes(app, { tasks, reminders }) {
  app.get('/tasks', inHousehold(async (req, res) => {
    const today = todayFor(req);
    const open = await tasks.findOpen(req.session.groupId);

    // A repeat waits under "Coming up again" until its own day, week or month
    const isLater = task => task.available > today;
    const current = open.filter(task => !isLater(task)).map(task => ({ ...task, due: dueText(task.due, today) }));
    const comingUp = open.filter(isLater).map(task => ({ ...task, due: `back on ${shortDate(task.available)}`, isLater: true }));

    res.render('pages/tasks', {
      unassigned: current.filter(task => !task.assigned_user),
      sections: FREQUENCIES.map(frequency => ({
        frequency,
        tasks: current.filter(task => task.assigned_user && task.frequency === frequency)
      })),
      comingUp,
      dueCount: open.filter(task => task.due <= today && !isLater(task)).length,
      reminders: await reminders.findWaitingFor(req.session.user),
      pageClass: 'light-page'
    });
  }));

  app.post('/add-task', inHousehold(async (req, res) => {
    const { taskName, frequency, dueDate } = req.body;
    if (!taskName || !FREQUENCIES.includes(frequency)) {
      return res.status(400).send('Invalid task data.');
    }
    await tasks.add({
      groupId: req.session.groupId,
      name: taskName,
      frequency,
      dueDate: isDay(dueDate) ? dueDate : defaultDueDate(frequency, todayFor(req))
    });
    res.status(200).send('Task added.');
  }));

  app.post('/random-assign-tasks', inHousehold(async (req, res) => {
    const count = await tasks.assignRandomly(req.session.groupId, todayFor(req));
    if (count === 0) return res.status(400).send('Everyone is away today, so there is nobody to give tasks to.');
    res.redirect('/tasks');
  }));

  app.post('/complete-task/:taskId(\\d{1,9})', inHousehold(async (req, res) => {
    const task = await tasks.complete(req.params.taskId, req.session.groupId, todayFor(req));
    if (!task) return res.status(404).send("This task can't be ticked off.");
    res.status(200).send(`Task completed by ${task.assigned_user}. Score increased.`);
  }));

  app.post('/remove-task/:taskId(\\d{1,9})', inHousehold(async (req, res) => {
    await tasks.remove(req.params.taskId, req.session.groupId);
    res.redirect('/tasks');
  }));
}

module.exports = addTaskRoutes;
