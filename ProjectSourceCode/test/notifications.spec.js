const { expect } = require('chai');
const webpush = require('web-push');
const { Notifications, isPushAddress } = require('../src/notifications');

// Stands in for the database and the push service, so nothing is really sent
describe('Push notifications', () => {
  const realSend = webpush.sendNotification;
  const device = { endpoint: 'https://web.push.apple.com/abc', p256dh: 'a'.repeat(87), auth: 'b'.repeat(22) };
  let sent;
  let queries;
  const db = {
    any: async () => [device],
    none: async (query, values) => { queries.push([query, values]); }
  };

  beforeEach(() => {
    sent = [];
    queries = [];
    webpush.sendNotification = async ({ endpoint }, message) => { sent.push([endpoint, JSON.parse(message)]); };
  });
  after(() => { webpush.sendNotification = realSend; });

  it('go to the devices of the roommate', async () => {
    await new Notifications(db, 'public', 'private').send('Ben', 'Ann reminded you', 'Mop');
    expect(sent).to.deep.equal([[device.endpoint, { title: 'Ann reminded you', body: 'Mop' }]]);
  });

  it('are off without keys', async () => {
    await new Notifications(db).send('Ben', 'Ann reminded you', 'Mop');
    expect(sent).to.deep.equal([]);
  });

  it('forget a device that turned them off', async () => {
    webpush.sendNotification = async () => { throw Object.assign(new Error('Gone'), { statusCode: 410 }); };
    await new Notifications(db, 'public', 'private').send('Ben', 'Ann reminded you', 'Mop');
    expect(queries[0][0]).to.include('DELETE FROM push_subscriptions');
    expect(queries[0][1]).to.deep.equal([device.endpoint]);
  });

  it('only go to the browsers\' own push services', async () => {
    const notifications = new Notifications(db, 'public', 'private');
    const subscription = { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } };
    expect(await notifications.addDevice('Ben', subscription)).to.equal(true);
    expect(await notifications.addDevice('Ben', { ...subscription, endpoint: 'https://127.0.0.1/x' })).to.equal(false);
    expect(await notifications.addDevice('Ben', { endpoint: device.endpoint })).to.equal(false);

    expect(isPushAddress('https://fcm.googleapis.com/fcm/send/abc')).to.equal(true);
    for (const address of ['http://fcm.googleapis.com/x', 'https://evilpush.apple.com.example.com/', 'https://push.apple.com@127.0.0.1/', undefined]) {
      expect(isPushAddress(address)).to.equal(false);
    }
  });
});
