// Reads and changes calendar events: guests, bills and house events.

class Events {
  constructor(db) {
    this.db = db;
  }

  // Events that could fall between two days, including repeating ones that started earlier
  findBetween(groupId, firstDay, lastDay) {
    return this.db.any(
      `SELECT id, title, kind, repeats,
              to_char(start_date, 'YYYY-MM-DD') AS start, to_char(end_date, 'YYYY-MM-DD') AS end
         FROM events
        WHERE group_id = $1 AND start_date <= $3 AND (repeats <> 'never' OR end_date >= $2)
        ORDER BY start_date, id`,
      [groupId, firstDay, lastDay]
    );
  }

  add({ groupId, title, kind, start, end, repeats }) {
    return this.db.none(
      `INSERT INTO events (group_id, title, kind, start_date, end_date, repeats) VALUES ($1, $2, $3, $4, $5, $6)`,
      [groupId, title, kind, start, end, repeats]
    );
  }

  remove(eventId, groupId) {
    return this.db.none(`DELETE FROM events WHERE id = $1 AND group_id = $2`, [eventId, groupId]);
  }
}

module.exports = Events;
