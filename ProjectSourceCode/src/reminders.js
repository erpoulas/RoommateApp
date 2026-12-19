// Reads and changes reminders, which nudge a roommate about one of their tasks.

class Reminders {
  constructor(db) {
    this.db = db;
  }

  // Reminders waiting for this person
  findWaitingFor(username) {
    return this.db.any(
      `SELECT reminders.task_id, reminders.from_user, tasks.task_name
         FROM reminders JOIN tasks ON tasks.id = reminders.task_id
        WHERE tasks.assigned_user = $1 AND tasks.completed = FALSE
        ORDER BY reminders.created_at`,
      [username]
    );
  }

  // Roommates' tasks that this person could send a reminder about
  findTasksToRemindAbout(groupId, username, today) {
    return this.db.any(
      `SELECT tasks.id, task_name, assigned_user, to_char(due_date, 'YYYY-MM-DD') AS due,
              reminders.task_id IS NOT NULL AS reminded
         FROM tasks LEFT JOIN reminders ON reminders.task_id = tasks.id
        WHERE group_id = $1 AND completed = FALSE AND assigned_user <> $2
          AND (available_on IS NULL OR available_on <= $3)
        ORDER BY due_date, tasks.id`,
      [groupId, username, today]
    );
  }

  // Only for a roommate's open task, and one at a time.
  // Returns the task, or null if no reminder was sent.
  async send(taskId, groupId, fromUser) {
    const sent = await this.db.oneOrNone(
      `INSERT INTO reminders (task_id, from_user)
       SELECT id, $3 FROM tasks
        WHERE id = $1 AND group_id = $2 AND completed = FALSE AND assigned_user <> $3
       ON CONFLICT (task_id) DO NOTHING RETURNING task_id`,
      [taskId, groupId, fromUser]
    );
    return sent && this.db.one(`SELECT task_name, assigned_user FROM tasks WHERE id = $1`, [taskId]);
  }

  // Only the person who was reminded can dismiss it
  dismiss(taskId, username) {
    return this.db.none(
      `DELETE FROM reminders USING tasks
        WHERE tasks.id = reminders.task_id AND tasks.id = $1 AND tasks.assigned_user = $2`,
      [taskId, username]
    );
  }
}

module.exports = Reminders;
