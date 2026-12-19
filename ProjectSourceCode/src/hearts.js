// Hearts are time off. Using one means you can't lose the week and Randomize skips you.

const { addDays, format, isDay } = require('./dates');

const HEARTS_PER_MONTH = 3;
const MAX_DAYS = 7;
const LAST_HEART_COST = 100; // using up all your hearts costs karma

// What's wrong with the dates someone picked, or null if they're fine
function problemWith({ start, end }, today) {
  if (!isDay(start) || !isDay(end)) return 'Please pick a date.';
  if (start < today) return "You can't take time off in the past.";
  if (end < start) return 'The last day has to come after the first.';
  if (end >= addDays(start, MAX_DAYS)) return `One heart covers up to ${MAX_DAYS} days.`;
  return null;
}

class Hearts {
  constructor(db) {
    this.db = db;
  }

  // How many hearts someone has left in the month of this day
  async countLeft(username, day, db = this.db) {
    const { used } = await db.one(
      `SELECT COUNT(*)::int AS used FROM hearts WHERE username = $1 AND to_char(first_day, 'YYYY-MM') = $2`,
      [username, day.slice(0, 7)]
    );
    return HEARTS_PER_MONTH - used;
  }

  // Makes a second click wait for the first, so nobody can use more hearts than they have
  lockUser(username, db) {
    return db.one(`SELECT username FROM users WHERE username = $1 FOR UPDATE`, [username]);
  }

  addKarma(username, amount, db) {
    return db.none(`UPDATE users SET high_score = high_score + $2 WHERE username = $1`, [username, amount]);
  }

  // Uses a heart. Returns what went wrong, or null if it worked.
  use(username, { start, end, reason }) {
    return this.db.tx(async transaction => {
      await this.lockUser(username, transaction);
      const left = await this.countLeft(username, start, transaction);
      if (left <= 0) return `You have no hearts left for ${format(start, { month: 'long' })}.`;
      const overlap = await transaction.any(
        `SELECT id FROM hearts WHERE username = $1 AND first_day <= $3 AND last_day >= $2`,
        [username, start, end]
      );
      if (overlap.length) return 'You already have time off then.';

      await transaction.none(
        `INSERT INTO hearts (username, first_day, last_day, reason) VALUES ($1, $2, $3, $4)`,
        [username, start, end, reason]
      );
      if (left === 1) await this.addKarma(username, -LAST_HEART_COST, transaction);
      return null;
    });
  }

  // Gives a heart back, and the karma too if that was the month's last one.
  // Only works before the time off starts.
  cancel(heartId, username, today) {
    return this.db.tx(async transaction => {
      await this.lockUser(username, transaction);
      const heart = await transaction.oneOrNone(
        `DELETE FROM hearts WHERE id = $1 AND username = $2 AND first_day > $3
         RETURNING to_char(first_day, 'YYYY-MM-DD') AS start`,
        [heartId, username, today]
      );
      if (heart && (await this.countLeft(username, heart.start, transaction)) === 1) {
        await this.addKarma(username, LAST_HEART_COST, transaction);
      }
    });
  }

  // Someone's time off that isn't over yet
  findUpcoming(username, today) {
    return this.db.any(
      `SELECT id, reason, to_char(first_day, 'YYYY-MM-DD') AS start, to_char(last_day, 'YYYY-MM-DD') AS end
         FROM hearts WHERE username = $1 AND last_day >= $2 ORDER BY first_day`,
      [username, today]
    );
  }

  // Everyone's time off in a household that touches these days
  findBetween(groupId, firstDay, lastDay) {
    return this.db.any(
      `SELECT username, reason, to_char(first_day, 'YYYY-MM-DD') AS start, to_char(last_day, 'YYYY-MM-DD') AS end
         FROM hearts JOIN users USING (username)
        WHERE group_id = $1 AND first_day <= $3 AND last_day >= $2
        ORDER BY first_day, username`,
      [groupId, firstDay, lastDay]
    );
  }
}

module.exports = { HEARTS_PER_MONTH, Hearts, problemWith };
