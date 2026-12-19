// The weekly roundup: what got done, who did it and what's left

const { addDays, dueText, shortDate, startOfWeek, timeZoneOf, todayFor } = require('../dates');
const { displayName } = require('../demo');
const { rewardSentence } = require('../rewards');
const { losersOf, winnersOf } = require('../roundup');
const inHousehold = require('./in-household');

function addRoundupRoutes(app, { db, tasks, rewards, hearts }) {
  app.get('/roundup', inHousehold(async (req, res) => {
    const { groupId } = req.session;
    const today = todayFor(req);
    // ?ago=1 is last week, up to a year back
    const ago = /^\d{1,2}$/.test(req.query.ago) ? Math.min(Number(req.query.ago), 52) : 0;
    const monday = addDays(startOfWeek(today), -7 * ago);
    const sunday = addDays(monday, 6);

    const done = await tasks.findFinishedBetween(groupId, monday, sunday, timeZoneOf(req));
    const members = await db.any(`SELECT username FROM users WHERE group_id = $1 ORDER BY username`, [groupId]);
    const open = await tasks.findOpen(groupId);
    const isLeftThisWeek = task => task.due <= sunday && !(task.available > today);

    const away = (await hearts.findBetween(groupId, monday, sunday)).map(heart => heart.username);
    const people = members
      .map(({ username }) => ({
        username,
        tasks: done.filter(task => task.assigned_user === username),
        isAway: away.includes(username)
      }))
      .sort((a, b) => b.tasks.length - a.tasks.length);

    const winners = winnersOf(people);
    const losers = losersOf(people);
    const reward = await rewards.findForWeek(groupId, monday);

    res.render('pages/roundup', {
      title: ago === 0 ? 'This week' : ago === 1 ? 'Last week' : `${ago} weeks ago`,
      range: `${shortDate(monday)} – ${shortDate(sunday)}`,
      older: ago < 52 ? ago + 1 : null,
      newer: ago > 0 ? String(ago - 1) : null,
      isCurrent: ago === 0,
      doneCount: done.length,
      oneDone: done.length === 1,
      people,
      winners,
      losers,
      sentence: losers.length && reward ? rewardSentence(reward, losers.map(displayName), winners.map(displayName)) : null,
      karmaGained: done.length * 100,
      remaining: open.filter(isLeftThisWeek).map(task => ({ ...task, due: dueText(task.due, today) }))
    });
  }));
}

module.exports = addRoundupRoutes;
