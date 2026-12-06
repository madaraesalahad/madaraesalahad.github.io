/* كاش لمكتبة الإكسل بس، عشان التصدير والاستيراد يشتغلوا من غير نت بعد أول زيارة.
   الصفحات نفسها مش بتتكاش هنا — بتتحدّث من الشبكة عادي. */
var MS_VER = 'ms-xlsx-v1';
var MS_ASSETS = ['xlsx.full.min.js'];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(MS_VER).then(function(c){ return c.addAll(MS_ASSETS); })
      .then(function(){ return self.skipWaiting(); })
      .catch(function(){})
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== MS_VER; })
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
