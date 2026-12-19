// Wraps a page that only makes sense in a household. Sends people without one to pick one.

const safely = require('./safely');

const inHousehold = handler => safely(async (req, res) =>
  req.session.groupId ? handler(req, res) : res.redirect('/group-selection'));

module.exports = inHousehold;
