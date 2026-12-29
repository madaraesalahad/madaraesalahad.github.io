/* fx216 (مؤقت لحد ما إصلاح app7 ينشر): تصريح الأدمن اللي بيتجدد بالجوكر لازم يتخزن
   في كل الأماكن اللي باقي الموقع بيقرا منها (ADMIN_TOKS + ADMIN_TOK)، وإلا نداء بيانات
   الفصول بيمشي بالتوكن المنتهي والنسخة تفشل بـ«تصريح الأدمن انتهى».
   الملف ده بيلف adminUnlockCall نفسه، فأي نداء ناجح بيحفظ التوكن الجديد في نفس اللحظة —
   سواء الكارت اللي جوه الأدمن أو كارت النسخة الكاملة/الناقصة. */
(function(){
  var tries = 0;
  function wrap(){
    var A = window.__SSA;
    if(!A || typeof A.adminUnlockCall !== 'function') return false;
    if(A.__fx216) return true;
    var orig = A.adminUnlockCall;
    A.adminUnlockCall = function(st, pass, ttl){
      return orig.call(A, st, pass, ttl).then(function(res){
        try{
          if(res && res.ok && res.token){
            var key = (st === 'prep' || st === 'sec' || st === 'uni') ? st : 'primary';
            A.ADMIN_TOKS = A.ADMIN_TOKS || {};
            A.ADMIN_TOKS[key] = res.token;
            A.ADMIN_TOK = res.token;
            A.ADMIN_TOK_AT = Date.now();
            if(typeof A.adminTokStart === 'function') A.adminTokStart();
            if(typeof A.admSave === 'function') A.admSave();
          }
        }catch(e){}
        return res;
      });
    };
    A.__fx216 = 1;
    return true;
  }
  if(wrap()) return;
  var t = setInterval(function(){
    tries++;
    if(wrap() || tries > 1200) clearInterval(t);
  }, 100);
})();
