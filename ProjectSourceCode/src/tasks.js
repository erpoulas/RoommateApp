// Reads and changes tasks in the database.

const { availableOn, nextDueDate } = require('./dates');

class Tasks {
  constructor(db) {
    this.db = db;
  }

  // Every task that still has to be done
  findOpen(groupId) {
    return this.db.any(
      `SELECT *, to_char(due_date, 'YYYY-MM-DD') AS due, to_char(available_on, 'YYYY-MM-DD') AS available
         FROM tasks
        WHERE group_id = $1 AND completed = FALSE
        ORDER BY due_date, id`,
      [groupId]
    );
  }

  // Tasks for the calendar: open ones due by the last day (they may repeat), and finished ones due in between
  findForCalendar(groupId, firstDay, lastDay) {
    return this.db.any(
      `SELECT task_name, assigned_user, completed, frequency, to_char(due_date, 'YYYY-MM-DD') AS due
         FROM tasks
        WHERE group_id = $1 AND due_date <= $3 AND (completed = FALSE OR due_date >= $2)
        ORDER BY completed, id`,
      [groupId, firstDay, lastDay]
    );
  }

  // Tasks ticked off between two days, in the visitor's time zone
  findFinishedBetween(groupId, firstDay, lastDay, timeZone) {
    return this.db.any(
      `SELECT task_name, assigned_user FROM tasks
        WHERE group_id = $1 AND completed = TRUE
          AND (completed_at AT TIME ZONE $4)::date BETWEEN $2 AND $3
        ORDER BY completed_at DESC`,
      [groupId, firstDay, lastDay, timeZone]
    );
  }

  add({ groupId, name, frequency, dueDate }) {
    return this.db.none(
      `INSERT INTO tasks (task_name, group_id, frequency, due_date) VALUES ($1, $2, $3, $4)`,
      [name, groupId, frequency, dueDate]
    );
  }

  // Gives every unassigned task to a random roommate who isn't away. Returns how many were given out.
  async assignRandomly(groupId, today) {
    const tasks = await this.db.any(`SELECT id FROM tasks WHERE group_id = $1 AND assigned_user IS NULL`, [groupId]);
    const members = await this.db.any(
      `SELECT username FROM users
        WHERE group_id = $1
          AND username NOT IN (SELECT username FROM hearts WHERE $2 BETWEEN first_day AND last_day)`,
      [groupId, today]
    );
    if (members.length === 0) return 0;

    for (const task of tasks) {
      const randomMember = members[Math.floor(Math.random() * members.length)].username;
      await this.db.none(`UPDATE tasks SET assigned_user = $1 WHERE id = $2`, [randomMember, task.id]);
    }
    return tasks.length;
  }

  // Ticks off a task, gives its roommate 100 karma and lines up the next one.
  // Returns the finished task, or null if it can't be ticked off.
  complete(taskId, groupId, today) {
    // A transaction: either all three steps happen or none of them do
    return this.db.tx(async transaction => {
      const task = await transaction.oneOrNone(
        `UPDATE tasks SET completed = TRUE, completed_at = NOW()
          WHERE id = $1 AND group_id = $2 AND completed = FALSE AND assigned_user IS NOT NULL
            AND (available_on IS NULL OR available_on <= $3)
          RETURNING task_name, assigned_user, frequency, to_char(due_date, 'YYYY-MM-DD') AS due`,
        [taskId, groupId, today]
      );
      if (!task) return null;

      await transaction.none(`UPDATE users SET high_score = high_score + 100 WHERE username = $1`, [task.assigned_user]);

      const nextDue = nextDueDate(task.frequency, task.due, today);
      await transaction.none(
        `INSERT INTO tasks (task_name, group_id, assigned_user, frequency, due_date, available_on)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [task.task_name, groupId, task.assigned_user, task.frequency, nextDue, availableOn(task.frequency, nextDue)]
      );
      return task;
    });
  }

  // Takes an open task off the list, which also stops it repeating. Finished tasks stay in the roundup.
  remove(taskId, groupId) {
    return this.db.none(`DELETE FROM tasks WHERE id = $1 AND group_id = $2 AND completed = FALSE`, [taskId, groupId]);
  }
}

module.exports = Tasks;
