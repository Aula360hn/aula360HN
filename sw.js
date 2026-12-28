// VERSIÃ“N: v107 â€” Arranque instantÃ¡neo + Soporte 100% Offline
// Estrategia: HTML Network-First (con timeout rÃ¡pido) + Assets estÃ¡ticos Stale-While-Revalidate.
const CACHE_NAME = 'aula360-20261227204600';
const STATIC_ASSETS = [
  'index.html',
  'aula360.html',
  'style.css',
  'ios-compat.css',
  'ios-compat.js',
  'apple-touch-icon.png',
  'auth.js',
  'ai.js',
  'google_sheets_sync.js',
  'student_avatars.js',
  'app_greeting.js',
  'demo_copilot.js',
  'diagnosticas_catalog.js',
  'app.js',
  'honduras_geo.js',
  'normativas_sace.js',
  'auto_backup.js',
  'store.js',
  'ui.js',
  'router.js',
  'sace.js',
  'sace_logic.js',
  'reportes.js',
  'libreria.js',
  'rid.js',
  'evaluacion_v2.js',
  'banco_rubricas.js',
  'conducta.js',
  'cuadro_sace.js',
  'pruebas_diagnosticas.js',
  'pruebas_formativas.js',
  'bitacora.js',
  'equipos_trabajo.js',
  'organizacion_grado.js',
  'reporte_parcial.js',
  'crypto-js.min.js',
  'lucide.min.js',
  'chart.min.js',
  'sweetalert2.all.min.js',
  'html2canvas.min.js',
  'assets/fonts/outfit.css',
  'assets/fonts/outfit-latin.woff2',
  'logotipo_horizontal.svg',
  'logo.png',
  'logo-splash-full.png',
  'logo-192.png',
  'logo-512.png',
  'manifest.json'
];

// INSTALACIÃ“N: pre-cachear todos los assets crÃ­ticos locales
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      .catch(err => console.warn('[SW] Error pre-cacheando assets:', err))
  );
  self.skipWaiting(); // Tomar control inmediatamente sin esperar
});

// ACTIVACIÃ“N: borrar cachÃ©s antiguas de versiones previas y reclamar clientes
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// FETCH: HTML Network-First con timeout de 2.5s; recursos locales con Stale-While-Revalidate para arranque instantÃ¡neo
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  if (reqUrl.pathname.endsWith('/version.json') || reqUrl.pathname.endsWith('version.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => new Response('{}', { headers: { 'Content-Type': 'application/json' } })));
    return;
  }

  const isDocument = event.request.mode === 'navigate' ||
    reqUrl.pathname.endsWith('.html') ||
    reqUrl.pathname === '/';

  if (isDocument) {
    event.respondWith(
      new Promise(resolve => {
        let settled = false;
        const timer = setTimeout(() => {
          caches.match(event.request).then(cached => {
            if (!settled && cached) {
              settled = true;
              resolve(cached);
            }
          });
        }, 2500);

        fetch(event.request)
          .then(networkResponse => {
            clearTimeout(timer);
            if (networkResponse && networkResponse.status === 200) {
              const clone = networkResponse.clone();
              caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
            }
            if (!settled) {
              settled = true;
              resolve(networkResponse);
            }
          })
          .catch(() => {
            clearTimeout(timer);
            caches.match(event.request).then(cached => {
              if (!settled) {
                settled = true;
                resolve(cached || caches.match('aula360.html') || caches.match('index.html'));
              }
            });
          });
      })
    );
    return;
  }

  // Stale-While-Revalidate para JS/CSS/imÃ¡genes/fuentes locales
  event.respondWith(
    caches.match(event.request).then(cached => {
      const fetchPromise = fetch(event.request)
        .then(networkResponse => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return networkResponse;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
