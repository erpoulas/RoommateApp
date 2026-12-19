// Changes someone's own account in the database.

const bcrypt = require('bcryptjs');

const MIN_PASSWORD_LENGTH = 8;

class Accounts {
  constructor(db) {
    this.db = db;
  }

  setColor(username, color) {
    return this.db.none(`UPDATE users SET color = $2 WHERE username = $1`, [username, color]);
  }

  async isPassword(username, password) {
    const user = await this.db.one(`SELECT password FROM users WHERE username = $1`, [username]);
    return bcrypt.compare(password, user.password);
  }

  // Returns false if the current password is wrong
  async changePassword(username, currentPassword, newPassword) {
    if (!(await this.isPassword(username, currentPassword))) return false;
    const hash = await bcrypt.hash(newPassword, 10);
    await this.db.none(`UPDATE users SET password = $2 WHERE username = $1`, [username, hash]);
    return true;
  }

  // Deletes someone and logs them out everywhere. Their open tasks go up for grabs, and the
  // household goes too if nobody is left in it. Returns false if the password is wrong.
  async remove(username, password) {
    if (!(await this.isPassword(username, password))) return false;
    await this.db.tx(async transaction => {
      const { group_id } = await transaction.one(`DELETE FROM users WHERE username = $1 RETURNING group_id`, [username]);
      await transaction.none(`DELETE FROM session WHERE sess->>'user' = $1`, [username]);
      await transaction.none(
        `DELETE FROM groups WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM users WHERE group_id = $1)`,
        [group_id]
      );
    });
    return true;
  }
}

module.exports = { Accounts, MIN_PASSWORD_LENGTH };
