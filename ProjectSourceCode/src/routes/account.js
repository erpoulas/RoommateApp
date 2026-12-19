// Your own account: avatar color, hearts, password and deleting it

const { MIN_PASSWORD_LENGTH } = require('../accounts');
const { COLORS } = require('../avatars');
const { rangeText, todayFor } = require('../dates');
const { HEARTS_PER_MONTH, problemWith } = require('../hearts');
const inHousehold = require('./in-household');

function addAccountRoutes(app, { accounts, hearts }) {
  async function showAccount(req, res, status = 200, message = null) {
    const me = req.session.user;
    const today = todayFor(req);
    const heartsLeft = await hearts.countLeft(me, today);
    const timeOff = await hearts.findUpcoming(me, today);
    const myColor = res.locals.avatarColors[me];
    res.status(status).render('pages/account', {
      colors: COLORS.map(color => ({ color, isMine: color === myColor })),
      hearts: Array.from({ length: HEARTS_PER_MONTH }, (_, i) => ({ isUsed: i >= heartsLeft })),
      heartsLeft,
      oneLeft: heartsLeft === 1,
      timeOff: timeOff.map(heart => ({ ...heart, when: rangeText(heart.start, heart.end), canCancel: heart.start > today })),
      today,
      message,
      error: status !== 200,
      pageClass: 'settings-page'
    });
  }

  app.get('/account', inHousehold((req, res) => showAccount(req, res)));

  app.post('/account/color', inHousehold(async (req, res) => {
    if (!COLORS.includes(req.body.color)) return showAccount(req, res, 400, 'Please pick a color from the list.');
    await accounts.setColor(req.session.user, req.body.color);
    res.redirect('/account');
  }));

  app.post('/hearts', inHousehold(async (req, res) => {
    const { start } = req.body;
    const timeOff = { start, end: req.body.end || start, reason: String(req.body.reason || '').trim().slice(0, 50) || 'time off' };
    const problem = problemWith(timeOff, todayFor(req)) || (await hearts.use(req.session.user, timeOff));
    if (problem) return showAccount(req, res, 400, problem);
    res.redirect('/account');
  }));

  app.post('/cancel-heart/:heartId(\\d{1,9})', inHousehold(async (req, res) => {
    await hearts.cancel(req.params.heartId, req.session.user, todayFor(req));
    res.redirect('/account');
  }));

  app.post('/account/password', inHousehold(async (req, res) => {
    const current = String(req.body.current || '');
    const next = String(req.body.next || '');
    if (next.length < MIN_PASSWORD_LENGTH) {
      return showAccount(req, res, 400, `Your new password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    const changed = await accounts.changePassword(req.session.user, current, next);
    if (!changed) return showAccount(req, res, 400, "Your current password isn't right.");
    return showAccount(req, res, 200, 'Your password is changed.');
  }));

  app.post('/account/delete', inHousehold(async (req, res) => {
    const removed = await accounts.remove(req.session.user, String(req.body.password || ''));
    if (!removed) return showAccount(req, res, 400, "Your password isn't right, so nothing was deleted.");
    req.session.destroy(() => res.render('pages/logout', { message: 'Your account is deleted.' }));
  }));
}

module.exports = addAccountRoutes;
