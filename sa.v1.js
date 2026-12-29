/* صفحة «الإدارة» — ملف منفصل، بيتحمّل بس لما حد يفتح #/sa */
(function(){
var S = window.__ss || {};
var rpc = S.rpc, esc = S.esc, toast = S.toast, ar = S.ar, stageName = S.stageName, classInfo = S.classInfo,
    STAGES = S.STAGES, CFG = S.CFG, fmtDT = S.fmtDT, errMsg = S.errMsg, okTrue = S.okTrue, modal = S.modal,
    askConfirm = S.askConfirm, $$ = S.$$, setPageTitle = S.setPageTitle, render = S.render,
    authTok = S.authTok, setAuthTok = S.setAuthTok, rpcAuth = S.rpcAuth, googleUrl = S.googleUrl;
function saCall(fn, args){ return (rpcAuth ? rpcAuth(fn, args) : rpc(fn, args)); }
/* ===== صفحة «الإدارة» — مشرف عام. صفحة جديدة لوحدها، مفيش لينك ليها في أي صفحة. ===== */
var SA_KEY = 'ss.satok.v1';
var SA_TOK = null;
try{ SA_TOK = localStorage.getItem(SA_KEY) || null; }catch(e){ SA_TOK = null; }
function saTokSet(t){ SA_TOK = t || null; try{ if(t){ localStorage.setItem(SA_KEY, t); localStorage.setItem('ss.saflag.v1','1'); } else { localStorage.removeItem(SA_KEY); localStorage.removeItem('ss.saflag.v1'); } }catch(e){} }
function saDev(){
try{ var d = localStorage.getItem('ss.dev.v1'); if(!d){ d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('ss.dev.v1', d); } return d; }catch(e){ return 'd0'; }
}
function saStatCard(lbl, val, sub){
return '<div class="sa-stat"><b>' + esc(String(val == null ? '—' : val)) + '</b><span>' + esc(lbl) + '</span>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>';
}
function saLoginScreen(app){
app.innerHTML = '<div class="sa-wrap"><div class="card sa-login">' +
'<h1 class="sec" style="margin-top:0">الإدارة</h1>' +
'<div id="sa-body">جاري التحقق…</div></div></div>';
rpc('sa_ready', {}).then(function(ready){
var b = document.getElementById('sa-body'); if(!b) return;
saEmailGate(okTrue(ready));
}).catch(function(e){
var b = document.getElementById('sa-body'); if(!b) return;
b.innerHTML = '<div class="banner blue" style="margin-bottom:10px"><span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/></svg></span><div>مش قادر أوصل للسيرفر دلوقتي. اتأكد من النت وجرّب تاني.</div></div>' +
'<button class="btn primary" id="sa-retry" style="width:100%">جرّب تاني</button>';
var rb = document.getElementById('sa-retry');
if(rb) rb.onclick = function(){ try{ render(); }catch(_e){} };
});
}
/* الدخول: جيميل واحد مسموح (من السيرفر) + باسورد المشرف العام */
/* الدخول: بريد إلكتروني + باسورد — من غير جوجل */
function saEmailGate(ready){
var body = document.getElementById('sa-body'); if(!body) return;
if(!ready){
body.innerHTML = '<div class="banner blue" style="margin-bottom:12px"><span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10" width="15" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span><div>أول مرة: اختار باسورد المشرف العام (٨ حروف على الأقل).</div></div>' +
'<div class="field"><label>الباسورد الجديد</label><input id="sa-pw1" type="password" autocomplete="new-password"></div>' +
'<div class="field"><label>تأكيد الباسورد</label><input id="sa-pw2" type="password" autocomplete="new-password"></div>' +
'<button class="btn primary" id="sa-set" style="width:100%">حفظ الباسورد والدخول</button>';
document.getElementById('sa-set').onclick = function(){
var a = (document.getElementById('sa-pw1')||{}).value || '', c = (document.getElementById('sa-pw2')||{}).value || '';
if(a.length < 8){ toast('٨ حروف على الأقل'); return; }
if(a !== c){ toast('التأكيد مش مطابق'); return; }
var btn = this; btn.disabled = true; btn.textContent = 'بيحفظ…';
rpc('sa_set_password', { p_old:'', p_new:a }).then(function(ok){
if(okTrue(ok)){ saLogin(saLastEmail(), a); }
else { btn.disabled = false; btn.textContent = 'حفظ الباسورد والدخول'; toast('ماحصلش — جرّب تاني'); }
}).catch(function(e){ btn.disabled = false; btn.textContent = 'حفظ الباسورد والدخول'; toast(errMsg(e)); });
};
return;
}
body.innerHTML = '<div class="field"><label>البريد الإلكتروني</label><input id="sa-em" type="email" dir="ltr" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false"></div>' +
'<div class="field"><label>الباسورد</label><input id="sa-pw" type="password" autocomplete="current-password"></div>' +
'<button class="btn primary" id="sa-go" style="width:100%">دخول</button>';
var go = function(){
var em = ((document.getElementById('sa-em')||{}).value || '').trim();
var pw = (document.getElementById('sa-pw')||{}).value || '';
if(!em || em.indexOf('@') < 1){ toast('اكتب البريد الإلكتروني'); return; }
if(!pw){ toast('اكتب الباسورد'); return; }
saLogin(em, pw);
};
document.getElementById('sa-go').onclick = go;
var e1 = document.getElementById('sa-em'), p1 = document.getElementById('sa-pw');
if(e1){ e1.value = saLastEmail(); }
if(e1) e1.onkeydown = function(ev){ if(ev.key === 'Enter' && p1) p1.focus(); };
if(p1) p1.onkeydown = function(ev){ if(ev.key === 'Enter') go(); };
try{ (e1 && e1.value ? p1 : e1).focus(); }catch(_e){}
}
function saLastEmail(){ try{ return localStorage.getItem('ss.saemail.v1') || ''; }catch(e){ return ''; } }
function saLogin(em, pw){
var b = document.getElementById('sa-go');
if(b){ b.disabled = true; b.textContent = 'بيدخل…'; }
rpc('sa_login', { p_email: em, p_pass: pw, p_device: saDev(), p_ttl_hours: 8 }).then(function(r){
if(b){ b.disabled = false; b.textContent = 'دخول'; }
if(r && r.ok && r.token){
try{ localStorage.setItem('ss.saemail.v1', String(em || '').trim()); }catch(e){}
saTokSet(r.token); render();
return;
}
toast((r && r.error) || 'البريد أو الباسورد غلط');
}).catch(function(e){
if(b){ b.disabled = false; b.textContent = 'دخول'; }
toast(errMsg(e));
});
}
/* fx220: كارت «نسخة الموقع الكاملة» — بتصريح الإدارة نفسه (SA_TOK)، الأربع مراحل كلها.
   مفيش طلب جوكر ولا باسورد مرحلة هنا. أي قسم ما رجعش بيتكتب بالاسم في الملف وعلى الشاشة. */
function saBkAgo(iso){
  try{
    var d = (Date.now() - new Date(iso).getTime()) / 60000;
    if(!(d >= 0)) return '';
    if(d < 1) return 'من شوية';
    if(d < 60) return 'من ' + ar(Math.round(d)) + ' دقيقة';
    var h = d / 60;
    if(h < 24) return 'من ' + ar(Math.round(h)) + ' ساعة';
    return 'من ' + ar(Math.round(h / 24)) + ' يوم';
  }catch(e){ return ''; }
}
/* fx224: لو مفيش نسخة معروفة على الجهاز (زي بعد خروج الأدمن اللي بيمسح الكاش) نقول الحقيقة */
function saBkLastLine(){
  var r = null;
  try{ r = JSON.parse(localStorage.getItem('ss.lastBackup') || 'null'); }catch(e){ r = null; }
  if(!r || !r.at) return 'مفيش نسخة معروفة على الجهاز ده — اعمل نسخة.';
  var when = saBkAgo(r.at);
  var extra = '';
  if(r.mb) extra = ' — ' + r.mb + ' ميجا';
  else if(r.classes) extra = ' — ' + ar(r.classes) + ' قسم، ' + ar(r.students || 0) + ' مخدوم';
  var miss = (r.missing && r.missing.length) ? (' · ناقص ' + ar(r.missing.length)) : '';
  return 'آخر نسخة على الجهاز ده: ' + when + extra + miss;
}
function saBkAllHTML(){
  return '<div class="card" id="bk-all-card" style="padding:14px 16px">' +
    '<div style="font-size:15px;font-weight:800;margin-bottom:6px">نسخة الموقع الكاملة</div>' +
    '<div class="muted" id="bk-all-last" style="font-size:12px;margin-bottom:8px">' + esc(saBkLastLine()) + '</div>' +
    '<div class="muted" style="font-size:12px;line-height:1.8">نسخة واحدة فيها الأربع مراحل: الفصول والمخدومين والمتابعة والافتقاد والحضور والخدام، ومعاهم أمناء الخدمة والأرشيف وإعدادات الموقع. الصور مش جوه النسخة — مساراتها بس.</div>' +
    '<div id="bk-all-prog" hidden style="margin-top:10px"><div style="height:8px;background:#e8e2d4;border-radius:99px;overflow:hidden"><div id="bk-all-bar" style="height:8px;width:0%;background:#2f6b46;transition:width .2s"></div></div><div class="muted" id="bk-all-txt" style="font-size:12px;margin-top:6px"></div></div>' +
    '<button class="btn primary" id="bk-all-go" type="button" style="margin-top:10px;width:100%">نزّل نسخة الموقع الكاملة</button>' +
    '<div class="muted" id="bk-all-msg" style="font-size:12px;margin-top:8px;line-height:1.8"></div>' +
    '</div>';
}
function saBkAllPaint(host, pct, txt){
  try{
    var pr = host.querySelector('#bk-all-prog'), bar = host.querySelector('#bk-all-bar'), t = host.querySelector('#bk-all-txt');
    if(pr) pr.hidden = false;
    if(bar) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if(t) t.textContent = txt || '';
  }catch(e){}
}
var SA_BK_RUN = false;
function saBkAllRun(host){
  if(!host || SA_BK_RUN) return;
  if(!SA_TOK){ toast('سجّل دخول الإدارة الأول'); return; }
  SA_BK_RUN = true;
  var go = host.querySelector('#bk-all-go'), msg = host.querySelector('#bk-all-msg');
  if(go){ go.disabled = true; go.textContent = 'بجمع البيانات…'; }
  var dump = { app: 'madaraesalahad', kind: 'site-backup', v: 2, at: new Date().toISOString(),
    stages: {}, servants: [], archive: [], settings: {}, meetings: {}, missing: [] };
  var stagesList = (STAGES || []).map(function(x){ return x.code; });
  var stepN = 0, totalSteps = stagesList.length + 3;
  function step(txt){ stepN++; saBkAllPaint(host, Math.round(stepN * 88 / totalSteps), txt); }
  function done(){
    SA_BK_RUN = false;
    if(go){ go.disabled = false; go.textContent = 'نزّل نسخة الموقع الكاملة'; }
  }
  /* إعدادات + خدام + أرشيف (سريعة) */
  var pre = Promise.resolve();
  pre = pre.then(function(){
    return rpc('sa_settings_get', { p_auth: SA_TOK }).then(function(d){ dump.settings = (d && d.ok) ? (d.settings || d) : {}; },
      function(){ dump.missing.push('إعدادات الموقع'); });
  }).then(function(){
    return rpc('sa_servants', { p_auth: SA_TOK }).then(function(d){ dump.servants = (d && d.ok) ? (d.servants || []) : []; },
      function(){ dump.missing.push('أمناء الخدمة'); });
  }).then(function(){
    return rpc('sa_archive_list', { p_auth: SA_TOK }).then(function(d){ dump.archive = (d && d.ok) ? (d.rows || []) : []; },
      function(){ dump.missing.push('الأرشيف'); });
  });
  pre.then(function(){
    step('الإعدادات والخدام والأرشيف خلصوا');
    var p = Promise.resolve();
    stagesList.forEach(function(st){
      p = p.then(function(){
        var cls = [];
        try{ cls = saStageClasses(st) || []; }catch(e){ cls = []; }
        var nm = (S.stageName ? S.stageName(st) : st);
        if(!cls.length){ dump.missing.push(nm + ' — مفيش فصول'); step(nm + ': مفيش فصول'); return; }
        dump.stages[st] = { name: nm, classes: [] };
        saBkAllPaint(host, Math.round(stepN * 88 / totalSteps), 'بجمع ' + nm + ' (' + ar(cls.length) + ' فصل)…');
        var q = Promise.resolve();
        cls.forEach(function(code){
          q = q.then(function(){
            return rpc('sa_class_data', { p_auth: SA_TOK, p_class: code }).then(function(d){
              if(d && d.ok) dump.stages[st].classes.push({ class: code, data: d });
              else dump.missing.push(nm + ' / ' + code);
            }, function(){ dump.missing.push(nm + ' / ' + code); });
          });
        });
        return q.then(function(){ step(nm + ': ' + dump.stages[st].classes.length + ' فصل'); });
      });
    });
    /* اجتماعات الخدام — بتصريح الإدارة؛ لو مش بيقبلها تتكتب ناقصة بالاسم */
    p = p.then(function(){
      var svc = ''; try{ svc = (window.__SSA.servant ? (window.__SSA.servant() || {}).code : '') || ''; }catch(e){ svc = ''; }
      var y = new Date().getFullYear(), q = Promise.resolve();
      for(var m = 1; m <= 12; m++){
        (function(mm){
          q = q.then(function(){
            var ym = y + '-' + ('0' + mm).slice(-2);
            return rpc('sv_meet_get', { p_code: svc, p_pass: SA_TOK, p_ym: ym }).then(function(r){
              if(r && r.ok) dump.meetings[ym] = r.rows || r; else dump.missing.push('اجتماعات ' + ym);
            }, function(){ dump.missing.push('اجتماعات ' + ym); });
          });
        })(m);
      }
      return q.then(function(){ step('الاجتماعات خلصت'); });
    });
    p.then(function(){
      try{
        var body = JSON.stringify(dump, null, 2);
        var blob = new Blob([body], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'نسخة-الموقع-الكامل-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click();
        setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        var missNames = [];
        (dump.missing || []).forEach(function(x){ var n = String(x).split(' — ')[0]; if(n && missNames.indexOf(n) < 0) missNames.push(n); });
        var mb = Math.round(body.length / 1048576 * 10) / 10;
        try{ localStorage.setItem('ss.lastBackup', JSON.stringify({ at: new Date().toISOString(), kind: 'site', mb: mb, bytes: body.length, missing: missNames })); }catch(e){}
        try{ var ll = document.getElementById('bk-all-last'); if(ll) ll.textContent = saBkLastLine(); }catch(e){}
        if(msg) msg.textContent = 'النسخة اتنزّلت — ' + mb + ' ميجا' + (missNames.length ? (' — ناقص: ' + missNames.join(' · ')) : '');
        saBkAllPaint(host, 100, 'خلصت');
        toast('نسخة الموقع الكامل اتنزّلت' + (missNames.length ? (' — ناقص: ' + missNames.join(' · ')) : ''));
      }catch(e){ if(msg) msg.textContent = 'مش قادر أنزّل الملف'; }
      done();
    }, function(){ if(msg) msg.textContent = 'مش قادر أجمع النسخة — جرّب تاني'; done(); });
  }, function(){ if(msg) msg.textContent = 'مش قادر أجمع النسخة — جرّب تاني'; done(); });
}
/* fx221: استرجاع نسخة الموقع الكامل — من نفس مكان النسخة في «الإدارة».
   - تأكيد قبل أي كتابة، وتقرير نتيجة بعدها (اتحفظ/فشل/اتخطى + الاسم والسبب).
   - مفيش حذف: بيضيف ويحدّث اللي في الملف بس.
   - بيجرّب تصريح الإدارة على الفصل الأول؛ لو السيرفر رفضه يطلب باسورد الفصل ده بس. */
var SA_RST = null;
function saRstHTML(){
  return '<div class="card" id="bk-rst-card" style="padding:14px 16px;margin-top:12px">' +
    '<div style="font-size:15px;font-weight:800;margin-bottom:6px">استرجاع نسخة الموقع الكامل</div>' +
    '<div class="muted" style="font-size:12px;line-height:1.8">اختار ملف النسخة اللي نزّلته من هنا. قبل أي كتابة هيوريك ملخص باللي هيتحدّث ويستنى تأكيدك. <b>مفيش حذف</b> — أي حاجة في الموقع مش موجودة في الملف بتفضل زي ما هي.</div>' +
    '<input type="file" id="bk-rst-file" accept=".json,application/json" style="display:none">' +
    '<button class="btn" id="bk-rst-pick" type="button" style="margin-top:10px;width:100%">اختار ملف النسخة</button>' +
    '<div id="bk-rst-out" class="muted" style="font-size:12.5px;margin-top:8px;line-height:1.9"></div>' +
    '</div>';
}
function saRstCount(d){
  var c = { stages:0, classes:0, students:0, weekly:0, followups:0, meetings:0 };
  (Object.keys(d.stages || {})).forEach(function(st){
    c.stages++;
    ((d.stages[st] || {}).classes || []).forEach(function(x){
      c.classes++;
      var data = x.data || {};
      c.students += (data.students || []).length;
      c.weekly += (data.weekly || []).length;
      c.followups += (data.followups || []).length;
    });
  });
  (Object.keys(d.meetings || {})).forEach(function(ym){ c.meetings += ((d.meetings[ym] || []).length); });
  return c;
}
function saRstPaint(html){ var o = document.getElementById('bk-rst-out'); if(o) o.innerHTML = html; }
function saRstAskPass(clsName, cb){
  modal('<h2>باسورد فصل ' + esc(clsName) + '</h2>' +
    '<p class="lead" style="margin-top:8px">السيرفر رفض تصريح الإدارة للفصل ده — اكتب باسورد الفصل عشان يفتح للتعديل، أو تخطّاه.</p>' +
    '<div class="field"><label for="sa-rst-p">باسورد الفصل</label><input id="sa-rst-p" type="password" autocomplete="off"></div>' +
    '<div class="row" style="margin-top:12px;gap:9px"><button class="btn ghost" id="sa-rst-skip">تخطّي الفصل</button><button class="btn primary" id="sa-rst-ok">تمام</button></div>', true);
  var i = document.getElementById('sa-rst-p'), ok = document.getElementById('sa-rst-ok'), sk = document.getElementById('sa-rst-skip');
  if(sk) sk.onclick = function(){ try{ (S.closeModal||function(){})(); }catch(e){} cb(null); };
  if(ok) ok.onclick = function(){ var v = ((i || {}).value || '').trim(); if(!v){ toast('اكتب الباسورد'); return; } try{ (S.closeModal||function(){})(); }catch(e){} cb(v); };
}
function saRstPick(){
  var f = document.getElementById('bk-rst-file');
  if(!f) return;
  f.value = '';
  f.click();
}
function saRstParse(file){
  var fr = new FileReader();
  fr.onload = function(){
    var d = null;
    try{ d = JSON.parse(String(fr.result || '')); }catch(e){ saRstPaint('الملف مش JSON صالح.'); return; }
    if(!d || d.kind !== 'site-backup'){ saRstPaint('الملف ده مش نسخة موقع كامل — لازم يكون من زرار «نزّل نسخة الموقع الكاملة».'); return; }
    SA_RST = d;
    var c = saRstCount(d);
    saRstPaint('<div style="border:1px solid #ece5d6;border-radius:12px;padding:10px 12px;background:#fffdf8">' +
      '<div style="font-weight:800;font-size:13.5px;margin-bottom:6px">هيحدّث:</div>' +
      '<div>' + ar(c.stages) + ' مرحلة · ' + ar(c.classes) + ' فصل · ' + ar(c.students) + ' مخدوم · ' + ar(c.weekly) + ' علامة أسبوعية · ' + ar(c.followups) + ' افتقاد · ' + ar(c.meetings) + ' علامة اجتماعات</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">النسخة من: ' + esc(String(d.at || '—')) + ' — مفيش حذف: أي حاجة مش في الملف بتفضل زي ما هي.</div>' +
      '<div class="row" style="margin-top:10px;gap:8px"><button class="btn ghost" id="sa-rst-cancel">إلغاء</button><button class="btn primary" id="sa-rst-go">ابدأ الاسترجاع</button></div>' +
      '</div>');
    var g = document.getElementById('sa-rst-go'), cn = document.getElementById('sa-rst-cancel');
    if(cn) cn.onclick = function(){ SA_RST = null; saRstPaint('اتلغى — مفيش أي حاجة اتغيرت.'); };
    if(g) g.onclick = function(){ saRstRun(d); };
  };
  fr.onerror = function(){ saRstPaint('مش قادر أقرا الملف.'); };
  fr.readAsText(file);
}
function saRstRun(d){
  var out = document.getElementById('bk-rst-out');
  var st = { ok:0, fail:0, skipped:0, stu:0, wk:0, fu:0, lines:[] };
  function line(t){ st.lines.push(t); saRstPaint('<div style="max-height:220px;overflow:auto">' + st.lines.map(function(x){ return '<div>' + esc(x) + '</div>'; }).join('') + '</div>'); }
  line('بدأت…');
  var stageKeys = Object.keys(d.stages || {});
  var si = 0;
  function nextStage(){
    if(si >= stageKeys.length){ saRstDone(); return; }
    var stk = stageKeys[si++];
    var stg = d.stages[stk] || {};
    var classes = stg.classes || [];
    var ci = 0;
    function nextClass(){
      if(ci >= classes.length){ nextStage(); return; }
      var c = classes[ci++];
      var code = c.class || c.cls || '';
      var data = c.data || {};
      var nm = (S.classInfo ? ((S.classInfo(code) || {}).name || code) : code);
      var jobs = [];
      (data.students || []).forEach(function(x){ jobs.push({ t:'stu', st:x }); });
      (data.weekly || []).forEach(function(w){ if(w && w.sid && w.day){ ['m','t','s'].forEach(function(f){ if(w[f]) jobs.push({ t:'wk', w:w, f:f }); }); } });
      (data.followups || []).forEach(function(fu){ if(fu && fu.sid && fu.week) jobs.push({ t:'fu', fu:fu }); });
      if(!jobs.length){ line(nm + ': مفيش حاجة تتكتب'); nextClass(); return; }
      function withToken(token){
        var j = 0;
        (function one(){
          if(j >= jobs.length){ st.ok++; line(nm + ': خلص — ' + ar(j) + ' عملية'); nextClass(); return; }
          var job = jobs[j++];
          var pr;
          var sc = ''; try{ sc = (window.__SSA.servant ? (window.__SSA.servant() || {}).code : '') || ''; }catch(e){ sc = ''; }
          if(job.t === 'stu') pr = rpc('student_save', { p_code: sc, p_class: code, p_edit:'', p_token: token, p_device: (S.devId ? S.devId() : ''), p_student: job.st, p_section: (c.sec || c.section || 'all') });
          else if(job.t === 'wk') pr = rpc('weekly_set', { p_code: sc, p_class: code, p_entry:'', p_id: job.w.sid, p_day: String(job.w.day).slice(0,10), p_field: job.f, p_val: true, p_admin: null });
          else pr = rpc('followup_set', { p_code: sc, p_class: code, p_entry:'', p_id: job.fu.sid, p_week: String(job.fu.week).slice(0,10), p_kind: job.fu.kind || '', p_note: job.fu.note || '', p_outcome: job.fu.outcome || '', p_alerts: [], p_admin: null });
          pr.then(function(r){
            if(r === 'conflict' || r === 'reject' || r === 'retry' || (r && r.ok === false)){ st.fail++; line(nm + ': فشل (' + (job.t === 'stu' ? (job.st.name || '') : job.t) + ') — ' + (typeof r === 'string' ? r : ((r && r.error) || 'مرفوض'))); }
            else { if(job.t === 'stu') st.stu++; else if(job.t === 'wk') st.wk++; else st.fu++; }
            one();
          }).catch(function(e){ st.fail++; line(nm + ': خطأ (' + job.t + ')'); one(); });
        })();
      }
      /* الأول: تصريح الإدارة. لو اترفض: باسورد الفصل ده بس. */
      rpc('edit_unlock', { p_code: (function(){ try{ return (window.__SSA.servant ? (window.__SSA.servant() || {}).code : '') || ''; }catch(e){ return ''; } })(), p_class: code, p_pass: SA_TOK, p_device: (S.devId ? S.devId() : '') }).then(function(res){
        if(res && res.ok === true && res.token){ withToken(res.token); return; }
        saRstAskPass(nm, function(pw){
          if(pw === null){ st.skipped++; line(nm + ': اتخطى (مفيش تصريح)'); nextClass(); return; }
          rpc('edit_unlock', { p_code: (function(){ try{ return (window.__SSA.servant ? (window.__SSA.servant() || {}).code : '') || ''; }catch(e){ return ''; } })(), p_class: code, p_pass: pw, p_device: (S.devId ? S.devId() : '') }).then(function(r2){
            if(r2 && r2.ok === true && r2.token){ withToken(r2.token); return; }
            st.skipped++; line(nm + ': باسورد غلط — الفصل اتخطى'); nextClass();
          }).catch(function(){ st.skipped++; line(nm + ': مش قادر أفتح الفصل — اتخطى'); nextClass(); });
        });
      }).catch(function(){ st.skipped++; line(nm + ': مش قادر أفتح الفصل — اتخطى'); nextClass(); });
    }
    nextClass();
  }
  function saRstDone(){
    var html = '<div style="border:1px solid #bfe3ca;background:#f4fbf6;border-radius:12px;padding:10px 12px">' +
      '<div style="font-weight:800;font-size:13.5px;margin-bottom:6px">الاسترجاع خلص</div>' +
      '<div>اتحفظ ' + ar(st.stu) + ' مخدوم · ' + ar(st.wk) + ' علامة أسبوعية · ' + ar(st.fu) + ' افتقاد</div>' +
      '<div class="muted" style="margin-top:4px">فشل ' + ar(st.fail) + ' · فصول اتخطّت ' + ar(st.skipped) + '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">الاسترجاع مابيحذفش أي حاجة.</div>' +
      '</div>' + (st.lines.length ? ('<div style="max-height:200px;overflow:auto;margin-top:8px">' + st.lines.map(function(x){ return '<div>' + esc(x) + '</div>'; }).join('') + '</div>') : '');
    saRstPaint(html);
    try{ toast('الاسترجاع خلص — اتحفظ ' + ar(st.stu) + ' مخدوم'); }catch(e){}
  }
  nextStage();
}
function saMountBackup(){
  var host = document.getElementById('sa-bk'); if(!host) return;
  host.innerHTML = saBkAllHTML() + saRstHTML();
  var go = host.querySelector('#bk-all-go');
  if(go) go.onclick = function(){ saBkAllRun(host); };
  var pick = host.querySelector('#bk-rst-pick'), file = host.querySelector('#bk-rst-file');
  if(pick && file){
    pick.onclick = function(){ file.value=''; file.click(); };
    file.onchange = function(){ var f = file.files && file.files[0]; if(f) saRstParse(f); };
  }
}
function saOverviewScreen(app){
app.innerHTML = '<div class="sa-wrap">' +
'<div class="card sa-hero"><div><h1 style="margin:0;font-size:18px">أهلاً يا كيرلس</h1><div class="muted">مسجل كـ: كيرلس عاطف — مشرف عام</div></div>' +
'<button class="btn small ghost" id="sa-out">خروج</button></div>' +
saNav('') + '<div id="sa-ov"><div class="muted" style="padding:18px 4px">جاري التحميل…</div></div></div>';
saWire(app);
rpc('sa_overview', { p_auth: SA_TOK }).then(function(d){
if(!d || !d.ok){ saTokSet(null); render(); return; }
var box = document.getElementById('sa-ov'); if(!box) return;
var st = {}; (d.stages||[]).forEach(function(x){ st[x.stage] = x; });
var h = '<div class="grid g2 sa-stats">' +
saStatCard('مخدوم مسجل', d.total_students) +
saStatCard('حضور آخر جمعة', d.present_last, d.last_friday || '') +
saStatCard('خدام في الخدمة', d.total_servants) +
saStatCard('مراحل شغالة', (d.stages||[]).filter(function(x){ return (x.students||0) > 0; }).length + ' من ٤') +
'</div>';
h += '<h2 class="sec">نظرة سريعة على المراحل</h2><div class="grid g2">';
STAGES.forEach(function(s){
var x = st[s.code] || { students:0, servants:0, present:0 };
var live = (x.students||0) > 0;
h += '<div class="sa-stage' + (live ? '' : ' off') + '">' +
'<div class="sa-stage-h"><b>' + esc(s.name) + '</b><span class="sa-chip' + (live ? ' on' : '') + '">' + (live ? 'شغال' : 'بيتجهز') + '</span></div>' +
'<div class="sa-nums"><div><b>' + ar(x.students||0) + '</b><span>مخدوم</span></div>' +
'<div><b>' + ar(x.present||0) + '</b><span>حضور</span></div>' +
'<div><b>' + ar(x.servants||0) + '</b><span>خادم</span></div></div>' +
'<button class="btn small" data-sa-stage="' + s.code + '">افتح المرحلة ←</button></div>';
});
h += '</div><div id="sa-bk"></div><div id="sa-tot"></div>';
box.innerHTML = h;
$$('[data-sa-stage]').forEach(function(b){ b.onclick = function(){ location.hash = '#/sa/s/' + b.getAttribute('data-sa-stage'); }; });
try{ saMountBackup(); }catch(e){}
try{ saTotalsLoad(); }catch(e){}
}).catch(function(e){ var box = document.getElementById('sa-ov'); if(box) box.textContent = errMsg(e); });
}
/* ---------- جدول «إجمالي الأعداد» لكل المراحل ----------
   الأرقام من نفس قايمة المخدومين اللي صفحة الإدارة بتستخدمها (sa_dup_students):
   كل مخدوم جواه الفصل (cls) والقسم (sec) والمرحلة (stage). مفيش عدّاد تاني. */
/* fx201: نفس خريطة النوع اللي في app7 — متحقونة في الكود، مفيش أي قراءة من السيرفر. */
var SA_STUDENT_GENDER = {"1dd47dee-4fb4-4a85-abb1-b1fe914d0cd2":"boy","2e88cd0b-3577-4f92-a671-6011d6339809":"boy","f26e0ba9-c325-4283-b885-1850ca5b2a60":"boy","12447cbb-48de-49db-ab34-53ca9c57ed46":"girl","9138a589-6094-4ae6-9c94-fc3ae7383b99":"girl","9c321919-c08b-4857-b199-678c8ea4637a":"girl","86861824-92b3-431d-9657-dc8deca7a6af":"girl","aeb700e7-bc99-4545-a3f0-6d3c83af4a08":"boy","cf66bc46-a3c1-4582-aef5-85270329ff2f":"boy","ff874075-e3c3-47f4-a7f1-f55767790356":"boy","13572f7f-9a4f-4664-8caf-4fbc19c605b1":"boy","3c21eb0b-308b-42d4-8344-74c996eda1b2":"boy","de67f301-cb28-4549-921c-2e07276ba2ab":"boy","10da1de7-9f33-4943-bb73-7e9a021b5761":"girl","bdb224ed-29ff-4795-a2fd-b908c98f11a6":"girl","b30a3873-20b5-4009-bdd7-fb6eb7adc33e":"boy","24705a97-372d-4d71-9be7-fc165852a274":"girl","d1f41c96-28df-4a76-93c3-2fcc2be647bc":"boy","a6c844b5-5018-460e-93f3-8f53e042bce2":"girl","f5166893-c738-4de4-8c88-c0854d926b4a":"girl","9aacb3ec-f676-497a-8b6a-33422edf12bd":"boy","8f8d137d-5558-4225-b604-4e7437a747cb":"boy","b2a23217-9cae-48ef-a30b-6336a755aee8":"boy","f56cba65-357f-4ee3-91af-cd58b526d45f":"girl","e9957fed-4796-4a2e-82e2-6a4635db75ed":"boy","9ae3b223-407f-424e-b1eb-1ec8a56eed43":"girl","202a2b98-7c43-4f02-920f-d451b2774a33":"girl","b84c99c1-8ee8-41a8-99c0-65a7da71a071":"girl","1069fdc8-9104-4ce6-8a72-ea8be41c01ea":"girl","63a2d19d-db13-4651-a868-86089f972d6f":"girl","0c3767ea-7aed-431f-934e-d82ac07857d0":"boy","d0862fc0-b6c6-4f53-a23c-574108009937":"boy","41288212-7dc3-4ff1-87cd-173c5b2212ea":"girl","1de08642-473a-4f70-b4ec-bc4d8ad1ef82":"boy","652662c3-a5f5-4158-a504-d14405704694":"boy","56f8e839-4678-4bc5-b2ed-935ef0e76855":"boy","6c21ef38-6383-4f7e-8e0a-f837fbe6510f":"boy","e1341ff1-ad12-4d73-ae47-6b6102ab42bb":"girl","a4fd39d7-c7b1-4d2a-a1f3-605343f436d4":"boy","b492e61d-a76b-4d53-adef-7da900fa44b6":"boy","f249f235-35ce-46b6-a893-d7955ee8cab5":"boy","b9baaabf-0daa-46bd-94fd-1dac7595103b":"girl","2fde11f8-7e3c-4d60-b29e-09bec2401f94":"boy","a8a4ff2f-ae3a-4e3a-8a7c-452e058d7afc":"boy","5362b382-9290-4218-890d-53c7104e9f9a":"boy","ba7910a3-38e2-4b56-adb7-aa71660369ef":"boy","5ac9a206-128d-4efe-8210-093e6dbf58e0":"girl","9c45a0fc-4534-420e-b191-0e67f4d77504":"girl","64b57780-a9b2-432f-94e5-e87dc59c47a5":"boy","3a23949b-0979-4e85-84ba-aa2dfc94cab6":"boy","a7d10e92-9fea-4250-9120-127a4e98fe34":"boy","ee6104a9-dcd7-4fdb-b142-04b7b9a86f26":"girl","23e1bc90-a591-44b5-aaf7-379a639a57e5":"boy","49b33310-f551-484f-9f20-651ef20be22d":"boy","8ca8adcd-7854-4151-83e3-6b1530bd5c46":"boy","472eb0b7-94ca-47ee-92eb-b82f0cb4a8e0":"girl","ac0ff726-123e-47a1-bd9e-1991ab66084a":"girl","dd1e43d2-2a0f-4e36-8a64-559eeeab6acb":"girl","af518bb4-2d16-4686-96eb-c5a42bb86eab":"boy","817895ee-4ae4-47c5-bed7-ca3fe354f2d8":"boy","46c0329c-2773-4a57-9661-9bb7532bb9ab":"boy","f731f067-6cfe-42ec-a513-6a1df326b76a":"girl","03f8f43b-51e2-4e72-b979-979b6c2eac18":"girl","153b20c4-28b4-4a2a-88cc-45408c7f4f50":"girl","66fe5f9e-80c3-4738-ab9e-56536f0b9509":"girl","dab4feef-b310-4e5b-bf76-f3428d8bc3a0":"girl","663d5731-133d-4c3b-a266-241684c3e9e6":"girl","6b61ed1e-599d-4cb8-82d1-19d278305719":"girl","ccb23109-7017-4f2e-a36c-5d15c5dfaa16":"girl","bdd036d8-916a-4964-9891-65fee410b3d8":"girl","5da5c712-13af-40b3-880e-2a94b64b5b4d":"boy","eca830c0-0fae-4e1c-a9d7-80552ec84967":"boy","42c15fed-c146-4aaf-b157-8aa6ecd04d9f":"boy","5bdbd8d1-5cb3-4237-bfdb-759f3cf41f2d":"girl","34ec217f-bc8e-44a5-932e-ba0347239394":"girl","37ad4bcf-4c1e-4435-b99e-b47590d5428a":"boy","6962bf75-91c9-4d49-90b8-c55e6c101b78":"girl","c1df0a0d-add4-42a2-90d7-40c4fd5b19a5":"girl","320b34ef-f5d8-43d4-a2be-48bd39a22ed0":"girl","96aebc3a-4181-42fa-843e-4f0f15189db4":"boy","4e01b82f-df9f-4782-a928-e371c71966fa":"boy","ec3e61c3-5d33-4c0e-ab8b-c4dca831a6be":"boy","a50a92f6-7047-4c1d-8b70-ceae95530925":"boy","3c483a81-4f1b-4273-a88e-a30db0b23783":"boy","59bbdb57-1846-40fd-8fc9-0dde46ecc9d1":"girl","3d7d035e-480f-4d82-9cdc-c646288a6211":"girl","55dea0e2-ef7e-4c52-a84f-eb5bc22371f4":"boy","fec4b975-3f4f-4b0c-940f-3e3a2921dd91":"boy","23a23859-15f2-4ea4-a835-35269909d1e4":"girl","8523f1e5-29e4-466e-b2d5-9ac500b98ec5":"girl","cc496e02-e4cf-4d38-a51c-0abbbee5c848":"girl","b13be01e-2e8e-46eb-a709-74b248c05bf5":"boy","5b1d535d-cb79-468a-b8bb-091ac494767c":"boy"};
function saTotalsCount(list, gmap){
  var cnt = {};
  (list || []).forEach(function(x){
    if(!x || !x.cls) return;
    var c = cnt[x.cls] = cnt[x.cls] || { all:0, boys:0, girls:0, unk:0 };
    c.all++;
    var g = x.sec;
    if(g !== 'boys' && g !== 'girls' && gmap && x.id){
      var v = gmap[x.id] || gmap[String(x.id)];
      if(v === 'boy' || v === 'boys') g = 'boys';
      else if(v === 'girl' || v === 'girls') g = 'girls';
    }
    if(g === 'boys') c.boys++; else if(g === 'girls') c.girls++; else c.unk++;
  });
  return cnt;
}
function saTotalsHTML(cnt, stages){
  var out = '';
  var grand = { boys:0, girls:0, all:0, kg:0, primaryAll:0, kgName:'' };
  stages.forEach(function(st){
    var cls = CFG.classes.filter(function(c){ return (c.stage || 'primary') === st.code; });
    if(!cls.length) return;
    var rows = '', tBoys = 0, tGirls = 0, tAll = 0, kgAll = 0, kgName = '', kgN = 0;
    cls.forEach(function(c){
      var x = cnt[c.code] || { all:0, boys:0, girls:0, unk:0 };
      if(c.split){
        rows += '<tr><td>' + esc(c.name) + '</td><td>أولاد</td><td>' + ar(x.boys) + '</td></tr>';
        rows += '<tr><td></td><td>بنات</td><td>' + ar(x.girls) + '</td></tr>';
        rows += '<tr class="rsub"><td></td><td><b>الإجمالي</b></td><td><b>' + ar(x.all) + '</b></td></tr>';
        /* إجمالي المرحلة = الفصول المقسمة بس (أولاد + بنات)؛ الحضانة بتتحسب لوحدها */
        tBoys += x.boys; tGirls += x.girls; tAll += x.all;
      } else {
        /* fx200: التقسيم من خريطة النوع (student_gender_v1). لو مفيش نوع متسجل: سطر واحد.
           «غير محدد» بيظهر بس لو فيه طفل بلا نوع — تنبيه إن فيه حد ناقص. */
        var hasG = (x.boys + x.girls) > 0;
        if(hasG){
          rows += '<tr><td>' + esc(c.name) + '</td><td>أولاد</td><td>' + ar(x.boys) + '</td></tr>';
          rows += '<tr><td></td><td>بنات</td><td>' + ar(x.girls) + '</td></tr>';
          rows += '<tr class="rsub"><td></td><td><b>الإجمالي</b></td><td><b>' + ar(x.all) + '</b></td></tr>';
          if(x.unk > 0) rows += '<tr><td></td><td class="muted">غير محدد</td><td class="muted">' + ar(x.unk) + '</td></tr>';
        } else {
          rows += '<tr><td>' + esc(c.name) + '</td><td class="muted">—</td><td>' + ar(x.all) + '</td></tr>';
        }
        kgAll += x.all; if(!kgN){ kgName = c.name; kgN++; }
      }
    });
    var lines = '';
    if(kgN){
      lines += '<div class="tot-line"><span>إجمالي عدد ' + esc(kgName) + '</span><b>' + ar(kgAll) + '</b></div>';
      lines += '<div class="tot-line"><span>إجمالي عدد أولاد ' + esc(st.name) + '</span><b>' + ar(tBoys) + '</b></div>';
      lines += '<div class="tot-line"><span>إجمالي عدد بنات ' + esc(st.name) + '</span><b>' + ar(tGirls) + '</b></div>';
      lines += '<div class="tot-line"><span>إجمالي عدد ' + esc(st.name) + '</span><b>' + ar(tAll) + '</b></div>';
      lines += '<div class="tot-line big"><span>إجمالي عدد ' + esc(kgName) + ' و' + esc(st.name) + '</span><b>' + ar(kgAll + tAll) + '</b></div>';
    } else {
      lines += '<div class="tot-line"><span>إجمالي عدد أولاد ' + esc(st.name) + '</span><b>' + ar(tBoys) + '</b></div>';
      lines += '<div class="tot-line"><span>إجمالي عدد بنات ' + esc(st.name) + '</span><b>' + ar(tGirls) + '</b></div>';
      lines += '<div class="tot-line big"><span>إجمالي عدد ' + esc(st.name) + '</span><b>' + ar(tAll) + '</b></div>';
    }
    grand.boys += tBoys; grand.girls += tGirls; grand.all += tAll; grand.kg += kgAll;
    if(kgN) grand.kgName = kgName;
    if(st.code === 'primary') grand.primaryAll = tAll;
    out += '<div class="card" style="margin-top:12px;padding:14px 16px">' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:14px">' + esc(st.name) + '</b>' +
      '<span class="chip">' + (kgN ? (ar(tAll) + ' ' + esc(st.name) + ' · ' + ar(kgAll) + ' ' + esc(kgName)) : (ar(tAll) + ' مخدوم')) + '</span></div>' +
      '<div style="overflow-x:auto;margin-top:10px"><table class="t tot-tbl"><thead><tr><th>الفصل</th><th>القسم</th><th>العدد</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      lines + '</div>';
  });
  var all = '<div class="card" style="margin-top:12px;padding:14px 16px;border:1px solid #bfe3ca;background:#f7fdf9">' +
    '<div class="tot-line"><span>إجمالي عدد الأولاد (كل المراحل)</span><b>' + ar(grand.boys) + '</b></div>' +
    '<div class="tot-line"><span>إجمالي عدد البنات (كل المراحل)</span><b>' + ar(grand.girls) + '</b></div>' +
    (grand.kg ? '<div class="tot-line"><span>إجمالي عدد ' + esc(grand.kgName) + '</span><b>' + ar(grand.kg) + '</b></div>' : '') +
    '<div class="tot-line big"><span>إجمالي عدد المخدومين (كل المراحل)</span><b>' + ar(grand.all + grand.kg) + '</b></div></div>';
  return '<h2 class="sec">إجمالي الأعداد</h2>' + out + all;
}
try{ window.__saTotals = { html: saTotalsHTML, count: saTotalsCount }; }catch(e){}
function saTotalsLoad(){
  var box = document.getElementById('sa-tot');
  if(!box) return;
  var gmap = SA_STUDENT_GENDER || {};
  (function(gmap){
  rpc('sa_dup_students', { p_auth: SA_TOK }).then(function(d){
    var b2 = document.getElementById('sa-tot');
    if(!b2) return;
    if(!d || !d.ok || !Array.isArray(d.students)){
      b2.innerHTML = '<h2 class="sec">إجمالي الأعداد</h2><div class="card" style="padding:14px 16px"><div class="muted" style="font-size:12.5px">مش قادر أجيب أرقام المخدومين دلوقتي — جرّب تحديث الصفحة.</div></div>';
      return;
    }
    b2.innerHTML = saTotalsHTML(saTotalsCount(d.students, gmap), STAGES);
  }).catch(function(){
    var b3 = document.getElementById('sa-tot');
    if(b3) b3.innerHTML = '<h2 class="sec">إجمالي الأعداد</h2><div class="card" style="padding:14px 16px"><div class="muted" style="font-size:12.5px">مش قادر أجيب أرقام المخدومين دلوقتي — جرّب تحديث الصفحة.</div></div>';
  });
  });
}
function saStageScreen(app, stage){
var list = CFG.classes.filter(function(c){ return (c.stage || 'primary') === stage; });
app.innerHTML = '<div class="sa-wrap">' + saHero(stageName(stage), '#/sa') + '<div class="grid g2">' +
list.map(function(c){
return '<button class="sa-cls" data-sa-cls="' + c.code + '"><span class="ico">' + (c.icon || '') + '</span><b>' + esc(c.name) + '</b><small>' + esc(c.hint || '') + '</small></button>';
}).join('') + '</div></div>';
saWire(app);
$$('[data-sa-cls]').forEach(function(b){ b.onclick = function(){ location.hash = '#/sa/c/' + b.getAttribute('data-sa-cls'); }; });
}
function saClassScreen(app, code){
app.innerHTML = '<div class="sa-wrap">' + saHero(classInfo(code).name, '#/sa/s/' + (classInfo(code).stage || 'primary')) + '<div id="sa-cls"><div class="muted" style="padding:18px 4px">جاري التحميل…</div></div></div>';
saWire(app);
rpc('sa_class_data', { p_auth: SA_TOK, p_class: code }).then(function(d){
var box = document.getElementById('sa-cls'); if(!box) return;
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var rows = (d.students || []).map(function(s){
return '<tr><td>' + esc(s.name || '') + '</td><td class="muted" dir="ltr" style="text-align:right">' + esc(s.phone || '—') + '</td><td>' + (s.present ? '✓' : '—') + '</td></tr>';
}).join('');
box.innerHTML = '<div class="muted" style="margin-bottom:10px">' + ar(d.count || 0) + ' مخدوم · آخر جمعة ' + esc(d.last_friday || '—') + '</div>' +
'<div class="card" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>الاسم</th><th>الموبايل</th><th>حضور</th></tr></thead><tbody>' +
(rows || '<tr><td colspan="3" class="muted">مفيش مخدومين في الفصل ده</td></tr>') + '</tbody></table></div>';
}).catch(function(e){ var box = document.getElementById('sa-cls'); if(box) box.textContent = errMsg(e); });
}
function saHero(title, backHash){
return '<div class="card sa-hero"><div><h1 style="margin:0;font-size:18px">' + esc(title) + '</h1><div class="muted">مسجل كـ: كيرلس عاطف — مشرف عام</div></div>' +
'<div style="display:flex;gap:8px">' +
(backHash ? '<button class="btn small ghost" data-sa-go="' + backHash + '">← رجوع</button>' : '') +
'<button class="btn small ghost" id="sa-out">خروج</button></div></div>';
}
function saNav(active){
var tabs = [['', 'نظرة عامة'], ['v', 'الخدام'], ['p', 'الباسوردات'], ['r', 'التقارير'], ['x', 'فحص البيانات'], ['l', 'السجل'], ['g', 'الإعدادات'], ['b', 'النسخ'], ['w', 'واتساب']];
return '<div class="sa-nav">' + tabs.map(function(t){
return '<a class="sa-tab' + (active === t[0] ? ' on' : '') + '" href="#/sa' + (t[0] ? '/' + t[0] : '') + '">' + t[1] + '</a>';
}).join('') + '</div>';
}
function saWire(app){
var out = app.querySelector('#sa-out');
if(out) out.onclick = function(){ saTokSet(null); render(); };
app.querySelectorAll('[data-sa-go]').forEach(function(b){ b.onclick = function(){ location.hash = b.getAttribute('data-sa-go'); }; });
}
function saServantsScreen(app, stage){
stage = (stage === 'prep') ? 'prep' : 'primary';
app.innerHTML = '<div class="sa-wrap">' + saHero('الخدام والصلاحيات') + saNav('v') +
'<div class="sa-switch">' +
'<a class="sa-sw' + (stage === 'primary' ? ' on' : '') + '" href="#/sa/v/primary">ابتدائي</a>' +
'<a class="sa-sw' + (stage === 'prep' ? ' on' : '') + '" href="#/sa/v/prep">إعدادي</a>' +
'</div>' +
'<div id="sa-v"><div class="muted" style="padding:18px 4px">جاري التحميل…</div></div>' +
'<button class="btn primary" id="sa-add" style="width:100%;margin-top:12px">+ خادم جديد</button></div>';
saWire(app);
document.getElementById('sa-add').onclick = function(){
var nm = prompt('اسم الخادم الجديد؟'); if(!nm) return;
var cl = prompt('كود الفصل (سيبها فاضية لو مش متحدد)؟') || '';
rpc('sa_servant_add', { p_auth: SA_TOK, p_name: nm, p_class: cl, p_phone: '' }).then(function(r){
if(r && r.ok){ toast('اتضاف — الكود: ' + r.code); render(); } else toast((r && r.error) || 'ماحصلش');
}).catch(function(e){ toast(errMsg(e)); });
};
rpc('sa_servants', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-v'); if(!box) return;
if(!d || !d.ok){ saTokSet(null); render(); return; }
var _stc = saStageClasses(stage);
var _list = (d.servants || []).filter(function(s){ return _stc.indexOf(String(s.class_code || '')) >= 0; });
var cnt = _list.length;
var cards = _list.map(function(s){
return '<div class="sa-srv">' +
'<div class="sa-srv-h"><b>' + esc(s.name || '') + '</b><code dir="ltr">' + esc(s.code || '—') + '</code></div>' +
'<div class="sa-srv-m">' + esc(classInfo(s.class_code || '').name || '—') + ' · ' + (s.is_admin ? 'أدمن' : 'خادم') + (s.blocked ? ' · محظور' : '') +
' · آخر دخول ' + esc(s.last_login ? fmtDT(s.last_login) : '—') + '</div>' +
'<div class="sa-srv-m" dir="ltr" style="text-align:right">' + esc(s.phone || '—') + '</div>' +
'<div class="sa-srv-a" style="margin-top:6px"><a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/' + esc(String(s.phone || '').replace(/[^0-9]/g, '').replace(/^0/, '20')) + '">واتساب</a></div>' +
'<div class="sa-srv-a"><button class="btn small" data-sa-blk="' + s.id + '" data-sa-bv="' + (s.blocked ? '0' : '1') + '">' + (s.blocked ? 'فك الحظر' : 'حظر') + '</button>' +
'<button class="btn small ghost" data-sa-new="' + s.id + '">كود جديد</button></div></div>';
}).join('');
box.innerHTML = '<div class="muted" style="margin-bottom:8px">' + ar(cnt) + ' خادم</div>' +
'<div class="sa-srvlist">' + (cards || '<div class="muted">مفيش خدامين</div>') + '</div>';
box.querySelectorAll('[data-sa-blk]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-sa-blk'), v = b.getAttribute('data-sa-bv') === '1';
rpc('sa_servant_block', { p_auth: SA_TOK, p_id: id, p_blocked: v }).then(function(ok){
toast(okTrue(ok) ? (v ? 'اتحظر' : 'اتفك الحظر') : 'ماحصلش'); render();
}).catch(function(e){ toast(errMsg(e)); });
};
});
box.querySelectorAll('[data-sa-new]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-sa-new');
askConfirm('كود جديد', 'هيتغير كود الدخول بتاع الخادم ده، والكود القديم هيبقى مش شغال. متأكد؟', 'غيّر الكود', function(){
rpc('sa_servant_new_code', { p_auth: SA_TOK, p_id: id }).then(function(c){
if(c){ modal('<h2>الكود الجديد</h2><p class="lead" style="margin-top:8px">الكود: <b dir="ltr">' + esc(c) + '</b></p><p class="muted" style="margin-top:8px">ابعته للخادم — مش هيتعرض تاني.</p>'); }
else toast('ماحصلش');
render();
}).catch(function(e){ toast(errMsg(e)); });
});
};
});
}).catch(function(e){ var box = document.getElementById('sa-v'); if(box) box.textContent = errMsg(e); });
}

function saReportsScreen(app){
var ym = (new Date()).toISOString().slice(0,7);
app.innerHTML = '<div class="sa-wrap">' + saHero('التقارير') + saNav('r') +
'<div class="card" style="margin-bottom:12px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:end">' +
'<div class="field" style="flex:1;min-width:130px"><label>الشهر</label><input type="month" id="sa-ym" value="' + ym + '"></div>' +
'<div class="field" style="flex:1;min-width:130px"><label>المرحلة</label><select id="sa-st">' +
STAGES.map(function(s){ return '<option value="' + s.code + '">' + esc(s.name) + '</option>'; }).join('') + '</select></div>' +
'<button class="btn primary" id="sa-show">اعرض</button></div></div>' +
'<div id="sa-rep"></div></div>';
saWire(app);
document.getElementById('sa-show').onclick = function(){
var m = document.getElementById('sa-ym').value || ym, st = document.getElementById('sa-st').value;
var box = document.getElementById('sa-rep');
box.innerHTML = '<div class="muted" style="padding:14px 4px">جاري التحميل…</div>';
rpc('sa_report', { p_auth: SA_TOK, p_stage: st, p_month: m }).then(function(d){
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var maxN = 1; (d.attendance||[]).forEach(function(x){ if(x.present > maxN) maxN = x.present; });
var bars = (d.attendance||[]).map(function(x){
var w = Math.round((x.present * 100) / maxN);
return '<div class="sa-bar"><span>' + esc(x.day) + '</span><div class="sa-bar-t"><i style="width:' + w + '%"></i></div><b>' + ar(x.present) + '</b></div>';
}).join('');
box.innerHTML = '<div class="grid g2 sa-stats" style="margin-bottom:12px">' +
saStatCard('مخدومين', d.students) + saStatCard('خدام', d.servants) +
saStatCard('افتقاد الشهر', d.followups) + saStatCard('متابعة أسبوعية', d.weekly) + '</div>' +
'<div class="card"><h2 class="sec" style="margin-top:0">الحضور في ' + esc(m) + '</h2>' +
(bars || '<div class="muted">مفيش حضور مسجل الشهر ده</div>') + '</div>' +
'<button class="btn" id="sa-print" style="width:100%;margin-top:12px">اطبع / PDF</button>';
var pb = document.getElementById('sa-print'); if(pb) pb.onclick = function(){ window.print(); };
}).catch(function(e){ box.textContent = errMsg(e); });
};
document.getElementById('sa-show').click();
}
function saLogScreen(app){
app.innerHTML = '<div class="sa-wrap">' + saHero('السجل والأرشيف') + saNav('l') +
'<div class="banner blue" style="margin-bottom:10px"><span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10" width="15" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span><div>سجل النشاط مقفول — مينفعش يتمسح ولا يتعدّل، حتى من المشرف العام.</div></div>' +
'<div id="sa-log"><div class="muted" style="padding:14px 4px">جاري التحميل…</div></div>' +
'<h2 class="sec">سلة المحذوفات</h2><div id="sa-arc"><div class="muted" style="padding:14px 4px">جاري التحميل…</div></div>' +
'<h2 class="sec">مسح شامل</h2>' +
'<div class="card" style="border:2px solid #9b1c1c;background:#fff7f7">' +
'<div class="muted" style="font-size:11.5px;line-height:1.7;margin:0 0 10px">مفيش تراجع بعد التنفيذ. كل عملية مسح بتتسجل في «سجل عمليات المسح» تحت، واللي بيتسجل هناك مش بيتمسح مع اللي بتمسحه.</div>' +
'<div class="row" style="gap:8px">' +
'<button class="btn" id="sa-clr-act" style="background:#9b1c1c;border-color:#9b1c1c;color:#fff">امسح سجل النشاط</button>' +
'<button class="btn" id="sa-clr-arc" style="background:#9b1c1c;border-color:#9b1c1c;color:#fff">امسح المحذوفات كلها</button>' +
'</div></div>' +
'<h2 class="sec">سجل عمليات المسح</h2><div id="sa-audit"><div class="muted" style="padding:10px 4px">جاري التحميل…</div></div></div>';
saWire(app);
function saDoubleAsk(t1, m1, t2, m2, label, fn){
askConfirm(t1, m1, 'أيوه، كمّل', function(){
askConfirm(t2, m2, label, fn);
});
}
var _ca = document.getElementById('sa-clr-act');
if(_ca) _ca.onclick = function(){
saDoubleAsk('مسح سجل النشاط — خطوة ١ من ٢', 'هيتشال سجل النشاط كله ومش هيرجع. متأكد؟', 'تأكيد أخير — خطوة ٢ من ٢', 'ده مسح نهائي لكل سجل النشاط. متأكد ١٠٠٪؟', 'امسح السجل للأبد', function(){
rpc('sa_clear_activity', { p_auth: SA_TOK }).then(function(r){
if(r && r.ok) toast('اتمسح ' + ar(r.cleared || 0) + ' سطر واتسجل في سجل عمليات المسح');
else toast((r && r.error) || 'ماحصلش');
render();
}).catch(function(e){ toast(errMsg(e)); });
});
};
var _cr = document.getElementById('sa-clr-arc');
if(_cr) _cr.onclick = function(){
saDoubleAsk('مسح المحذوفات كلها — خطوة ١ من ٢', 'هتتشال كل حاجة في سلة المحذوفات نهائي ومش هترجع. متأكد؟', 'تأكيد أخير — خطوة ٢ من ٢', 'ده مسح نهائي لكل المحذوفات. متأكد ١٠٠٪؟', 'امسح المحذوفات للأبد', function(){
rpc('sa_clear_archive', { p_auth: SA_TOK }).then(function(r){
if(r && r.ok) toast('اتمسح ' + ar(r.cleared || 0) + ' عنصر واتسجل في سجل عمليات المسح');
else toast((r && r.error) || 'ماحصلش');
render();
}).catch(function(e){ toast(errMsg(e)); });
});
};
rpc('sa_audit_list', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-audit'); if(!box) return;
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var rows = (d.rows || []).map(function(x){
return '<tr><td class="muted" style="font-size:11px;white-space:nowrap">' + esc(fmtDT(x.at)) + '</td><td>' + esc(x.actor || '') + '</td><td>' + esc(x.action || '') + '</td><td class="muted">' + esc(x.detail || '') + '</td></tr>';
}).join('');
box.innerHTML = '<div class="card" style="padding:0;overflow:auto;max-height:260px"><table class="tbl"><thead><tr><th>الوقت</th><th>مين</th><th>عمل إيه</th><th>تفاصيل</th></tr></thead><tbody>' + (rows || '<tr><td colspan="4" class="muted">مفيش عمليات مسح</td></tr>') + '</tbody></table></div>';
}).catch(function(e){ var b = document.getElementById('sa-audit'); if(b) b.textContent = errMsg(e); });
rpc('sa_activity', { p_auth: SA_TOK, p_limit: 200 }).then(function(d){
var box = document.getElementById('sa-log'); if(!box) return;
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var rows = (d.rows||[]).map(function(x){
return '<tr><td class="muted" style="font-size:11.5px;white-space:nowrap">' + esc(fmtDT(x.at)) + '</td><td>' + esc(x.actor||'') + '</td><td>' + esc(x.action||'') + '</td><td class="muted">' + esc(x.detail||'') + '</td></tr>';
}).join('');
box.innerHTML = '<div class="muted" style="margin-bottom:8px">' + ar(d.count||0) + ' حركة (أحدث ٢٠٠)</div>' +
'<div class="card" style="padding:0;overflow:auto;max-height:420px"><table class="tbl"><thead><tr><th>الوقت</th><th>مين</th><th>عمل إيه</th><th>تفاصيل</th></tr></thead><tbody>' + (rows||'<tr><td colspan="4" class="muted">فاضي</td></tr>') + '</tbody></table></div>';
}).catch(function(e){ var b=document.getElementById('sa-log'); if(b) b.textContent = errMsg(e); });
rpc('sa_archive_list', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-arc'); if(!box) return;
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var rows = (d.rows||[]).map(function(x){
return '<tr><td>' + esc(x.label||'') + '</td><td>' + esc(x.kind||'') + '</td><td class="muted" style="font-size:11.5px">' + esc(x.deleted_by||'') + '</td>' +
'<td class="muted" style="font-size:11.5px;white-space:nowrap">' + esc(x.deleted_at ? fmtDT(x.deleted_at) : '') + '</td>' +
'<td><button class="btn small" data-sa-res="' + x.id + '">استرجاع</button> <button class="btn small" data-sa-purge="' + x.id + '" style="color:#a13a3a;border-color:#e6b7b7">امسح فورًا</button></td></tr>';
}).join('');
box.innerHTML = '<div class="muted" style="margin-bottom:8px">' + ar(d.count||0) + ' عنصر في الأرشيف</div>' +
'<div class="card" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>الاسم</th><th>النوع</th><th>اتحذف بواسطة</th><th>الوقت</th><th></th></tr></thead><tbody>' + (rows||'<tr><td colspan="5" class="muted">الأرشيف فاضي</td></tr>') + '</tbody></table></div>';
box.querySelectorAll('[data-sa-res]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-sa-res');
askConfirm('استرجاع', 'هيرجع العنصر ده زي ما كان. متأكد؟', 'استرجع', function(){
rpc('sa_archive_restore', { p_auth: SA_TOK, p_id: Number(id) }).then(function(r){
if(r && r.ok) toast('اترجع'); else toast((r && r.error) || 'ماحصلش');
render();
}).catch(function(e){ toast(errMsg(e)); });
});
};
});
box.querySelectorAll('[data-sa-purge]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-sa-purge');
askConfirm('مسح نهائي — خطوة ١ من ٢', 'هيتمسح من الأرشيف خالص ومش هيرجع تاني، ومفيش استرجاع بعد كده. متأكد؟', 'أيوه، كمّل', function(){
askConfirm('تأكيد أخير — خطوة ٢ من ٢', 'ده مسح نهائي للأبد ومش بيتحفظ منه نسخة. متأكد ١٠٠٪؟', 'امسح فورًا للأبد', function(){
rpc('sa_archive_purge', { p_auth: SA_TOK, p_id: Number(id) }).then(function(r){
if(r && r.ok) toast('اتمسح نهائي واتسجل في سجل النشاط'); else toast((r && r.error) || 'ماحصلش');
render();
}).catch(function(e){ toast(errMsg(e)); });
});
});
};
});
}).catch(function(e){ var b=document.getElementById('sa-arc'); if(b) b.textContent = errMsg(e); });
}
function saSettingsScreen(app){
app.innerHTML = '<div class="sa-wrap">' + saHero('الإعدادات') + saNav('g') +
'<div class="card" style="margin-bottom:12px"><h2 class="sec" style="margin-top:0">رسالة أبونا</h2>' +
'<div id="sa-fa"><div class="muted">جاري التحميل…</div></div></div>' +
'<div class="card" style="margin-bottom:12px"><h2 class="sec" style="margin-top:0">جيميل الإدارة</h2>' +
'<div class="muted" style="font-size:12px;margin-bottom:8px">الجيميل الوحيد اللي يقدر يفتح صفحة «الإدارة» (مع الباسورد). التغيير بيسري على طول من غير نشر.</div>' +
'<div class="field"><input id="sa-em" dir="ltr" type="email" placeholder="name@gmail.com" autocomplete="off"></div>' +
'<button class="btn primary" id="sa-em-save" style="width:100%">حفظ الجيميل</button></div>' +
'<div class="card"><h2 class="sec" style="margin-top:0">إعدادات الموقع</h2><div id="sa-set"><div class="muted">جاري التحميل…</div></div></div></div>';
saWire(app);
rpc('sa_allowed_email', { p_auth: SA_TOK }).then(function(em){
var i = document.getElementById('sa-em'); if(i) i.value = em || '';
}).catch(function(){});
document.getElementById('sa-em-save').onclick = function(){
var i = document.getElementById('sa-em'); var v = ((i && i.value) || '').trim();
if(v.indexOf('@') < 1 || v.indexOf('.') < 3){ toast('اكتب جيميل صح'); return; }
var b = this; b.disabled = true; b.textContent = 'بيحفظ…';
rpc('sa_set_allowed_email', { p_auth: SA_TOK, p_email: v }).then(function(ok){
b.disabled = false; b.textContent = 'حفظ الجيميل'; toast(okTrue(ok) ? 'اتحفظ — الجيميل الجديد هو اللي بيفتح الإدارة' : 'ماحصلش');
}).catch(function(e){ b.disabled = false; b.textContent = 'حفظ الجيميل'; toast(errMsg(e)); });
};
rpc('sa_settings_get', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-fa'); if(!box) return;
var map = {}; ((d && d.rows) || []).forEach(function(x){ map[String(x.key)] = String(x.val || ''); });
var STG = [['primary','ابتدائي'],['prep','إعدادي'],['sec','ثانوي'],['uni','جامعة وخريجين']];
box.innerHTML = STG.map(function(s){
return '<div class="field"><label>' + s[1] + '</label><textarea data-sa-fst="' + s[0] + '" rows="2" style="width:100%;padding:8px;border:1px solid #ddd;border-radius:10px;font-family:inherit;font-size:12.5px">' + esc(map['father_msg_' + s[0]] || '') + '</textarea></div>';
}).join('') +
'<button class="btn primary" id="sa-fsave" style="width:100%;margin-top:4px">حفظ رسائل المراحل</button>' +
'<div class="muted" style="margin-top:6px;font-size:11px">المرحلة اللي ملهاش رسالة بتاخد الرسالة العامة اللي فوق.</div>';
document.getElementById('sa-fsave').onclick = function(){
var b = this; b.disabled = true; b.textContent = 'بيحفظ…';
var items = [].slice.call(box.querySelectorAll('[data-sa-fst]'));
var n = 0, fail = 0;
function next(){
if(n >= items.length){ b.disabled = false; b.textContent = 'حفظ رسائل المراحل'; toast(fail ? 'فيه مرحلة ماحفظتش — جرّب تاني' : 'اتحفظت'); return; }
var el = items[n++];
rpc('sa_set_setting', { p_auth: SA_TOK, p_key: 'father_msg_' + el.getAttribute('data-sa-fst'), p_val: el.value || '' })
.then(function(ok){ if(!okTrue(ok)) fail++; next(); })
.catch(function(){ fail++; next(); });
}
next();
};
}).catch(function(e){ var b=document.getElementById('sa-fa'); if(b) b.textContent = errMsg(e); });
rpc('sa_settings_get', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-set'); if(!box) return;
var SA_SECRET_RE = /(secret|token|hash|pass|key)/i;
var rows = ((d && d.rows) || []).map(function(x){
var isSec = SA_SECRET_RE.test(String(x.key || ''));
return '<tr><td dir="ltr" style="text-align:right">' + esc(x.key) + '</td><td class="muted" style="font-size:11.5px;word-break:break-all">' +
(isSec ? ('•••••••• <button class="btn small ghost" type="button" data-sa-sec="' + esc(x.key) + '" style="margin-inline-start:6px">غيّره</button>') : esc(String(x.val||'').slice(0,80))) +
'</td></tr>';
}).join('');
box.innerHTML = '<div class="card" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>المفتاح</th><th>القيمة</th></tr></thead><tbody>' + (rows||'<tr><td colspan="2" class="muted">فاضي</td></tr>') + '</tbody></table></div>' +
'<div class="muted" style="margin-top:10px;font-size:12px">أسماء المراحل وأيقوناتها وفتح/قفل التسجيل ووضع الصيانة بتتحكم من الكارت اللي تحت.</div>';
box.querySelectorAll('[data-sa-sec]').forEach(function(bt){
bt.onclick = function(){
var k = bt.getAttribute('data-sa-sec');
var v = prompt('القيمة الجديدة لـ ' + k + '؟');
if(v === null) return;
if(!String(v).trim()){ toast('فاضية'); return; }
rpc('sa_set_setting', { p_auth: SA_TOK, p_key: k, p_val: String(v).trim() }).then(function(ok){ toast(okTrue(ok) ? 'اتغير' : 'ماحصلش'); }).catch(function(e){ toast(errMsg(e)); });
};
});
}).catch(function(e){ var b=document.getElementById('sa-set'); if(b) b.textContent = errMsg(e); });
}

function saBackupScreen(app){
app.innerHTML = '<div class="sa-wrap">' + saHero('النسخ الاحتياطي') + saNav('b') +
'<button class="btn primary" id="sa-bmake" style="width:100%;margin-bottom:12px">اعمل نسخة احتياطية دلوقتي</button>' +
'<div id="sa-bk"><div class="muted" style="padding:14px 4px">جاري التحميل…</div></div></div>';
saWire(app);
rpc('sa_backup_list', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-bk'); if(!box) return;
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var rows = (d.rows||[]).map(function(x){
var c = x.counts || {};
return '<tr><td>#' + x.id + '</td><td class="muted" style="font-size:11.5px;white-space:nowrap">' + esc(fmtDT(x.at)) + '</td>' +
'<td class="muted" style="font-size:11.5px">' + ar(c.students||0) + ' مخدوم · ' + ar(c.attendance||0) + ' حضور · ' + ar(c.servants||0) + ' خادم</td>' +
'<td class="muted" style="font-size:11.5px">' + Math.round((x.bytes||0)/1024) + ' ك.ب</td>' +
'<td style="white-space:nowrap"><button class="btn small" data-sa-dl="' + x.id + '">تحميل</button> ' +
'<button class="btn small ghost" data-sa-rs="' + x.id + '">استرجاع</button></td></tr>';
}).join('');
box.innerHTML = '<div class="muted" style="margin-bottom:8px">' + ar(d.count||0) + ' نسخة محفوظة</div>' +
'<div class="card" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>#</th><th>الوقت</th><th>المحتوى</th><th>الحجم</th><th></th></tr></thead><tbody>' +
(rows || '<tr><td colspan="5" class="muted">مفيش نسخ لسه</td></tr>') + '</tbody></table></div>' +
'<div class="muted" style="margin-top:10px;font-size:12px">الاسترجاع بيضيف أي سطر ناقص بس — مش بيمسح أي حاجة موجودة.</div>';
box.querySelectorAll('[data-sa-dl]').forEach(function(b){
b.onclick = function(){
var id = Number(b.getAttribute('data-sa-dl'));
rpc('sa_backup_get', { p_auth: SA_TOK, p_id: id }).then(function(r){
if(!r || !r.ok){ toast('ماحصلش'); return; }
try{
var blob = new Blob([JSON.stringify(r.payload)], { type: 'application/json' });
var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
a.download = 'madaraes-backup-' + id + '.json'; document.body.appendChild(a); a.click();
setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}catch(e){ toast('التحميل مش متاح هنا'); }
}).catch(function(e){ toast(errMsg(e)); });
};
});
box.querySelectorAll('[data-sa-rs]').forEach(function(b){
b.onclick = function(){
var id = Number(b.getAttribute('data-sa-rs'));
var v = prompt('للاسترجاع اكتب كلمة: استرجاع');
if(v === null) return;
rpc('sa_backup_restore', { p_auth: SA_TOK, p_id: id, p_confirm: v }).then(function(r){
if(r && r.ok){ toast('اترجع — اتضاف: ' + JSON.stringify(r.added)); }
else toast((r && r.error) || 'ماحصلش');
render();
}).catch(function(e){ toast(errMsg(e)); });
};
});
}).catch(function(e){ var box = document.getElementById('sa-bk'); if(box) box.textContent = errMsg(e); });
}
function saWhatsScreen(app){
app.innerHTML = '<div class="sa-wrap">' + saHero('رسائل واتساب') + saNav('w') +
'<div class="card" style="margin-bottom:12px">' +
'<div class="row" style="gap:8px;flex-wrap:wrap;align-items:end">' +
'<div class="field" style="flex:1;min-width:130px"><label>المجموعة</label><select id="sa-wg">' +
'<option value="all">كل الخدامين</option><option value="amanah">أمناء الخدمة</option>' +
'<option value="stage">خدام مرحلة</option><option value="absent">الغايبين</option></select></div>' +
'<div class="field" style="flex:1;min-width:130px"><label>المرحلة</label><select id="sa-ws">' +
STAGES.map(function(s){ return '<option value="' + s.code + '">' + esc(s.name) + '</option>'; }).join('') + '</select></div>' +
'<button class="btn primary" id="sa-wgo">هات الأسماء</button></div>' +
'<div class="field" style="margin-top:10px"><label>الرسالة</label><textarea id="sa-wm" rows="3" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:12px;font-family:inherit">السلام ونعمة. تذكير بموعد خدمة بكرة إن شاء الله.</textarea></div>' +
'<div class="muted" style="font-size:12px">مفيش حاجة بتتبعت لوحدها — إنت اللي بتدوس إرسال لكل واحد.</div></div>' +
'<div id="sa-wl"></div></div>';
saWire(app);
document.getElementById('sa-wgo').onclick = function(){
var g = document.getElementById('sa-wg').value, st = document.getElementById('sa-ws').value;
var msg = document.getElementById('sa-wm').value || '';
var box = document.getElementById('sa-wl');
box.innerHTML = '<div class="muted" style="padding:14px 4px">جاري التحميل…</div>';
rpc('sa_whatsapp', { p_auth: SA_TOK, p_group: g, p_stage: st }).then(function(d){
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var rows = (d.people||[]).map(function(p){
var ph = String(p.phone||'').replace(/[^0-9]/g, '');
if(ph.indexOf('0') === 0) ph = '20' + ph.slice(1);
var url = 'https://wa.me/' + ph + '?text=' + encodeURIComponent('يا ' + (p.name||'') + '، ' + msg);
return '<tr><td>' + esc(p.name||'') + '</td><td dir="ltr" class="muted" style="font-size:11.5px;text-align:right">' + esc(p.phone||'') + '</td>' +
'<td><a class="btn small" href="' + esc(url) + '" target="_blank" rel="noopener">افتح واتساب</a></td></tr>';
}).join('');
box.innerHTML = '<div class="muted" style="margin-bottom:8px">' + ar(d.count||0) + ' شخص</div>' +
'<div class="card" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>الاسم</th><th>الموبايل</th><th></th></tr></thead><tbody>' +
(rows || '<tr><td colspan="3" class="muted">مفيش حد في المجموعة دي</td></tr>') + '</tbody></table></div>';
}).catch(function(e){ box.textContent = errMsg(e); });
};
}


/* ===== فحص البيانات: كشف المكرر + مراجعة قراءات الجمعة (اتنقلوا هنا من أدمن ابتدائي) ===== */
function saNormName(x){
return String(x || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627')
.replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').replace(/\s+/g, ' ').trim();
}
function saEdit(a, b){
if(a === b) return 0;
var m = a.length, n = b.length, i, j, prev = [], cur;
if(!m) return n; if(!n) return m;
for(j = 0; j <= n; j++) prev[j] = j;
for(i = 1; i <= m; i++){
cur = [i];
for(j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a.charAt(i-1) === b.charAt(j-1) ? 0 : 1));
prev = cur;
}
return prev[n];
}
function saNameParts(x){
var t = saNormName(x) ? saNormName(x).split(' ') : [];
return { first: t[0] || '', father: t[1] || '', family: t.length >= 3 ? t[t.length - 1] : '' };
}
function saTokEq(a, b){
if(!a || !b) return false;
if(a === b) return 0;
if(Math.min(a.length, b.length) < 3) return -1;
return saEdit(a, b) <= 1 ? 1 : -1;
}
function saDupFind(list){
var pairs = [], i, j;
for(i = 0; i < list.length; i++){
for(j = i + 1; j < list.length; j++){
var A = list[i], B = list[j];
if(!A || !B || A.cls !== B.cls) continue;
var pa = saNameParts(A.name), pb = saNameParts(B.name);
if(saTokEq(pa.first, pb.first) < 0) continue;
if(saTokEq(pa.father, pb.father) < 0) continue;
var soft = saTokEq(pa.first, pb.first) === 1 || saTokEq(pa.father, pb.father) === 1;
if(pa.family && pb.family){
var f3 = saTokEq(pa.family, pb.family);
if(f3 < 0) continue;
if(f3 === 1) soft = true;
}
var why = 'الاسم الأول واسم الأب' + (pa.family && pb.family ? ' واسم العائلة' : '') + ' متطابقين' + ((pa.family && pb.family) ? '' : ' (اسم العائلة ناقص في واحد منهم)');
if(soft) why += ' · فيه فرق حرف واحد في الاسم';
pairs.push({ a: A, b: B, why: why });
}
}
return pairs;
}
function saClsTxt(x){
var t = '';
try{ var c = classInfo(x.cls); t = (c && c.name) ? c.name : (x.cls || ''); }catch(e){ t = x.cls || ''; }
if(x.sec === 'boys') t += ' — أولاد';
else if(x.sec === 'girls') t += ' — بنات';
return t;
}
function saStageName(x){ return x === 'prep' ? 'إعدادي' : 'ابتدائي'; }
function saStageClasses(st){
var out = [];
try{ (CFG && CFG.classes || []).forEach(function(c){ if((c.stage || 'primary') === st) out.push(c.code); }); }catch(e){}
return out;
}

/* ===== باسوردات الفصول — بالمرحلة، تغيير بس (مفيش قراءة للباسورد) ===== */
function saAdmPassCard(stage){
if(stage === 'prep') return '';
return '<div class="card" style="margin-bottom:12px"><b style="font-size:14.5px">باسورد الأدمن — ' + saStName(stage) + '</b>' +
'<div class="muted" style="font-size:11.5px;margin:6px 0 10px">بيتغير بكتابة الباسورد الحالي. مفيش قراءة لأي باسورد.</div>' +
'<div class="field"><label>الباسورد الحالي</label><input id="sa-ap-old" type="password" autocomplete="current-password"></div>' +
'<div class="field"><label>الباسورد الجديد</label><input id="sa-ap-new" type="password" autocomplete="new-password"></div>' +
'<div class="field"><label>تأكيد الباسورد الجديد</label><input id="sa-ap-new2" type="password" autocomplete="new-password"></div>' +
'<button class="btn primary" id="sa-ap-save" style="width:100%">غيّر باسورد الأدمن</button></div>';
}
function saJokerCard(){
return '<div class="card"><b style="font-size:14.5px">باسورد الجوكر</b>' +
'<div class="muted" style="font-size:11.5px;margin:6px 0 10px">باسورد واحد بيفتح أي فصل وصفحة الأدمن. مفيش قراءة لأي باسورد.</div>' +
'<div class="field"><label>باسورد الجوكر الجديد</label><input id="sa-jk-pass" type="password" autocomplete="new-password" placeholder="٤ حروف على الأقل"></div>' +
'<button class="btn primary" id="sa-jk-save" style="width:100%">حفظ باسورد الجوكر</button></div>';
}
var SA_STS = [['primary','ابتدائي'],['prep','إعدادي'],['sec','ثانوي'],['uni','جامعة وخريجين']];
function saStName(st){ for(var i=0;i<SA_STS.length;i++) if(SA_STS[i][0] === st) return SA_STS[i][1]; return 'ابتدائي'; }
function saPasswordsScreen(app, stage){
stage = SA_STS.some(function(x){ return x[0] === stage; }) ? stage : 'primary';
app.innerHTML = '<div class="sa-wrap">' + saHero('باسوردات المراحل') + saNav('p') +
'<div class="sa-switch">' +
SA_STS.map(function(x){ return '<a class="sa-sw' + (stage === x[0] ? ' on' : '') + '" href="#/sa/p/' + x[0] + '">' + x[1] + '</a>'; }).join('') +
'</div>' +
'<div class="muted" style="font-size:12px;line-height:1.9;margin:0 0 12px">الباسوردات بتتغير من هنا بس — مفيش أي حاجة بتقرا الباسورد القديم. الباسورد اللي بتكتبه هو الجديد على طول.</div>' +
'<div id="sa-pw"><div class="muted" style="padding:14px 4px">جاري التحميل…</div></div></div>';
saWire(app);
rpc('sa_classes_status', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-pw'); if(!box) return;
if(!d || !d.ok){ box.textContent = (d && d.error) || 'ماحصلش'; return; }
var byCode = {};
(d.classes || []).forEach(function(x){ byCode[x.code] = x; });
var cls = saStageClasses(stage);
if(!cls.length){ box.innerHTML = '<div class="muted">مفيش فصول معروفة للمرحلة دي.</div>'; return; }
box.innerHTML = cls.map(function(code){
var c = byCode[code] || {};
var nm = code;
try{ nm = (classInfo(code) || {}).name || code; }catch(e){ nm = code; }
function row(kind, label, saved){
return '<div class="field" style="margin-top:10px"><label>' + label + '</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="password" data-sa-pc="' + esc(code) + '" data-sa-pk="' + kind + '" autocomplete="new-password" placeholder="' + (saved ? '••••••' : '٤ حروف على الأقل') + '" style="flex:1;min-width:0">' +
'<button class="btn small ' + (saved ? 'ghost' : 'primary') + '" type="button" data-sa-pb="' + esc(code) + '|' + kind + '">' + (saved ? 'تغيير' : 'حفظ') + '</button>' +
'</div></div>';
}
return '<div class="card" style="margin-bottom:12px">' +
'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
'<b style="font-size:14.5px">' + esc(nm) + '</b>' +
'<span style="border-radius:999px;padding:1px 9px;font-size:11px;font-weight:800;' + (c.entry ? 'background:#e8f5ec;color:#1f6b3b' : 'background:#fbf0d2;color:#8a5a00') + '">' + (c.entry ? 'جاهز' : 'لسه مقفول') + '</span>' +
'</div>' +
row('entry', 'باسورد الدخول', !!c.entry) +
row('edit', 'باسورد الإضافة والتعديل', !!c.edit) +
'</div>';
}).join('') + saAdmPassCard(stage) + saJokerCard();
box.querySelectorAll('[data-sa-pb]').forEach(function(bt){
bt.onclick = function(){
var parts = bt.getAttribute('data-sa-pb').split('|');
var inp = box.querySelector('input[data-sa-pc="' + parts[0] + '"][data-sa-pk="' + parts[1] + '"]');
var v = ((inp && inp.value) || '').trim();
if(v.length < 4){ toast('٤ حروف على الأقل'); if(inp) inp.focus(); return; }
bt.disabled = true;
rpc('sa_class_pass_set', { p_auth: SA_TOK, p_class: parts[0], p_kind: parts[1], p_pass: v }).then(function(ok){
bt.disabled = false;
toast(okTrue(ok) ? 'اتحفظ' : 'ماحصلش');
if(okTrue(ok)){ try{ inp.value = ''; }catch(e){} render(); }
}).catch(function(e){ bt.disabled = false; toast(errMsg(e)); });
};
});
var apb = document.getElementById('sa-ap-save');
if(apb) apb.onclick = function(){
var o = ((document.getElementById('sa-ap-old') || {}).value || '');
var n1 = ((document.getElementById('sa-ap-new') || {}).value || '');
var n2 = ((document.getElementById('sa-ap-new2') || {}).value || '');
if(!o){ toast('اكتب الباسورد الحالي'); return; }
if(n1.length < 6){ toast('الباسورد الجديد ٦ حروف على الأقل'); return; }
if(n1 !== n2){ toast('التأكيد مش مطابق'); return; }
apb.disabled = true; apb.textContent = 'بيغيّر…';
var call = (stage === 'sec' || stage === 'uni')
? rpc('admin_set_password_stage', { p_stage: stage, p_old: o, p_new: n1 })
: rpc('admin_set_password', { p_old: o, p_new: n1 });
call.then(function(ok){
apb.disabled = false; apb.textContent = 'غيّر باسورد الأدمن';
toast(okTrue(ok) ? 'اتغير باسورد الأدمن' : 'الباسورد الحالي غلط');
if(okTrue(ok)){ ['sa-ap-old','sa-ap-new','sa-ap-new2'].forEach(function(id){ var el = document.getElementById(id); if(el) el.value = ''; }); }
}).catch(function(e){ apb.disabled = false; apb.textContent = 'غيّر باسورد الأدمن'; toast(errMsg(e)); });
};
var jkb = document.getElementById('sa-jk-save');
if(jkb) jkb.onclick = function(){
var inp = document.getElementById('sa-jk-pass');
var v = ((inp && inp.value) || '').trim();
if(v.length < 4){ toast('٤ حروف على الأقل'); if(inp) inp.focus(); return; }
jkb.disabled = true; jkb.textContent = 'بيحفظ…';
rpc('sa_set_master', { p_auth: SA_TOK, p_pass: v }).then(function(ok){
jkb.disabled = false; jkb.textContent = 'حفظ باسورد الجوكر';
toast(okTrue(ok) ? 'اتحفظ باسورد الجوكر' : 'ماحصلش');
if(okTrue(ok) && inp) inp.value = '';
}).catch(function(e){ jkb.disabled = false; jkb.textContent = 'حفظ باسورد الجوكر'; toast(errMsg(e)); });
};
}).catch(function(e){ var box = document.getElementById('sa-pw'); if(box) box.textContent = errMsg(e); });
}

function saChecksScreen(app, stage){
stage = (stage === 'prep') ? 'prep' : 'primary';
app.innerHTML = '<div class="sa-wrap">' + saHero('فحص البيانات') + saNav('x') +
'<div class="sa-switch">' +
'<a class="sa-sw' + (stage === 'primary' ? ' on' : '') + '" href="#/sa/x/primary">ابتدائي</a>' +
'<a class="sa-sw' + (stage === 'prep' ? ' on' : '') + '" href="#/sa/x/prep">إعدادي</a>' +
'</div>' +
'<h2 class="sec">' + saStageName(stage) + ' — كشف المكرر</h2>' +
'<div class="card">' +
'<div class="muted" style="font-size:12px;line-height:1.9;margin-bottom:12px">بيدوّر جوه فصول ' + saStageName(stage) + ' بس على نفس المخدوم متسجل مرتين في نفس الفصل: الاسم الأول + اسم الأب + اسم العائلة متطابقين (أو فرق حرف واحد). اختلاف الاسم الأول أو اسم العائلة = شخص مختلف، والأخوات مش تكرار.</div>' +
'<button class="btn primary" id="sa-dup" style="width:100%">اعرض الاشتباه</button>' +
'<div id="sa-dup-out" style="margin-top:12px"></div>' +
'<div class="muted" style="font-size:11px;margin-top:10px">عرض بس — مفيش دمج ولا حذف من هنا.</div>' +
'</div>' +
'<h2 class="sec">' + saStageName(stage) + ' — نسخة على جهازك</h2>' +
'<div class="card">' +
'<div class="muted" id="sa-bkline" style="font-size:12px;line-height:1.9;margin-bottom:10px">بيحمّل نسخة كاملة من فصول ' + saStageName(stage) + ' على الجهاز ده (ملف واحد).</div>' +
'<button class="btn primary" id="sa-bk-dev" style="width:100%">نزّل نسخة ' + saStageName(stage) + '</button>' +
'<a class="btn" href="d-2f7c9.html" target="_blank" rel="noopener" style="width:100%;margin-top:8px;text-align:center;text-decoration:none">نسخة تجريبية للتدريب</a>' +
'</div>' +
'<h2 class="sec">' + saStageName(stage) + ' — مراجعة قراءات الجمعة</h2>' +
'<div class="card">' +
'<div class="muted" style="font-size:12px;line-height:1.9;margin-bottom:12px">بيفحص كل جمعة من الجاي لحد آخر الجدول: سجل كامل، ولا ناقص السنكسار، ولا فاضي، ولا مفيش سجل خالص. (القراءات واحدة للخدمة كلها.)</div>' +
'<button class="btn" id="fr-rev-btn" style="width:100%">اعرض المراجعة</button>' +
'<div id="fr-rev" style="margin-top:12px"></div>' +
'</div></div>';
saWire(app);
(function(){
var ln = document.getElementById('sa-bkline');
var last = null;
try{ last = localStorage.getItem('ss.sa.bkat.' + stage); }catch(e){ last = null; }
if(ln && last){
var days = (Date.now() - new Date(last).getTime()) / 86400000;
ln.innerHTML = (days > 7 ? '<b style="color:#a33a3a">آخر نسخة للـ' + saStageName(stage) + ' على الجهاز ده من ' + ar(Math.round(days)) + ' يوم.</b> ' : 'آخر نسخة: ' + esc(fmtDT(last)) + '. ') + 'لو مش متأكد إن عندك نسخة حديثة، نزّل واحدة دلوقتي.';
}
})();
document.getElementById('sa-dup').onclick = function(){
var b = this, box = document.getElementById('sa-dup-out');
b.disabled = true; b.textContent = 'بيدوّر…';
box.innerHTML = '<div class="muted" style="font-size:12px">بيقرأ المخدومين…</div>';
rpc('sa_dup_students', { p_auth: SA_TOK }).then(function(d){
b.disabled = false; b.textContent = 'اعرض الاشتباه';
if(!d || !d.ok){ box.innerHTML = '<div class="muted" style="font-size:12px">' + esc((d && d.error) || 'مش قادر أجيب البيانات') + '</div>'; return; }
var list = (d.students || []).filter(function(x){ return x.stage === stage; });
var pairs = [];
try{ pairs = saDupFind(list); }catch(e){ box.innerHTML = '<div class="muted" style="font-size:12px">حصل خطأ في الحساب.</div>'; return; }
if(!pairs.length){ box.innerHTML = '<div style="border:1px solid #bfe3ca;background:#f4fbf6;border-radius:12px;padding:10px 12px;font-size:13px;font-weight:800">مفيش اشتباه — اتفحص ' + ar(list.length) + ' مخدوم في ' + saStageName(stage) + '.</div>'; return; }
box.innerHTML = '<div class="muted" style="font-size:12px;margin-bottom:8px">' + ar(pairs.length) + ' اشتباه من ' + ar(list.length) + ' مخدوم</div>' +
pairs.slice(0, 60).map(function(x){
return '<div style="border:1px solid #ece5d6;border-radius:12px;padding:10px 12px;margin-bottom:8px;background:#fffdf8">' +
'<div style="font-size:13.5px;font-weight:800">' + esc(x.a.name || '') + '</div>' +
'<div class="muted" style="font-size:11px;margin-bottom:7px">' + esc(saClsTxt(x.a)) + '</div>' +
'<div style="font-size:13.5px;font-weight:800">' + esc(x.b.name || '') + '</div>' +
'<div class="muted" style="font-size:11px;margin-bottom:7px">' + esc(saClsTxt(x.b)) + '</div>' +
'<div style="font-size:11.5px;color:#8a6a1e;line-height:1.8">' + esc(x.why) + '</div>' +
'</div>';
}).join('') + (pairs.length > 60 ? '<div class="muted" style="font-size:12px">فيه أكتر من ٦٠ — بيتعرض أول ٦٠.</div>' : '');
}).catch(function(e){
b.disabled = false; b.textContent = 'اعرض الاشتباه';
box.innerHTML = '<div class="muted" style="font-size:12px">' + esc(errMsg(e)) + '</div>';
});
};
document.getElementById('sa-bk-dev').onclick = function(){
var b = this, cls = saStageClasses(stage), i = 0, dump = { at: new Date().toISOString(), site: 'madaraesalahad', stage: stage, classes: [] };
if(!cls.length){ toast('مفيش فصول معروفة للمرحلة دي'); return; }
b.disabled = true;
function step(){
if(i >= cls.length){
b.disabled = false; b.textContent = 'نزّل نسخة ' + saStageName(stage);
try{
var blob = new Blob([JSON.stringify(dump)], { type: 'application/json' });
var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
a.download = 'madaraes-' + stage + '-' + new Date().toISOString().slice(0, 10) + '.json';
document.body.appendChild(a); a.click();
setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
try{ localStorage.setItem('ss.sa.bkat.' + stage, new Date().toISOString()); }catch(e){}
toast('اتنزّلت نسخة ' + saStageName(stage) + ' — ' + ar(dump.classes.length) + ' فصل');
}catch(e){ toast('التحميل مش متاح هنا'); }
return;
}
var code = cls[i++];
b.textContent = 'بيجهّز ' + ar(i) + ' من ' + ar(cls.length) + '…';
rpc('sa_class_data', { p_auth: SA_TOK, p_class: code }).then(function(d){
if(d && d.ok){ dump.classes.push({ class: code, data: d }); }
step();
}).catch(function(){ step(); });
}
step();
};
}

function renderSA(sub, arg){
var app = document.getElementById('app');
if(!SA_TOK){ return saLoginScreen(app); }
if(sub === 'v'){ return saServantsScreen(app, arg); }
if(sub === 'r'){ return saReportsScreen(app); }
if(sub === 'x'){ return saChecksScreen(app, arg); }
if(sub === 'p'){ return saPasswordsScreen(app, arg); }
if(sub === 'l'){ return saLogScreen(app); }
if(sub === 'g'){ return saSettingsScreen(app); }
if(sub === 'b'){ return saBackupScreen(app); }
if(sub === 'w'){ return saWhatsScreen(app); }
if(sub === 'c' && arg){ return saClassScreen(app, arg); }
if(sub === 's' && arg){ return saStageScreen(app, arg); }
return saOverviewScreen(app);
}


window.__saSetSetting = function(k, v){ try{ return rpc('sa_set_setting', { p_auth: SA_TOK, p_key: String(k), p_val: String(v) }); }catch(e){ return Promise.reject(e); } };
window.__saRender = renderSA;
window.__saReady = true;
})();
