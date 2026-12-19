// Stops people from guessing passwords: after ten wrong tries an account is locked for a while.

const MAX_TRIES = 10;
const LOCK_MINUTES = 15;

class LoginLimit {
  constructor(db) {
    this.db = db;
  }

  // Counts a try before the password is checked. Returns false if the account is locked.
  // The count starts over once the first try is long enough ago.
  async allowTry(username) {
    const row = await this.db.oneOrNone(
      `INSERT INTO failed_logins AS failed (username)
       SELECT username FROM users WHERE username = $1
       ON CONFLICT (username) DO UPDATE SET
         tries = CASE WHEN failed.first_try < NOW() - $2 * INTERVAL '1 minute' THEN 1 ELSE failed.tries + 1 END,
         first_try = CASE WHEN failed.first_try < NOW() - $2 * INTERVAL '1 minute' THEN NOW() ELSE failed.first_try END
       RETURNING tries`,
      [username, LOCK_MINUTES]
    );
    return !row || row.tries <= MAX_TRIES;
  }

  // Forgets the wrong tries once someone gets in
  clear(username) {
    return this.db.none(`DELETE FROM failed_logins WHERE username = $1`, [username]);
  }
}

module.exports = { LOCK_MINUTES, LoginLimit };
