/* Ahmad ai - service worker
   بيخلي التطبيق يفتح بسرعة ويشتغل حتى لو النت وقع.
   أي نشر جديد بيغيّر CACHE فيتحدث الكاش، والصفحة نفسها بتتجاب من الشبكة الأول.
   version.txt مستثنى من الكاش عشان التطبيق يعرف إن فيه نسخة جديدة. */

var CACHE = 'ahmad-ai-v28';
var ASSETS = [
  './',
  './app.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon.svg',
  './plex-arabic-400.woff2',
  './plex-arabic-600.woff2',
  './plex-latin-400.woff2',
  './plex-latin-600.woff2'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      /* كل ملف لوحده: لو واحد ناقص، الباقي يتخزن والتطبيق يفضل شغال */
      return Promise.all(ASSETS.map(function(u){ return c.add(u).catch(function(){}); }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; })
                             .map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

/* زر التحديث في التطبيق بيطلب من الـ worker الجديد إنه يمسك فوراً */
self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING'){ self.skipWaiting(); }
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;   /* سيرفرات جوجل مش بنلمسها */

  /* نسخة النشر لازم تيجي من الشبكة دايماً */
  if(/\/version\.txt$/.test(url.pathname)){
    e.respondWith(fetch(req, {cache:'no-store'}));
    return;
  }

  var isDoc = req.mode === 'navigate' ||
              /\/$/.test(url.pathname) ||
              /\/app\.html$/.test(url.pathname);

  if(isDoc){
    /* الشبكة الأول: أي نشر جديد بيحل محل النسخة القديمة في الكاش */
    e.respondWith(
      fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
        return res;
      }).catch(function(){
        return caches.match(req).then(function(m){ return m || caches.match('./app.html'); });
      })
    );
    return;
  }

  e.respondWith(caches.match(req).then(function(m){ return m || fetch(req); }));
});
