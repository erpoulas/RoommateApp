// Gives every roommate in a household a color.

const COLORS = ['orange', 'blue', 'pink', 'lime', 'cyan', 'yellow', 'red', 'green'];

// People who picked a color get that one. The others share what's left, in order.
function colorsFor(members) {
  const picked = members.map(member => member.color);
  const free = COLORS.filter(color => !picked.includes(color));
  const choices = free.length ? free : COLORS;
  let next = 0;
  return Object.fromEntries(
    members.map(({ username, color }) => [username, color || choices[next++ % choices.length]])
  );
}

// Makes the colors available to every page, as "avatarColors"
const addAvatarColors = db => async (req, res, next) => {
  try {
    const members = await db.any(`SELECT username, color FROM users WHERE group_id = $1 ORDER BY username`, [req.session.groupId]);
    res.locals.avatarColors = colorsFor(members);
    res.locals.me = req.session.user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { COLORS, addAvatarColors, colorsFor };
