// Sends push notifications to the devices people turned them on for.

const webpush = require('web-push');

// The browser tells us which address to send to. Only the browsers' own push
// services are allowed, so nobody can make our server call other addresses.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
function isPushAddress(text) {
  try {
    const { protocol, hostname, port } = new URL(text);
    return protocol === 'https:' && port === '' && PUSH_HOSTS.test(hostname);
  } catch {
    return false;
  }
}

const isKey = key => typeof key === 'string' && /^[\w-]{10,200}=*$/.test(key);

class Notifications {
  // Needs a VAPID key pair (see the README). Without one, notifications are switched off
  // and reminders only show up inside the app.
  constructor(db, publicKey, privateKey) {
    this.db = db;
    this.publicKey = publicKey && privateKey ? publicKey : null;
    // Push services want a way to contact whoever runs the app
    this.vapidDetails = { subject: 'https://github.com/erpoulas/RoommateApp', publicKey, privateKey };
  }

  // Remembers this person's device. Returns false if the details aren't from a real push service.
  async addDevice(username, { endpoint, keys } = {}) {
    if (!this.publicKey || !isPushAddress(endpoint) || !isKey(keys?.p256dh) || !isKey(keys?.auth)) return false;
    await this.db.none(
      `INSERT INTO push_subscriptions (endpoint, username, p256dh, auth) VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE SET username = $2, p256dh = $3, auth = $4`,
      [endpoint, username, keys.p256dh, keys.auth]
    );
    return true;
  }

  // Sends to every device this person turned notifications on for
  async send(username, title, body) {
    if (!this.publicKey) return;
    const devices = await this.db.any(
      `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE username = $1`,
      [username]
    );
    await Promise.all(devices.map(device => this.sendToDevice(device, JSON.stringify({ title, body }))));
  }

  async sendToDevice({ endpoint, p256dh, auth }, message) {
    try {
      await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, message, {
        vapidDetails: this.vapidDetails,
        TTL: 24 * 60 * 60, // keep trying for a day if the device is off
        timeout: 10000
      });
    } catch (err) {
      // 404 and 410 mean notifications were turned off on that device
      if ([404, 410].includes(err.statusCode)) {
        await this.db.none(`DELETE FROM push_subscriptions WHERE endpoint = $1`, [endpoint]);
      } else {
        console.error('Could not send a notification:', err.message);
      }
    }
  }
}

module.exports = { Notifications, isPushAddress };
