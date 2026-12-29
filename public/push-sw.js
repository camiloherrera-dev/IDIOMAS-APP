/* Avisos del recordatorio diario. Lo carga sw.js (ver vite.config.ts). */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  // en iPhone hay que mostrar siempre algo: si no, el sistema quita el permiso
  event.waitUntil(
    self.registration.showNotification(data.title || 'Seki', {
      body: data.body || '¿Cinco minutos de idioma?',
      icon: 'icons/icon-192.png',
      tag: data.tag || 'recordatorio',
      lang: 'es',
      data: { url: './' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || './', self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
      const app = open.find((c) => c.url.startsWith(self.registration.scope));
      // si ya está abierta se trae al frente sin moverla: puede estar en medio de una lección
      return app ? app.focus() : self.clients.openWindow(url);
    }),
  );
});
