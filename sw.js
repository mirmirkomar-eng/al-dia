/* Sin conexión: todo sale de la copia local. Al cambiar cualquier archivo, subí el número de VERSION. */
const VERSION = 'al-dia-1';
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'manifest.json', 'js/core.js', 'js/catalogo.js', 'js/datos.js', 'js/app.js', 'fonts/inter.woff2', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/icono-mascara-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Solo borra cachés propias: en GitHub Pages el origen se comparte con tus otras apps
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('al-dia-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('index.html')) || fetch(e.request)));
});
