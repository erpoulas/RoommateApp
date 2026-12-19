// The /demo page gives each visitor a throwaway household filled with sample
// data, so they can try the app without signing up. Demos are deleted after a day.

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { addDays } = require('./dates');

// Usernames are unique across the whole app, so every demo person gets a
// suffix ("Maya#demo-1a2b3c4d"). displayName() hides it on the page.
const DEMO_SUFFIX = /#demo-[0-9a-f]{8}$/;

const displayName = username => String(username || '').replace(DEMO_SUFFIX, '');
const isDemoUser = username => DEMO_SUFFIX.test(username || '');

// Nobody signs in to a demo account with a password, so they share a random one.
const unusablePassword = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), 10);

// The first person is the visitor. Everyone already finished a few tasks, 100 karma each.
// Maya did the most today and Theo nothing this week, so there's always a winner and a loser.
const PEOPLE = [
  { name: 'You', doneDaysAgo: [0, 5, 9] },
  { name: 'Maya', doneDaysAgo: [0, 0, 3, 4, 8] },
  { name: 'Theo', doneDaysAgo: [7, 12] },
  { name: 'Priya', doneDaysAgo: [0, 6, 10, 13] },
];
const DONE_TASKS = ['Wipe the counters', 'Water the plants', 'Sweep the hallway', 'Clean the microwave', 'Sort the mail'];
// "due" counts days from today.
const OPEN_TASKS = [
  { name: 'Take out the trash', frequency: 'daily', due: 0, person: 'You' },
  { name: 'Wash the dishes', frequency: 'daily', due: -1, person: 'Maya' },
  { name: 'Clean the kitchen', frequency: 'weekly', due: 2, person: 'Theo' },
  { name: 'Vacuum the living room', frequency: 'weekly', due: 1, person: 'You' },
  { name: 'Pay the electric bill', frequency: 'monthly', due: 4, person: 'Priya' },
  { name: 'Scrub the bathroom', frequency: 'weekly', due: 3, person: null },
  { name: 'Clean out the fridge', frequency: 'monthly', due: 6, person: null },
];

const EVENTS = [
  { title: "Theo's sister visiting", kind: 'guest', from: 1, to: 3, repeats: 'never' },
  { title: 'House dinner', kind: 'event', from: 5, to: 5, repeats: 'weekly' },
];

// Priya is away in two days, for the calendar
const TIME_OFF = { name: 'Priya', day: 2, reason: 'exam day' };

// Creates a demo household and returns who the visitor is signed in as.
function createDemo(db, today) {
  const suffix = `#demo-${crypto.randomBytes(4).toString('hex')}`;
  const usernameFor = name => (name ? name + suffix : null);

  return db.tx(async transaction => {
    const group = await transaction.one(
      `INSERT INTO groups (group_name, group_code, demo_created_at)
       VALUES ('Maple Street House', $1, NOW()) RETURNING id`,
      [crypto.randomInt(100000, 1000000).toString()]
    );
    // Finished tasks were done on the day they were due, "due" days from now.
    const addTask = ({ name, person, frequency, due }, completed) =>
      transaction.one(
        `INSERT INTO tasks (group_id, task_name, assigned_user, completed, frequency, due_date, completed_at)
         VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $4 THEN NOW() + $7 * INTERVAL '1 day' END) RETURNING id`,
        [group.id, name, usernameFor(person), completed, frequency, addDays(today, due), due]
      );

    for (const [index, { name, doneDaysAgo }] of PEOPLE.entries()) {
      await transaction.none(
        `INSERT INTO users (username, password, high_score, group_id) VALUES ($1, $2, $3, $4)`,
        [usernameFor(name), unusablePassword, doneDaysAgo.length * 100, group.id]
      );
      for (const [i, daysAgo] of doneDaysAgo.entries()) {
        // Roommates start at a different chore, so they didn't all do the same thing
        const task = DONE_TASKS[(index * 2 + i) % DONE_TASKS.length];
        await addTask({ name: task, person: name, frequency: 'weekly', due: -daysAgo }, true);
      }
    }
    const openTasks = [];
    for (const task of OPEN_TASKS) openTasks.push(await addTask(task, false));

    const addEvent = (title, kind, start, end, repeats) =>
      transaction.none(
        `INSERT INTO events (group_id, title, kind, start_date, end_date, repeats) VALUES ($1, $2, $3, $4, $5, $6)`,
        [group.id, title, kind, start, end, repeats]
      );
    for (const { title, kind, from, to, repeats } of EVENTS) {
      await addEvent(title, kind, addDays(today, from), addDays(today, to), repeats);
    }
    const firstOfMonth = `${today.slice(0, 7)}-01`;
    await addEvent('Rent', 'bill', firstOfMonth, firstOfMonth, 'monthly');

    const dayOff = addDays(today, TIME_OFF.day);
    await transaction.none(
      `INSERT INTO hearts (username, first_day, last_day, reason) VALUES ($1, $2, $2, $3)`,
      [usernameFor(TIME_OFF.name), dayOff, TIME_OFF.reason]
    );

    // Picked a while ago, so past weeks have a reward too
    await transaction.none(`INSERT INTO rewards (group_id, week_start, reward) VALUES ($1, $2, 'drinks')`, [group.id, addDays(today, -60)]);

    // A reminder waiting for the visitor, about their first task
    await transaction.none(`INSERT INTO reminders (task_id, from_user) VALUES ($1, $2)`, [openTasks[0].id, usernameFor('Maya')]);

    return { username: usernameFor(PEOPLE[0].name), groupId: group.id };
  });
}

// People go first: deleting a group only clears its members' group_id.
// Its tasks are deleted along with it.
function deleteExpiredDemos(db) {
  return db.tx(async transaction => {
    const expired = `SELECT id FROM groups WHERE demo_created_at < NOW() - INTERVAL '1 day'`;
    await transaction.none(`DELETE FROM users WHERE group_id IN (${expired})`);
    await transaction.none(`DELETE FROM groups WHERE id IN (${expired})`);
  });
}

module.exports = { displayName, isDemoUser, createDemo, deleteExpiredDemos };
