// Gives every roommate in a household their own color.

const COLORS = ['orange', 'blue', 'pink', 'lime', 'cyan'];

const colorsFor = usernames =>
  Object.fromEntries(usernames.map((username, i) => [username, COLORS[i % COLORS.length]]));

// Makes the colors available to every page, as "avatarColors"
const avatarColors = db => async (req, res, next) => {
  try {
    const members = await db.any(`SELECT username FROM users WHERE group_id = $1 ORDER BY username`, [req.session.groupId]);
    res.locals.avatarColors = colorsFor(members.map(member => member.username));
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { avatarColors, colorsFor };
