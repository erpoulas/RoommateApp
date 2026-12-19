// Your own account: avatar color and password

const { COLORS } = require('../avatars');
const inHousehold = require('./in-household');

const MIN_PASSWORD_LENGTH = 8;

function addAccountRoutes(app, { accounts }) {
  function showAccount(res, status = 200, message = null) {
    const myColor = res.locals.avatarColors[res.locals.me];
    res.status(status).render('pages/account', {
      colors: COLORS.map(color => ({ color, isMine: color === myColor })),
      message,
      error: status !== 200,
      pageClass: 'settings-page'
    });
  }

  app.get('/account', inHousehold(async (req, res) => showAccount(res)));

  app.post('/account/color', inHousehold(async (req, res) => {
    if (!COLORS.includes(req.body.color)) return showAccount(res, 400, 'Please pick a color from the list.');
    await accounts.setColor(req.session.user, req.body.color);
    res.redirect('/account');
  }));

  app.post('/account/password', inHousehold(async (req, res) => {
    const current = String(req.body.current || '');
    const next = String(req.body.next || '');
    if (next.length < MIN_PASSWORD_LENGTH) {
      return showAccount(res, 400, `Your new password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    const changed = await accounts.changePassword(req.session.user, current, next);
    if (!changed) return showAccount(res, 400, "Your current password isn't right.");
    showAccount(res, 200, 'Your password is changed.');
  }));
}

module.exports = addAccountRoutes;
