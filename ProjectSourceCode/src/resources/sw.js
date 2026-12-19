// Runs in the background of the browser, so notifications arrive even when Spruce is closed.

self.addEventListener('push', event => {
  const { title, body } = event.data.json();
  event.waitUntil(self.registration.showNotification(title, { body, icon: '/img/icon-192.png' }));
});

// Opens the task list, in a tab that already shows Spruce if there is one
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const [tab] = await self.clients.matchAll({ type: 'window' });
    if (!tab) return self.clients.openWindow('/tasks');
    await tab.focus();
    return tab.navigate('/tasks');
  })());
});
