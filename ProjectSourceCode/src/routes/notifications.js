// Turning push notifications on for a device. The browser side is in resources/js/notifications.js.

const inHousehold = require('./in-household');

function addNotificationRoutes(app, { notifications }) {
  app.post('/push/subscribe', inHousehold(async (req, res) => {
    const added = await notifications.addDevice(req.session.user, req.body);
    res.sendStatus(added ? 204 : 400);
  }));

  app.post('/push/test', inHousehold(async (req, res) => {
    await notifications.send(req.session.user, 'Spruce', 'Notifications are working!');
    res.sendStatus(204);
  }));
}

module.exports = addNotificationRoutes;
