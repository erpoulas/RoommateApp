// The "Notifications on this device" panel (see partials/notifications.hbs)

const panel = document.getElementById('notifications');
const text = panel.querySelector('p');
const toggle = panel.querySelector('.toggle');
const test = panel.querySelector('.test');
const post = (url, body) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
    .then(response => { if (!response.ok) throw new Error(`${url}: ${response.status}`); });

let registration;
let subscription;

function show(message) {
  text.textContent = message;
  toggle.hidden = false;
  toggle.textContent = subscription ? 'Turn off' : 'Turn on';
  test.hidden = !subscription;
}

const status = () => subscription
  ? "On. You'll be notified here when a roommate reminds you, even if Spruce is closed."
  : 'Get a notification when a roommate reminds you, even if Spruce is closed.';

async function setUp() {
  if (window.self !== window.top) {
    text.innerHTML = 'To try notifications, <a href="/remind" target="_blank" rel="noopener">open Spruce in its own tab</a>.';
    return;
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    text.textContent = /iPhone|iPad/.test(navigator.userAgent)
      ? 'On an iPhone or iPad, first add Spruce to your Home Screen (Share, then Add to Home Screen) and open it from there.'
      : "This browser doesn't support notifications.";
    return;
  }
  await navigator.serviceWorker.register('/sw.js');
  registration = await navigator.serviceWorker.ready;
  subscription = await registration.pushManager.getSubscription();
  // Makes sure this device belongs to whoever is logged in now
  if (subscription) await post('/push/subscribe', subscription);
  show(status());
}

toggle.addEventListener('click', async () => {
  toggle.disabled = true;
  try {
    if (subscription) {
      await subscription.unsubscribe();
      subscription = null;
    } else {
      const created = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: panel.dataset.key
      });
      await post('/push/subscribe', created);
      subscription = created;
    }
    show(status());
  } catch (error) {
    console.error(error);
    show(Notification.permission === 'denied'
      ? "Notifications are blocked. Allow them for this site in your browser's settings, then try again."
      : "That didn't work. Please try again.");
  }
  toggle.disabled = false;
});

test.addEventListener('click', () =>
  post('/push/test')
    .then(() => show('Sent! It should show up in a few seconds.'))
    .catch(() => show("That didn't work. Please try again.")));

setUp().catch(error => {
  console.error(error);
  text.textContent = "Notifications aren't available right now.";
});
