// Wraps a page that only makes sense in a household. Sends people without one
// to pick one, and passes errors on to Express so they don't crash the server.
const inHousehold = handler => (req, res, next) =>
  req.session.groupId ? handler(req, res).catch(next) : res.redirect('/group-selection');

module.exports = inHousehold;
