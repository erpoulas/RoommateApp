// What people see when a page doesn't exist or something breaks

function addErrorPages(app) {
  const showError = (req, res, status, title, text) => {
    res.status(status);
    // Buttons that work in the background show plain text, pages get a real page
    if (req.accepts(['text', 'html']) !== 'html') return res.send(title);
    res.render('pages/error', { title, text, pageClass: 'blank-page' });
  };

  app.use((req, res) => showError(req, res, 404, "We can't find that page", 'The link may be old or have a typo in it.'));

  // Express knows this one handles errors because it takes four arguments
  app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    showError(req, res, err.status || 500, 'Something went wrong', "It's not you, it's us. Please try again in a minute.");
  });
}

module.exports = addErrorPages;
