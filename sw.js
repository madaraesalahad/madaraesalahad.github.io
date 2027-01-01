/* كاش لمكتبة الإكسل بس، عشان التصدير والاستيراد يشتغلوا من غير نت بعد أول زيارة.
   الصفحات نفسها مش بتتكاش هنا — بتتحدّث من الشبكة عادي. */
/* نسخة البناء: build.sh بيكتبها مع كل نشر، فملف السو بيختلف في كل مرة
   → المتصفح يعتبره نسخة جديدة، يثبّتها، ياخد السيطرة فورًا، ويمسح كاشات النسخة القديمة. */
var MS_BUILD = '2027-01-01T09:53 fx245';
function _cv(base){ return base + '@' + MS_BUILD; }
var MS_VER = _cv('ms-xlsx-v2');
var MS_ASSETS = ['xlsx.full.min.js'];
var MS_PAGES = _cv('ms-pages-v2');
var MS_CARD_CACHE = _cv('ms-frcard-v1');
var MS_CARD_ASSET = 'fr-card.v1.js';   /* كارت الرئيسية الصغير — من غيره الصفحة تنزّل ملف القراءات كله */
var MS_VERSE_CACHE = _cv('ms-verse-v1');
var MS_VERSE_ASSET = 'daily-verse.v1.js';
/* ملف قراءات الجمعة: بيتكاش كمان عشان الصفحة تفتح لو النت ضعيف،
   وبنجيبه من الشبكة الأول (مش من الكاش) عشان أي جمعة جديدة توصل على طول. */
var MS_READ_CACHE = _cv('ms-readings-v1');
var MS_READ_ASSET = 'friday-readings.v1.js';
/* محرك السنة القبطية بقى مقسّم: ملف لكل شهر قبطي (e01..e13) + ملف للصوم (el) + ملف للخمسين (ep).
   كل جزء بيتكاش لوحده أول ما الصفحة تطلبه، وبيتجاب من الشبكة الأول عشان أي تحديث يوصل. */
var MS_ENG_CACHE = _cv('ms-engine-v2');
var MS_ENG_RE = /\/(e\d\d|el|ep|fx[\w-]+|fr-synax)\.v1\.js$/;
var MS_IMG_CACHE = _cv('ms-img-v5');
/* ملفات النسخة المقسمة (app5/app6/styles) — بتتكاش عشان الصفحة تفتح أوفلاين زي الأول */
var MS_APP_CACHE = _cv('ms-app-v2');
/* ملف القفل: لازم يتكاش عشان يفضل شغال أوفلاين. من غيره الصفحة كانت بتفتح من كاش المتصفح
   والقفل مايحمّلش خالص، فالزائر يشوف شاشة الدخول بدل شاشة القفل. */
var MS_LOCK_CACHE = _cv('ms-lock-v1');
var MS_LOCK_ASSET = 'lock.v1.js?v=21';
var MS_LOCKTEXT_ASSET = 'locktext.v1.js?v=3';
var MS_IMGS = ['logo-44.webp', 'logo-88.webp', 'logo-132.webp', 'logo-128.webp', 'logo-256.webp', 'logo-384.webp', 'hero-logo.webp', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png'];


/* تخزين كل أصل لوحده: لو واحد فشل (شبكة، 404) الباقي يتخزن والتثبيت مايفشلش */
function precacheEach(cacheName, urls){
  return caches.open(cacheName).then(function(c){
    return Promise.all(urls.map(function(u){
      return c.add(u).catch(function(){ return null; });
    }));
  }).catch(function(){});
}
self.addEventListener('install', function(e){
  e.waitUntil(
    Promise.all([
      precacheEach(MS_VER, MS_ASSETS),
      precacheEach(MS_VERSE_CACHE, [MS_VERSE_ASSET]),
      precacheEach(MS_CARD_CACHE, [MS_CARD_ASSET]),
      precacheEach(MS_LOCK_CACHE, [MS_LOCK_ASSET, MS_LOCKTEXT_ASSET]),
      /* (٥) الصفحة الرئيسية تتخزن من الأول — قبل كده الزائر أوفلاين كان ياخد «مفيش نت» */
      precacheEach(MS_PAGES, ['index.html']),
      precacheEach(MS_IMG_CACHE, MS_IMGS)
    ])
      .then(function(){ return self.skipWaiting(); })
      .catch(function(){})
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== MS_VER && k !== MS_PAGES && k !== MS_VERSE_CACHE && k !== MS_READ_CACHE && k !== MS_ENG_CACHE && k !== MS_IMG_CACHE && k !== MS_TEXT_CACHE && k !== MS_CARD_CACHE && k !== MS_APP_CACHE && k !== MS_LOCK_CACHE; })
        .map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); }).catch(function(){})
  );
});

self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var u;
  try{ u = new URL(e.request.url); }catch(err){ return; }
  if(u.origin !== self.location.origin) return;
  if(!/\/xlsx\.full\.min\.js$/.test(u.pathname)) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch:true }).then(function(hit){
      if(hit) return hit;
      return fetch(e.request).then(function(res){
        if(res && res.ok){
          var cl = res.clone();
          caches.open(MS_VER).then(function(c){ c.put(e.request, cl); }).catch(function(){});
        }
        return res;
      });
    })
  );
});


/* ملفات النسخة المقسمة: شبكة الأول (عشان أي تعديل يوصل)، ولو النت وقع من الكاش. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var u;
  try{ u = new URL(e.request.url); }catch(err){ return; }
  if(u.origin !== self.location.origin) return;
  if(!/\/(app[^/]*\.js|sa[^/]*\.js|styles[^/]*\.css)$/.test(u.pathname)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var cl = res.clone();
        caches.open(MS_APP_CACHE).then(function(c){ c.put(e.request, cl); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(e.request, { ignoreSearch:true });
    })
  );
});

/* Keep the separate daily verse available with the offline page. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  if(e.request.url !== new URL(MS_VERSE_ASSET, self.registration.scope).href) return;
  e.respondWith(caches.open(MS_VERSE_CACHE).then(function(c){
    return c.match(e.request).then(function(hit){
      if(hit) return hit;
      return fetch(e.request).then(function(res){
        if(res.ok) { var copy = res.clone(); return c.put(e.request, copy).catch(function(){}).then(function(){ return res; }); }
        return res;
      });
    });
  }).catch(function(){ return fetch(e.request); }));
});

/* قراءات الجمعة: من الشبكة الأول (عشان الجدول يتحدّث)، والكاش لما النت يقع. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  if(e.request.url !== new URL(MS_READ_ASSET, self.registration.scope).href) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var cl = res.clone();
        caches.open(MS_READ_CACHE).then(function(c){ c.put(e.request, cl); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(e.request, { ignoreSearch: true });
    })
  );
});

/* كارت الرئيسية الصغير (fr-card.v1.js): بيتكاش وقت التثبيت، ومن غير الـhandler ده
   الكاش كان بيتعمل ومحدش بيقدّمه — فالكارت كان بيختفي أوفلاين.
   زي ملف القراءات: من الشبكة الأول عشان أي تحديث يوصل، والكاش لما النت يقع. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  if(e.request.url !== new URL(MS_CARD_ASSET, self.registration.scope).href) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var cl = res.clone();
        caches.open(MS_CARD_CACHE).then(function(c){ c.put(e.request, cl); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(e.request, { ignoreSearch: true }).then(function(hit){
        if(hit) return hit;
        return caches.match(MS_CARD_ASSET, { ignoreSearch: true });
      });
    })
  );
});

/* ملف القفل (lock.v1.js): من الشبكة الأول، والكاش لما النت يقع — عشان يشتغل أوفلاين. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var ul;
  try{ ul = new URL(e.request.url); }catch(err){ return; }
  if(ul.origin !== self.location.origin) return;
  if(!/\/lock(text)?\.v1\.js$/.test(ul.pathname)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var cl = res.clone();
        caches.open(MS_LOCK_CACHE).then(function(c){ c.put(e.request, cl); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(e.request).then(function(hit){
        if(hit) return hit;
        if(/\/locktext\.v1\.js$/.test(ul.pathname)) return caches.match(MS_LOCKTEXT_ASSET);
        return caches.match(MS_LOCK_ASSET);
      });
    })
  );
});

/* محرك السنة القبطية: من الشبكة الأول، والكاش لما النت يقع. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var ue;
  try{ ue = new URL(e.request.url); }catch(err){ return; }
  if(ue.origin !== self.location.origin) return;
  if(!MS_ENG_RE.test(ue.pathname)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var cl = res.clone();
        caches.open(MS_ENG_CACHE).then(function(c){ c.put(e.request, cl); }).catch(function(){});
      }
      return res;
    }).catch(function(){ return caches.match(e.request, { ignoreSearch: true }); })
  );
});

/* نصوص القراءات الكاملة (fr-t/*): من الشبكة الأول، وبتتكاش بعد أول تحميل عشان تشتغل أوفلاين. */
var MS_TEXT_CACHE = 'ms-text-v1';
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var u;
  try{ u = new URL(e.request.url); }catch(err){ return; }
  if(u.origin !== self.location.origin) return;
  if(!/\/(m\d\d[ab]|lw\d|pw\d)\.v1\.js$/.test(u.pathname)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var cl = res.clone();
        caches.open(MS_TEXT_CACHE).then(function(c){ c.put(e.request, cl); }).catch(function(){});
      }
      return res;
    }).catch(function(){ return caches.match(e.request, { ignoreSearch: true }); })
  );
});

/* اللوجو والخلفية والأيقونات: من الكاش الأول عشان يظهروا أوفلاين زي الأول. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var uu;
  try{ uu = new URL(e.request.url); }catch(err){ return; }
  if(uu.origin !== self.location.origin) return;
  var name = uu.pathname.replace(/^\/+/, '');
  if(MS_IMGS.indexOf(name) < 0) return;
  e.respondWith(caches.open(MS_IMG_CACHE).then(function(c){
    return c.match(e.request).then(function(hit){
      if(hit) return hit;
      return fetch(e.request).then(function(res){
        if(res && res.ok){ var copy = res.clone(); c.put(e.request, copy).catch(function(){}); }
        return res;
      });
    });
  }).catch(function(){ return fetch(e.request); }));
});

/* الصفحات: من الشبكة الأول (عشان أي تعديل يوصل على طول)، والكاش بس لما النت يقع. */
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var isNav = (e.request.mode === 'navigate');
  if(!isNav){
    var acc = '';
    try{ acc = e.request.headers.get('accept') || ''; }catch(err){ acc = ''; }
    if(acc.indexOf('text/html') < 0) return;
  }
  var uu;
  try{ uu = new URL(e.request.url); }catch(err){ return; }
  if(uu.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(function(res){
      if(res && res.ok && res.type === 'basic'){
        var cl = res.clone();
        caches.open(MS_PAGES).then(function(c){ c.put(e.request, cl); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(e.request, { ignoreSearch:true }).then(function(hit){
        if(hit) return hit;
        return caches.match('index.html', { ignoreSearch:true });
      }).then(function(r){
        if(r) return r;
        return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>مفيش نت</title><body style="font-family:Tahoma,Arial;padding:30px;text-align:center"><h1>مفيش نت دلوقتي</h1><p>افتح الصفحة تاني لما النت يرجع.</p></body></html>',
          { status:503, headers:{ 'Content-Type':'text/html; charset=utf-8' } });
      });
    })
  );
});
