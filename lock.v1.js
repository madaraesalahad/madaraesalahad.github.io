/* lock.v1.js — قفل الموقع المؤقت
   من ٢٦ ديسمبر ٢٠٢٦ لحد ٩ يناير ٢٠٢٧ الساعة ١٢ بالليل بتوقيت مصر.
   بعد الميعاد الموقع بيفتح لوحده، مفيش أي حاجة يدوية.
   الاستثناء الوحيد: حساب كيرلس عاطف نفسه (الموبايل أو الإيميل المسجل).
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
  var MSG = '\u{1F916}\u062a\u0639\u0628\u062a \u0645\u0646\u0643\u0645 \u0641 \u0648\u0627\u062e\u062f \u0627\u062c\u0627\u0632\u0647. \u0627\u0644\u0645\u0648\u0642\u0639 \u0647\u064a\u0641\u062a\u062d \u062a\u0627\u0646\u064a \u064a\u0648\u0645 \u0669 \u064a\u0646\u0627\u064a\u0631 \u0648\u062f\u0644\u0648\u0642\u062a\u064a \u0645\u0642\u0641\u0648\u0644 \u0645\u0633\u062a\u0631\u064a\u062d \u0644\u0644\u0625\u0635\u0644\u0627\u062d\u0627\u062a \u0648\u0627\u0644\u062a\u0637\u0648\u064a\u0631\u{1F90D}';

  /* حساب كيرلس عاطف */
  var OWNER_PHONE = '1206720833';                  /* 01206720833 بعد التطبيع */
  var OWNER_EMAIL = 'kerolloesatef7@gmail.com';
  var OWNER_NAME  = '\u0643\u064a\u0631\u0644\u0633 \u0639\u0627\u0637\u0641';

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
    if(r.phone && phoneKey(r.phone) === OWNER_PHONE) return true;
    if(r.email && String(r.email).trim().toLowerCase() === OWNER_EMAIL) return true;
    /* آخر حل: سجل من غير موبايل ومن غير إيميل، والاسم بالظبط اسمه */
    if(!r.phone && !r.email && normName(r.name) === OWNER_NAME) return true;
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
      '#' + ID + ' .lk-card{width:100%;max-width:430px;background:#fff;border:1px solid #e8e1d2;border-radius:22px;' +
        'padding:32px 22px 20px;text-align:center;box-shadow:0 14px 40px rgba(31,79,139,.10),0 2px 6px rgba(0,0,0,.04);' +
        'animation:lk-in .45s ease both}' +
      '#' + ID + ' .lk-h1{margin:0 0 10px;font-size:19px;line-height:1.6;font-weight:800;color:#1f4f8b}' +
      '#' + ID + ' .lk-msg{margin:0;font-size:17px;line-height:2.05;font-weight:600;color:#1f2a24;overflow-wrap:break-word}' +
      '#' + ID + ' .lk-sep{height:1px;margin:20px 0 14px;background:repeating-linear-gradient(to left,#e6dfd0 0 6px,transparent 6px 12px)}' +
      '#' + ID + ' .lk-date{margin:0;font-size:13.5px;line-height:1.95;color:#6f6858;font-weight:600}' +
      '#' + ID + ' .lk-in{margin:18px auto 0;display:block;min-height:44px;padding:11px 26px;font:inherit;font-size:14.5px;font-weight:700;' +
        'color:#1f4f8b;background:#fff;border:1.5px solid #1f4f8b;border-radius:12px;cursor:pointer}' +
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
      '@media (prefers-reduced-motion: reduce){#' + ID + ' .lk-card{animation:none}}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* سطر «هيفتح تاني» بيتولد من الإعداد الحالي (توقيت القاهرة + أرقام غربية) */
  function untilText(){
    try{
      var f = new Intl.DateTimeFormat('ar-EG', { timeZone:'Africa/Cairo', weekday:'long', day:'numeric', month:'long', year:'numeric', hour:'numeric', minute:'2-digit', hour12:true });
      /* بعض إصدارات المتصفح بترجّع «٩يناير» و«١٢:٠٠ص» ملزوقين — بنفصل بين الرقم والحرف
         وبين الوقت و«ص/م» عشان السطر يبان مظبوط في كل المتصفحات */
      return f.format(new Date(CFG.until))
        .replace(/([\u0660-\u0669\u06F0-\u06F9])([^\s\u0660-\u0669\u06F0-\u06F9:،,.])/g, '$1 $2')
        .replace(/([\u0660-\u0669\u06F0-\u06F9])(ص|م)(?![\u0621-\u064A])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim();
    }catch(e){
      try{ return new Date(CFG.until).toLocaleString('ar-EG'); }catch(_e){ return ''; }
    }
  }
  function mount(){
    if(document.getElementById(ID)) return;
    /* صفحة 404 عندها كارت موحّد (مش موجود + مقفول + رجوع) — مش بنستبدله بكارت القفل
       العادي، عشان الرسالتين يفضلوا مع بعض. */
    var uni = document.querySelector('#sslock-static[data-unified="1"]');
    if(uni){ try{ document.documentElement.classList.add('sslock-on'); lockTitle(); }catch(e){} return; }
    injectCss();
    var d = document.createElement('div');
    d.id = ID;
    d.setAttribute('dir', 'rtl');
    d.setAttribute('role', 'alertdialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '\u0627\u0644\u0645\u0648\u0642\u0639 \u0645\u0642\u0641\u0648\u0644');
    d.innerHTML =
      '<div class="lk-card">' +
        '<h1 class="lk-h1">الموقع مقفول</h1>' +
        '<p class="lk-msg">' + (CFG.msg || MSG) + '</p>' +
        '<div class="lk-sep" aria-hidden="true"></div>' +
        '<p class="lk-date">📅 هيفتح تاني <b>' + (untilText() || 'السبت ٩ يناير ٢٠٢٧ الساعة ١٢:٠٠ ص') + '</b> بتوقيت مصر</p>' +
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
        '<button type="button" class="lk-in" id="lk-in">\u062f\u062e\u0648\u0644</button>' +
      '</div>';
    document.body.appendChild(d);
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
        if(!sv){ fail((res && res.blocked) ? '\u0627\u0644\u062d\u0633\u0627\u0628 \u0645\u0648\u0642\u0648\u0641' : '\u0627\u0644\u0643\u0648\u062f \u063a\u0644\u0637'); return; }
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
      if(document.title !== 'الموقع مقفول — مدارس الأحد') document.title = 'الموقع مقفول — مدارس الأحد';
    }catch(e){}
  }
  /* الصفحة بتتخفي من HTML نفسه قبل ما الملف ده يتحمّل. بنشيل الإخفاء ده بس
     لما نبقى متأكدين: إما مفيش قفل، أو الشاشة اترسمت. لو الملف ماوصلش، الصفحة تفضل مخفية. */
  function clearPending(){ try{ document.documentElement.classList.remove('sslock-pending'); }catch(e){} }

  function unmount(){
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
      if(s && isOwner(s)){ unmount(); return; }
      /* أي حالة تانية — مفيش جلسة، أو جلسة مش بتاعته، أو جلسة مش معروف صاحبها — القفل بيفضل */
      if(document.body){
        mount();
        lockTitle();
        /* الشاشة ممكن تكون اترسمت قبل ما إعداد السيرفر يوصل — نحدّث النص */
        try{
          var de = document.querySelector('#' + ID + ' .lk-date');
          if(de){ var tx = untilText(); if(tx && de.getAttribute('data-ut') !== tx){ de.setAttribute('data-ut', tx); de.innerHTML = '📅 هيفتح تاني <b>' + tx + '</b> بتوقيت مصر'; } }
          try{
            var sd = document.querySelector('#sslock-static .lk-date');
            if(sd){ var stx = untilText(); if(stx && sd.getAttribute('data-ut') !== stx){ sd.setAttribute('data-ut', stx); sd.innerHTML = '📅 هيفتح تاني <b>' + stx + '</b> بتوقيت مصر'; } }
          }catch(e){}
          var me = document.querySelector('#' + ID + ' .lk-msg');
          if(me && CFG.msg && me.textContent !== CFG.msg){ me.textContent = CFG.msg; }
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
