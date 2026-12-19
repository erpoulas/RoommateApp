// Changes someone's own account in the database.

const bcrypt = require('bcryptjs');

class Accounts {
  constructor(db) {
    this.db = db;
  }

  setColor(username, color) {
    return this.db.none(`UPDATE users SET color = $2 WHERE username = $1`, [username, color]);
  }

  // Returns false if the current password is wrong
  async changePassword(username, currentPassword, newPassword) {
    const user = await this.db.one(`SELECT password FROM users WHERE username = $1`, [username]);
    if (!(await bcrypt.compare(currentPassword, user.password))) return false;
    const hash = await bcrypt.hash(newPassword, 10);
    await this.db.none(`UPDATE users SET password = $2 WHERE username = $1`, [username, hash]);
    return true;
  }
}

module.exports = Accounts;
