/* lock.v1.js — قفل الموقع المؤقت
   من ٢٦ ديسمبر ٢٠٢٦ لحد ٩ يناير ٢٠٢٧ الساعة ١٢ بالليل بتوقيت مصر.
   بعد الميعاد الموقع بيفتح لوحده، مفيش أي حاجة يدوية.
   الاستثناء الوحيد: حساب صاحب الموقع نفسه (الموبايل أو الإيميل المسجل، مقارنة ببصمة SHA-256).
   أي حد تاني — حتى لو معاه كود الخادم أو الجوكر — بيفضل شايف شاشة القفل.
   القفل مابيتشالش من الصفحة غير لما يتأكد إن اللي داخل هو صاحب الحساب.
   الإعدادات بقت قابلة للتحكم من صفحة الأدمن (مفتاح قفل/صيانة): القفل/الفتح + تاريخ الفتح + نص الشاشة،
   بتتخزن في app_settings.maintenance وبتتقرا من هنا. الكتابة باسورد الأدمن بس.
   الملف مش بيعمل أي كتابة على السيرفر: قراءة إعدادات + نداء تسجيل الدخول العادي بس. */
(function(){
  try{ window.__sslockBoot = 1; }catch(e){}

  'use strict';

  var START = Date.parse('2026-12-26T00:00:00+02:00');   /* بداية القفل */
  var UNTIL = Date.parse('2027-01-09T00:00:00+02:00');   /* ٩ يناير ٢٠٢٧ — ١٢ بالليل بتوقيت مصر */
  /* النص من ملف مشترك واحد (locktext.v1.js) — أي موقع تاني بياخد نفس الملف */
  var TXT = (window.SS_LOCK_TEXT && typeof window.SS_LOCK_TEXT === 'object') ? window.SS_LOCK_TEXT : {};
  var FULL = (typeof TXT.full === 'string' && TXT.full.trim()) ? TXT.full : '';
  var MSG = TXT.msg || 'أخدت أجازة قصيرة عشان أرتّب الموقع';
  var NOTE = TXT.note || 'مفيش حاجة محتاج تعملها — ارجع في الميعاد.';

  /* بصمات حساب صاحب الموقع (SHA-256) — الملف عام، فمفيش موبايل ولا إيميل ولا اسم مكتوب صريح.
     الموبايل بعد التطبيع (آخر ١٠ أرقام)، والإيميل lowercase. */
  var OWNER_PHONE_SHA = 'bf96b68859571929032a7c004e10c72a87848c1995f4f73d848df2d947bd3069';
  /* استثناء واحد بطلب صاحب الموقع: خادم مسموح له يدخل وقت القفل.
     بنخزن بصمة الرقم بس — الرقم نفسه مش موجود في الملف. */
  var ALLOW_PHONE_SHA = ['29d1d1727e271dd8eadac778ef132a558a97c92438a1f50cd5095f44aadd6c99'];
  var OWNER_EMAIL_SHA = '7ef3276262864fbbba4fa3e5eee3458743e23530788f05f7bc9bf0d684f4f2ca';

  var K_SERVANT = 'ss.servant.v1';
  var K_CACHE   = 'sslock.who.v1';
  var K_CSS     = 'sslock-css';
  var ID        = 'sslock';

  /* ---------- إعدادات القفل: ممكن تتغير من صفحة الأدمن (مفتاح قفل/صيانة) ----------
     التخزين في app_settings بمفتاح maintenance عن طريق ss_setting (كتابة بباسورد الأدمن بس).
     القيم اللي تحت هي الافتراضي لو الإعداد مش موجود أو الشبكة وقعت. */
  var CFG_KEY = 'maintenance';
  var K_CFG   = 'sslock.cfg.v1';
  var CFG = { on: true, until: UNTIL, msg: MSG, at: 0 };

  function cfgFromServer(){
    var S = window.__ss;
    if(!S || typeof S.rpc !== 'function') return null;
    try{
      return S.rpc('ss_setting', { p_key: CFG_KEY }).then(function(v){
        cfgOk = true;
        var o = null;
        try{ o = (typeof v === 'string') ? JSON.parse(v) : v; }catch(e){ o = null; }
        if(!o || typeof o !== 'object') return CFG;
        /* إعداد فاضي (لسه متحطش من الأدمن) ميعملش أوفررايد على القيم المحفوظة */
        if(typeof o.on !== 'boolean' && !o.until && !o.msg) return CFG;
        var until = Date.parse(o.until || '');
        var next = {
          on: (o.on === false) ? false : true,
          until: isNaN(until) ? UNTIL : until,
          msg: (typeof o.msg === 'string' && o.msg.trim()) ? o.msg : MSG,
          at: Date.now()
        };
        CFG = next;
        try{ localStorage.setItem(K_CFG, JSON.stringify(next)); }catch(e){}
        return next;
      });
    }catch(e){ return null; }
  }
  function cfgFromCache(){
    try{
      var c = JSON.parse(ls(K_CFG) || 'null');
      if(c && typeof c === 'object'){
        var u = Date.parse(c.until || '');
        CFG = { on: (c.on === false) ? false : true, until: isNaN(u) ? UNTIL : u, msg: (c.msg || MSG), at: c.at || 0 };
      }
    }catch(e){}
  }
  cfgFromCache();

  var timer = null, enriching = {}, done = false, busy = false, cfgTries = 0, cfgOk = false, cfgBusy = false, cfgNext = 0, cfgDelay = 2000;

  function digits(x){ return String(x == null ? '' : x).replace(/[^0-9]/g, ''); }
  function phoneKey(x){
    var d = digits(x);
    if(d.length > 10) d = d.slice(-10);
    return d;
  }
  function normName(x){
    return String(x == null ? '' : x).replace(/[\u0640\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim();
  }
function sha256Hex(s){
  var K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  function rr(x,n){ return (x>>>n)|(x<<(32-n)); }
  var b=[],i,c,l;
  for(i=0;i<s.length;i++){
    c=s.charCodeAt(i);
    if(c<128){ b.push(c); }
    else if(c<2048){ b.push(192|(c>>6),128|(c&63)); }
    else { b.push(224|(c>>12),128|((c>>6)&63),128|(c&63)); }
  }
  l=b.length*8;
  b.push(0x80);
  while(b.length%64!==56){ b.push(0); }
  var hi=Math.floor(l/4294967296), lo=l>>>0;
  b.push((hi>>>24)&255,(hi>>>16)&255,(hi>>>8)&255,hi&255,(lo>>>24)&255,(lo>>>16)&255,(lo>>>8)&255,lo&255);
  var w=new Array(64),j,t,a,bb,cc,d,e,f,g,h,s0,s1,S0,S1,ch,maj,t1,t2;
  for(j=0;j<b.length;j+=64){
    for(t=0;t<16;t++){ w[t]=(b[j+t*4]<<24)|(b[j+t*4+1]<<16)|(b[j+t*4+2]<<8)|b[j+t*4+3]; }
    for(t=16;t<64;t++){
      s0=rr(w[t-15],7)^rr(w[t-15],18)^(w[t-15]>>>3);
      s1=rr(w[t-2],17)^rr(w[t-2],19)^(w[t-2]>>>10);
      w[t]=(w[t-16]+s0+w[t-7]+s1)|0;
    }
    a=H[0];bb=H[1];cc=H[2];d=H[3];e=H[4];f=H[5];g=H[6];h=H[7];
    for(t=0;t<64;t++){
      S1=rr(e,6)^rr(e,11)^rr(e,25);
      ch=(e&f)^(~e&g);
      t1=(h+S1+ch+K[t]+w[t])|0;
      S0=rr(a,2)^rr(a,13)^rr(a,22);
      maj=(a&bb)^(a&cc)^(bb&cc);
      t2=(S0+maj)|0;
      h=g;g=f;f=e;e=(d+t1)|0;d=cc;cc=bb;bb=a;a=(t1+t2)|0;
    }
    H[0]=(H[0]+a)|0;H[1]=(H[1]+bb)|0;H[2]=(H[2]+cc)|0;H[3]=(H[3]+d)|0;
    H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
  }
  var out='';
  for(i=0;i<8;i++){ out+=('00000000'+(H[i]>>>0).toString(16)).slice(-8); }
  return out;
}

  function ls(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }

  function readServant(){
    try{ var v = JSON.parse(ls(K_SERVANT) || 'null'); return (v && typeof v === 'object') ? v : null; }
    catch(e){ return null; }
  }
  function cacheGet(){
    try{ var v = JSON.parse(ls(K_CACHE) || 'null'); return (v && typeof v === 'object') ? v : null; }
    catch(e){ return null; }
  }
  function cacheSet(o){ try{ localStorage.setItem(K_CACHE, JSON.stringify(o)); }catch(e){} }

  function inWindow(t){
    t = (typeof t === 'number') ? t : Date.now();
    if(!CFG.on) return false;              /* المفتاح مقفول = الموقع مفتوح للكل */
    return t < CFG.until;                  /* من غير تاريخ بداية: القفل شغال لحد الميعاد */
  }

  function isOwnerRec(r){
    if(!r) return false;
    if(r.phone && sha256Hex(phoneKey(r.phone)) === OWNER_PHONE_SHA) return true;
    if(r.phone){ var _h = sha256Hex(phoneKey(r.phone)); if(ALLOW_PHONE_SHA.indexOf(_h) >= 0) return true; }
    if(r.email && sha256Hex(String(r.email).trim().toLowerCase()) === OWNER_EMAIL_SHA) return true;
    return false;
  }

  function enrich(code){
    if(!code) return;
    if(enriching[code]) return;
    var S = window.__ss;
    if(!S || typeof S.rpc !== 'function') return;   /* لسه الملف الأساسي ماحمّلش — نحاول تاني بعدين */
    enriching[code] = 1;
    try{
      S.rpc('servant_profile', { p_code: code }).then(function(p){
        enriching[code] = 0;
        if(!p || typeof p !== 'object') return;
        var r = { code: code, phone: p.phone || '', email: p.email || '', name: p.name || '' };
        cacheSet({ code: code, owner: isOwnerRec(r) ? 1 : 0, phone: r.phone, email: r.email, name: r.name });
        apply();
      }).catch(function(){ enriching[code] = 0; });
    }catch(e){ enriching[code] = 0; }
  }

  function isOwner(s){
    if(!s) return false;
    var code = String(s.code || '');
    var c = cacheGet();
    if(c && c.code === code && c.owner === 1) return true;

    var r = {
      code: code,
      phone: s.phone || s.tel || (c && c.code === code ? c.phone : '') || '',
      email: s.email || s.gmail || (c && c.code === code ? c.email : '') || '',
      name:  s.name  || (c && c.code === code ? c.name : '') || ''
    };
    if(isOwnerRec(r)){
      cacheSet({ code: code, owner: 1, phone: r.phone, email: r.email, name: r.name });
      return true;
    }
    if(!r.phone && !r.email){ enrich(code); return false; }
    cacheSet({ code: code, owner: 0, phone: r.phone, email: r.email, name: r.name });
    return false;
  }

  /* ---------- fx210: الحكم على الجلسة من غير وميض ----------
     قبل كده: لو سجل الخادم مش فيه موبايل/إيميل، كنا بنحسبه «مش صاحب الحساب» على طول
     فنرسم شاشة «الموقع مقفول»، وبعد ما البروفايل يرجع من السيرفر نشيلها — وميض قفل
     لثانية أو اتنين لأي خادم بيفتح الموقع. دلوقتي: yes / no / unknown،
     و«unknown» بتعرض سبينر محايد بدل رسالة الإقفال. */
  var pendGiveUp = false, pendT = 0;
  function ownerVerdict(s){
    if(!s) return 'no';                              /* مفيش جلسة خالص = مقفول */
    var code = String(s.code || '');
    var c = cacheGet();
    if(c && c.code === code){
      if(c.owner === 1) return 'yes';
      if(c.owner === 0) return 'no';
    }
    var r = {
      code: code,
      phone: s.phone || s.tel || (c && c.code === code ? c.phone : '') || '',
      email: s.email || s.gmail || (c && c.code === code ? c.email : '') || '',
      name:  s.name  || (c && c.code === code ? c.name : '') || ''
    };
    if(isOwnerRec(r)){ cacheSet({ code: code, owner: 1, phone: r.phone, email: r.email, name: r.name }); return 'yes'; }
    if(!r.phone && !r.email) return 'unknown';       /* محتاجين بروفايله من السيرفر */
    cacheSet({ code: code, owner: 0, phone: r.phone, email: r.email, name: r.name });
    return 'no';
  }
  function mountPending(){
    try{
      if(document.getElementById(ID)) return;        /* القفل نفسه ظاهر خلاص */
      document.documentElement.classList.add('sslock-on');
      if(document.getElementById('sslock-wait')) return;
      injectCss();
      var d = document.createElement('div');
      d.id = 'sslock-wait';
      d.setAttribute('dir', 'rtl');
      d.setAttribute('role', 'status');
      d.setAttribute('aria-live', 'polite');
      d.innerHTML = '<div class="lk-card" style="text-align:center"><div class="lk-spin" aria-hidden="true"></div>' +
        '<p class="lk-note" style="margin-top:12px">لحظة… بيتأكد من حسابك</p></div>';
      document.body.appendChild(d);
    }catch(e){}
  }
  function unmountPending(){
    try{ var d = document.getElementById('sslock-wait'); if(d && d.parentNode) d.parentNode.removeChild(d); }catch(e){}
  }
  /* ---------- الشكل ---------- */
  function injectCss(){
    if(document.getElementById(K_CSS)) return;
    var st = document.createElement('style');
    st.id = K_CSS;
    st.textContent =
      'html.sslock-on body > *:not(#' + ID + '):not(#sslock-static){display:none !important}' +
      '#' + ID + '{position:fixed;inset:0;z-index:2147483000;background:#f7f3ea;display:flex;align-items:center;justify-content:center;' +
        'padding:22px 16px;box-sizing:border-box;font-family:Cairo,"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol",system-ui,-apple-system,Tahoma,sans-serif;color:#242424;overflow:auto}' +
      '#' + ID + ' *{box-sizing:border-box}' +
      '#sslock-wait{position:fixed;inset:0;z-index:2147483000;background:#f7f3ea;display:flex;align-items:center;justify-content:center;padding:22px 16px;box-sizing:border-box}' +
      '#sslock-wait .lk-card{width:100%;max-width:430px;background:#fff;border:1px solid #e8e1d2;border-radius:22px;padding:26px 20px}' +
      '#sslock-wait .lk-spin{width:34px;height:34px;border:3px solid #e2dccd;border-top-color:#2f6b46;border-radius:50%;animation:sslockspin .8s linear infinite;margin:0 auto}' +
      '@keyframes sslockspin{to{transform:rotate(360deg)}}' +
      '#' + ID + ' .lk-card{width:100%;max-width:430px;background:#fff;border:1px solid #e8e1d2;border-radius:22px;' +
        'padding:32px 22px 20px;text-align:center;box-shadow:0 14px 40px rgba(31,79,139,.10),0 2px 6px rgba(0,0,0,.04);' +
        'animation:lk-in .45s ease both}' +
      '#' + ID + ' .lk-logo{display:block;width:64px;height:64px;margin:0 auto 10px;border-radius:16px}' +
      '#' + ID + ' .lk-em{display:inline-block;margin:0 3px;font-style:normal}' +
      '#' + ID + ' .lk-cd{margin:0 0 6px;font-size:13px;line-height:1.9;color:#5a5346;font-weight:700}' +
      '#' + ID + ' .lk-h1{margin:0 0 10px;font-size:19px;line-height:1.6;font-weight:800;color:#1f4f8b}' +
      '#' + ID + ' .lk-msg{margin:0;font-size:17px;line-height:2.05;font-weight:600;color:#1f2a24;overflow-wrap:break-word}' +
      '#' + ID + ' .lk-sep{height:1px;margin:20px 0 14px;background:repeating-linear-gradient(to left,#e6dfd0 0 6px,transparent 6px 12px)}' +
      '#' + ID + ' .lk-date{margin:0 0 6px;font-size:13.5px;line-height:1.95;color:#5a5346;font-weight:600}' +
      '#' + ID + ' .lk-note{margin:0;font-size:13px;line-height:1.9;color:#6f6858}' +
      '#' + ID + ' .lk-in{margin:18px auto 0;display:block;min-height:44px;padding:11px 26px;font:inherit;font-size:14.5px;font-weight:700;' +
        'color:#123a6b;background:#fff;border:2px solid #1c437a;border-radius:12px;cursor:pointer}' +
      '#' + ID + ' .lk-in:hover{background:#f2f6fc}' +
      '#' + ID + ' .lk-login{margin-top:14px;display:none}' +
      '#' + ID + ' .lk-login.on{display:block}' +
      '#' + ID + ' .lk-row{display:flex;gap:8px;justify-content:center}' +
      '#' + ID + ' .lk-lbl{display:block;font-size:13px;font-weight:700;color:#4a4237;margin:0 0 6px;text-align:start}' +
      '#' + ID + ' .lk-code{flex:1;min-width:0;max-width:210px;min-height:44px;padding:11px 12px;border:1.5px solid #cfc7b6;border-radius:12px;' +
        'font:inherit;font-size:16px;text-align:center;letter-spacing:3px;background:#fdfcf8;color:#1f2a24}' +
      '#' + ID + ' .lk-code:focus{outline:2px solid #1f4f8b;outline-offset:1px}' +
      '#' + ID + ' .lk-show{margin-top:8px;background:none;border:0;padding:8px 6px;min-height:40px;font:inherit;font-size:12.5px;color:#1f4f8b;text-decoration:underline;cursor:pointer}' +
      '#' + ID + ' .lk-sub{display:block;font-size:11.5px;color:#8a8272;font-weight:500;margin-top:4px;line-height:1.8}' +
      '#' + ID + ' .lk-cancel{margin-top:8px;display:block;width:100%;min-height:44px;padding:10px 14px;border:0;border-radius:12px;background:#f2efe6;color:#4a4237;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}' +
      '#' + ID + ' .lk-go{padding:11px 20px;min-height:44px;border:0;border-radius:12px;background:#2f6b46;color:#fff;font:inherit;font-size:14.5px;' +
        'font-weight:600;cursor:pointer}' +
      '#' + ID + ' .lk-go[disabled]{opacity:.6;cursor:default}' +
      '#' + ID + ' .lk-err{min-height:18px;margin-top:9px;font-size:12.5px;line-height:1.7;color:#a8321f}' +
      '@keyframes lk-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
      '#' + ID + ' .lk-build{font-size:10.5px;color:#a49b88;margin:2px 0 0;letter-spacing:.2px;direction:ltr;unicode-bidi:isolate}' +
      '@media (prefers-reduced-motion: reduce){#' + ID + ' .lk-card{animation:none}}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* سطر «هيفتح تاني» بيتولد من الإعداد الحالي (توقيت القاهرة + أرقام غربية) */
  function untilText(){
    /* الميعاد بالكلام: «منتصف الليل بتوقيت مصر، يوم السبت ٩ يناير ٢٠٢٧» — أرقام عربية موحّدة.
       لو الميعاد مش منتصف الليل بالظبط بنكتب الساعة كمان. */
    try{
      var d = new Date(CFG.until);
      var dateTxt = new Intl.DateTimeFormat('ar-EG', { timeZone:'Africa/Cairo', weekday:'long', day:'numeric', month:'long', year:'numeric' })
        .format(d)
        .replace(/([\u0660-\u0669\u06F0-\u06F9])([^\s\u0660-\u0669\u06F0-\u06F9:،,.])/g, '$1 $2')
        .replace(/،/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      var hm = '';
      try{ hm = new Intl.DateTimeFormat('en-GB', { timeZone:'Africa/Cairo', hour:'2-digit', minute:'2-digit', hour12:false }).format(d); }catch(_e){}
      if(!hm || hm === '00:00' || hm === '24:00') return '١٢:٠٠ ص بتوقيت مصر<br>أول يوم ' + dateTxt;
      var t = new Intl.DateTimeFormat('ar-EG', { timeZone:'Africa/Cairo', hour:'numeric', minute:'2-digit' })
        .format(d)
        .replace(/([\u0660-\u0669\u06F0-\u06F9])(ص|م)(?![\u0621-\u064A])/g, '$1 $2');
      return dateTxt + '<br>الساعة ' + t + ' بتوقيت مصر';
    }catch(e){
      try{ return new Date(CFG.until).toLocaleString('ar-EG'); }catch(_e){ return ''; }
    }
  }
  function withEmoji(t){ return String(t == null ? '' : t).replace(/([\uD800-\uDBFF][\uDC00-\uDFFF])/g, '<span class="lk-em" aria-hidden="true">$1</span>'); }
  function ard(n){ return String(n).replace(/[0-9]/g, function(x){ return '٠١٢٣٤٥٦٧٨٩'[+x]; }); }
  function cdText(){
    try{
      var ms = new Date(CFG.until).getTime() - Date.now();
      if(!(ms > 0)) return '';
      var d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000);
      if(d > 0) return 'فاضل ' + ard(d) + (d === 1 ? ' يوم' : ' أيام') + (h ? ' و' + ard(h) + ' ساعة' : '');
      var m = Math.floor((ms % 3600000) / 60000);
      return 'فاضل ' + ard(h) + (h === 1 ? ' ساعة' : ' ساعات') + (m ? ' و' + ard(m) + ' دقيقة' : '');
    }catch(e){ return ''; }
  }
  function cdTick(){
    try{ var el = document.getElementById('lk-cd'); if(el) el.textContent = cdText(); }catch(e){}
  }
  function mount(){
    if(document.getElementById(ID)) return;
    /* صفحة 404 عندها كارت موحّد (مش موجود + مقفول + رجوع) — مش بنستبدله بكارت القفل
       العادي، عشان الرسالتين يفضلوا مع بعض. */
    var uni = document.querySelector('#sslock-static[data-unified="1"]');
    if(uni){
      try{ document.documentElement.classList.add('sslock-on'); lockTitle(); }catch(e){}
      /* fx249: الكارت الموحّد (404) لازم ياخد نفس اللي الكارت العادي بياخده: الميعاد الحقيقي + العدّاد + سطر النسخة */
      try{
        var ude = uni.querySelector('.lk-date');
        var utx = untilText();
        if(ude && utx){ ude.innerHTML = 'موعد الفتح:&nbsp;<b>' + utx + '</b>'; }
        var ucd = uni.querySelector('#lk-cd');
        if(ucd){ ucd.textContent = cdText(); setInterval(function(){ try{ ucd.textContent = cdText(); }catch(e){} }, 60000); }
        var ubd = uni.querySelector('#lk-build');
        if(ubd){ var bm = document.querySelector('meta[name="build"]'); ubd.innerHTML = bm ? ('نسخة <bdi dir="ltr">' + (bm.getAttribute('content') || '') + '</bdi>') : ''; }
      }catch(e){}
      return;
    }
    injectCss();
    var d = document.createElement('div');
    d.id = ID;
    d.setAttribute('dir', 'rtl');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '\u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0642\u0641\u0648\u0644');
    d.innerHTML =
      '<main class="lk-card">' +
        '<img class="lk-logo" src="logo-128.webp" alt="شعار مدارس الأحد — كنيسة العذراء مريم برك الخيام" width="64" height="64">' +
        '<h1 class="lk-h1">الموقع مقفول</h1>' +
        '<p class="lk-msg">' + withEmoji(FULL || CFG.msg || MSG) + '</p>' +
        '<div class="lk-sep" aria-hidden="true"></div>' +
        /* fx249: «هيفتح تاني» كانت مكررة (النص فوق بيقولها) والفاصلة كانت بتقع في آخر السطر */
        '<p class="lk-date">موعد الفتح:&nbsp;<b>' + (untilText() || '١٢:٠٠ ص بتوقيت مصر<br>أول يوم السبت ٩ يناير ٢٠٢٧') + '</b></p>' +
        '<p class="lk-cd" id="lk-cd"></p>' +
        '<p class="lk-build" id="lk-build" dir="ltr"></p>' +
        (FULL ? '' : ('<p class="lk-note">' + NOTE + '</p>')) +
        '<div class="lk-login" id="lk-login">' +
          '<div class="lk-row">' +
            '<label class="lk-lbl" for="lk-code">كود الدخول (٦ حروف أو أرقام)</label>' +
            '<input class="lk-code" id="lk-code" type="password" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="6" placeholder="••••••" aria-label="كود الدخول">' +
            '<button type="button" class="lk-go" id="lk-go">\u062f\u062e\u0648\u0644</button>' +
          '</div>' +
          '<button type="button" class="lk-show" id="lk-show" aria-pressed="false">إظهار الكود</button>' +
          '<button type="button" class="lk-cancel" id="lk-cancel">إلغاء</button>' +
          '<div class="lk-err" id="lk-err" role="status" aria-live="polite"></div>' +
        '</div>' +
        '<button type="button" class="lk-in" id="lk-in">\u062f\u062e\u0648\u0644 \u0627\u0644\u062e\u062f\u0627\u0645</button>' +
      '</main>';
    document.body.appendChild(d);
    try{ var _bd = document.getElementById('lk-build'); var _bm = document.querySelector('meta[name="build"]'); if(_bd && _bm) _bd.innerHTML = 'نسخة <bdi dir="ltr">' + (_bm.getAttribute('content') || '') + '</bdi>'; }catch(e){}
    cdTick();
    try{ setInterval(cdTick, 60000); }catch(e){}
    document.documentElement.classList.add('sslock-on');
    /* عنوان التاب يقول إن الموقع مقفول (واترجّع عند الفتح) */
    try{ lockTitle(); }catch(e){}

    var open = document.getElementById('lk-in');
    var box = document.getElementById('lk-login');
    var code = document.getElementById('lk-code');
    var go = document.getElementById('lk-go');
    var err = document.getElementById('lk-err');

    if(open) open.onclick = function(){
      if(!box) return;
      box.classList.add('on');
      open.style.display = 'none';
      try{ code.focus(); }catch(e){}
    };
    function fail(m){ if(err) err.textContent = m || ''; }
    function submit(){
      if(busy) return;
      var v = String((code && code.value) || '').replace(/\s+/g, '').toUpperCase();
      if(v.length !== 6){ fail('\u0627\u0644\u0643\u0648\u062f ٦ \u062d\u0631\u0648\u0641 \u0623\u0648 \u0623\u0631\u0642\u0627\u0645'); return; }
      var S = window.__ss;
      if(!S || typeof S.rpc !== 'function'){ fail('\u0627\u0633\u062a\u0646\u0649 \u062b\u0627\u0646\u064a\u0629 \u0648\u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a'); return; }
      busy = true; fail('');
      if(go){ go.disabled = true; go.textContent = '\u0628\u064a\u062f\u062e\u0644\u2026'; }
      S.rpc('servant_login', { p_code: v }).then(function(res){
        busy = false;
        if(go){ go.disabled = false; go.textContent = '\u062f\u062e\u0648\u0644'; }
        var sv = res && res.ok ? res.servant : null;
        if(!sv){ fail((res && res.locked) ? '\u0645\u062d\u0627\u0648\u0644\u0627\u062a \u0643\u062a\u064a\u0631 \u2014 \u0627\u0633\u062a\u0646\u0649 \u0661\u0660 \u062f\u0642\u0627\u064a\u0642 \u0648\u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a' : ((res && res.blocked) ? '\u0627\u0644\u062d\u0633\u0627\u0628 \u0645\u0648\u0642\u0648\u0641' : '\u0627\u0644\u0643\u0648\u062f \u063a\u0644\u0637')); return; }
        if(!isOwner(sv)){ fail('\u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0642\u0641\u0648\u0644 \u0644\u062d\u062f \u0669 \u064a\u0646\u0627\u064a\u0631 \u0662\u0660\u0662\u0667'); return; }
        try{ localStorage.setItem(K_SERVANT, JSON.stringify(sv)); }catch(e){}
        cacheSet({ code: String(sv.code || ''), owner: 1, phone: sv.phone || '', email: sv.email || '', name: sv.name || '' });
        unmount();
        try{ location.reload(); }catch(e){}
      }).catch(function(){
        busy = false;
        if(go){ go.disabled = false; go.textContent = '\u062f\u062e\u0648\u0644'; }
        fail('\u0645\u0627\u062d\u0635\u0644\u0634 \u2014 \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a');
      });
    }
    var show = document.getElementById('lk-show');
    if(show) show.onclick = function(){
      var on = code.getAttribute('type') === 'text';
      code.setAttribute('type', on ? 'password' : 'text');
      show.textContent = on ? 'إظهار الكود' : 'إخفاء الكود';
      show.setAttribute('aria-pressed', on ? 'false' : 'true');
      try{ code.focus(); }catch(e){}
    };
    if(go) go.onclick = submit;
    /* إلغاء: يقفل خانة الكود ويرجّع زرار «دخول» — القفل نفسه بيفضل (مش بنكشف الموقع) */
    var cancel = document.getElementById('lk-cancel');
    function closeLogin(){
      if(!box) return;
      box.classList.remove('on');
      if(open) open.style.display = '';
      if(code) code.value = '';
      fail('');
      try{ if(open) open.focus(); }catch(e){}
    }
    if(cancel) cancel.onclick = closeLogin;
    if(code) code.onkeydown = function(e){
      if(!e) return;
      if(e.key === 'Enter'){ e.preventDefault(); submit(); return; }
      if(e.key === 'Escape' || e.key === 'Esc'){ e.preventDefault(); e.stopPropagation(); closeLogin(); }
    };
    /* Escape من أي مكان في الشاشة بيقفل خانة الكود لو مفتوحة */
    d.addEventListener('keydown', function(e){
      if(e && (e.key === 'Escape' || e.key === 'Esc') && box && box.classList.contains('on')){ e.preventDefault(); closeLogin(); }
    });
    clearPending();
  }

  function lockTitle(){
    try{
      if(!window.__sslockTitle){ window.__sslockTitle = window.__sslockBaseTitle || document.title || ''; }
      if(document.title !== 'الموقع مقفول — مدارس الأحد · كنيسة العذراء مريم برك الخيام') document.title = 'الموقع مقفول — مدارس الأحد · كنيسة العذراء مريم برك الخيام';
    }catch(e){}
  }
  /* الصفحة بتتخفي من HTML نفسه قبل ما الملف ده يتحمّل. بنشيل الإخفاء ده بس
     لما نبقى متأكدين: إما مفيش قفل، أو الشاشة اترسمت. لو الملف ماوصلش، الصفحة تفضل مخفية. */
  function clearPending(){ try{ document.documentElement.classList.remove('sslock-pending'); }catch(e){} }

  function unmount(){
    try{ unmountPending(); }catch(e){}
    /* الوجهة العميقة: اللي دخل على #/guide قبل الفتح يرجع لنفس المكان بعده */
    try{
      var want = sessionStorage.getItem('ss.lock.want');
      if(want){
        sessionStorage.removeItem('ss.lock.want');
        var h = location.hash;
        if(!h || h === '#' || h === '#/') location.hash = want;
      }
    }catch(e){}
    try{ var _bt = window.__sslockBaseTitle || window.__sslockTitle; if(_bt){ document.title = _bt; } window.__sslockTitle = null; }catch(e){}
    var d = document.getElementById(ID);
    if(d && d.parentNode) d.parentNode.removeChild(d);
    try{ document.documentElement.classList.remove('sslock-on'); }catch(e){}
    clearPending();
  }

  function stop(){ if(timer){ clearInterval(timer); timer = null; } }

  /* ---------- القرار ---------- */
  function apply(){
    try{
      /* إعداد القفل لازم يوصل من السيرفر حتى على نت بطيء: مش بنعدّ محاولة إلا لما
         ملف التطبيق يكون جاهز فعلًا (window.__ss). قبل كده كنا بنستهلك الـ٣ محاولات
         في أول ٢.٤ ثانية والتطبيق لسه مالنزّلش، فالقراءة عمرها ما كانت بتحصل. */
      /* محاولة واحدة شغالة بس في نفس الوقت، وبينها تباعد متزايد (٢ث ← ٥ث ← ١٠ث).
         قبل كده كان كل تِك ٨٠٠ ملّي بيفتح نداء جديد من غير ما يستنى اللي شغال،
         فالمتصفح بيحجز كل اتصالات السيرفر (٦) والصفحة بتتخنق على نت ضعيف. */
      if(!cfgOk && !cfgBusy && Date.now() >= cfgNext && cfgTries < 40){
        var S = window.__ss;
        if(S && typeof S.rpc === 'function'){
          cfgTries++; cfgBusy = true;
          var pr = cfgFromServer();
          var _done = function(ok){
            cfgBusy = false;
            if(ok && cfgOk) return;
            cfgDelay = cfgDelay < 5000 ? 5000 : 10000;
            cfgNext = Date.now() + cfgDelay;
            if(ok){ try{ apply(); }catch(e){} }
          };
          if(pr && pr.then){ pr.then(function(){ _done(true); }).catch(function(){ _done(false); }); }
          else { cfgBusy = false; cfgNext = Date.now() + cfgDelay; }
        }
      }
      if(!inWindow()){
        unmount();
        /* لو الإعداد لسه موصلش من السيرفر، منوقفش المحاولة — يمكن القفل مفتوح على السيرفر */
        if(cfgOk) stop();
        return;
      }
      var s = readServant();
      var v = ownerVerdict(s);
      if(v === 'yes'){ pendGiveUp = false; if(pendT){ clearTimeout(pendT); pendT = 0; } unmountPending(); unmount(); return; }
      if(v === 'unknown' && !pendGiveUp){
        /* لسه بنتأكد من صاحب الحساب — سبينر محايد، مش رسالة إقفال */
        mountPending();
        try{ enrich(String(s.code || '')); }catch(e){}
        if(!pendT){
          pendT = setTimeout(function(){
            pendT = 0;
            if(!document.getElementById('sslock-wait')) return;
            pendGiveUp = true;                 /* السيرفر اتأخر — نرجّع القفل بدل ما نعلّق الزائر */
            try{ unmountPending(); apply(); }catch(e){}
          }, 6000);
        }
        return;
      }
      if(pendT){ clearTimeout(pendT); pendT = 0; }
      unmountPending();
      /* أي حالة تانية — مفيش جلسة، أو جلسة مش بتاعته، أو جلسة مش معروف صاحبها بعد مهلة — القفل بيفضل */
      if(document.body){
        mount();
        lockTitle();
        /* الشاشة ممكن تكون اترسمت قبل ما إعداد السيرفر يوصل — نحدّث النص */
        try{
          var de = document.querySelector('#' + ID + ' .lk-date');
          if(de){ var tx = untilText(); if(tx && de.getAttribute('data-ut') !== tx){ de.setAttribute('data-ut', tx); de.innerHTML = 'موعد الفتح:&nbsp;<b>' + tx + '</b>'; } }
          try{
            var sd = document.querySelector('#sslock-static .lk-date');
            if(sd){ var stx = untilText(); if(stx && sd.getAttribute('data-ut') !== stx){ sd.setAttribute('data-ut', stx); sd.innerHTML = 'موعد الفتح:&nbsp;<b>' + stx + '</b>'; } }
          }catch(e){}
          var me = document.querySelector('#' + ID + ' .lk-msg');
          /* fx226: نص كيرلس (FULL) هو اللي يظهر دايمًا — إعداد maintenance.msg مايمسحوش */
          if(me && !FULL && CFG.msg && me.textContent !== CFG.msg){ me.textContent = CFG.msg; }
        }catch(e){}
      }
    }catch(e){
      /* أي خطأ واحنا في فترة القفل: الصفحة تفضل مخفية — مش بنكشف الموقع بالغلط */
    }
  }

  function boot(){
    if(done) return;
    done = true;
    apply();
    timer = setInterval(apply, 800);
    window.addEventListener('storage', function(e){
      if(!e || e.key === K_SERVANT || e.key === K_CACHE) apply();
    });
    /* الزائر اللي بيلزق مسار في شريط العنوان والصفحة مقفولة: نحفظ وجهته قبل ما التطبيق يرجّعها #/ */
    window.addEventListener('hashchange', function(){
      try{
        if(!document.documentElement.classList.contains('sslock-on')) return;
        var h = location.hash;
        if(h && h !== '#' && h !== '#/') sessionStorage.setItem('ss.lock.want', h);
      }catch(e){}
    }, true);
    window.addEventListener('hashchange', apply);
    window.addEventListener('popstate', apply);
  }

  /* إخفاء الصفحة من أول لحظة (قبل أي رسم) — بس لو إحنا فعلًا في فترة القفل.
     لو الملف اتأخر أو حصل خطأ، الصفحة بترجع تظهر عادي. */
  try{
    if(inWindow() && !isOwner(readServant())){
      injectCss();
      document.documentElement.classList.add('sslock-on');
      /* الإخفاء مايتشالش غير لما شاشة القفل تترسم فعلًا. على نت بطيء الصفحة تفضل
         مستخبية لحد ما القفل يظهر — مش بنكشف الموقع في النص. */
      (function keepHidden(n){
        try{
          if(!inWindow() || isOwner(readServant())){
            document.documentElement.classList.remove('sslock-on');
            clearPending();
            return;
          }
          if(document.getElementById(ID)) return;            /* الشاشة اترسمت */
          if(document.body){ mount(); lockTitle(); if(document.getElementById(ID)) return; }
          if(n < 240) setTimeout(function(){ keepHidden(n + 1); }, 500);   /* لحد دقيقتين محاولات، والموقع مخفي */
        }catch(e){ /* لو حصل خطأ بنفضل مخفيين — القفل أهم من الشكل */ }
      })(0);
    }
  }catch(e){}

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* للتشخيص بس (مش بيأثر على أي حاجة) */
  try{ window.__sslock = { start: START, until: UNTIL, lockedAt: function(t){ return inWindow(t); }, msg: MSG }; }catch(e){}
})();
