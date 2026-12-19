// Reads and changes tasks in the database.

class Tasks {
  constructor(db) {
    this.db = db;
  }

  // Every task that still has to be done
  open(groupId) {
    return this.db.any(
      `SELECT *, to_char(due_date, 'YYYY-MM-DD') AS due
         FROM tasks
        WHERE group_id = $1 AND completed = FALSE
        ORDER BY due_date, id`,
      [groupId]
    );
  }

  add({ groupId, name, frequency, dueDate }) {
    return this.db.none(
      `INSERT INTO tasks (task_name, group_id, frequency, due_date) VALUES ($1, $2, $3, $4)`,
      [name, groupId, frequency, dueDate]
    );
  }

  // Gives every unassigned task to a random roommate. Returns how many were given out.
  async assignRandomly(groupId) {
    const tasks = await this.db.any(`SELECT id FROM tasks WHERE group_id = $1 AND assigned_user IS NULL`, [groupId]);
    const members = await this.db.any(`SELECT username FROM users WHERE group_id = $1`, [groupId]);
    if (members.length === 0) return 0;

    for (const task of tasks) {
      const randomMember = members[Math.floor(Math.random() * members.length)].username;
      await this.db.none(`UPDATE tasks SET assigned_user = $1 WHERE id = $2`, [randomMember, task.id]);
    }
    return tasks.length;
  }

  // Ticks off a task and gives its roommate 100 karma.
  // Returns the finished task, or null if it can't be ticked off.
  complete(taskId, groupId) {
    // A transaction: either both steps happen or neither does
    return this.db.tx(async t => {
      const task = await t.oneOrNone(
        `UPDATE tasks SET completed = TRUE
          WHERE id = $1 AND group_id = $2 AND completed = FALSE AND assigned_user IS NOT NULL
          RETURNING assigned_user`,
        [taskId, groupId]
      );
      if (!task) return null;

      await t.none(`UPDATE users SET high_score = high_score + 100 WHERE username = $1`, [task.assigned_user]);
      return task;
    });
  }
}

module.exports = Tasks;
