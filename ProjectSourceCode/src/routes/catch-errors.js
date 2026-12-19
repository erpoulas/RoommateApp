// Passes errors on to Express, which shows an error page. Without this, one failed request would stop the whole server.
const catchErrors = handler => (req, res, next) => handler(req, res).catch(next);

module.exports = catchErrors;
