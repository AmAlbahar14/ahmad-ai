/* Ahmad ai - service worker
   بيخلي التطبيق يفتح بسرعة ويشتغل حتى لو النت وقع.
   أي نشر جديد بيغيّر CACHE فيتحدث الكاش، والصفحة نفسها بتتجاب من الشبكة الأول.
   version.txt مستثنى من الكاش عشان التطبيق يعرف إن فيه نسخة جديدة. */

var CACHE = 'ahmad-ai-94';
var ASSETS = [
  './',
  './app.html',
  './manifest.webmanifest',
  './icon.svg',
 './style.css',
 './style2.css',
 './app.js',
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
      /* كاش عينات الأصوات بيتحفظ عشان مايتكلفش حروف تاني مع كل تحديث */
      return Promise.all(keys.filter(function(k){ return k !== CACHE && !/^ahmad-voices/.test(k); })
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

  /* الملفات اللي فيها رقم النسخة والتصميم: الشبكة الأول دايماً، والكاش بس لو النت وقع.
     قبل كده app.js كان بيتجاب من الكاش الأول، فالتحديث كان بيغيّر الصفحة ويسيب الجافاسكريبت القديم. */
  var isFresh = req.mode === 'navigate' ||
              /\/$/.test(url.pathname) ||
              /\/app\.html$/.test(url.pathname) ||
              /\/app\.js$/.test(url.pathname) ||
              /\/style\.css$/.test(url.pathname) ||
              /\/style2\.css$/.test(url.pathname) ||
              /\/manifest\.webmanifest$/.test(url.pathname);

  if(isFresh){
    e.respondWith(
      fetch(req,{cache:'no-store'}).then(function(res){
        if(res && res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }).catch(function(){}); }
        return res;
      }).catch(function(){
        return caches.match(req).then(function(m){ return m || caches.match('./app.html'); });
      })
    );
    return;
  }

  /* الخطوط والأيقونات: من الكاش الأول عشان السرعة، والنت لو مفيش */
  e.respondWith(caches.match(req).then(function(m){ return m || fetch(req); }));
});
