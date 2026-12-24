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
b.innerHTML = '<div class="banner blue" style="margin-bottom:10px"><span>⚠️</span><div>مش قادر أوصل للسيرفر دلوقتي. اتأكد من النت وجرّب تاني.</div></div>' +
'<button class="btn primary" id="sa-retry" style="width:100%">جرّب تاني</button>';
var rb = document.getElementById('sa-retry');
if(rb) rb.onclick = function(){ try{ render(); }catch(_e){} };
});
}
/* الدخول: جيميل واحد مسموح (من السيرفر) + باسورد المشرف العام */
function saEmailGate(ready){
var body = document.getElementById('sa-body'); if(!body) return;
var tok = null;
try{ tok = authTok ? authTok() : null; }catch(e){ tok = null; }
if(!tok || !tok.access_token){
body.innerHTML = '<div class="muted" style="margin-bottom:12px;font-size:13px">الدخول بحساب جوجل المسموح، وبعدها باسورد المشرف العام.</div>' +
'<button class="btn primary" id="sa-g" style="width:100%">الدخول بحساب جوجل</button>';
var g = document.getElementById('sa-g');
if(g) g.onclick = function(){ try{ localStorage.setItem('ss.sa.back.v1','1'); }catch(e){} location.href = (googleUrl ? googleUrl() : location.href); };
return;
}
saCall('sa_whoami', {}).then(function(w){
var b2 = document.getElementById('sa-body'); if(!b2) return;
var em = (w && w.email) || '';
if(!w || !w.allowed){
b2.innerHTML = '<div class="banner blue" style="margin-bottom:12px"><span>⚠️</span><div>الحساب ده مش مسموح' + (em ? ' — <span dir="ltr">' + esc(em) + '</span>' : '') + '.</div></div>' +
'<button class="btn primary" id="sa-switch" style="width:100%">الدخول بجيميل تاني</button>';
var sw = document.getElementById('sa-switch');
if(sw) sw.onclick = function(){ try{ setAuthTok(null); }catch(e){} saEmailGate(ready); };
return;
}
if(!ready){
b2.innerHTML = '<div class="banner blue" style="margin-bottom:12px"><span>🔐</span><div>أول مرة: اختار باسورد المشرف العام (٨ حروف على الأقل).</div></div>' +
'<div class="muted" style="margin-bottom:10px" dir="ltr">' + esc(em) + '</div>' +
'<div class="field"><label>الباسورد الجديد</label><input id="sa-pw1" type="password" autocomplete="new-password"></div>' +
'<div class="field"><label>تأكيد الباسورد</label><input id="sa-pw2" type="password" autocomplete="new-password"></div>' +
'<button class="btn primary" id="sa-set" style="width:100%">حفظ الباسورد والدخول</button>';
document.getElementById('sa-set').onclick = function(){
var a = (document.getElementById('sa-pw1')||{}).value || '', c = (document.getElementById('sa-pw2')||{}).value || '';
if(a.length < 8){ toast('٨ حروف على الأقل'); return; }
if(a !== c){ toast('التأكيد مش مطابق'); return; }
var btn = this; btn.disabled = true; btn.textContent = 'بيحفظ…';
rpc('sa_set_password', { p_old:'', p_new:a }).then(function(ok){
if(okTrue(ok)){ saUnlock(a); }
else { btn.disabled = false; btn.textContent = 'حفظ الباسورد والدخول'; toast('ماحصلش — جرّب تاني'); }
}).catch(function(e){ btn.disabled = false; btn.textContent = 'حفظ الباسورد والدخول'; toast(errMsg(e)); });
};
return;
}
b2.innerHTML = '<div class="muted" style="margin-bottom:10px;font-size:12.5px" dir="ltr">' + esc(em) + '</div>' +
'<div class="field"><label>باسورد المشرف العام</label><input id="sa-pw" type="password" autocomplete="current-password"></div>' +
'<button class="btn primary" id="sa-go" style="width:100%">دخول</button>' +
'<button class="btn small ghost" id="sa-outg" style="width:100%;margin-top:8px">مش حسابي — اطلع</button>';
var go = function(){ var p = (document.getElementById('sa-pw')||{}).value || ''; if(!p){ toast('اكتب الباسورد'); return; } saUnlock(p); };
document.getElementById('sa-go').onclick = go;
var inp = document.getElementById('sa-pw');
if(inp){ inp.onkeydown = function(e){ if(e.key === 'Enter') go(); }; inp.focus(); }
var og = document.getElementById('sa-outg');
if(og) og.onclick = function(){ try{ setAuthTok(null); }catch(e){} saEmailGate(ready); };
}).catch(function(e){
var b3 = document.getElementById('sa-body'); if(!b3) return;
b3.innerHTML = '<div class="banner blue" style="margin-bottom:10px"><span>⚠️</span><div>مش قادر أتحقق من حساب جوجل دلوقتي.</div></div>' +
'<button class="btn primary" id="sa-retry2" style="width:100%">جرّب تاني</button>';
var rb2 = document.getElementById('sa-retry2');
if(rb2) rb2.onclick = function(){ try{ render(); }catch(_e){} };
});
}
function saUnlock(pw){
saCall('sa_unlock3', { p_pass: pw, p_device: saDev(), p_ttl_hours: 8 }).then(function(r){
if(r && r.ok && r.token){ saTokSet(r.token); render(); }
else toast((r && r.error) || 'الباسورد غلط');
}).catch(function(e){ toast(errMsg(e)); });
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
h += '</div>';
box.innerHTML = h;
$$('[data-sa-stage]').forEach(function(b){ b.onclick = function(){ location.hash = '#/sa/s/' + b.getAttribute('data-sa-stage'); }; });
}).catch(function(e){ var box = document.getElementById('sa-ov'); if(box) box.textContent = errMsg(e); });
}
function saStageScreen(app, stage){
var list = CFG.classes.filter(function(c){ return (c.stage || 'primary') === stage; });
app.innerHTML = '<div class="sa-wrap">' + saHero(stageName(stage), '#/sa') + '<div class="grid g2">' +
list.map(function(c){
return '<button class="sa-cls" data-sa-cls="' + c.code + '"><span class="ico">' + (c.icon || '📁') + '</span><b>' + esc(c.name) + '</b><small>' + esc(c.hint || '') + '</small></button>';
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
var tabs = [['', 'نظرة عامة'], ['v', 'الخدام'], ['r', 'التقارير'], ['l', 'السجل'], ['g', 'الإعدادات'], ['b', 'النسخ'], ['w', 'واتساب']];
return '<div class="sa-nav">' + tabs.map(function(t){
return '<a class="sa-tab' + (active === t[0] ? ' on' : '') + '" href="#/sa' + (t[0] ? '/' + t[0] : '') + '">' + t[1] + '</a>';
}).join('') + '</div>';
}
function saWire(app){
var out = app.querySelector('#sa-out');
if(out) out.onclick = function(){ saTokSet(null); render(); };
app.querySelectorAll('[data-sa-go]').forEach(function(b){ b.onclick = function(){ location.hash = b.getAttribute('data-sa-go'); }; });
}
function saServantsScreen(app){
app.innerHTML = '<div class="sa-wrap">' + saHero('الخدام والصلاحيات') + saNav('v') +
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
var cnt = (typeof d.count === 'number') ? d.count : (d.servants || []).length;
var cards = (d.servants || []).map(function(s){
return '<div class="sa-srv">' +
'<div class="sa-srv-h"><b>' + esc(s.name || '') + '</b><code dir="ltr">' + esc(s.code || '—') + '</code></div>' +
'<div class="sa-srv-m">' + esc(classInfo(s.class_code || '').name || '—') + ' · ' + (s.is_admin ? 'أدمن' : 'خادم') + (s.blocked ? ' · محظور' : '') +
' · آخر دخول ' + esc(s.last_login ? fmtDT(s.last_login) : '—') + '</div>' +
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
'<div class="banner blue" style="margin-bottom:10px"><span>🔒</span><div>سجل النشاط مقفول — مينفعش يتمسح ولا يتعدّل، حتى من المشرف العام.</div></div>' +
'<div id="sa-log"><div class="muted" style="padding:14px 4px">جاري التحميل…</div></div>' +
'<h2 class="sec">سلة المحذوفات</h2><div id="sa-arc"><div class="muted" style="padding:14px 4px">جاري التحميل…</div></div></div>';
saWire(app);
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
'<td><button class="btn small" data-sa-res="' + x.id + '">استرجاع</button></td></tr>';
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
rpc('sa_father_get', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-fa'); if(!box) return;
box.innerHTML = '<textarea id="sa-fbody" rows="4" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:12px;font-family:inherit">' + esc((d && d.body) || '') + '</textarea>' +
'<button class="btn primary" id="sa-fsave" style="width:100%;margin-top:8px">حفظ الرسالة</button>';
document.getElementById('sa-fsave').onclick = function(){
var v = document.getElementById('sa-fbody').value || '';
if(!v.trim()){ toast('اكتب الرسالة'); return; }
rpc('sa_father_set', { p_auth: SA_TOK, p_body: v }).then(function(ok){ toast(okTrue(ok) ? 'اتحفظت' : 'ماحصلش'); }).catch(function(e){ toast(errMsg(e)); });
};
}).catch(function(e){ var b=document.getElementById('sa-fa'); if(b) b.textContent = errMsg(e); });
rpc('sa_settings_get', { p_auth: SA_TOK }).then(function(d){
var box = document.getElementById('sa-set'); if(!box) return;
var rows = ((d && d.rows) || []).map(function(x){
return '<tr><td dir="ltr" style="text-align:right">' + esc(x.key) + '</td><td class="muted" style="font-size:11.5px;word-break:break-all">' + esc(String(x.val||'').slice(0,80)) + '</td></tr>';
}).join('');
box.innerHTML = '<div class="card" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>المفتاح</th><th>القيمة</th></tr></thead><tbody>' + (rows||'<tr><td colspan="2" class="muted">فاضي</td></tr>') + '</tbody></table></div>' +
'<div class="muted" style="margin-top:10px;font-size:12px">أسماء المراحل وأيقوناتها وفتح/قفل التسجيل ووضع الصيانة محتاجين تعديل في صفحات الموقع نفسها — هنعملهم خطوة لوحدها بعد خدمة بكرة.</div>';
}).catch(function(e){ var b=document.getElementById('sa-set'); if(b) b.textContent = errMsg(e); });
}

function saBackupScreen(app){
app.innerHTML = '<div class="sa-wrap">' + saHero('النسخ الاحتياطي') + saNav('b') +
'<button class="btn primary" id="sa-bmake" style="width:100%;margin-bottom:12px">اعمل نسخة احتياطية دلوقتي</button>' +
'<div id="sa-bk"><div class="muted" style="padding:14px 4px">جاري التحميل…</div></div></div>';
saWire(app);
document.getElementById('sa-bmake').onclick = function(){
var b = this; b.disabled = true; b.textContent = 'بيعمل نسخة…';
rpc('sa_backup_make', { p_auth: SA_TOK }).then(function(r){
b.disabled = false; b.textContent = 'اعمل نسخة احتياطية دلوقتي';
if(r && r.ok){ toast('اتعملت نسخة #' + r.id + ' (' + Math.round((r.bytes||0)/1024) + ' ك.ب)'); render(); }
else toast((r && r.error) || 'ماحصلش');
}).catch(function(e){ b.disabled = false; b.textContent = 'اعمل نسخة احتياطية دلوقتي'; toast(errMsg(e)); });
};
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

function renderSA(sub, arg){
var app = document.getElementById('app');
if(!SA_TOK){ return saLoginScreen(app); }
if(sub === 'v'){ return saServantsScreen(app); }
if(sub === 'r'){ return saReportsScreen(app); }
if(sub === 'l'){ return saLogScreen(app); }
if(sub === 'g'){ return saSettingsScreen(app); }
if(sub === 'b'){ return saBackupScreen(app); }
if(sub === 'w'){ return saWhatsScreen(app); }
if(sub === 'c' && arg){ return saClassScreen(app, arg); }
if(sub === 's' && arg){ return saStageScreen(app, arg); }
return saOverviewScreen(app);
}


window.__saRender = renderSA;
window.__saReady = true;
})();
