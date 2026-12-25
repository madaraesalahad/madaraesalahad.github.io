/* ================= الإعدادات ================= */
var CFG = {
url: 'https://mpmtnnxhotiuornzlhnz.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wbXRubnhob3RpdW9ybnpsaG56Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MjY1NTEsImV4cCI6MjExMjAwMjU1MX0.TtwVCWqbjRfcULcWbVLl9-qNZ4_zib7BxWO94s3Y7_g',
wa: '201206720833',
classes: [
{ code:'nurs', name:'حضانة',        icon:'🌱', split:false, stage:'primary' },
{ code:'g12',  name:'أولى وتانية',  icon:'📗', hint:'ابتدائي — أولاد وبنات', split:true, stage:'primary' },
{ code:'g34',  name:'تالتة ورابعة', icon:'📘', hint:'ابتدائي — أولاد وبنات', split:true, stage:'primary' },
{ code:'g56',  name:'خامسة وسادسة', icon:'📙', hint:'ابتدائي — أولاد وبنات', split:true, stage:'primary' },
{ code:'prep', name:'إعدادي',       icon:'🎒', hint:'إعدادي — أولاد وبنات',  split:true, stage:'prep', start:'2026-12-18' },
{ code:'sec',  name:'ثانوي',        icon:'📚', hint:'ثانوي — أولاد وبنات',   split:true, stage:'sec', start:'2026-12-25' },
{ code:'uni',  name:'جامعة وخريجين', icon:'🎓', hint:'جامعة / خريجين — أولاد وبنات', split:true, mixReports:true, stage:'uni', start:'2026-12-25' }
]
};
var SECTIONS = [
{ code:'boys',  name:'أولاد', icon:'👦', hint:'قسم الأولاد' },
{ code:'girls', name:'بنات', icon:'👧', hint:'قسم البنات' }
];
/* المراحل: كل مرحلة ليها فصولها وأقسامها وباسورد أدمنها. الترتيب هو ترتيب العرض. */
var STAGES = [
{ code:'primary', name:'ابتدائي',        adm:'الأدمن',        amanah:'الجوكر' },
{ code:'prep',    name:'إعدادي',         adm:'أدمن إعدادي',   amanah:'أمناء إعدادي' },
{ code:'sec',     name:'ثانوي',          adm:'أدمن ثانوي',    amanah:'أمناء ثانوي' },
{ code:'uni',     name:'جامعة وخريجين',  adm:'أدمن جامعة وخريجين', amanah:'أمناء جامعة وخريجين' }
];
function stageCodes(){ return STAGES.map(function(x){ return x.code; }); }
function stageInfo(code){ for(var i=0;i<STAGES.length;i++) if(STAGES[i].code === code) return STAGES[i]; return STAGES[0]; }
function stageName(code){ return stageInfo(code).name; }
function stageAdmLabel(code){ return stageInfo(code).adm; }
function stageKnown(code){ return stageCodes().indexOf(code) >= 0; }
/* نداءات السيرفر: ابتدائي وإعدادي زي ما هما بالحرف، والمرحلتين الجداد على دوالهم */
function adminReadyRpc(st){ return st === 'sec' ? 'admin_ready_sec' : (st === 'uni' ? 'admin_ready_uni' : (st === 'prep' ? 'admin_ready_prep' : 'admin_ready')); }
function adminUnlockCall(st, pass, ttlHours){
  if(st === 'sec' || st === 'uni'){
    var a = { p_pass:pass, p_device:devId(), p_scope:st };
    if(ttlHours) a.p_ttl_hours = ttlHours;
    return rpc('admin_unlock_stage', a);
  }
  var b = { p_pass:pass, p_device:devId(), p_scope:(st === 'prep' ? 'prep' : 'admin') };
  if(ttlHours) b.p_ttl_hours = ttlHours;
  return rpc('admin_unlock', b);
}
function adminSetPassCall(st, oldPass, newPass){
  if(st === 'sec' || st === 'uni') return rpc('admin_set_password_stage', { p_stage:st, p_old:oldPass || '', p_new:newPass });
  return rpc('admin_set_password', { p_old:oldPass || '', p_new:newPass });
}
/* حزام أمان: لو كود الديمو اتحقن في الموقع الحقيقي من غير طبقة العزل،
   امسح أي مفاتيح ss.* قبل ما الموقع يقراها — عشان بيانات الديمو ما تختلطش بالحقيقي */
try{
  if(window.__DEMO && !window.__DEMO_ISOLATED){
    var _ks = [];
    for(var _i = 0; _i < localStorage.length; _i++){ var _k = localStorage.key(_i); if(_k && _k.indexOf('ss.') === 0) _ks.push(_k); }
    for(var _j = 0; _j < _ks.length; _j++) localStorage.removeItem(_ks[_j]);
  }
}catch(e){}
var K_SERVANT = 'ss.servant.v1';
var K_ADMIN = 'ss.admin.v1';
var MEM = { cls:null, entry:null, edit:null, data:null, tab:'students', section:null, mbStage:'primary' };
/* ===== فتح باسورد الإضافة على الجهاز =====
الباسورد بيتكتب مرة واحدة على الجهاز ده، والسيرفر بيدّي تصريح مؤقت
بدل ما الباسورد نفسه يتحفظ على الموبايل. التصريح مربوط بالجهاز ده
وبالفصل وبالخادم، وبينتهي بعد المدة اللي تحت (بالساعات)، أو لما
الخادمة تدوس «اقفل». أي جهاز تاني بيفضل مقفول ويطلب الباسورد. */
var K_EDIT = 'ss.edit.v2';
var K_DEV = 'ss.dev.v1';
var EDIT_HOURS = 8;
var EDIT_MS = EDIT_HOURS * 60 * 60 * 1000;
function devId(){
try{
var d = localStorage.getItem(K_DEV);
if(!d){ d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(K_DEV, d); }
return d;
}catch(e){ return 'nodev'; }
}
function editUnlockGet(){
try{
var v = JSON.parse(localStorage.getItem(K_EDIT) || 'null');
if(!v || !v.t || !v.exp){ localStorage.removeItem(K_EDIT); return null; }
if(Date.now() > Number(v.exp)){ localStorage.removeItem(K_EDIT); return null; }
var s = servant();
if(!s || !s.code || s.code !== v.code) return null;
return v;
}catch(e){ return null; }
}
function editUnlockSet(tok, expMs){
var s = servant() || {};
try{
localStorage.setItem(K_EDIT, JSON.stringify({
t: tok,
exp: expMs || (Date.now() + EDIT_MS),
code: s.code || '',
cls: MEM.cls || '',
dev: devId()
}));
}catch(e){}
}
function editUnlockClear(silent){
var u = editUnlockGet();
try{ localStorage.removeItem(K_EDIT); }catch(e){}
MEM.edit = null;
paintEditState();
if(!silent && u && u.t) rpc('edit_lock', { p_token:u.t }).catch(function(){});
}
function editExpired(){
editUnlockClear(true);
toast('التصريح انتهى — اكتب الباسورد تاني');
}
function editPurgeOld(){
try{
var old = JSON.parse(localStorage.getItem('ss.edit.v1') || 'null');
if(old && old.p) localStorage.removeItem('ss.edit.v1');
}catch(e){ try{ localStorage.removeItem('ss.edit.v1'); }catch(e2){} }
}
editPurgeOld();
function paintEditState(){
var box = $('#edit-state');
if(box){
box.innerHTML = MEM.edit
? '<span class="chip gold">🔓 الإضافة مفتوحة على الجهاز ده — ' + ar(EDIT_HOURS) + ' ساعات</span>'
: '';
}
var lb = $('#btn-lock');
if(lb) lb.style.display = MEM.edit ? '' : 'none';
}
/* ================= أدوات ================= */
function $(s, r){ return (r||document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function nrm(v){ return String(v==null?'':v).toLowerCase().replace(/[\u0660-\u0669]/g,function(c){return String(c.charCodeAt(0)-0x0660);}).replace(/[\u06F0-\u06F9]/g,function(c){return String(c.charCodeAt(0)-0x06F0);}).replace(/[\u064B-\u0652\u0640\u0670]/g,'').replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647').replace(/\s+/g,' ').trim(); }
function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g, function(c){
return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
function ar(n){ return String(n==null?'':n); }
/* ستايل الخط المحلي — بنقراه من الصفحة نفسها عشان يفضل مصدر واحد،
   والنوافذ اللي بتتفتح (الطباعة والتقارير) تاخد نفس الخط بالظبط. */
function fontFaceCss(){
var n = document.getElementById('fontface');
return n ? n.textContent : '';
}
/* ---------- صورة المخدوم ---------- */
/* صورة المخدوم: لو الصورة مش موجودة أو فشل تحميلها، أول حرف من الاسم بيبان مكانها —
   من غير أي رسالة خطأ ومن غير أي طلب زيادة. */
function avaImg(src, ch){
return '<b class="phch">' + esc(ch || '؟') + '</b>' +
'<img loading="lazy" decoding="async" src="' + esc(src) + '" alt="" onerror="this.remove()">';
}
function avaHTML(st, extra){
var p = st && st.photo;
var pv = st && st.ph;
var ch = String((st && st.name) || '').trim().charAt(0) || '؟';
var cl = 'ava' + (extra ? ' ' + extra : '');
if(p) return '<span class="' + cl + '">' + avaImg(p, ch) + '</span>';
if(pv) return '<span class="' + cl + '"><b class="phch">' + esc(ch) + '</b><img data-ph="' + esc(st.id) + '" data-v="' + esc(pv) + '" data-sec="' + esc(st.section || '') + '" alt="" decoding="async" style="opacity:0"></span>';
return '<span class="' + cl + '">' + esc(ch) + '</span>';
}
/* ---------- صور المخدومين: بتتجاب لوحدها لما تظهر على الشاشة ---------- */
var PH_CTX = { cls: '', list: [] };
var PH_MEM = {}, PH_Q = [], PH_BUSY = 0, PH_MAX = 4;
var PH_STORE = (function(){
var K = 'ss.ph.v1', CAP = 3500000, mem = {};
try{ mem = JSON.parse(localStorage.getItem(K) || '{}') || {}; }catch(e){ mem = {}; }
function trim(){
var ks = Object.keys(mem), tot = 0, i;
for(i = 0; i < ks.length; i++) tot += String(mem[ks[i]] || '').length;
while(tot > CAP && ks.length){ var k = ks.shift(); tot -= String(mem[k] || '').length; delete mem[k]; }
}
return {
get: function(k){ return mem[k] || null; },
set: function(k, v){ mem[k] = v; trim(); try{ localStorage.setItem(K, JSON.stringify(mem)); }catch(e){} },
clear: function(){ mem = {}; try{ localStorage.removeItem(K); }catch(e){} }
};
})();
function phTokAdd(sec, exp, tok){
if(!tok || !exp) return;
PH_CTX.list = (PH_CTX.list || []).filter(function(x){ return x.sec !== (sec || ''); });
PH_CTX.list.push({ sec: sec || '', exp: exp, tok: tok });
}
function phCtxFor(sec){
var L = PH_CTX.list || [], i;
for(i = 0; i < L.length; i++) if(L[i].sec === (sec || '')) return L[i];
return L[0] || null;
}
function phKey(sid, v){ return String(sid) + ':' + String(v || ''); }
function phArgs(sid, sec){
var c = phCtxFor(sec || '');
if(!c || !PH_CTX.cls) return null;
var pt = (window.PH_TOK || {})[String(sid)];
return { p_class: PH_CTX.cls, p_sid: sid, p_exp: c.exp, p_tok: (pt || c.tok), p_section: c.sec };
}
function phPump(){
while(PH_BUSY < PH_MAX && PH_Q.length){
(function(job){
PH_BUSY++;
rpc('photo_get', job.args).then(function(d){
var src = (typeof d === 'string') ? d : ((d && (d.photo || d.p)) || '');
if(src){ PH_MEM[job.k] = src; PH_STORE.set(job.k, src); job.img.src = src; job.img.style.opacity = '1'; }
}).catch(function(){}).then(function(){
job.img.removeAttribute('data-ph');
PH_BUSY--; phPump();
});
})(PH_Q.shift());
}
}
function phScan(root){
var imgs = $$('img[data-ph]', root || document), i;
for(i = 0; i < imgs.length; i++){
var img = imgs[i];
if(img.__ph) continue;
img.__ph = 1;
var sid = img.getAttribute('data-ph'), v = img.getAttribute('data-v') || '';
var k = phKey(sid, v);
var hit = PH_MEM[k] || PH_STORE.get(k);
if(hit){ img.src = hit; img.style.opacity = '1'; img.removeAttribute('data-ph'); continue; }
var a = phArgs(sid, img.getAttribute('data-sec') || '');
if(!a){ img.removeAttribute('data-ph'); continue; }
PH_Q.push({ img: img, k: k, args: a });
}
if(PH_Q.length) phPump();
}
(function(){
function boot(){
if(!window.MutationObserver) return;
var mo = new MutationObserver(function(muts){
for(var i = 0; i < muts.length; i++){
var ns = muts[i].addedNodes;
for(var j = 0; j < ns.length; j++){ if(ns[j].nodeType === 1){ phScan(document); return; } }
}
});
mo.observe(document.body, { childList: true, subtree: true });
phScan(document);
}
if(document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
var IMG_MAX_BYTES = 8 * 1024 * 1024;   /* 8 ميجا قبل التصغير */
function shrinkImage(file, cb){
if(!file || !/^image\//.test(file.type || '')){ cb('type'); return; }
if(file.size && file.size > IMG_MAX_BYTES){ cb('big'); return; }
var url = URL.createObjectURL(file), img = new Image();
img.onload = function(){
try{
var max = 400, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
if(!w || !h){ URL.revokeObjectURL(url); cb(null); return; }
/* السقف على أطول ضلع، مش على العرض بس: صورة طويلة رفيعة (٣٠٠×٢٠٠٠) كانت بتفضل زي ما هي
   وتتحفظ كبيرة أوي على السيرفر. */
var _sc = Math.min(1, max / Math.max(w, h));
if(_sc < 1){ w = Math.max(1, Math.round(w * _sc)); h = Math.max(1, Math.round(h * _sc)); }
var c = document.createElement('canvas');
c.width = w; c.height = h;
var ctx = c.getContext('2d');
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
ctx.drawImage(img, 0, 0, w, h);
URL.revokeObjectURL(url);
cb(c.toDataURL('image/jpeg', 0.7));
}catch(e){ URL.revokeObjectURL(url); cb(null); }
};
img.onerror = function(){ URL.revokeObjectURL(url); cb(null); };
img.src = url;
}
function toast(msg, ok){
var t = $('#toast'); t.textContent = msg;
if(ok){ var tk = document.createElement('i'); tk.className = 'tk'; tk.textContent = '✓'; t.insertBefore(tk, t.firstChild); }
t.classList.add('on');
clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('on'); }, ok ? 2500 : 2600);
}
function modal(html){
$('#modalbox').innerHTML = html; $('#modal').classList.add('on');
try{ if(window.AndroidHost && AndroidHost.setPullEnabled) AndroidHost.setPullEnabled(false); }catch(e){}
$$('#modalbox input, #modalbox select, #modalbox textarea').forEach(function(el){
if(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return;
if(el.id && document.querySelector('label[for="' + el.id + '"]')) return;
var fld = el.closest ? el.closest('.field') : null;
var lb = fld ? fld.querySelector('label') : null;
var txt = lb ? lb.textContent.trim() : (el.getAttribute('placeholder') || '');
if(txt) el.setAttribute('aria-label', txt);
});
var mm = $('#modal');
if(mm && !mm.__wired){
mm.__wired = 1;
mm.addEventListener('click', function(ev){ if(ev.target === mm) closeModal(); });
mm.addEventListener('keydown', function(ev){
if(ev.key === 'Escape'){ closeModal(); return; }
if(ev.key !== 'Tab') return;
var f = mm.querySelectorAll('input,select,textarea,button,a[href]');
if(!f.length) return;
var first = f[0], last = f[f.length-1];
if(ev.shiftKey && document.activeElement === first){ ev.preventDefault(); last.focus(); }
else if(!ev.shiftKey && document.activeElement === last){ ev.preventDefault(); first.focus(); }
});
}
var f0 = $('#modalbox').querySelector('input,select,textarea');
if(f0) setTimeout(function(){ try{ f0.focus(); }catch(e){} }, 40);
else setTimeout(function(){ try{ var mb = $('#modalbox'); mb.setAttribute('tabindex','-1'); mb.focus(); }catch(e){} }, 40);
try{ history.pushState({ mb:1 }, '', ''); window.addEventListener('popstate', function(){ if($('#modal').classList.contains('on')) closeModal(); }, { once:true }); }catch(e){}
}
function closeModal(){ $('#modal').classList.remove('on');
try{ if(window.AndroidHost && AndroidHost.setPullEnabled) AndroidHost.setPullEnabled(true); }catch(e){} }
function todayISO(){ var d=new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); }
/* أول يوم في الموقع — مفيش أي نطاق أو حساب بيبدأ قبله */
var LAUNCH_DATE = '2026-12-05';
function floorDate(x){ var d = String(x || '').slice(0,10); return (!d || d < LAUNCH_DATE) ? LAUNCH_DATE : d; }
function p2(n){ return (n<10?'0':'')+n; }
/* نافذة الافتقاد: عمود الجمعة يفتح للكتابة من السبت اللي قبلها بالظبط،
   ويفضل مفتوح لحد يوم الجمعة نفسه، وبعد كده يقفل. القاعدة دي في العرض والحفظ. */
function folOpenFrom(d){ var x = new Date(String(d).slice(0,10) + 'T00:00:00'); x.setDate(x.getDate() - 6); return x.getFullYear() + '-' + p2(x.getMonth()+1) + '-' + p2(x.getDate()); }
/* الأدمن بس (جلسة الأدمن المفتوحة) يقدر يعدّل جمعات قديمة بعد ما العمود يقفل — الخدام لأ */
function folStage(){ try{ var ci = (MEM.cls ? classInfo(MEM.cls) : null); return (ci && ci.stage === 'prep') ? 'prep' : 'primary'; }catch(e){ return 'primary'; } }
/* الأدمن بيبقى أدمن في قسمه بس: تصريح ابتدائي بيفتح ابتدائي، وتصريح إعدادي بيفتح إعدادي */
function folIsAdmin(){ try{ if(!MEM.cls) return false; return !!ADMIN_TOKS[folStage()]; }catch(e){ return false; } }
/* كود الجوكر لما يتكتب في خانة باسورد الفصل أو باسورد الإضافة:
لو السيرفر قبله كباسورد أدمن، بنحط التصريح ونخلي الأدمن شغال في كل الموقع. */
function admProbe(pass, stg){
if(!pass) return Promise.resolve(false);
var st = stageKnown(stg) ? stg : folStage();
if(ADMIN_TOKS[st]) return Promise.resolve(true);
try{
return adminUnlockCall(st, pass).then(function(res){
if(res && res.ok && res.token){
ADMIN_TOKS[st] = res.token; ADMIN_TOK = res.token; ADMIN_TOK_AT = Date.now();
adminTokStart(); admSave();
try{ render(); }catch(e){}
return true;
}
return false;
}).catch(function(){ return false; });
}catch(e){ return Promise.resolve(false); }
}
/* الباب اللي دخل منه هو اللي يحدد الصلاحية (قرار كيرلس ٢٠/١٢): أول ما فصل يتفتح
   بباسورد الفصل، تصريح الأدمن القديم بيتشال من الجهاز ويتلغي على السيرفر كمان،
   فباسورد الفصل ميفتحش غير جمعة الأسبوع الجاي. ولو الباسورد نفسه باسورد أدمن/جوكر
   بناخد تصريح جديد لنفس المرحلة. */
function classGateAdm(pass, code){
var stg = 'primary';
try{ var ci = classInfo(code); if(ci && stageKnown(ci.stage)) stg = ci.stage; }catch(e){}
var old = ADMIN_TOKS[stg] || null;
if(old){
ADMIN_TOKS[stg] = null;
var other = null; for(var _i=0;_i<STAGES.length;_i++){ if(STAGES[_i].code !== stg && ADMIN_TOKS[STAGES[_i].code]) other = ADMIN_TOKS[STAGES[_i].code]; }
ADMIN_TOK = other;
if(!other){ ADMIN_TOK_AT = 0; adminTokStop(); }
admSave(); admCacheClear(); tokLock(old);
}
return admProbe(pass, stg);
}
function folState(d){ var t = todayISO(), dd = String(d).slice(0,10); if(folIsAdmin()) return 'open'; if(t < folOpenFrom(dd)) return 'soon'; if(t > dd) return 'closed'; return 'open'; }
/* توحيد رقم الموبايل: 01000000001 — ويقبل +20 و0020 كمان.
   الرقم الغلط بيمنع الخادم أو ولي الأمر من الدخول، فبنمنع حفظه لو اتغيّر. */
function normPhone(v){
var d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
if(/^0020[0-9]{10}$/.test(d)) d = '0' + d.slice(4);
else if(/^20[0-9]{10}$/.test(d)) d = '0' + d.slice(2);
return d;
}
function phoneOk(v){ var d = normPhone(v); return !d || /^01[0-9]{9}$/.test(d); }
function fmtDate(v){
if(!v) return '';
/* تاريخ يوم بس (YYYY-MM-DD) بيتقرا UTC في جافاسكريبت — غرب جرينتش بيرجع يوم قبل.
   فبنرجّعه زي ما هو بدل ما نعيد تفسيره. */
var _s = String(v).slice(0,10);
if(/^\d{4}-\d{2}-\d{2}$/.test(_s)) return _s;
var d = new Date(v); if(isNaN(d)) return String(v);
return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
}
function arDate(v){
if(!v) return '';
var _m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
if(_m) return ar(+_m[3]) + ' ' + (MONTH_AR[+_m[2]-1] || '') + ' ' + ar(+_m[1]);
var d = new Date(v); if(isNaN(d)) return String(v);
return ar(d.getDate()) + ' ' + (MONTH_AR[d.getMonth()] || '') + ' ' + ar(d.getFullYear());
}
function fmtDT(v){
if(!v) return '—';
var d = new Date(v); if(isNaN(d)) return String(v);
return arDate(d)+' — '+p2(d.getHours())+':'+p2(d.getMinutes());
}
var CLASS_NAMES = { demo:'أولى وتانية', nurs:'حضانة', g12:'أولى وتانية', g34:'تالتة ورابعة', g56:'خامسة وسادسة', prep:'إعدادي' };
/* ---------- مشاركة الكود: نسخ + واتساب ---------- */
var SITE_URL = 'https://madaraesalahad.github.io/';
function copyTxt(t, msg){
  t = String(t == null ? '' : t);
  /* مفيش حاجة تنسخها: ممنوع نقول «اتنسخ» والفاضي ده اللي اتنسخ */
  if(!t.trim()){ toast('مفيش كود أنسخه — كلم الأدمن'); return; }
  function ok(){ toast(msg || 'اتنسخ ✓'); }
  function fb(){
    try{
      var ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-2000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var done = false; try{ done = document.execCommand('copy'); }catch(e){}
      document.body.removeChild(ta);
      if(done) ok(); else toast('مش قادر أنسخ — اكتبه بإيدك');
    }catch(e){ toast('مش قادر أنسخ — اكتبه بإيدك'); }
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(ok, fb);
  } else fb();
}
function egIntl(p){
  var d = String(p == null ? '' : p).replace(/[^\d+]/g, '');
  if(!d) return '';
  if(d.charAt(0) === '+') d = d.slice(1);
  if(d.slice(0, 2) === '00') d = d.slice(2);
  if(d.slice(0, 2) === '20') return d.length >= 12 ? ('+' + d) : '';
  if(d.charAt(0) === '0') return d.length >= 9 ? ('+20' + d.slice(1)) : '';
  if(d.charAt(0) === '1' && d.length === 10) return '+20' + d;
  return d.length >= 8 ? ('+' + d) : '';
}
/* باسورد الفصل مش بيتحفظ في localStorage ولا sessionStorage — الدخول بيسأل كل مرة.
   الدالتين فضلوا موجودين بالاسم عشان باقي الكود، لكن مفيش أي تخزين. */
function sharePass(code){ return ''; }
/* ملاحظة الأدمن: باسورد الفصل مكتوب عنده عشان يقوله للخدام.
   مخزّن على مفتاح لوحده، ومسار فتح الفصل مش بيقرأ من التخزين خالص — فمستحيل يفتح باب بكلمة محفوظة. */
function notePass(code){ try{ return sessionStorage.getItem('ss.note.' + code) || ''; }catch(e){ return ''; } }
function setNotePass(code, v){ try{ if(v) sessionStorage.setItem('ss.note.' + code, v); else sessionStorage.removeItem('ss.note.' + code); }catch(e){} }
function setSharePass(code, v){ /* مش بنخزن حاجة بتفتح الدخول */ }
function clearSharePasses(){ try{ var ks=[]; for(var i=0;i<sessionStorage.length;i++){ var k=sessionStorage.key(i); if(k && k.indexOf('ss.share.')===0) ks.push(k); } for(var j=0;j<ks.length;j++) sessionStorage.removeItem(ks[j]); }catch(e){} }

function waText(sv){
  var ci = classInfo(sv.class_code || '');
  var pw = notePass(sv.class_code || '');
  var L = ['📩 رسالة جاهزة من موقع مدارس الأحد',
          '',
          'أهلاً ' + (sv.name || '') + ' 👋',
          '',
          'فصلك: ' + ((ci && ci.code) ? ci.name : '—'),
          'كود الدخول: ' + (sv.code || '')];
  if(pw) L.push('باسورد الفصل: ' + pw);
  L.push('');
  L.push('الكود: بيدخلك على الموقع من أي جهاز.');
  if(pw) L.push('باسورد الفصل: بيفتحلك بيانات فصلك.');
  L.push('باسورد الإضافة: مع اللي ماسك الكشكول وبيضيف المخدومين، ومش بيتبعت لأي حد.');
  L.push('');
  L.push('الموقع: ' + SITE_URL);
  return L.join('\n');
}
function waHref(sv){
  var num = egIntl(sv.phone).replace('+', '');
  return 'https://wa.me/' + num + '?text=' + encodeURIComponent(waText(sv));
}
function waAttrs(sv){
  return ' data-wa="1" data-nm="' + esc(sv.name || '') + '" data-code="' + esc(sv.code || '') +
         '" data-c="' + esc(sv.class_code || '') + '" data-ph="' + esc(sv.phone || '') + '"';
}
function waCell(sv){
  var why = [];
  if(!egIntl(sv.phone)) why.push('مفيش رقم');
  if(why.length){
    return '<button class="btn small ghost" disabled title="' + esc(why.join(' — ')) + '" style="opacity:.5;cursor:not-allowed">واتساب</button>' +
           ' <span class="chip wine" style="font-size:10.5px">' + esc(why.join(' · ')) + '</span> ';
  }
  return '<a class="btn small ghost" style="text-decoration:none"' + waAttrs(sv) + ' href="' + waHref(sv) + '" target="_blank" rel="noopener">واتساب</a> ';
}
function refreshWa(){
  $$('#svb a[data-wa]').forEach(function(a){
    a.setAttribute('href', waHref({
      name: a.getAttribute('data-nm'), code: a.getAttribute('data-code'),
      class_code: a.getAttribute('data-c'), phone: a.getAttribute('data-ph')
    }));
  });
}
/* ---------- نهاية مشاركة الكود ---------- */
function classInfo(code){
for(var i=0;i<CFG.classes.length;i++) if(CFG.classes[i].code===code) return CFG.classes[i];
if(code && CLASS_NAMES[code]) return { code:code, name:CLASS_NAMES[code], icon:'📁', split:(code!=='nurs') };
return { code:code||'', name:'بدون فصل', icon:'📁', split:false };
}
function classStage(code){ var c = classInfo(code); return (c && c.stage) ? c.stage : 'primary'; }
function classStart(code){ var c = classInfo(code); return (c && c.start) ? c.start : LAUNCH_DATE; }
function secInfo(code){
for(var i=0;i<SECTIONS.length;i++) if(SECTIONS[i].code===code) return SECTIONS[i];
return { code:code||'', name:'', icon:'' };
}
/* سنوات الدراسة حسب المرحلة — ابتدائي وإعدادي زي ما هم بالحرف */
var YEAR_OPTS = {
  primary: ['حضانة','أولى ابتدائي','تانية ابتدائي','تالتة ابتدائي','رابعة ابتدائي','خامسة ابتدائي','سادسة ابتدائي'],
  prep:    ['أولى إعدادي','تانية إعدادي','تالتة إعدادي'],
  sec:     ['أولى ثانوي','تانية ثانوي','تالتة ثانوي'],
  uni:     ['جامعة','خريجين']
};
function yearOptionsFor(stage){
  var a = YEAR_OPTS[stage];
  if(!a){ a = YEAR_OPTS.primary.concat(YEAR_OPTS.prep); }
  return a;
}
function secLabel(){
var ci = classInfo(MEM.cls);
if(!ci.split || ci.mixReports) return 'الفصل كله';
return secInfo(MEM.section).name || '—';
}
function hdr(){
var s = servant();
var n = $('#nav');
if(gateOn() && !s && !authTok()){
n.innerHTML = '<span class="muted" style="font-size:12.5px;padding:6px 4px">سجّل دخولك عشان تكمل</span>';
n.className = 'nav';
return;
}
n.innerHTML = '<a href="#/" class="'+(route()[0]===''?'on':'')+'">الرئيسية</a>' +
(s ? '<a href="#/me" class="'+(route()[0]==='me'?'on':'')+'">صفحتي</a>' : '') +
'<a href="#/amanah" class="'+(route()[0]==='amanah'?'on':'')+'">أمناء الخدمة</a>' +
(s ? '<a href="#/admin" class="'+(route()[0]==='admin'?'on':'')+'">الأدمن</a>' : '') +
'<button type="button" id="ssbot-launch" aria-label="مساعدة">مساعدة</button>' +
'<a href="#/sa" class="'+(route()[0]==='sa'?'on':'')+'">الإدارة</a>' + '<span id="qbadge" class="chip" style="display:none;background:#8a5a00;color:#fff;white-space:nowrap"></span>';
n.className = 'nav' + (s ? ' many' : '');
var lb = $('#ssbot-launch');
if(lb) lb.onclick = function(){ if(window.ssbotToggle) window.ssbotToggle(); };
qBadge();
var sup = $('#support');
var cn0 = s ? classInfo(s.class_code).name : '';
var who = s ? ('أنا ' + s.name + (cn0 && cn0 !== 'بدون فصل' ? ' — فصل ' + cn0 : '') + '. ') : '';
sup.href = 'https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(who + 'عندي مشكلة في الموقع: ');
}
/* ================= الاتصال بالسيرفر ================= */
/* ===== تسجيل محاولات الباسورد الغلط =====
بعد غلطتين ورا بعض على نفس الجهاز، بيتسجل سطر واحد في سجل النشاط:
الاسم، الصفحة والفصل، إنه غلط مرتين، والنص اللي اتكتب بالظبط.
مفيش حظر ولا قفل — السطر للعلم بس. */
var K_PWFAIL = 'ss.pwfail.v1';
function pwFailKey(page, cls){ return K_PWFAIL + ':' + page + ':' + (cls || ''); }
function pwFailClear(page, cls){ try{ sessionStorage.removeItem(pwFailKey(page, cls)); }catch(e){} }
function pwFail(page, cls, name, typed){
var k = pwFailKey(page, cls), n = 0, tries = [];
try{ n = parseInt(sessionStorage.getItem(k) || '0', 10) || 0; }catch(e){}
n++;
try{ sessionStorage.setItem(k, String(n)); }catch(e){}
if(n !== 2) return;
var nm = String(name || '').trim();
if(!nm){ var s = servant(); nm = (s && s.name) ? s.name : ''; }
/* السيرفر مستني خمس باراميترات (p_typed الخامس). بنبعت فاضي عن قصد — مش عايزين باسورد حد في الطلب ولا في السجل */
rpc('pw_fail', { p_name:nm, p_page:page, p_class:cls || '', p_n:n, p_typed:'' }).catch(function(){});
}
var RPC_TIMEOUT_MS = 12000;   /* لو السيرفر ما ردّش في ١٢ ثانية: بنعتبرها شبكة مقطوعة
                                 عشان الحفظ يروح الطابور ويقول للمستخدم إنه لسه ما اترفعش،
                                 بدل ما الزرار يفضل «بيحفظ…» للأبد من غير أي رسالة */
/* السيرفر بيدخل سكون: أول نداء بعد خمول بياخد ١٠-٢٥ ثانية. أول نداء في الصفحة
   بياخد مهلة أطول (30 ثانية)، وبعد ما السيرفر يرد بنرجع للمهلة العادية. */
var RPC_FIRST_TIMEOUT_MS = 30000;
var RPC_RETRY_TIMEOUT_MS = 18000;
var RPC_BOOTED = false;
function rpcTimeout(lim){
var ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
if(!ac) return { signal:null, stop:function(){} };
var ms = lim || (RPC_BOOTED ? RPC_TIMEOUT_MS : RPC_FIRST_TIMEOUT_MS);
var t = setTimeout(function(){ try{ ac.abort(); }catch(e){} }, ms);
return { signal:ac.signal, stop:function(){ clearTimeout(t); } };
}
/* شريط حالة الشبكة: «السيرفر بيصحى» أثناء إعادة المحاولة، وزرار «جرّب تاني»
   بعد ما كل المحاولات تخلص. شريط واحد لكل الصفحات بدل رسالة في كل صفحة لوحدها. */
function netBar(kind){
try{
var old = document.getElementById('net-bar');
if(kind === 'ok'){ if(old && old.parentNode) old.parentNode.removeChild(old); return; }
if(old) old.parentNode.removeChild(old);
var d = document.createElement('div');
d.id = 'net-bar';
d.setAttribute('role','status');
if(kind === 'wait'){
d.style.cssText = 'position:fixed;z-index:9998;left:8px;right:8px;bottom:8px;background:#1f4f8b;color:#fff;padding:10px 14px;border-radius:12px;font-family:inherit;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.25);text-align:center';
d.textContent = 'السيرفر بيصحى… بنحاول تاني';
} else {
d.style.cssText = 'position:fixed;z-index:9998;left:8px;right:8px;bottom:8px;background:#7a1f1f;color:#fff;padding:10px 12px;border-radius:12px;display:flex;gap:8px;align-items:center;font-family:inherit;box-shadow:0 6px 20px rgba(0,0,0,.25)';
d.innerHTML = '<div style="flex:1;font-size:14px">مش قادر أوصل للسيرفر — يمكن بيدخل سكون.</div>';
var b = document.createElement('button');
b.type='button'; b.id='net-bar-retry';
b.style.cssText = 'background:#fff;color:#7a1f1f;border:0;border-radius:8px;padding:8px 14px;font-weight:700;font-family:inherit;cursor:pointer';
b.textContent = 'جرّب تاني';
b.onclick = function(){ try{ d.parentNode.removeChild(d); }catch(e){} try{ render(); }catch(e){} };
d.appendChild(b);
}
document.body.appendChild(d);
}catch(e){}
}
function rpc(fn, args){
var body = JSON.stringify(args||{});
var RPC_DELAYS = [0, 2000, 4000];   /* 3 محاولات: فورًا، بعد ثانيتين، بعد 4 */
function call(lim){
var T = rpcTimeout(lim);
return fetch(CFG.url + '/rest/v1/rpc/' + fn, {
method:'POST',
headers:{ 'apikey':CFG.key, 'Authorization':'Bearer '+CFG.key, 'Content-Type':'application/json' },
body: body,
signal: T.signal
}).then(function(r){ T.stop(); RPC_BOOTED = true; netBar('ok');
if(!r.ok) return r.text().then(function(t){
var e = new Error(fn + ' ' + r.status + ' ' + t);
e.status = r.status; e.fn = fn; e.detail = t;
throw e;
});
return r.json();
});
}
/* محاولة أولى بمهلة السكون، وبعدها محاولتين إضافيتين. رسالة «مش قادر أوصل»
   متظهرش غير بعد ما التلاتة يخلصوا - قبل كده الشاشة تفضل «بيحمّل». */
function attempt(i){
return call(i === 0 ? RPC_FIRST_TIMEOUT_MS : RPC_RETRY_TIMEOUT_MS).catch(function(err){
if(err && err.status) throw err;
if(i >= RPC_DELAYS.length - 1){ var n = new Error('NETWORK ' + fn); n.network = true; n.fn = fn; netBar('fail'); throw n; }
netBar('wait');
return new Promise(function(res){ setTimeout(res, RPC_DELAYS[i + 1] || 2000); }).then(function(){ return attempt(i + 1); });
});
}
return attempt(0);
}
function secArg(o){ if(o && (o.p_section === null || o.p_section === undefined || o.p_section === '')){ delete o.p_section; } return o; }
/* الباسورد بيتحقق منه على السيرفر وبيرجّع تصريح (توكن)، والتصريح ده بيتبعت
   مع العمليه في p_edit / p_token حسب شكل الوظيفة على السيرفر.
   لو مفيش تصريح العمليه بتتلغي — مفيش أي إعادة محاولة من غير التصريح. */
function rpcWithToken(fn, base, tok){
function withArgs(extra){
var a = {}, k;
for(k in base) a[k] = base[k];
for(k in extra) a[k] = extra[k];
return rpc(fn, a);
}
function noTok(){
var e = new Error('NO_TOKEN ' + fn);
e.fn = fn; e.noToken = true;
return e;
}
if(!tok) return Promise.reject(noTok());
return withArgs({ p_edit:tok, p_token:tok }).catch(function(err){
if(err && err.status === 404){
return withArgs({ p_token:tok }).catch(function(e2){
if(e2 && e2.status === 404) throw noTok();
throw e2;
});
}
throw err;
});
}
/* رسائل السيرفر: بنعرضها بس لو عربي وقصيرة ومفهومة، وغير كده بنعرض البديل العربي */
/* نص السيرفر الخام مش بيتعرض للمستخدم خالص.
   بنصنّف سبب الرفض لمجموعة أسباب معروفة، وكل سبب ليه نص ثابت مكتوب هنا.
   أي سبب مش معروف → الرسالة العامة. */
var REJ_TEXT = {
closed: 'الجمعة دي اتقفلت بعد التسجيل — كلّم أمين الخدمة.',
locked: 'الجمعة دي اتقفلت بعد التسجيل — كلّم أمين الخدمة.',
expired: 'التصريح انتهى — افتح الصفحة تاني واكتب الباسورد.',
auth: 'التصريح انتهى — افتح الصفحة تاني واكتب الباسورد.',
future: 'مش ينفع تسجل حاجة لتاريخ لسه مجاش.',
forbidden: 'مش مسموح بالحفظ ده — كلّم أمين الخدمة.',
duplicate: 'الاسم أو الرقم ده متسجل قبل كده — راجعه.'
};
/* عبارات اتأكدنا إن السيرفر بيبعتها بنصها بالظبط — مطابقة كاملة، مش بحث جوه النص */
var REJ_EXACT = {
'الجمعة دي اتقفلت بعد تسجيلها': 'closed',
'التصريح انتهى': 'expired',
'مينفعش تسجل افتقاد قبل الجمعة': 'future'
};
/* نص السيرفر الخام مش بيتعرض للمستخدم خالص.
   التصنيف بكود معروف من السيرفر أو بمطابقة كاملة لعبارة مؤكدة — مش بكلمة جوه النص
   (كلمة زي «موجود» أو «لسه» ممكن تكون في سبب مالوش علاقة وتطلّع تشخيص غلط).
   أي حاجة مش مؤكدة → الرسالة العامة. */
/* رسالة رفض بوابة الباسورد: العربي المفهوم على الشاشة، والسبب التقني في الكونسول بس */
function gateErr(res, fb){
var raw = (res && typeof res === 'object') ? String(res.error || res.message || '') : '';
var safe = srvErr(res, '');
if(!safe && raw){ try{ console.warn('[gate-reject] ' + raw); }catch(e){} }
return safe || fb;
}
function rejText(fb){
var code = String((Q && Q.rejCode) || '').toLowerCase();
if(code && REJ_TEXT[code]) return REJ_TEXT[code];
var raw = String((Q && Q.rejMsg) || '').replace(/\s+/g, ' ').trim();
if(!raw) return fb;
var k = REJ_EXACT[raw];
if(k && REJ_TEXT[k]) return REJ_TEXT[k];
/* السيرفر أحيانًا بيبعت الكود نفسه في error/message (مثال "duplicate") — نطابقه ككود */
var asCode = raw.toLowerCase();
if(REJ_TEXT[asCode]) return REJ_TEXT[asCode];
/* سبب عربي مفهوم من السيرفر ومش متسجل عندنا: نعرضه بدل الرسالة العامة (بعد نفس تنقية srvErr) */
var safeRaw = srvErr({ error:raw }, '');
if(safeRaw) return safeRaw;
return fb;
}
function srvErr(e, fb){
var s = '';
if(typeof e === 'string') s = e;
else if(e && typeof e === 'object') s = (e.error || e.message || '');
s = String(s || '').trim();
if(!s) return fb;
if(s.length > 120) return fb;
if(!/[\u0600-\u06FF]/.test(s)) return fb;
if(/(PGRST|SQL|JSON|fetch|undefined|null|NaN|HTTP|error|token|rpc|status)/i.test(s)) return fb;
return s;
}
function errMsg(err){
if(!err) return 'ماحصلش — جرّب تاني';
if(err.noToken) return 'السيرفر مأكدش الباسورد — العملية اتلغت وماحصلش أي تغيير. اقفل الصفحة وافتحها واكتب الباسورد تاني، ولو المشكلة فضلت كلم الأدمن';
if(err.network || !err.status) return 'مش قادر أوصل للسيرفر — اتأكد من النت وجرّب تاني';
if(err.status === 401 || err.status === 403) return 'التصريح انتهى أو مش صالح (' + err.status + ') — ادخل بالباسورد اللي كنت شغال بيه تاني (باسورد التعديل بتاع الفصل، أو باسورد الأدمن)';
if(err.status === 404) return 'الوظيفة «' + (err.fn || '') + '» مش موجودة على السيرفر — كلم الأدمن';
if(err.status >= 500) return 'السيرفر فيه مشكلة دلوقتي (' + err.status + ') — جرّب بعد شوية';
return 'السيرفر رفض الطلب (' + err.status + ')';
}
/* ---- طابور الحفظ الآمن: كل حفظ بيتسجل على الجهاز الأول، وبعدين يترفع ---- */
var K_QUEUE = 'ss.queue.v1';
var Q = { timer:null, tries:0, busy:false, rej:0 };
function qRead(){ try{ var v = JSON.parse(localStorage.getItem(K_QUEUE)||'[]'); return Array.isArray(v) ? v : []; }catch(e){ return []; } }
function qWrite(l){ try{ localStorage.setItem(K_QUEUE, JSON.stringify(l||[])); }catch(e){} qBadge(); }
function qOpId(){ return 'op-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,8); }
function qDel(op){ qWrite(qRead().filter(function(x){ return x.op !== op; })); }
function qText(n){
if(n === 1) return 'فيه عملية حفظ واحدة لسه مش مرفوعة على السيرفر';
return 'فيه ' + ar(n) + ' عمليات حفظ لسه مش مرفوعة على السيرفر';
}
var K_QNOTE = 'ss.qnote.v1';
function qNoteGet(){ try{ return JSON.parse(localStorage.getItem(K_QNOTE) || 'null'); }catch(e){ return null; } }
function qNoteSet(msg, sub){ try{ localStorage.setItem(K_QNOTE, JSON.stringify({ m:String(msg||''), s:String(sub||''), at:Date.now() })); }catch(e){} qBadge(); }
function qNoteClear(){ try{ localStorage.removeItem(K_QNOTE); }catch(e){} qBadge(); }
function qBarFlush(){ Q.tries = 0; qFlush().then(function(n){ qRefreshAfterFlush(n); qDoneToast(n); }); }
function qBadge(){
var l = qRead(), n = l.length;
var chip = document.getElementById('qbadge');
if(chip){
if(n > 0){
chip.textContent = '⚠ ' + ar(n);
chip.title = qText(n);
chip.style.display = ''; chip.style.background = '#8a5a00'; chip.style.color = '#fff'; chip.style.whiteSpace = 'nowrap';
chip.className = 'chip qp';
} else {
chip.textContent = ''; chip.style.display = 'none'; chip.className = 'chip';
}
}
var bar = document.getElementById('qbar');
if(bar){
if(n > 0){
bar.classList.add('on');
document.body.classList.add('q-on');
var t = document.getElementById('qb-t'), st = document.getElementById('qb-s'), b = document.getElementById('qb-btn');
if(t) t.textContent = qText(n);
if(st) st.textContent = Q.busy
? 'بيحاول يرفع دلوقتي…'
: (navigator.onLine === false
? 'النت واقف — هيحاول لوحده أول ما يرجع'
: (Q.tries >= 3 ? 'مش قادر يرفع — جرّب تدخل تاني أو اتأكد من النت، وبعدين دوس «ارفع دلوقتي»'
: (Q.tries ? 'آخر محاولة مانجحتش — هيعيد لوحده' : 'هيعيد لوحده — ومتقفلش الصفحة قبل ما يترفع')));
if(b){ b.disabled = !!Q.busy; b.textContent = Q.busy ? 'بيرفع…' : 'ارفع دلوقتي'; b.onclick = qBarFlush; }
if(Q.busy) bar.classList.add('busy'); else bar.classList.remove('busy');
} else {
var _nt = qNoteGet();
if(_nt && _nt.m){
bar.classList.add('on');
document.body.classList.add('q-on');
bar.classList.remove('busy');
var t2 = document.getElementById('qb-t'), s2 = document.getElementById('qb-s'), b2 = document.getElementById('qb-btn');
if(t2) t2.textContent = _nt.m;
if(s2) s2.textContent = _nt.s || '';
if(b2){ b2.disabled = false; b2.textContent = 'تمام'; b2.onclick = function(){ qNoteClear(); }; }
} else {
bar.classList.remove('on');
document.body.classList.remove('q-on');
}
}
}
if(n > 0) qArm(); else qDisarm();
}
function qDoneToast(n){
var rj = Q.rej || 0, cf = Q.conflictN || 0;
if(cf){ toast((n > 0 ? 'اترفع ' + ar(n) + ' حفظ، و' : '') + ar(cf) + ' حفظ قديم مردود لأن حد تاني عدّل نفس الخانة قبلك'); return; }
if(!rj){ if(n > 0) toast('اترفع ' + ar(n) + ' حفظ'); return; }
toast((n > 0 ? 'اترفع ' + ar(n) + ' حفظ، و' : '') + ar(rj) + ' حفظ ماحصلش (السيرفر رفضه) — جرّب تدخله تاني');
}
function qDisarm(){ if(Q.timer){ clearTimeout(Q.timer); Q.timer = null; } Q.tries = 0; }
function qArm(){
if(Q.timer || Q.busy || !qRead().length) return;
var wait = Math.min(60000, 8000 * Math.pow(2, Math.min(Q.tries, 3)));
Q.timer = setTimeout(function(){
Q.timer = null;
/* لو الرفع التلقائي رفض حاجة، لازم نقول — قبل كده كانت بتختفي من الطابور في صمت */
qFlush().then(function(done){ if(Q.rej) qDoneToast(done); });
}, wait);
}
function qSend(e){
var a = {}, k;
for(k in e.args){ if(Object.prototype.hasOwnProperty.call(e.args,k)) a[k] = e.args[k]; }
a.p_op = e.op;
var safe = revSafeName(e.fn), a2 = null, rk = '';
if(safe && !REV_OFF[e.fn]){
a2 = {};
for(k in a){ if(Object.prototype.hasOwnProperty.call(a, k)) a2[k] = a[k]; }
if(e.fn === 'student_save'){
a2.p_sid = (a.p_student && a.p_student.id) ? String(a.p_student.id) : '';
if(a.p_student) a2.p_student = JSON.stringify(a.p_student);
}
rk = revKeyOf(e.fn, a2);
}
if(safe && rk){
/* لو مفيش رقم نسخة حقيقي للخلية، مش بنبعت p_rev خالص: السيرفر بيحفظ
   ويرجّع الرقم. التحقق من التعارض بيشتغل بس لما نكون شايفين رقم من السيرفر. */
var rv = revPrep(rk);
if(REV_KNOWN) a2.p_rev = rv;
return rpc(safe, a2).then(function(res){
var out = revTake(res, rk);
if(out === 'reject'){ Q.rejByOp = Q.rejByOp || {}; Q.rejByOp[e.op] = { code: Q.rejCode || '', msg: Q.rejMsg || '' }; }
if(out === 'conflict'){
/* حد تاني عدّل نفس الخانة بعد ما الخادم سجّل: الحفظ القديم مردود وبيتبلّغ */
Q.conflictN = (Q.conflictN || 0) + 1;
Q.rejByOp = Q.rejByOp || {};
Q.rejByOp[e.op] = { code: 'conflict', msg: 'حد تاني عدّل نفس الخانة قبلك' };
qNoteSet('حفظك القديم مردود — حد تاني عدّل نفس الخانة قبلك',
'الخانة رجعت لقيمة اللي عدّل بعدك. راجع اللي سجلته في الجلسة دي وسجّله تاني لو لسه محتاجه.');
}
qDel(e.op);
return out;
}).catch(function(err){
if(revMissing(err)){
REV_OFF[e.fn] = true;
qNoteSet('التحقق من تعارض الحفظ مش شغال دلوقتي',
'الدوال اللي بتتحقق من التعارض مش متاحة على السيرفر — يعني آخر واحد يحفظ هو اللي هيكسب، ومش بنقدر نقولك إن حد تاني عدّل نفس الخانة.');
return qSend(e);
}
if(err && err.status && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429 && err.status !== 401 && err.status !== 403){ Q.rejByOp = Q.rejByOp || {}; Q.rejByOp[e.op] = { code:'', msg: errMsg(err) }; qDel(e.op); return 'reject'; }
return 'retry';
});
}
return rpc(e.fn, a).then(function(res){
if(res === true || (res && res.ok)){ qDel(e.op); return 'ok'; }
/* السيرفر رفض الحفظ: بنسجّل السبب ونرجّع reject، واللي بينادي بيعرضه.
   قبل كده كان الرفض بيتمسح من الطابور وبيتعرض كإنه «اتحفظ». */
Q.rejMsg = (res && (res.error || res.message)) ? String(res.error || res.message) : '';
qDel(e.op); return 'reject';
}).catch(function(err){
if(err && err.status && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429 && err.status !== 401 && err.status !== 403){
Q.rejMsg = errMsg(err); qDel(e.op); return 'reject';
}
return 'retry';
});
}
/* ---------- حماية من تعارض الحفظ ----------
لو حد تاني عدّل نفس الخلية بعد ما فتحت الصفحة، الحفظ بيترفض برسالة واضحة
بدل ما تعديله يضيع في هدوء. لو الدوال دي لسه مش على السيرفر، الصفحة
بترجع تحفظ بالطريقة القديمة لوحدها من غير أي رسالة. */
var K_REV = 'ss.rev.v1';
var REV = (function(){ try{ return JSON.parse(localStorage.getItem(K_REV) || '{}') || {}; }catch(e){ return {}; } })();
var REV_OFF = {};
function revSave(){ try{ localStorage.setItem(K_REV, JSON.stringify(REV)); }catch(e){} }
function revSafeName(fn){ return fn === 'weekly_set' ? 'weekly_set_safe' : (fn === 'followup_set' ? 'followup_set_safe' : (fn === 'sv_set' ? 'sv_set_safe' : (fn === 'student_save' ? 'student_save_safe' : (fn === 'sv_meet_set' ? 'sv_meet_set_safe' : '')))); }
function revKind(fn){ return fn === 'weekly_set' ? 'weekly' : (fn === 'followup_set' ? 'followup' : (fn === 'sv_set' ? 'servant' : (fn === 'student_save' ? 'student' : (fn === 'sv_meet_set' ? 'meet' : '')))); }
function revKeyOf(fn, a){
var kind = revKind(fn); if(!kind || !a) return '';
var id = (fn === 'weekly_set' || fn === 'followup_set') ? a.p_id : a.p_sid;
if(id === undefined || id === null || id === '') return '';
var day;
if(fn === 'student_save') day = '';
else if(fn === 'sv_meet_set') day = a.p_ym ? (String(a.p_ym).slice(0, 7) + '-01') : '';
else day = (fn === 'followup_set') ? a.p_week : a.p_day;
if(day === undefined || day === null || day === ''){ if(fn !== 'student_save') return ''; }
return kind + ':' + String(id) + ':' + (day === '' ? '' : String(day).slice(0, 10));
}
function revMissing(err){
if(!err || err.status !== 404) return false;
return /PGRST202|schema cache|Could not find the function/i.test(String(err.detail || '') + ' ' + String(err.message || ''));
}
var REV_KNOWN = true;
function revPrep(key){
/* بنسأل: إحنا عارفين رقم النسخة الحقيقي قبل الحفظ ولا لأ؟
   لو مش عارفين (مفيش مزامنة)، رسالة التعارض لازم تبقى أهدى وأصدق. */
REV_KNOWN = !(REV[key] == null || Number(REV[key]) <= 0);
return (REV[key] == null ? 0 : (Number(REV[key]) || 0));
}
function revTake(res, key){
if(res && res.ok === true){ REV[key] = Number(res.rev) || 0; revSave(); return 'ok'; }
if(res && res.conflict === true){ REV[key] = Number(res.rev) || 0; revSave(); return 'conflict'; }
/* رفض من السيرفر: نسجّل السبب عشان يظهر للمستخدم بدل رسالة عامة */
Q.rejMsg = (res && (res.error || res.message)) ? String(res.error || res.message) : '';
Q.rejCode = (res && res.code) ? String(res.code) : '';
return 'reject';
}
function revSync(kinds, ids, from, to){
if(!kinds || !kinds.length || !ids || !ids.length) return Promise.resolve(0);
var sv = servant() || {};
/* بنبعت السبعة بارامترات كل مرة (بالقيمة أو null) عشان النداء يطابق
   توقيع واحد بس على السيرفر. خمسة أو ستة بيرجعوا 404 وبنخسر المزامنة في صمت. */
var args = {
p_code: sv.code || null,
p_class: MEM.cls || null,
p_pass: MEM.entry || null,
p_kinds: kinds, p_ids: ids, p_from: from, p_to: to
};
if(!args.p_code && !(args.p_class && args.p_pass)) return Promise.resolve(0);
return rpc('ss_rev_list', args).then(function(rows){
(rows || []).forEach(function(r){
if(!r || !r.ref || !r.kind) return;
var day = String(r.day || '').slice(0, 10);
REV[r.kind + ':' + String(r.ref) + ':' + day] = Number(r.rev) || 0;
});
revSave();
return (rows || []).length;
}).catch(function(){
/* لو النداء فشل (شبكة أو بوابة) مش بنسكت: بنقول للمستخدم إن الحفظ
   هيتم من غير تحقق من آخر تعديل، مرة واحدة في الجلسة. */
if(!window.REV_WARNED){ window.REV_WARNED = 1;
toast('مش قادر أتأكد من آخر تعديل على السيرفر — الحفظ هيتم من غير تحقق'); }
return 0; });
}
function revYear(){
/* مدى واسع (السنة اللي فاتت واللي جاية كمان) عشان صفوف اجتماعات الخدام
   بتتخزن بأول يوم في الشهر، وأي شهر في أي سنة يبقى جوه المدى. */
var ym = MEM.weekMonth || todayISO().slice(0, 7), y = +ym.slice(0, 4);
return { from: (y - 1) + '-01-01', to: (y + 1) + '-12-31' };
}
function revSyncClass(d){
var yr = revYear(), ids = [];
((d && d.students) || []).forEach(function(x){ if(x && x.id !== undefined && x.id !== null) ids.push(String(x.id)); });
revSync(['weekly', 'followup', 'student'], ids, yr.from, yr.to);
}
function conflictReload(which){
toast(REV_KNOWN ? 'حد تاني عدّل نفس الحاجة — حدّث الصفحة' : 'الصفحة اتحدّثت — دوس تاني');
if(which === 'sv'){
var ap = document.querySelector('#pane');
if(ap) paintAmanah(ap);
return;
}
cvClear();
MEM.folLoaded = null;
loadClass();
}
function svMeetSet(args){
var rk = revKeyOf('sv_meet_set', args);
if(!rk || REV_OFF.sv_meet_set) return rpc('sv_meet_set', args);
var a = {}, k;
for(k in args){ if(Object.prototype.hasOwnProperty.call(args, k)) a[k] = args[k]; }
var rv = revPrep(rk);
if(REV_KNOWN) a.p_rev = rv;
return rpc('sv_meet_set_safe', a).then(function(res){
var out = revTake(res, rk);
if(out === 'ok') return true;
if(out === 'conflict') return 'conflict';
return res;
}).catch(function(err){
if(revMissing(err)){ REV_OFF.sv_meet_set = true; delete a.p_rev; return rpc('sv_meet_set', args); }
throw err;
});
}
function svSet(args){
var rk = revKeyOf('sv_set', args);
if(!rk || REV_OFF.sv_set) return rpc('sv_set', args);
var a = {}, k;
for(k in args){ if(Object.prototype.hasOwnProperty.call(args, k)) a[k] = args[k]; }
var rv = revPrep(rk);
if(REV_KNOWN) a.p_rev = rv;
return rpc('sv_set_safe', a).then(function(res){
var out = revTake(res, rk);
if(out === 'ok') return true;
if(out === 'conflict') return 'conflict';
return res;
}).catch(function(err){
if(revMissing(err)){ REV_OFF.sv_set = true; delete a.p_rev; return rpc('sv_set', args); }
throw err;
});
}
/* كاش بيانات الفصل: نفس النداء بيتكرر (كارت الرئيسية + فتح الفصل) */
var CV_CACHE = {}, CV_TTL = 30000;
function cvKey(a){ var sv = servant() || {}; return [String(a.p_class||''), String(a.p_section||''), String(a.p_code||sv.code||'')].join('|'); }
function cvClear(){ CV_CACHE = {}; }
function cvFetch(args){
var k = cvKey(args), c = CV_CACHE[k];
if(c && (Date.now() - c.at) < CV_TTL) return Promise.resolve(c.data);
return rpc('class_view', args).then(function(d){ if(d) CV_CACHE[k] = { at: Date.now(), data: d }; return d; });
}
/* نسخة الفصل من غير الصور: السيرفر بيرجّع مفتاح صورة لكل طالب بدل الصورة نفسها.
   لو الدالة الجديدة لسه مش موجودة على السيرفر، بنرجع لـclass_view العادية. */
var CV_LITE = null;
function cvClass(args){
var k = cvKey(args), c = CV_CACHE[k];
if(c && (Date.now() - c.at) < CV_TTL) return Promise.resolve(c.data);
function take(d){
if(d){
CV_CACHE[k] = { at: Date.now(), data: d };
if(d.ph_tok){ PH_CTX.cls = String(args.p_class || ''); phTokAdd(d.ph_sec || '', d.ph_exp, d.ph_tok); }
/* توكن صورة خاص بكل طالب (pht): لو السيرفر بعته بنستخدمه هو، ولو مش موجود
   (رد قديم أو سيرفر لسه ما اتحّدثش) الخريطة بتفضل فاضية وبنرجع للتوكن العام. */
try{
var PT = {};
(d.students || []).forEach(function(st){ if(st && st.id && st.pht) PT[String(st.id)] = String(st.pht); });
window.PH_TOK = PT;
}catch(e){ window.PH_TOK = window.PH_TOK || {}; }
}
return d;
}
if(CV_LITE === 0) return rpc('class_view', args).then(take);
return rpc('class_view_lite', args).then(function(d){ CV_LITE = 1; return take(d); }).catch(function(e){
if(e && (e.status === 404 || e.status === 400)){ CV_LITE = 0; return rpc('class_view', args).then(take); }
throw e;
});
}
function qSave(fn, args){
/* المتابعة الأسبوعية: مفيش منع لتواريخ مستقبلية — folState() هي اللي بتقرر (يفتح السبت اللي قبل الجمعة) */
/* الافتقاد: مفيش منع لتواريخ مستقبلية — folState() هي اللي بتقرر (العمود يفتح السبت اللي قبل الجمعة) */
var e = { op:qOpId(), fn:fn, args:args, at:Date.now() };
cvClear();
var l = qRead();
/* لو نفس الخانة لسه في الطابور: بنستبدل العملية القديمة بالجديدة بدل ما نبعت اتنين.
   من غير كده التانية بتتصادم مع الأولى (تعديل نفسك) وبتترفض، فالخادم يشوف «حد تاني عدّل». */
var _kk = '';
try{ _kk = revKeyOf(fn, args) || ''; }catch(_e){ _kk = ''; }
if(_kk){
l = l.filter(function(x){
if(!x || x.fn !== fn) return true;
var k2 = '';
try{ k2 = revKeyOf(x.fn, x.args) || ''; }catch(_e2){ k2 = ''; }
return k2 !== _kk;
});
}
l.push(e); qWrite(l);
return qSend(e).then(function(r){
if(r === 'retry'){ Q.tries++; qBadge(); qRepaintPending(); }
/* نثبّت سبب المحاولة دي (مش سبب أي محاولة تانية) قبل ما المُنادي يقراه */
if(r === 'reject'){ var rec = (Q.rejByOp && Q.rejByOp[e.op]) || { code:'', msg:'' }; Q.rejMsg = rec.msg || ''; Q.rejCode = rec.code || ''; if(Q.rejByOp) delete Q.rejByOp[e.op]; }
return r;
});
}
function qFlush(){
var l = qRead();
if(!l.length){ qBadge(); return Promise.resolve(0); }
if(Q.busy) return Promise.resolve(0);
Q.busy = true; qBadge();
var done = 0, rej = 0, failed = 0;
Q.rej = 0; Q.conflictN = 0;
return l.reduce(function(p, e){
return p.then(function(){ return qSend(e).then(function(r){ if(r === 'ok') done++; else if(r === 'reject' || r === 'conflict') rej++; else failed++; }); });
}, Promise.resolve()).then(function(){
Q.busy = false; Q.rej = rej;
if(failed) Q.tries++; else Q.tries = 0;
qBadge();
qRefreshAfterFlush(done);
return done;
}).catch(function(){ Q.busy = false; Q.rej = rej; Q.tries++; qBadge(); return done; });
}
/* إعادة رسم التاب عشان بانر «لسه ما اترفعش» يظهر/يختفي (من غير ما نلمس البيانات) */
function qRepaintPending(){
try{
var r = route();
if(r[0] !== 'class' || !r[1]) return;
if(!MEM.data) return;
paintTab();
}catch(e){}
}
/* بعد ما الطابور يترفع: البانر اللي بيقول «لسه ما اترفعوش» لازم يختفي،
   وإلا الصفحة تفضل بتقول حاجة غلط. بنعيد تحميل بيانات الفصل لو احنا فيه. */
function qRefreshAfterFlush(n){
try{
if(!n) return;
var r = route();
if(r[0] !== 'class' || !r[1] || !MEM.entry) return;
var mo = document.getElementById('modal');
if(mo && mo.classList.contains('on')) return;   /* مش بنقاطع المستخدم وهو بيكتب */
loadClass();
}catch(e){}
}
window.addEventListener('online', function(){ Q.tries = 0; qFlush().then(function(n){ qRefreshAfterFlush(n); qDoneToast(n); }); });
document.addEventListener('visibilitychange', function(){ if(!document.hidden && qRead().length) qFlush().then(qRefreshAfterFlush); });
window.addEventListener('beforeunload', function(ev){
if(!qRead().length) return;
ev.preventDefault();
ev.returnValue = 'فيه حفظ لسه مش مرفوع على السيرفر — لو قفلت الصفحة دلوقتي ممكن يتوه.';
return ev.returnValue;
});
(function(){
var b = document.getElementById('qb-btn');
if(b) b.onclick = function(){ Q.tries = 0; qFlush().then(function(n){ qRefreshAfterFlush(n); qDoneToast(n); }); };
})();
function servant(){
try{ var v = JSON.parse(localStorage.getItem(K_SERVANT)||'null'); return v; }catch(e){ return null; }
}
function setServant(s){ if(s) localStorage.setItem(K_SERVANT, JSON.stringify(s)); else localStorage.removeItem(K_SERVANT); }
/* ---- جوجل ---- */
var K_AUTH = 'ss.auth.v1';
function authTok(){ try{ return JSON.parse(localStorage.getItem(K_AUTH)||'null'); }catch(e){ return null; } }
function setAuthTok(v){ if(v) localStorage.setItem(K_AUTH, JSON.stringify(v)); else localStorage.removeItem(K_AUTH); }
function rpcAuth(fn, args){
var t = authTok();
var h = { 'apikey':CFG.key, 'Content-Type':'application/json' };
if(t && t.access_token) h['Authorization'] = 'Bearer ' + t.access_token;
var T = rpcTimeout();
return fetch(CFG.url + '/rest/v1/rpc/' + fn, { method:'POST', headers:h, body: JSON.stringify(args||{}), signal: T.signal })
.then(function(r){ T.stop();
if(!r.ok) return r.text().then(function(x){
var e = new Error(fn + ' ' + r.status + ' ' + x);
e.status = r.status; e.fn = fn; e.detail = x;
if(r.status === 401 || r.status === 403){ try{ setAuthTok(null); }catch(_e){} }
throw e;
});
return r.json();
}).catch(function(err){
if(err && !err.status){ var n = new Error('NETWORK ' + fn); n.network = true; n.fn = fn; throw n; }
throw err;
});
}
function googleUrl(){
return CFG.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(location.origin + location.pathname);
}
function grabOAuth(){
var hs = (location.hash||'');
if(hs.indexOf('access_token=') < 0 && hs.indexOf('error=') < 0) return null;
var q = {};
hs.replace(/^#/,'').split('&').forEach(function(kv){ var i=kv.indexOf('='); if(i>0) q[kv.slice(0,i)] = decodeURIComponent(kv.slice(i+1).replace(/\+/g,' ')); });
history.replaceState(null, '', location.pathname + location.search);
if(q.access_token){ setAuthTok({ access_token:q.access_token, refresh_token:q.refresh_token||'', at:Date.now() }); return { ok:true }; }
return { ok:false, error:(q.error_description || q.error || '') };
}
function googleResolve(){
return rpcAuth('servant_google', {}).then(function(res){
if(!res) return;
if(res.ok && res.servant){ setServant(res.servant); MEM.cls=null; afterLoginGo(); return; }
if(res.ok && res.need_profile){ googleProfile(res.email||''); return; }
if(res.blocked){ modal('<h2>حسابك موقوف</h2><p class="lead">الحساب اتحظر. كلم المسؤول.</p><button class="btn primary" onclick="closeModal()">تمام</button>'); return; }
setAuthTok(null); render();
}).catch(function(err){
if(err && (err.status === 401 || err.status === 403)){ try{ setAuthTok(null); }catch(_e){} if(!servant()) render(); }
});
}
function googleProfile(email){
if($('#g-save')) return;
modal('<h2>آخر خطوة</h2><p class="lead">جوجل أكد إنك ' + esc(email) + '. اكتب بياناتك عشان الخدمة تعرفك.</p>' +
'<div class="kv">' +
'<div><span>الاسم</span><input id="g-name" autocomplete="name"></div>' +
'<div><span>رقم الموبايل</span><input id="g-phone" dir="ltr" inputmode="tel" placeholder="01xxxxxxxxx" maxlength="11"></div>' +
'<div><span>الفصل اللي بتخدم فيه</span><select id="g-class"><option value="">اختار…</option>' +
CFG.classes.map(function(c){ return '<option value="'+c.code+'">'+esc(c.name)+'</option>'; }).join('') +
'</select></div>' +
'<div id="g-cpass-w" style="display:none"><span>باسورد الفصل</span><input id="g-cpass" type="password" autocomplete="off" maxlength="64">' +
'<div class="muted" style="margin-top:6px;font-size:11.5px">ده الباسورد اللي أمين الفصل اداهولك — باسورد الفصل اللي بتخدم فيه، مش باسورد حسابك.</div></div>' +
'</div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="g-save">حفظ ودخول</button>' +
'<button class="btn ghost" onclick="setAuthTok(null);closeModal();render()">إلغاء</button></div>');
(function(){
var sel=$('#g-class'), w=$('#g-cpass-w');
function syncG(){ if(!sel||!w) return; var on=!!sel.value; w.style.display = on ? '' : 'none'; if(!on){ var i=$('#g-cpass'); if(i) i.value=''; } }
syncG(); if(sel) sel.onchange = syncG;
})();
$('#g-save').onclick = function(){
var nm=$('#g-name').value.trim(), ph=normPhone($('#g-phone').value), cl=$('#g-class').value;
var cp=(($('#g-cpass')||{}).value||'').trim();
if(nm.length<3 || !cl){ toast('كمّل البيانات'); return; }
if(!cp){ var i2=$('#g-cpass'); if(i2) i2.focus(); toast('اكتب باسورد الفصل'); return; }
if(!ph || !phoneOk(ph)){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
var b=$('#g-save'); b.disabled=true; b.textContent='بيحفظ…';
var gArgs = { p_name:nm, p_phone:ph, p_class:cl };
gArgs[REG_CPASS_FIELD] = cp;
rpcAuth('servant_google', gArgs).then(function(res){
b.disabled=false; b.textContent='حفظ ودخول';
if(res && res.ok && res.servant){ closeModal(); setServant(res.servant); MEM.cls=null; afterLoginGo(); return; }
if(res && res.exists){ toast('في خادم بنفس الاسم والرقم — كلم المسؤول'); return; }
toast(srvErr(res, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ b.disabled=false; b.textContent='حفظ ودخول'; toast(errMsg(err)); });
};
}
/* صفحة الأدمن: الباسورد نفسه مش بيتحفظ على الجهاز خالص.
السيرفر بيدّي تصريح مؤقت، والموقع بيحفظه في localStorage (مفتاح ss.adm2.v1)
عشان يفضل شغال في كل الصفحات وكل التابات على نفس الجهاز ساعتين من الدخول.
بيتمسح لما تدوس قفل، أو لما الساعتين يخلصوا، أو لما باسورد الأدمن يتغير،
والقفل من تاب بيقفل التابات التانية المفتوحة كمان. التصريح للجهاز ده لوحده،
وأي جهاز تاني فاتح صفحة الأدمن بيفضل فاتح لحد ما تصريحه يخلص. */
var ADMIN_TOK = null;
var ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null };
var ADM_STAGE = 'primary';
var AM_STAGE = 'primary';
function anyAdminTok(){ for(var i=0;i<STAGES.length;i++){ if(ADMIN_TOKS[STAGES[i].code]) return true; } return false; }
function admSwitch(st){
if(!stageKnown(st)) st = 'primary';
var any = anyAdminTok();
if(any && !ADMIN_TOKS[st]){
  var have = ''; for(var i=0;i<STAGES.length;i++){ if(ADMIN_TOKS[STAGES[i].code]) have = STAGES[i].name; }
  toast('التصريح اللي معاك بيفتح ' + have + ' بس'); return;
}
ADM_STAGE = st; MEM.admin = null; MEM.mbStage = ADM_STAGE; MEM.mbRows = null; admCacheClear(); renderAdmin();
}
function amSwitch(st){ AM_STAGE = stageKnown(st) ? st : 'primary'; MEM.amPass = null; AM_TOK_AT = 0; render(); }
function meetLbl2(){ return 'اجتماع خدمة ' + stageName(AM_STAGE); }
function admSeg(){
  var any = anyAdminTok();
  var html = '<div class="admseg">';
  for(var i=0;i<STAGES.length;i++){
    var st = STAGES[i].code;
    var on = (ADM_STAGE === st) ? ' primary' : '';
    var dis = (any && !ADMIN_TOKS[st]) ? ' disabled aria-disabled="true" title="التصريح اللي معاك مش بيغطي المرحلة دي"' : '';
    html += '<button class="btn small' + on + '" type="button"' + dis + ' onclick="admSwitch(\'' + st + '\')">' + esc(STAGES[i].name) + '</button>';
  }
  return html + '</div>';
}
var ADMIN_TOK_AT = 0, ADMIN_TTL_MS = 2 * 60 * 60 * 1000, ADMIN_TTL_T = null;
/* تصريح أمناء الخدمة ٨ ساعات (قرار كيرلس ١٧/١٢) — تصريح الأدمن يفضل ساعتين */
var AM_TTL_MS = 8 * 60 * 60 * 1000;
var AM_TOK_AT = 0;
function adminTokStop(){ if(ADMIN_TTL_T){ try{ clearTimeout(ADMIN_TTL_T); }catch(e){} ADMIN_TTL_T = null; } }
/* تصريح الأدمن بيفضل شغال في كل صفحات الموقع وفي كل التابات (localStorage)
لحد ساعتين من الدخول، وبيتمسح لما يدوس قفل أو لما التصريح يخلص. */
var K_ADM2 = 'ss.adm2.v1';
function admSave(){
try{
if(!ADMIN_TOK && !anyAdminTok()){ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); return; }
localStorage.setItem(K_ADM2, JSON.stringify({ t:ADMIN_TOKS, p:ADMIN_TOKS.primary || null, q:ADMIN_TOKS.prep || null, at:ADMIN_TOK_AT || Date.now() }));
}catch(e){}
}
function admLoad(){
try{
var raw = localStorage.getItem(K_ADM2) || sessionStorage.getItem(K_ADM2); if(!raw) return false;
var o = JSON.parse(raw) || {};
if(o.t && typeof o.t === 'object'){
  for(var _si=0;_si<STAGES.length;_si++){ var _sc = STAGES[_si].code; ADMIN_TOKS[_sc] = o.t[_sc] || null; }
} else {
  ADMIN_TOKS.primary = o.p || null; ADMIN_TOKS.prep = o.q || null;
}
if(!anyAdminTok()){ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); return false; }
var age = Date.now() - (+o.at || 0);
if(!(age >= 0) || age >= ADMIN_TTL_MS){ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); return false; }
ADMIN_TOK = ADMIN_TOKS[ADM_STAGE] || ADMIN_TOKS.primary || ADMIN_TOKS.prep || ADMIN_TOKS.sec || ADMIN_TOKS.uni || null;
ADMIN_TOK_AT = +o.at || Date.now();
adminTokStart();
return !!ADMIN_TOK;
}catch(e){ return false; }
}
function adminTokStart(){
adminTokStop();
if(!ADMIN_TOK_AT) ADMIN_TOK_AT = Date.now();
var left = ADMIN_TTL_MS - (Date.now() - ADMIN_TOK_AT);
if(left < 1000) left = 1000;
ADMIN_TTL_T = setTimeout(function(){
ADMIN_TTL_T = null;
if(!ADMIN_TOK) return;
ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null }; ADMIN_TOK = null; ADMIN_TOK_AT = 0; MEM.admin = null; admCacheClear();
try{ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); }catch(e){}
toast('التصريح خلص بعد ساعتين — اكتب باسورد الأدمن تاني');
try{ if((location.hash || '').indexOf('#/admin') === 0) render(); }catch(e){}
}, left);
}
var ADMIN_PAGE = null;
function adminPass(){ return ADMIN_TOKS[ADM_STAGE]; }
/* مرحلة الأدمن الحالية: كل حاجة بتعرض فصول لازم تتقصر على المرحلة دي */
function admStageName(){ return stageName(ADM_STAGE); }
function admStageClasses(){ var st = ADM_STAGE;
  return CFG.classes.filter(function(c){ return (c.stage || 'primary') === st; }); }
function admInStage(code){ var ci = (code ? classInfo(code) : null);
  if(!ci) return false; return (ci.stage || 'primary') === ADM_STAGE; }
/* إلغاء تصريح الأدمن على السيرفر لازم يوصل فعلًا: لو النت قطع أو الطلب فشل،
التوكن بيتخزن في طابور على الجهاز، وبيتعاد عند رجوع الشبكة وعند أول تحميل
للصفحة بعد كده، وبيتشال من الطابور بس لما السيرفر يأكد الإلغاء. */
var K_LOCKQ = 'ss.lockq.v1';
function lockQRead(){ try{ var a = JSON.parse(localStorage.getItem(K_LOCKQ) || '[]'); return Array.isArray(a) ? a.filter(function(x){ return typeof x === 'string' && x; }) : []; }catch(e){ return []; } }
function lockQWrite(a){ try{ if(!a || !a.length){ localStorage.removeItem(K_LOCKQ); return; } localStorage.setItem(K_LOCKQ, JSON.stringify(a)); }catch(e){} }
function lockQAdd(tok){ if(!tok) return; var a = lockQRead(); if(a.indexOf(tok) < 0){ a.push(tok); lockQWrite(a); } }
function lockQDrop(tok){ var a = lockQRead(); var i = a.indexOf(tok); if(i >= 0){ a.splice(i, 1); lockQWrite(a); } }
var LOCKQ_BUSY = false, LOCKQ_T = null;
function lockRetryLater(){
if(LOCKQ_T) return;
LOCKQ_T = setTimeout(function(){ LOCKQ_T = null; try{ lockFlush(); }catch(e){} }, 20000);
}
function lockFlush(){
if(LOCKQ_BUSY) return Promise.resolve(0);
var q = lockQRead();
if(!q.length){ if(LOCKQ_T){ try{ clearTimeout(LOCKQ_T); }catch(e){} LOCKQ_T = null; } return Promise.resolve(0); }
LOCKQ_BUSY = true;
var done = 0;
return q.reduce(function(p, tok){
return p.then(function(){
return fetch(CFG.url + '/rest/v1/rpc/admin_lock', {
method:'POST', keepalive:true,
headers:{ 'apikey':CFG.key, 'Authorization':'Bearer '+CFG.key, 'Content-Type':'application/json' },
body: JSON.stringify({ p_token: tok })
}).then(function(r){
if(!r || !r.ok) throw new Error('lock ' + (r ? r.status : 0));
return r.json().catch(function(){ return true; });
}).then(function(ok){
if(ok === false) throw new Error('lock false');
done++; lockQDrop(tok);
}).catch(function(){});
});
}, Promise.resolve()).then(function(){
LOCKQ_BUSY = false;
if(lockQRead().length) lockRetryLater();
return done;
}).catch(function(){ LOCKQ_BUSY = false; return done; });
}
function tokLock(tok){
if(!tok) return;
lockQAdd(tok);
try{ lockFlush(); }catch(e){}
}
try{ window.addEventListener('online', function(){ try{ lockFlush(); }catch(e){} }); }catch(e){}
setTimeout(function(){ try{ lockFlush(); }catch(e){} }, 900);
function admCacheClear(){ try{ localStorage.removeItem(ADM_CACHE_K + '.primary'); localStorage.removeItem(ADM_CACHE_K + '.prep'); }catch(e){} }
function adminLockNow(){ var t1 = ADMIN_TOKS.primary, t2 = ADMIN_TOKS.prep; adminTokStop(); ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null }; ADMIN_TOK = null; ADMIN_TOK_AT = 0; MEM.admin = null; admCacheClear(); try{ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); }catch(e){} tokLock(t1); tokLock(t2); }
function amanahLockNow(){ var t = MEM.amPass; MEM.amPass = null; AM_TOK_AT = 0; tokLock(t); }
function amTokExpired(){ return !!(MEM.amPass && AM_TOK_AT && (Date.now() - AM_TOK_AT) > AM_TTL_MS); }
function adminPurgeOld(){
try{ sessionStorage.removeItem(K_ADMIN); localStorage.removeItem(K_ADMIN); }catch(e){}
}
adminPurgeOld();
/* استرجاع تصريح الأدمن لو لسه في نفس الجلسة (تاب مفتوح) — بعد أي reload */
admLoad();
/* ================= التوجيه ================= */
function route(){
var h = (location.hash||'#/').replace(/^#\/?/,'').split('?')[0].toLowerCase();
return h.split('/');
}
function goHome(){
try{ history.replaceState(null, '', location.pathname + location.search + '#/'); }catch(e){ try{ location.hash = '#/'; }catch(_e){} }
renderHome();
}
/* داخل من لينك فصل قبل تسجيل الدخول: بنحفظ اللينك ونرجّعه له بعد ما يدخل.
   المفتاح ss.after.v1 — وبيتمسح أول ما نستخدمه أو أول ما يعمل خروج. */
function afterLoginSet(h){ try{ if(h) localStorage.setItem('ss.after.v1', h); else localStorage.removeItem('ss.after.v1'); }catch(e){} }
function afterLoginGet(){ try{ var t = localStorage.getItem('ss.after.v1') || ''; return /^#\/class\/[a-z0-9]+$/i.test(t) ? t : ''; }catch(e){ return ''; } }
function afterLoginGo(){ var t = afterLoginGet(); afterLoginSet(''); if(t && t !== (location.hash||'')) location.hash = t; render(); }
/* عنوان التبويب بيتغيّر مع الصفحة — عشان التابات واللينكات تبان باسمها */
function setPageTitle(pg, arg){
  var B = 'مدارس الأحد', t;
  if(pg === ''){ t = 'مدارس الأحد — كنيسة العذراء مريم برك الخيام'; }
  else if(pg === 'readings'){ try{ if(arg && frValidISO(arg) && !isFridayISO(arg)){ t = frDateLabel(arg) + ' (مش جمعة) — ' + B; } else { t = (arg ? 'قراءات الجمعة ' + frDateLabel(arg) + ' — ' : 'قراءات الجمعة — ') + B; } }catch(e){ t = 'قراءات الجمعة — ' + B; } }
  else if(pg === 'guide'){ t = 'دليل الاستخدام — ' + B; }
  else if(pg === 'privacy'){ t = 'الخصوصية — ' + B; }
  else if(pg === 'me'){ t = 'صفحتي — ' + B; }
  else if(pg === 'amanah'){ t = 'أمناء الخدمة — ' + B; }
  else if(pg === 'admin'){ t = 'الأدمن — ' + B; }
  else if(pg === 'sa'){ t = 'الإدارة — ' + B; }
  else if(pg === 'class' && arg){ try{ t = classInfo(arg).name + ' — ' + B; }catch(e){ t = B; } }
  else { t = B; }
  try{ if(document.title !== t) document.title = t; }catch(e){}
}
/* صفحة «الإدارة» بقت في ملف منفصل sa.v1.js — مش بيتحمّل غير لما حد يفتح #/sa */
try{
window.__ss = {
  rpc: rpc, esc: esc, toast: toast, ar: ar, stageName: stageName, classInfo: classInfo,
  STAGES: STAGES, CFG: CFG, fmtDT: fmtDT, errMsg: errMsg, okTrue: okTrue, modal: modal,
  askConfirm: askConfirm, $$: $$, setPageTitle: setPageTitle,
  authTok: authTok, setAuthTok: setAuthTok, rpcAuth: rpcAuth, googleUrl: googleUrl, servant: servant, gateOn: gateOn,
  render: function(){ return render(); }
};
}catch(e){}
function renderSA(sub, arg){
  var app = document.getElementById('app');
  if(window.__saRender){ return window.__saRender(sub, arg); }
  if(!app) return;
  app.innerHTML = '<div class="sa-wrap"><div class="muted" style="padding:30px 12px;text-align:center">بتحمّل صفحة الإدارة…</div></div>';
  if(window.__saLoading) return;
  window.__saLoading = true;
  var sc = document.createElement('script');
  sc.src = 'sa.v1.js?v=61';
  sc.onload = function(){ window.__saLoading = false; if(window.__saRender) window.__saRender(sub, arg); };
  sc.onerror = function(){ window.__saLoading = false; app.innerHTML = '<div class="sa-wrap"><div class="muted" style="padding:30px 12px;text-align:center">مش قادر أحمّل الصفحة — جرّب تاني بعد شوية.</div></div>'; };
  document.head.appendChild(sc);
}
/* قفل الموقع كله ورا التسجيل — مقفول دلوقتي، بيتفتح بـ ?gate=1 أو ss.gate.v1 */
function gateOn(){
try{ return (localStorage.getItem('ss.gate.v1') === '1') || /[?&]gate=1/.test(location.search || ''); }catch(e){ return false; }
}
function render(){
/* أي رد سيرفر متأخر كان بيكتب فوق الصفحة اللي المستخدم فتحها بعد كده.
   بنستبدل عنصر #app بنسخة جديدة كل رسمة: الردود القديمة بتكتب في عنصر مقطوع
   من الصفحة، فمش بتظهر، والصفحة الحالية مابتتلمسش. */
try{ var _old = document.getElementById('app'); if(_old && _old.parentNode){ _old.parentNode.replaceChild(_old.cloneNode(false), _old); } }catch(e){}
window.__RT = (window.__RT || 0) + 1;
hdr();
var r = route();
/* البوابة: أي صفحة غير الرئيسية والزائر مش مسجل → شاشة الدخول */
if(gateOn() && !servant() && !authTok() && r[0] !== ''){ try{ location.hash = '#/'; }catch(e){} }
var _pg = r[0] || '';
setPageTitle(_pg, r[1]);
/* شريط الآية والتاريخ القبطي في الرئيسية بس (قرار كيرلس ٢٤/١٢) */
try{
  var _vb = document.querySelector('header.site .vbar');
  if(_vb){ _vb.style.display = (r[0] === '') ? '' : 'none'; }
}catch(e){}
/* توقيع الفوتر بيظهر في الصفحات العامة بس — مش في الأدمن ولا اللي وراء الدخول */
try{
  var _mb = document.getElementById('made-by');
  if(_mb){ var _pubOnly = {'admin':1,'amanah':1,'class':1,'me':1}; _mb.style.display = _pubOnly[r[0]] ? 'none' : ''; }
}catch(e){}
if(ADMIN_PAGE === 'amanah' && _pg !== 'amanah') amanahLockNow();
ADMIN_PAGE = _pg;
/* الباسورد وتصريح الإضافة في الذاكرة بس، وبيتمسحوا أول ما نسيب شاشة الفصل */
if(!(r[0]==='class' && r[1] && MEM.cls === r[1])){ MEM.entry = null; }
closeModal();
if(r[0]==='class' && r[1]){
  if(classInfo(r[1]).name === 'بدون فصل'){ goHome(); return; }
  return renderClass(r[1]);
}
if(r[0]==='readings') return renderReadingsPage();
if(r[0]==='admin') return renderAdmin(r[1] || '');
if(r[0]==='sa') return renderSA(r[1] || '', r[2] || '');
if(r[0]==='me') return renderMePage();
if(r[0]==='amanah') return renderAmanahPage();
if(r[0]==='guide') return renderGuide();
if(r[0]==='privacy') return renderPrivacy();
if(r[0] !== ''){ return renderNotFound(); }
return renderHome();
}
window.addEventListener('hashchange', function(){ try{ var _sp=document.getElementById('ssbot'); if(_sp && _sp.classList.contains('open')){ _sp.classList.remove('open'); document.body.classList.remove('ss-chat-open'); _sp.style.bottom=''; _sp.style.maxHeight=''; } }catch(e){} MEM.cls=null; MEM.entry=null; MEM.section=null; MEM.data=null; MEM.tab='students'; render(); if(authTok() && !servant()) setTimeout(googleResolve, 150); });
/* الخروج من الموقع أو إغلاق التاب يقفل الأدمن وأمناء الخدمة فورًا، وعلى السيرفر كمان */
window.addEventListener('pagehide', function(){ amanahLockNow(); });
window.addEventListener('beforeunload', function(){ amanahLockNow(); });
window.addEventListener('pageshow', function(e){ if(e && e.persisted){ admLoad(); MEM.amPass = null; render(); } });
/* القفل من تاب واحد لازم يقفل التابات التانية المفتوحة على نفس الجهاز */
window.addEventListener('storage', function(e){
if(!e || e.key !== K_ADM2) return;
if(!e.newValue){
adminTokStop(); ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null }; ADMIN_TOK = null; ADMIN_TOK_AT = 0; MEM.admin = null; admCacheClear();
try{ render(); }catch(_e){}
return;
}
try{ admLoad(); render(); }catch(_e){}
});
/* ================= تاريخ ميلاد الخادم =================
   ME.birth: undefined = لسه بنسأل السيرفر، null = مفيش تاريخ، 'YYYY-MM-DD' = متسجل.
   التنبيه بيظهر لأي خادم لسه مسجلش تاريخ ميلاده، وبيتقفل بزرار، وبيختفي
   أول ما التاريخ يتحفظ. */
var BIRTH_Q = [], BIRTH_BUSY = false;
var K_BIRTH_SKIP = 'ss.birthskip.v1';
function birthISO(){ return (typeof ME.birth === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(ME.birth)) ? ME.birth : ''; }
function birthSet(v){ ME.birth = (v && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)) ? v : null; }
function birthLoad(cb){
var s = servant();
if(!s || !s.code){ if(ME.birth === undefined) ME.birth = null; if(cb) cb(); return; }
rpc('servant_birth', { p_code: s.code }).then(function(r){
if(r && r.ok) birthSet(r.birth); else if(ME.birth === undefined) ME.birth = null;
if(cb) cb();
}).catch(function(){ if(ME.birth === undefined) ME.birth = null; if(cb) cb(); });
}
function birthEnsure(cb){
if(ME.birth !== undefined){ if(cb) cb(); return; }
if(cb) BIRTH_Q.push(cb);
if(BIRTH_BUSY) return;
BIRTH_BUSY = true;
birthLoad(function(){
BIRTH_BUSY = false;
var q = BIRTH_Q; BIRTH_Q = [];
for(var i = 0; i < q.length; i++){ try{ q[i](); }catch(e){} }
birthNudge();
});
}
function birthSkip(){ try{ sessionStorage.setItem(K_BIRTH_SKIP, '1'); }catch(e){} }
function birthSkipped(){ try{ return sessionStorage.getItem(K_BIRTH_SKIP) === '1'; }catch(e){ return false; } }
function birthNudge(){
var host = document.getElementById('app');
var old = document.getElementById('birth-nudge');
if(old && old.parentNode) old.parentNode.removeChild(old);
if(!host) return;
if(!servant()) return;
if(ME.birth !== null) return;
if(birthSkipped()) return;
if(route()[0] === 'me') return;
var d = document.createElement('div');
d.id = 'birth-nudge';
d.className = 'banner blue';
d.setAttribute('role', 'status');
d.style.cssText = 'margin:0 0 14px;align-items:center';
d.innerHTML = '<span aria-hidden="true">🎂</span>' +
'<div style="flex:1;min-width:0"><b>من فضلك ادخل تاريخ ميلادك</b>' +
'<div style="margin-top:2px;font-size:12.5px">من صفحة «صفحتي» — بيظهر في قايمة أعياد ميلاد الخدام عند أمناء الخدمة.</div></div>' +
'<button class="btn small primary" type="button" id="birth-go">صفحتي</button>' +
'<button class="btn small ghost" type="button" id="birth-x" aria-label="إغلاق التنبيه" style="padding:6px 10px">✕</button>';
host.insertBefore(d, host.firstChild);
var go = document.getElementById('birth-go');
if(go) go.onclick = function(){ location.hash = '#/me'; };
var x = document.getElementById('birth-x');
if(x) x.onclick = function(){ birthSkip(); birthNudge(); };
}
/* بنلف render عشان التنبيه يظهر على أي صفحة بعد كل رسمة */
(function(){
var _render = render;
render = function(){
var v = _render.apply(this, arguments);
try{ birthEnsure(); birthNudge(); }catch(e){}
return v;
};
})();
/* ================= الرئيسية ================= */
function bdayHTML(l){
if(!l || !l.length) return '';
return '<h2 class="sec">مواليد الشهر 🎂</h2><div class="grid g3">' + l.map(function(x){
var d = x.in_days;
var dw = function(n){ n = Math.abs(n); return n === 1 ? 'يوم' : (n === 2 ? 'يومين' : (n <= 10 ? ar(n) + ' أيام' : ar(n) + ' يوم')); };
var when = d === 0 ? 'النهارده' : (d > 0 ? 'بعد ' + dw(d) : 'عدّى ' + dw(d));
var sec = x.section === 'boys' ? 'أولاد' : (x.section === 'girls' ? 'بنات' : '');
return '<div class="card" style="padding:14px 16px"><b>' + esc(x.name) + '</b>' + (sec ? ' <span class="chip">' + esc(sec) + '</span>' : '') +
'<div class="muted" style="margin-top:5px">' + esc(when) + ' — ' + esc(String(x.birth).slice(8,10) + '/' + String(x.birth).slice(5,7)) + '</div></div>';
}).join('') + '</div>';
}
/* ================= الرئيسية الذكية (الخادم) ================= */
function isoAdd(iso, n){
var d = new Date(String(iso) + 'T12:00:00');
if(isNaN(d)) return String(iso);
d.setDate(d.getDate() + n);
return d.getFullYear() + '-' + p2(d.getMonth()+1) + '-' + p2(d.getDate());
}
function isFridayISO(x){ return new Date(String(x) + 'T12:00:00').getDay() === 5; }
function nextFridayISO(){
var t = todayISO();
if(t < LAUNCH_DATE) t = LAUNCH_DATE;
for(var i = 0; i < 10; i++){
var d = isoAdd(t, i);
if(isFridayISO(d) && !isSkippedDay(d)) return d;
}
return '';
}
function bdInWeek(birth, from, to){
var b = String(birth || '').slice(0, 10);
if(b.length < 10) return '';
var md = b.slice(5);
for(var i = 0; i <= 7; i++){
var d = isoAdd(from, i);
if(d > to) break;
if(d.slice(5) === md) return d;
/* مولود ٢٩ فبراير: السنة اللي مش كبيسة كان عيده بيختفي خالص — بنحتفل بيه ٢٨ فبراير */
if(md === '02-29' && d.slice(5) === '02-28'){
var y = +d.slice(0,4);
if(!(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) return d;
}
}
return '';
}
function stPhone(st){
return String((st && (st.phone || st.phone_father || st.phone_mother)) || '').replace(/[^\d+]/g, '');
}
function callBtn(st){
var ph = stPhone(st);
if(!ph) return '<span class="muted" style="font-size:11px">مفيش رقم</span>';
return '<a class="btn small" href="tel:' + ph + '" style="text-decoration:none;padding:6px 12px;font-size:12px;white-space:nowrap">📞 اتصل</a>';
}
function smartCardHTML(d, ci, code){
var list = (d && d.students) || [], weekly = (d && d.weekly) || [];
var mm = {};
var seenW = mbLastWeekly(weekly);
Object.keys(seenW).forEach(function(k){
var w = seenW[k];
mm[w.sid] = mm[w.sid] || {};
mm[w.sid][String(w.day || '').slice(0,10)] = w;
});
var nf = nextFridayISO();
var seen = {};
weekly.forEach(function(w){
var day = String((w || {}).day || '').slice(0, 10);
if(day && (w.s || w.m || w.t)) seen[day] = 1;
});
var tdy = todayISO();
var past = Object.keys(seen).filter(function(x){
return isFridayISO(x) && !isSkippedDay(x) && x <= tdy;
}).sort();
var last = past.length ? past[past.length-1] : '';
var present = 0, absent = [];
if(last){
/* اللي اتسجل بعد الجمعة دي ما ينفعش يتحسب غايب ولا يدخل في المقام */
var eligible = list.filter(function(st){ return String(st.created_at || '').slice(0, 10) <= last; });
eligible.forEach(function(st){
var w = (mm[st.id] || {})[last] || {};
if(w.s) present++; else absent.push(st);
});
}
var t0 = todayISO(), t1 = isoAdd(t0, 6), bds = [];
list.forEach(function(st){
var dd = bdInWeek(st.birth, t0, t1);
if(dd) bds.push({ st:st, day:dd });
});
bds.sort(function(a, b){ return a.day < b.day ? -1 : (a.day > b.day ? 1 : 0); });

var h = '<div class="card smartc">';
h += '<div class="sc-h"><div>' +
'<div class="sc-n">' + ci.icon + ' ' + esc(ci.name) + ' <span class="chip gold">فصلك</span></div>' +
'<div class="muted" style="margin-top:5px">' + kidN(list.length) + ' في الفصل كله (القسمين)</div>' +
'</div>' +
'<a class="btn small ghost" href="#/class/' + esc(code) + '" style="text-decoration:none">افتح الفصل</a></div>';

h += '<div class="fri">' +
'<div class="fri-h">' + (nf ? (nf === todayISO() ? 'النهاردة ' + esc(friLabel(nf)) : 'الجمعة الجاية ' + esc(friLabel(nf).replace('الجمعة ', ''))) : 'الجمعة الجاية —') + '</div>' +
(last
? '<div class="fri-b"><b>' + ar(present) + '</b> من <b>' + ar(eligible.length) + '</b> حضروا</div>' +
'<div class="fri-s">آخر جمعة اتسجلت: ' + esc(friLabel(last)) + '</div>'
: '<div class="fri-s">لسه مفيش حضور مسجّل للفصل' + (nf ? ' — أول جمعة هتتحسب ' + esc(friLabel(nf)) : '') + '.</div>') +
'</div>';

h += '<div class="smartsec"><div class="smartsec-h">☎️ محتاج افتقاد</div>';
if(!list.length){
h += '<div class="muted">الفصل لسه مفيش فيه مخدومين.</div>';
} else if(!last){
h += '<div class="muted">مفيش جمعة مسجّلة عشان نحسب منها مين غاب. علّم حضور جمعة الأول.</div>';
} else if(!absent.length){
h += '<div class="okmsg">كل الفصل حضر ' + esc(friLabel(last)) + ' ✓</div>';
} else {
h += '<div class="muted" style="margin-bottom:7px">اللي غاب ' + esc(friLabel(last)) + ' — ' + kidN(absent.length) + '</div>' +
'<div class="misslist">' + absent.map(function(st){
return '<div class="missrow"><span class="mn">' + esc(st.name) + '</span>' + callBtn(st) + '</div>';
}).join('') + '</div>';
}
h += '</div>';

if(bds.length){
h += '<div class="smartsec"><div class="smartsec-h">🎂 أعياد ميلاد الأسبوع</div>' +
'<div class="misslist">' + bds.map(function(x){
return '<div class="missrow"><span class="mn">' + esc(x.st.name) +
'<span class="bd">' + esc(String(x.day).slice(8, 10) + '/' + String(x.day).slice(5, 7)) + '</span></span>' + callBtn(x.st) + '</div>';
}).join('') + '</div></div>';
}
h += '</div>';
return h;
}
function paintSmart(s, ci){
var box = document.querySelector('#smart');
if(!box) return;
box.innerHTML = '<div class="card empty"><div class="i">⏳</div>بنجيب أرقام فصلك…</div>';
function show(d, why){
if(!document.querySelector('#smart')) return;
if(!d){
box.innerHTML = '<div class="card smartc"><div class="sc-h"><div>' +
'<div class="sc-n">' + ci.icon + ' ' + esc(ci.name) + ' <span class="chip gold">فصلك</span></div>' +
'<div class="muted" style="margin-top:5px">' +
(why === 'locked' ? 'افتح فصلك مرة واحدة عشان تشوف حضر الجمعة والافتقاد وأعياد الميلاد.' : 'مش قادر أجيب أرقام فصلك دلوقتي — اتأكد من النت وجرّب تاني.') +
'</div></div></div>' +
'<div class="row" style="margin-top:12px;gap:8px">' +
'<a class="btn primary" href="#/class/' + esc(s.class_code) + '" style="text-decoration:none">افتح فصلي</a>' +
(why === 'locked' ? '' : '<button class="btn ghost" type="button" id="sm-retry">جرّب تاني</button>') +
'</div></div>';
var rb = document.querySelector('#sm-retry');
if(rb) rb.onclick = function(){ paintSmart(s, ci); };
return;
}
box.innerHTML = smartCardHTML(d, ci, s.class_code);
}
var p = (MEM.cls === s.class_code && MEM.entry) ? MEM.entry : sharePass(s.class_code);
if(!p){ show(null, 'locked'); return; }
function mergeCV(parts){
var out = {}, any = false;
(parts || []).forEach(function(d){
if(!d) return;
any = true;
Object.keys(d).forEach(function(k){
if(Object.prototype.toString.call(d[k]) === '[object Array]') out[k] = (out[k] || []).concat(d[k]);
else if(out[k] === undefined) out[k] = d[k];
});
});
return any ? out : null;
}
if(classInfo(s.class_code).split){
Promise.all(SECTIONS.map(function(sec){
return cvClass({ p_code:s.code, p_class:s.class_code, p_pass:p, p_section:sec.code }).catch(function(){ return null; });
})).then(function(parts){
/* لو قسم منهم ما وصلش، ما ينفعش نعرض أرقام قسم واحد كإنها أرقام الفصل كله */
var missing = (parts || []).some(function(x){ return !x; });
if(missing){ show(null, 'err'); return; }
var d = mergeCV(parts); if(d) show(d, ''); else show(null, 'err');
})
.catch(function(){ show(null, 'err'); });
}else{
cvClass({ p_code:s.code, p_class:s.class_code, p_pass:p }).then(function(d){
if(d) show(d, ''); else show(null, 'locked');
}).catch(function(){ show(null, 'err'); });
}
}
/* ---------- وضع الجمعة: كارت بيظهر يوم الجمعة بس فوق الرئيسية ---------- */
function wantTab(){
  try{ var t = sessionStorage.getItem('ss.wanttab'); sessionStorage.removeItem('ss.wanttab'); return t || 'students'; }catch(e){ return 'students'; }
}
function fridayModeHTML(s){
  try{
    if(new Date().getDay() !== 5) return '';
    var ci = classInfo(s.class_code);
    if(!ci || ci.name === 'بدون فصل') return '';
    if(!window.__friHook){
      window.__friHook = 1;
      document.addEventListener('click', function(e){
        var a = (e.target && e.target.closest) ? e.target.closest('[data-fri-go]') : null;
        if(!a) return;
        try{ sessionStorage.setItem('ss.wanttab', a.getAttribute('data-fri-go')); }catch(err){}
      }, true);
    }
    var code = esc(s.class_code);
    return '<div class="card" id="fri-mode" style="margin-top:16px;border:2px solid #e9c86a;background:linear-gradient(180deg,#fffdf5,#fff)">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<span style="font-size:22px">\ud83d\udcc5</span>' +
      '<b style="font-size:17px">\u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647 \u0627\u0644\u062c\u0645\u0639\u0629 \u2014 ' + esc(ci.name) + '</b>' +
      '<span class="chip gold">' + esc(s.name) + '</span>' +
      '</div>' +
      '<div class="muted" style="margin:8px 0 12px">\u0633\u062c\u0651\u0644 \u062d\u0636\u0648\u0631 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647\u060c \u0648\u0628\u0639\u062f\u0647\u0627 \u0634\u0648\u0641 \u0645\u064a\u0646 \u0645\u062d\u062a\u0627\u062c \u0627\u0641\u062a\u0642\u0627\u062f.</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<a class="btn primary" data-fri-go="weekly" href="#/class/' + code + '" style="text-decoration:none">\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062d\u0636\u0648\u0631</a>' +
      '<a class="btn ghost" data-fri-go="follow" href="#/class/' + code + '" style="text-decoration:none">\u0627\u0644\u0627\u0641\u062a\u0642\u0627\u062f</a>' +
      '</div></div>';
  }catch(e){ return ''; }
}
function renderHomeServant(s){
var app = $('#app');
var ci = classInfo(s.class_code);
var hasCls = !!(ci && ci.name !== 'بدون فصل');
var h = '<section class="hero">' +
'<div><h1 style="margin:0 0 4px">أهلًا ' + esc(s.name) + ' 👋</h1>' +
'<p class="lead" style="margin:0">' + (hasCls ? 'دي صفحتك — فصلك وأرقامه أول حاجة.' : 'اختار فصلك، وهيتطلب منك باسورد الفصل.') + '</p>' +
'<div class="codechip">كودك: <code>' + esc(s.code) + '</code></div>' +
(hasCls ? '<span class="chip gold" style="margin-inline-start:8px">فصلك: ' + esc(ci.name) + '</span>' : '') + '</div>' +
'</section>';
h += '<div id="svbd"></div>';
h += fridayModeHTML(s);
h += frHomeCardHTML();
if(hasCls) h += '<div id="smart" style="margin-top:16px"></div>';
if(hasCls){
var others = CFG.classes.filter(function(c){ return c.code !== s.class_code; });
h += '<h2 class="sec">باقي الفصول</h2><div class="acc">' + others.map(function(c){
return '<div>' +
'<button type="button" class="acch" data-acc="' + c.code + '"><span>' + c.icon + '</span><b>' + esc(c.name) + '</b><i>›</i></button>' +
'<div class="accb" id="acc-' + c.code + '" style="display:none">' +
'<div class="muted" style="padding-top:10px">' + esc(c.hint || 'باسورد الفصل مطلوب عشان تفتحه.') + '</div>' +
'<button class="btn small primary" type="button" data-open="' + c.code + '" style="margin-top:10px">افتح ' + esc(c.name) + '</button>' +
'</div></div>';
}).join('') + '</div>';
} else {
h += '<h2 class="sec">الفصول</h2><div class="grid g4" id="classes"></div>';
}
h += '<div id="bday">' + bdayHTML(window.__bd) + '</div>' +
'<div class="banner blue" style="margin-top:16px"><span>ℹ️</span><div>باسوردات الفصول بيحطها الأدمن. لو الفصل لسه مقفول، كلم المسؤول.</div></div>';
app.innerHTML = h;

if(!hasCls){
var box = $('#classes');
box.innerHTML = CFG.classes.map(function(c){
return '<button type="button" class="classcard" data-c="' + c.code + '">' +
'<div class="ico">' + c.icon + '</div><b>' + esc(c.name) + '</b>' +
'<small>' + esc(c.hint) + '</small></button>';
}).join('');
$$('.classcard', box).forEach(function(el){
el.onclick = function(){ location.hash = '#/class/' + el.getAttribute('data-c'); };
});
} else {
$$('.acch').forEach(function(b){
b.onclick = function(){
var code = b.getAttribute('data-acc');
var panel = document.getElementById('acc-' + code);
if(!panel) return;
var open = panel.style.display !== 'none';
panel.style.display = open ? 'none' : '';
b.classList.toggle('on', !open);
};
});
$$('button[data-open]').forEach(function(b){
b.onclick = function(){ location.hash = '#/class/' + b.getAttribute('data-open'); };
});
paintSmart(s, ci);
}

if(MEM.bd && MEM.bdFor === s.code){
var bx0 = $('#bday'); if(bx0) bx0.innerHTML = bdayHTML(MEM.bd);
} else if(MEM.bdBusy === s.code){
var bx1 = $('#bday'); if(bx1) bx1.innerHTML = '<div class="card empty"><div class="i">🎂</div>بيحمّل…</div>';
} else {
MEM.bdBusy = s.code;
rpc('birthdays_month', { p_code: s.code }).then(function(res){
MEM.bdBusy = null;
if(!res || !res.ok){ var bxe = $('#bday'); if(bxe) bxe.innerHTML = '<div class="card empty"><div class="i">🎂</div>مش قادر أجيب أعياد الشهر دلوقتي — جرّب تحديث الصفحة.</div>'; return; }
MEM.bd = res.list || [];
MEM.bdFor = s.code;
window.__bd = MEM.bd;
var bx = $('#bday'); if(bx) bx.innerHTML = bdayHTML(MEM.bd);
}).catch(function(){ MEM.bdBusy = null; var bxf = $('#bday'); if(bxf) bxf.innerHTML = '<div class="card empty"><div class="i">🎂</div>مش قادر أجيب أعياد الشهر دلوقتي — جرّب تحديث الصفحة.</div>'; });
}
try{ paintServantWeek(s); }catch(e){}
}
/* اسم الحقل اللي بيتبعت فيه باسورد الفصل وقت التسجيل — مكان واحد بس، يتغير من هنا */
var REG_CPASS_FIELD = 'p_class_pass';
/* اسم الحقل اللي بيتبعت فيه تصريح باسورد الفصل في حذف حساب الخادم — مكان واحد بس */
var ADM_DEL_TOKEN_FIELD = 'p_edit';
function renderHome(){
var s = servant();
var app = $('#app');
if(s){ renderHomeServant(s); return; }
/* مش داخل: تسجيل أو دخول بكود */
var GOOGLE_ON = true;
var pendCls = afterLoginGet();
var pendName = pendCls ? classInfo(pendCls.split('/')[2]).name : '';
app.innerHTML =
(pendCls ? '<div class="card" style="border:1px solid #e0c98a;background:#fdf6e3;margin-bottom:12px">' +
'<b>لازم تسجّل دخول الأول</b>' +
'<div class="muted" style="margin-top:6px">انت فتحت لينك فصل' + (pendName && pendName !== 'بدون فصل' ? ' (' + esc(pendName) + ')' : '') +
' — سجّل دخولك أو اكتب كودك، وهنرجّعك لنفس الفصل على طول. وباسورد الفصل هيتسأل زي كل مرة.</div></div>' : '') +
(gateOn() ? '' : ('<section class="hero">' +
'<div><h1 style="margin:0 0 6px">مدارس الأحد</h1>' +
'<p class="lead" style="margin:0">سجّل مرة واحدة، وخد كود من 6 حروف وأرقام، وتدخل بيه من أي جهاز.</p></div>' +
'</section>' +
frHomeCardHTML())) +
'<div id="gbox" style="margin-top:16px"></div>' +
'<div class="grid g2" style="margin-top:14px">' +
'<div class="card">' +
'<h2>أول مرة معانا</h2>' +
'<p class="lead">اكتب بياناتك وهتاخد كودك على طول.</p>' +
'<form id="f-reg" novalidate>' +
'<div class="field" id="f-name"><label for="r-name">الاسم</label><input id="r-name" autocomplete="name" maxlength="60" aria-describedby="r-name-count"><div class="muted" id="r-name-count" style="font-size:12px;margin-top:4px">0 / 60</div><div class="errmsg">اكتب اسمك</div></div>' +
'<div class="field" id="f-phone"><label for="r-phone">رقم الموبايل</label><input id="r-phone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" maxlength="11"><div class="errmsg">رقم الموبايل مش صح</div></div>' +
'<div class="field" id="f-class"><label for="r-class">الفصل اللي بتخدم فيه</label><select id="r-class">' +
'<option value="">اختار…</option>' + CFG.classes.map(function(c){ return '<option value="'+c.code+'">'+esc(c.name)+'</option>'; }).join('') +
'</select><div class="errmsg">اختار الفصل</div></div>' +
'<div class="field" id="f-cpass" style="display:none"><label for="r-cpass">باسورد الفصل</label><input id="r-cpass" type="password" autocomplete="off" maxlength="64"><div class="errmsg">اكتب باسورد الفصل</div>' +
'<div class="muted" style="margin-top:6px;font-size:11.5px">ده الباسورد اللي أمين الفصل اداهولك — باسورد الفصل اللي بتخدم فيه، مش باسورد حسابك.</div></div>' +
'<div class="ph"><span class="ava lg" id="r-ava"></span><div class="ph-b"><label class="btn small ghost" for="r-photo">📷 صورة الخادم</label><input type="file" id="r-photo" aria-label="صورة الخادم" accept="image/*" class="filehide"><button class="btn small ghost" type="button" id="r-photo-del">شيل الصورة</button></div></div>' +
'<div class="muted" id="r-photo-note" style="margin:6px 0 10px">اختياري — لو مفيش صورة هيظهر أول حرف من اسمك.</div>' +
'<button class="btn primary" type="submit" style="width:100%">سجّل وخد الكود</button>' +
'</form>' +
'</div>' +
'<div class="card">' +
'<h2>عندك كود؟</h2>' +
'<p class="lead">لو سجلت قبل كده، ادخل بكودك.</p>' +
'<form id="f-login" novalidate>' +
'<div class="field" id="f-code"><label for="l-code">كود الدخول</label><input id="l-code" maxlength="6" dir="ltr" placeholder="ABC123" style="text-align:center;letter-spacing:5px;font-weight:800;font-size:20px"><div class="errmsg">الكود غلط</div></div>' +
'<button class="btn" type="submit" style="width:100%">دخول</button>' +
'</form>' +
'<div class="muted" style="margin-top:10px">ضاع الكود؟ كلم أمين الخدمة أو الأدمن — كودك بيبان في صفحة الأدمن، ويقدر يبعتهولك على واتساب.</div>' +
'</div>' +
'</div>' +
(gateOn() ? '' : ('<h2 class="sec">الموقع فيه إيه؟</h2>' +
'<div class="grid g3">' +
'<div class="tip"><div class="n">☎</div><b>افتقاد ومتابعة</b><div class="muted">ملاحظات أسبوعية لكل مخدوم.</div></div>' +
'<div class="tip"><div class="n">★</div><b>لوحة شرف</b><div class="muted">ترتيب بالنقاط ونسب القداس وتونية / إيشارب.</div></div>' +
'<div class="tip"><div class="n">⇅</div><b>استيراد من إكسل</b><div class="muted">ترفع شيت الأسماء مرة واحدة.</div></div>' +
'</div>'));
var regPhoto = '';
(function(){
var sel = $('#r-class'), cw = $('#f-cpass');
function syncCpass(){
  if(!sel || !cw) return;
  var on = !!sel.value;
  cw.style.display = on ? '' : 'none';
  if(!on){ var i0 = $('#r-cpass'); if(i0) i0.value = ''; cw.classList.remove('err'); }
}
syncCpass();
if(sel) sel.onchange = syncCpass;
})();
(function(){
var inp = $('#r-photo'); if(!inp) return;
function paint(){ var a=$('#r-ava'); if(a) a.innerHTML = regPhoto ? '<img loading="lazy" decoding="async" src="'+esc(regPhoto)+'" alt="">' : '؟'; var d=$('#r-photo-del'); if(d) d.style.display = regPhoto ? '' : 'none'; var n=$('#r-photo-note'); if(n) n.textContent = regPhoto ? 'الصورة جاهزة وهتتحفظ مع حسابك.' : 'اختياري — لو مفيش صورة هيظهر أول حرف من اسمك.'; }
paint();
inp.onchange = function(e){ var f=e.target.files && e.target.files[0]; if(!f) return; var n=$('#r-photo-note'); if(n) n.textContent='بيصغّر الصورة…'; shrinkImage(f, function(d){ if(d==='big'){ inp.value=''; toast('الصورة كبيرة أوي — اختار صورة أقل من 8 ميجا'); paint(); return; } if(d==='type'){ inp.value=''; toast('الملف ده مش صورة — اختار صورة'); paint(); return; } if(!d){ toast('الصورة مش مقروة — جرّب صورة تانية'); return; } regPhoto=d; paint(); }); };
var del = $('#r-photo-del'); if(del) del.onclick = function(){ regPhoto=''; inp.value=''; paint(); };
})();
var _rnEl = $('#r-name'), _rcEl = $('#r-name-count');
if(_rnEl && _rcEl){ var _rnUpd = function(){ _rcEl.textContent = String(_rnEl.value.length) + ' / 60'; }; _rnEl.addEventListener('input', _rnUpd); _rnUpd(); }
$('#f-reg').onsubmit = function(e){
e.preventDefault();
var name = $('#r-name').value.trim(), phone = normPhone($('#r-phone').value), cls = $('#r-class').value;
var cpass = (($('#r-cpass') || {}).value || '').trim();
if(!/^01[0-9]{9}$/.test(phone)){ $('#f-phone').classList.add('err'); toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
var bad = false;
if(name.length < 3){ $('#f-name').classList.add('err'); bad = true; } else $('#f-name').classList.remove('err');
$('#f-phone').classList.remove('err');
if(!cls){ $('#f-class').classList.add('err'); bad = true; } else $('#f-class').classList.remove('err');
if(cls && !cpass){ $('#f-cpass').classList.add('err'); bad = true; } else $('#f-cpass').classList.remove('err');
if(bad) return;
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيتم التسجيل…';
var regArgs = { p_name:name, p_phone:phone, p_class:cls, p_photo:regPhoto };
regArgs[REG_CPASS_FIELD] = cpass;
function doReg(force){
if(force) regArgs.p_force = true;
btn.disabled = true; btn.textContent = 'بيتم التسجيل…';
rpc('servant_register', regArgs).then(function(res){
btn.disabled = false; btn.textContent = 'سجّل وخد الكود';
if(!res || !res.ok){
if(res && res.exists){
modal('<h2>الرقم ده متسجل قبل كده</h2><p class="lead">لو الرقم ده بتاعك، ادخل بكودك.</p>' +
'<div id="ex-a"><button class="btn primary" id="ex-old" style="width:100%">ده أنا — ادخل بكودي</button>' +
'<button class="btn" id="ex-new" style="width:100%;margin-top:8px">لا، هعمل حساب جديد</button></div>' +
'<div id="ex-b" style="display:none"><div class="field"><label>كودك (6 حروف وأرقام)</label><input id="ex-code" maxlength="6" dir="ltr" style="text-transform:uppercase" autocomplete="off"></div>' +
'<button class="btn primary" id="ex-go" style="width:100%">دخول</button>' +
'<div class="muted" style="margin-top:8px">ضاع الكود؟ كلم أمين الخدمة أو الأدمن — كودك بيبان في صفحة الأدمن، ويقدر يبعتهولك على واتساب.</div></div>' +
'<div id="ex-c" style="display:none"><p class="lead">هيتعمل حساب تاني جديد بنفس الرقم، والحساب القديم يفضل زي ما هو. متأكد؟</p>' +
'<button class="btn primary" id="ex-yes" style="width:100%">أيوه، اعمل حساب جديد</button>' +
'<button class="btn" id="ex-back" style="width:100%;margin-top:8px">رجوع</button></div>');
$('#ex-old').onclick = function(){ $('#ex-a').style.display='none'; $('#ex-b').style.display=''; setTimeout(function(){ $('#ex-code').focus(); },50); };
$('#ex-new').onclick = function(){ $('#ex-a').style.display='none'; $('#ex-c').style.display=''; };
$('#ex-back').onclick = function(){ $('#ex-c').style.display='none'; $('#ex-a').style.display=''; };
$('#ex-yes').onclick = function(){ closeModal(); doReg(true); };
$('#ex-go').onclick = function(){
var c = $('#ex-code').value.trim().toUpperCase();
if(!c){ toast('اكتب الكود'); return; }
if(c.length !== 6){ toast('الكود لازم 6 حروف أو أرقام'); return; }
rpc('servant_login', { p_code:c }).then(function(r2){
if(!r2 || !r2.ok){ toast(r2 && r2.blocked ? 'الحساب موقوف. كلم المسؤول.' : (srvErr(r2, 'الكود غلط'))); return; }
closeModal(); setServant(r2.servant); afterLoginGo();
}).catch(function(err){ toast(errMsg(err)); });
};
return;
}
toast(srvErr(res, 'التسجيل ماحصلش — جرّب تاني'));
return;
}
modal('<h2>كودك جاهز 🎉</h2>' +
'<p class="lead">احفظ الكود ده — هو مفتاحك على الموقع من أي جهاز.</p>' +
'<div class="card" style="text-align:center;margin-bottom:10px">' +
'<div class="muted">كودك</div>' +
'<div style="font-size:34px;font-weight:800;letter-spacing:8px;direction:ltr;margin:10px 0 12px;color:#1f4f8b">' + esc(res.code) + '</div>' +
'<button class="btn small primary" id="m-copy-code">انسخ الكود</button>' +
'</div>' +
'<div class="card" style="margin-bottom:10px">' +
'<div class="muted">فصلك</div>' +
'<div style="font-weight:800;margin:6px 0 12px">' + esc(classInfo(cls).icon + ' ' + classInfo(cls).name) + '</div>' +
'<div class="muted">رابط الموقع</div>' +
'<div dir="ltr" style="margin:6px 0 10px;font-size:13px;color:#1f4f8b;overflow-wrap:anywhere">' + SITE_URL + '</div>' +
'<button class="btn small ghost" id="m-copy-link">انسخ الرابط</button>' +
'</div>' +
'<div class="muted" style="margin-bottom:12px">الكود اللي فوق بيفتح صفحتك انت بس. ومحتاج باسورد فصلك؟ كلّم أمين الخدمة أو الأدمن.</div>' +
'<button class="btn primary" id="m-go" style="width:100%">تمام، دخلني</button>');
$('#m-copy-code').onclick = function(){ copyTxt(res.code, 'اتنسخ الكود ✓'); };
$('#m-copy-link').onclick = function(){ copyTxt(SITE_URL, 'اتنسخ الرابط ✓'); };
$('#m-go').onclick = function(){
setServant({ code:res.code, name:name, phone:phone, class_code:cls });
closeModal(); afterLoginGo();
};
}).catch(function(err){ btn.disabled = false; btn.textContent = 'سجّل وخد الكود'; toast(errMsg(err)); });
}
doReg(false);
};
$('#f-login').onsubmit = function(e){
e.preventDefault();
var code = $('#l-code').value.trim().toUpperCase();
if(!code){ $('#f-code').classList.add('err'); toast('اكتب الكود'); return; }
if(code.length !== 6){ $('#f-code').classList.add('err'); toast('الكود لازم 6 حروف أو أرقام'); return; }
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيدخل…';
rpc('servant_login', { p_code:code }).then(function(res){
btn.disabled = false; btn.textContent = 'دخول';
if(!res || !res.ok){
if(res && res.blocked){ modal('<h2>حسابك موقوف</h2><p class="lead">الحساب اتحظر. كلم المسؤول.</p><button class="btn primary" onclick="closeModal()">تمام</button>'); return; }
$('#f-code').classList.add('err');
if(res && res.error){ var em = $('#f-code .errmsg'); if(em) em.textContent = res.error; }
return;
}
setServant(res.servant); afterLoginGo();
}).catch(function(err){ btn.disabled = false; btn.textContent = 'دخول'; toast(errMsg(err)); });
};
var gb = $('#gbox');
if(gb){
if(GOOGLE_ON && !window.AndroidHost){
gb.innerHTML = '<a class="btn primary" id="g-btn" style="width:100%;display:block;text-align:center;text-decoration:none" href="' + googleUrl() + '">الدخول بحساب جوجل</a>' +
'<div class="muted" style="text-align:center;margin-top:8px">أو سجّل بالاسم والرقم تحت</div>';
} else { gb.innerHTML = ''; }
}
}
/* ================= صفحة الفصل ================= */
function renderSectionPick(code, ci){
var app = $('#app');
app.innerHTML =
'<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<p class="lead">اختار القسم اللي هتشتغل فيه. المخدومين والحضور والافتقاد ولوحة الشرف بيتفصلوا حسب القسم.</p>' +
'<div class="grid g2" id="secbox"></div>' +
'<div class="muted" style="margin-top:12px">باسورد الفصل واحد للقسمين، وتقدر تبدّل القسم في أي وقت من غير باسورد.</div>';
var box = $('#secbox');
box.innerHTML = SECTIONS.map(function(x){
return '<button type="button" class="classcard" data-s="' + x.code + '">' +
'<div class="ico">' + x.icon + '</div><b>' + esc(x.name) + '</b><small>' + esc(x.hint) + '</small></button>';
}).join('');
$$('.classcard', box).forEach(function(el){
el.onclick = function(){
MEM.section = el.getAttribute('data-s'); MEM.data = null; MEM.tab = 'students';
renderClass(code);
};
});
}
function renderClass(code){
var s = servant();
var app = $('#app');
if(!s){
/* مش مسجّل دخول: نحفظ لينك الفصل ونوديه صفحة الدخول برسالة واضحة،
   وبعد ما يدخل يرجع لنفس الفصل (وباسورد الفصل هيتسأل زي كل مرة). */
afterLoginSet('#/class/' + code);
location.hash = '#/';
return;
}
var ci = classInfo(code);
var sp = (MEM.cls === code && MEM.entry) ? MEM.entry : sharePass(code);
if(sp && (MEM.cls !== code || !MEM.entry) && MEM.opening !== code){
MEM.opening = code;
app.innerHTML = '<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<div class="card empty"><div class="i">🔓</div>بيفتح الفصل…</div>';
rpc('class_open', { p_code:s.code, p_class:code, p_pass:sp }).then(function(ok){
MEM.opening = null;
if(ok === true){
classGateAdm(sp, code);
MEM.cls = code; MEM.entry = sp; MEM.edit = null; MEM.tab = wantTab(); MEM.data = null; MEM.section = null;
var u1 = editUnlockGet();
if(u1 && u1.cls === code) MEM.edit = u1.t;
renderClass(code);
} else { setSharePass(code, ''); renderClass(code); }
}).catch(function(){
/* لو الشبكة قطعت: ما نعملش إعادة محاولة تلقائية — كل فشل كان بيرجّع يعيد النداء
   على طول ويفضل يلف. بنوقف وندّي زرار «جرّب تاني». */
MEM.opening = null;
app.innerHTML = '<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<div class="card empty"><div class="i">⚠️</div><div style="margin-top:8px">مش قادر أفتح الفصل دلوقتي — اتأكد من النت وجرّب تاني.</div>' +
'<button class="btn primary" id="cl-try" style="margin-top:12px">جرّب تاني</button></div>';
var tb = $('#cl-try');
if(tb) tb.onclick = function(){ tb.disabled = true; tb.textContent = 'بيحاول…'; renderClass(code); };
});
return;
}
if(MEM.cls !== code || !MEM.entry){
app.innerHTML =
'<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<p class="lead">اكتب باسورد الفصل عشان تفتحه.</p>' +
'<div class="card" style="max-width:420px">' +
'<form id="f-cls" novalidate>' +
'<div class="field" id="f-pass"><label for="c-pass">باسورد الفصل</label><input id="c-pass" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" type="submit" style="width:100%">افتح الفصل</button>' +
'</form>' +
'<div class="muted" style="margin-top:10px">مش عارف الباسورد؟ كلم أمين الفصل أو الأدمن.</div>' +
'</div>';
$('#f-cls').onsubmit = function(e){
e.preventDefault();
var p = ($('#c-pass').value || '').trim();   /* المسافة الزايدة من كيبورد الموبايل كانت بتخلي الباسورد الصح يترفض */
var em = $('#f-pass').querySelector('.errmsg');
if(!p){ if(em) em.textContent = 'اكتب الباسورد'; $('#f-pass').classList.add('err'); return; }
if(em) em.textContent = 'الباسورد غلط';
$('#f-pass').classList.remove('err');
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيفتح… استنى شوية';
/* لو السيرفر اتأخر: بعد ١٠ ثواني نقول للخدام إننا بنحاول تاني — من غير أي تغيير في منطق المحاولات */
var slowT = setTimeout(function(){ try{ if(btn && btn.disabled) btn.textContent = 'السيرفر بطيء، بنحاول تاني…'; }catch(e){} }, 10000);
rpc('class_open', { p_code:s.code, p_class:code, p_pass:p }).then(function(ok){
clearTimeout(slowT);
btn.disabled = false; btn.textContent = 'افتح الفصل';
if(ok !== true){ pwFail('باسورد الفصل', code, (servant() || {}).name, p); $('#f-pass').classList.add('err'); return; }
pwFailClear('باسورد الفصل', code);
classGateAdm(p, code);
MEM.cls = code; MEM.entry = p; MEM.edit = null; MEM.tab = wantTab(); MEM.data = null; MEM.section = null;
try{ setSharePass(code, p); }catch(e){}
var u0 = editUnlockGet();
if(u0 && u0.cls === code) MEM.edit = u0.t;
renderClass(code);
if(u0 && u0.cls === code){
rpc('edit_session', { p_token:u0.t, p_code:s.code, p_class:code, p_device:devId() }).then(function(r){
if(!(r && r.ok === true)) editUnlockClear(true);
}).catch(function(){
/* النت قطع وقت التحقق: بنسيب وضع التعديل مفتوح، بس بنقول للخادم */
try{ toast('مش متأكد من جلسة التعديل — لو رفض يحفظ، اقفل الصفحة وافتحها واكتب باسورد التعديل'); }catch(e){}
});
}
}).catch(function(err){ clearTimeout(slowT); btn.disabled = false; btn.textContent = 'افتح الفصل'; toast(errMsg(err)); });
};
return;
}
if(ci.split && !MEM.section){ renderSectionPick(code, ci); return; }
app.innerHTML =
'<div class="row between" style="margin-top:14px">' +
'<div><h1 style="margin:0">' + ci.icon + ' ' + esc(ci.name) +
(ci.split ? ' <span class="chip green">' + esc(secInfo(MEM.section).icon + ' ' + secInfo(MEM.section).name) + '</span>' : '') +
'</h1>' +
'<div class="chips" id="cls-sub">بيحمّل…</div>' +
'<div class="chips" id="edit-state"></div></div>' +
'<div class="row">' +
(ci.split ? '<button class="btn small ghost" id="btn-sec">تغيير القسم</button>' : '') +
'<button class="btn small ghost" id="btn-lock" style="display:none">🔒 اقفل الإضافة</button>' +
'<button class="btn small ghost" id="btn-add">+ ضيف مخدوم</button>' +
'</div>' +
'</div>' +
'<div class="tabs" id="tabs">' +
'<button data-t="students"><span class="ti">👥</span> المخدومين</button>' +
'<button data-t="follow"><span class="ti">☎️</span> الافتقاد</button>' +
'<button data-t="weekly"><span class="ti">📅</span> المتابعة الأسبوعية</button>' +
'<button data-t="honor"><span class="ti">🏆</span> لوحة الشرف</button>' +
'<button data-t="io"><span class="ti">⇅</span> استيراد وتصدير</button>' +
'</div>' +
'<div class="muted" id="cls-hint" style="margin:-6px 0 10px;display:none">لو الجدول أعرض من الشاشة، اسحبه جانبيًا عشان تشوف باقي الأعمدة.</div>' +
'<div id="pane"></div>';
$('#btn-add').onclick = function(){ withEdit(function(){ studentForm(null); }); };
var lbtn = $('#btn-lock');
if(lbtn) lbtn.onclick = function(){
askConfirm('قفل الإضافة', 'هيتطلب باسورد الإضافة تاني على الجهاز ده لما تحب تضيف أو تعدّل مخدوم.', 'اقفل', function(){
editUnlockClear(); toast('اتقفل — هيتطلب الباسورد تاني');
});
};
paintEditState();
var bsec = $('#btn-sec');
if(bsec) bsec.onclick = function(){ MEM.section = null; MEM.data = null; MEM.tab = 'students'; renderClass(code); };
$$('#tabs button').forEach(function(b){
b.onclick = function(){ MEM.tab = b.getAttribute('data-t'); paintTab(); };
});
if(!MEM.data) loadClass(); else paintTab();
}
function renderClassSub(){
var sub = $('#cls-sub');
if(!sub || !MEM.data) return;
var ym = MEM.weekMonth || todayISO().slice(0,7);
var days = {};
(MEM.data.weekly||[]).forEach(function(w){ if(w && (w.m || w.t || w.s)) days[String(w.day).slice(0,10)] = 1; });
var dl = Object.keys(days).filter(function(x){ return new Date(x + 'T12:00:00').getDay() === 5 && !isSkippedDay(x); }).sort();
var lastD = dl.length ? arDate(dl[dl.length-1]) : '—';
var fr = monthFridays(ym);
var __cst = classStart(MEM.cls);
if(__cst) fr = fr.filter(function(x){ return x >= __cst; });
var done = dl.filter(function(x){ return x.slice(0,7) === ym && fr.indexOf(x) >= 0; }).length;
sub.innerHTML =
'<span class="chip green">المخدومين: ' + ar((MEM.data.students||[]).length) + '</span>' +
'<span class="chip blue">جمعات ' + (MONTH_AR[+ym.slice(5,7) - 1] || '') + ' المسجّلة (متابعة): ' + ar(done) + ' من ' + ar(fr.length) + '</span>' +
'<span class="chip gold">آخر جمعة: ' + esc(lastD) + '</span>';
}
/* تمييز «رد فيه بيانات فصل» من «رد خطأ» — من غير ما نعتمد على شكل واحد بالظبط.
   الفصل الفاضي ممكن ييجي students: [] أو students: null، والاتنين لازم يفتحوا. */
function classPayloadOk(d){
if(!d || typeof d !== 'object' || Object.prototype.toString.call(d) === '[object Array]') return false;
if(d.ok === false) return false;
var keys = ['students','weekly','followups','attendance'], has = false;
for(var i = 0; i < keys.length; i++){ if(Object.prototype.hasOwnProperty.call(d, keys[i])) has = true; }
if(has) return true;
if(d.error || d.message) return false;
return false;
}
function classPayloadNorm(d){
['students','weekly','followups','attendance'].forEach(function(k){
d[k] = (Object.prototype.toString.call(d[k]) === '[object Array]') ? d[k] : [];
});
return d;
}
function loadClass(){
var s = servant();
$('#pane').innerHTML = '<div class="card empty"><div class="i">⏳</div>بيحمّل بيانات الفصل…' +
'<div class="skl" aria-hidden="true"><i></i><i></i><i></i></div></div>';
cvClass(secArg({ p_code:s.code, p_class:MEM.cls, p_pass:MEM.entry, p_section:MEM.section })).then(function(d){
/* رد الخطأ مايتعرضش كإنه فصل فاضي — لكن الفصل الفاضي الحقيقي (students: null أو []) لازم يفتح */
if(!classPayloadOk(d)){ toast('مش قادر أفتح الفصل — جرّب تدخل تاني'); MEM.entry = null; renderClass(MEM.cls); return; }
classPayloadNorm(d);
MEM.data = d;
MEM.wkQ = ''; MEM.folQ = '';   /* بحث الفصل القديم مايتسرّبش على فصل/قسم تاني */
revSyncClass(d);
if(s && s.code && !s.class_code){
/* الباسورد اللي الخادم كتبه أصلاً لفتح الفصل هو نفسه اللي بيتبعت هنا */
rpc('servant_set_class', { p_code:s.code, p_class:MEM.cls, p_class_pass:MEM.entry }).then(function(r){
if(r && r.ok){ s.class_code = MEM.cls; setServant(s); }
else toast('اتفتح الفصل بس فصلك ماتسجّلش على السيرفر — جرّب تقفل الصفحة وتفتحها');
}).catch(function(){ toast('اتفتح الفصل بس فصلك ماتسجّلش على السيرفر — جرّب تقفل الصفحة وتفتحها'); });
}
renderClassSub();
paintTab();
try{ if(window.ssIntegrityBanner) ssIntegrityBanner(); }catch(e){}
}).catch(function(err){
$('#pane').innerHTML = '<div class="card empty"><div class="i">⚠️</div><div style="margin-top:8px">' + esc(errMsg(err)) + '</div>' +
'<div class="row" style="margin-top:12px"><button class="btn primary" id="cl-retry">جرّب تاني</button><button class="btn ghost" id="cl-back">رجوع</button></div></div>';
var rb = $('#cl-retry'); if(rb) rb.onclick = function(){ loadClass(); };
var bb = $('#cl-back'); if(bb) bb.onclick = function(){ MEM.entry = null; renderClass(MEM.cls); };
});
}
function hintSync(){
var h = document.querySelector('#cls-hint'); if(!h) return;
var pane = document.querySelector('#pane'); if(!pane) return;
var wide = false;
var els = pane.querySelectorAll('div, table');
for(var i = 0; i < els.length; i++){
var e = els[i];
if(getComputedStyle(e).overflowX !== 'auto') continue;
if(e.scrollWidth > e.clientWidth + 4){ wide = true; break; }
}
h.style.display = wide ? '' : 'none';
}
function paintTab(){
$$('#tabs button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-t') === MEM.tab); });
var p = $('#pane');
if(!MEM.data){ loadClass(); return; }
if(MEM.tab === 'students') paintStudents(p);
else if(MEM.tab === 'follow') paintFollow(p);
else if(MEM.tab === 'weekly') paintWeekly(p);
else if(MEM.tab === 'honor') paintHonor(p);
else if(MEM.tab === 'me') paintMe(p);
else paintIO(p);
/* البانر في كل التابات: أي حاجة لسه في الطابور لازم تبان في الشاشة اللي اتعملت منها */
try{
if(MEM.tab !== 'me' && MEM.tab !== 'io' && p && !p.querySelector('.qpending')){
var qh = qPendingHtml();
if(qh) p.insertAdjacentHTML('afterbegin', qh.replace('class="banner blue"', 'class="banner blue qpending"'));
}
}catch(e){}
hintSync(); setTimeout(hintSync, 150); setTimeout(hintSync, 700);
}
/* ---------- صفحتي ---------- */
var ME = {};
function renderMePage(){
var app = $('#app');
if(!servant()){ app.innerHTML = '<div class="card empty">سجّل دخول الأول.</div>'; return; }
ME.prof = null;
app.innerHTML = '<h1>صفحتي</h1><div id="pane" style="margin-top:12px"></div>';
paintMe(document.querySelector('#pane'));
}
function profilePayloadOk(d){
if(!d || typeof d !== 'object' || Object.prototype.toString.call(d) === '[object Array]') return false;
if(d.ok === false) return false;
var keys = ['code','name','email','phone','class_code','id','photo'], has = false;
for(var i = 0; i < keys.length; i++){ if(Object.prototype.hasOwnProperty.call(d, keys[i])) has = true; }
return has;
}
function paintMe(p){
var s = servant();
if(!s){ p.innerHTML = '<div class="card empty">سجّل دخول الأول.</div>'; return; }
if(ME.prof && ME.prof.id){ meCard(p); return; }
p.innerHTML = '<div class="card empty"><div class="i">⏳</div>بيحمّل صفحتك…</div>';
rpc('servant_profile', { p_code:s.code }).then(function(d){
/* أي كائن بيرجع (حتى كائن خطأ) كان بيتعرض كإنه بيانات — والفورم بيطلع فاضي،
   ولو المستخدم حفظ بعدها كان الإيميل بيتمسح. بنرفض رد الخطأ بس، والبروفايل اللي
   فيه حقول (حتى لو فاضية) بيفتح عادي. */
if(!profilePayloadOk(d)){ p.innerHTML = '<div class="card empty">مش قادر أحمّل بياناتك — جرّب تحديث الصفحة.</div>'; return; }
ME.prof = d; birthEnsure(function(){ if(document.querySelector('#pane') === p) meCard(p); });
}).catch(function(err){ p.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>'; });
}
function meCard(p){
var d = ME.prof || {}, s = servant() || {};
var nm = d.name || s.name || '';
var ph = d.photo || '';
var kv = 'width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff';
var ro = kv + ';background:#f6f3ea;color:#6b7684';
p.innerHTML =
'<div class="card">' +
'<div style="display:flex;align-items:center;gap:14px">' +
'<span class="ava lg" id="me-ava">' + (ph ? avaImg(ph, String(nm).trim().charAt(0)) : esc(String(nm).trim().charAt(0) || '؟')) + '</span>' +
'<div class="ph-b">' +
'<label class="btn small ghost" for="me-photo">📷 غيّر الصورة</label>' +
'<input type="file" id="me-photo" aria-label="صورتي" accept="image/*" class="filehide">' +
(ph ? '<button class="btn small ghost" type="button" id="me-photo-del">شيل الصورة</button>' : '') +
'</div>' +
'</div>' +
'<div class="muted" id="me-note" style="margin:8px 0 14px">' + (ph ? 'صورتك محفوظة.' : 'الصورة اختيارية — لو مفيش صورة بيظهر أول حرف من اسمك.') + '</div>' +
'<div class="card" style="margin-bottom:12px;padding:14px">' +
'<div class="row between" style="align-items:center;gap:10px">' +
'<div><div class="muted">كودك</div>' +
'<div dir="ltr" style="font-size:24px;font-weight:800;letter-spacing:5px;color:#1f4f8b;margin-top:2px">' + esc(d.code || s.code || '') + '</div></div>' +
'<button class="btn small primary" id="me-copy-code">انسخ الكود</button>' +
'</div>' +
'<div class="muted" style="margin-top:12px">رابط الموقع</div>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap;margin-top:6px">' +
'<input dir="ltr" readonly value="' + SITE_URL + '" style="' + ro + ';flex:1;min-width:0">' +
'<button class="btn small ghost" id="me-copy-link">انسخ</button>' +
'</div>' +
'<div class="muted" style="margin-top:10px">محتاج باسورد فصلك (' + esc(classInfo(d.class_code || s.class_code).name) + ')؟ كلّم أمين الخدمة أو الأدمن.</div>' +
'</div>' +
'<div class="kv">' +
'<div><span>الاسم</span><input id="me-name" style="' + kv + '" value="' + esc(nm) + '"></div>' +
'<div><span>الإيميل</span><input id="me-email" dir="ltr" style="' + kv + '" value="' + esc(d.email || '') + '"></div>' +
'<div><span>تاريخ الميلاد</span><input id="me-birth" type="date" dir="ltr" style="' + kv + '" value="' + esc(birthISO()) + '"></div>' +
'<div><span>رقم الموبايل</span><input dir="ltr" style="' + ro + '" value="' + esc(d.phone || '—') + '" disabled></div>' +
'<div><span>الفصل</span><input style="' + ro + '" value="' + esc(classInfo(d.class_code).name) + '" disabled></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">الرقم والكود للعرض بس. لو محتاج تغيير رقمك كلّم الأدمن، والكود نفسه ثابت — لو ضاع، الأدمن يبعتك هو من صفحة الخدام.</div>' +
'<div class="muted" style="margin-top:6px">تاريخ الميلاد اختياري، وبيظهر في قايمة «أعياد ميلاد الخدام بالشهور» في صفحة أمناء الخدمة.</div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="me-save">حفظ البيانات</button><button class="btn ghost" id="me-out">تسجيل خروج</button></div>' +
'</div>';
var inp = document.querySelector('#me-photo');
if(inp) inp.onchange = function(e){
var f = e.target.files && e.target.files[0]; if(!f) return;
var note = document.querySelector('#me-note'); if(note) note.textContent = 'بيصغّر الصورة…';
shrinkImage(f, function(data){ if(data==='big'){ toast('الصورة كبيرة أوي — اختار صورة أقل من 8 ميجا'); return; } if(data==='type'){ toast('الملف ده مش صورة — اختار صورة'); return; }
if(!data){ if(note) note.textContent = 'الصورة مش مقروة — جرّب صورة تانية'; return; }
rpc('servant_set_photo', { p_code:s.code, p_photo:data }).then(function(r){
if(r && r.ok){ ME.prof.photo = data; toast('اتحفظت الصورة'); paintMe(document.querySelector('#pane')); }
else if(note) note.textContent = (r && r.error) ? r.error : 'ماحصلش الحفظ';
}).catch(function(){ if(note) note.textContent = 'مش قادر أوصل للسيرفر'; });
});
};
var del = document.querySelector('#me-photo-del');
if(del) del.onclick = function(){
askConfirm('مسح الصورة', 'هتمسح صورتك وبيظهر أول حرف من اسمك.', 'امسح الصورة', function(){
rpc('servant_set_photo', { p_code:s.code, p_photo:'' }).then(function(r){
if(r && r.ok){ ME.prof.photo = ''; toast('اتمسحت'); paintMe(document.querySelector('#pane')); } else toast(srvErr(r, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
var mout = document.querySelector('#me-out');
if(mout) mout.onclick = function(){ askLogout(function(){ localStorage.removeItem(K_SERVANT); setAuthTok(null); MEM.cls=null; afterLoginSet(''); location.hash='#/'; render(); }); };
var cc = document.querySelector('#me-copy-code');
if(cc) cc.onclick = function(){ copyTxt(d.code || s.code || '', 'اتنسخ الكود ✓'); };
var clk = document.querySelector('#me-copy-link');
if(clk) clk.onclick = function(){ copyTxt(SITE_URL, 'اتنسخ الرابط ✓'); };
var sv = document.querySelector('#me-save');
if(sv) sv.onclick = function(){
var n2 = ((document.querySelector('#me-name') || {}).value || '').trim();
var e2 = ((document.querySelector('#me-email') || {}).value || '').trim();
var b2 = ((document.querySelector('#me-birth') || {}).value || '').trim();
if(n2.length < 3){ toast('اكتب اسمك (3 حروف على الأقل)'); return; }
if(b2 && !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(b2)){ toast('تاريخ الميلاد مش صح'); return; }
if(b2 && b2 > todayISO()){ toast('تاريخ الميلاد مش صح'); return; }
function done(txt){ sv.disabled = false; sv.textContent = 'حفظ البيانات'; toast(txt); }
sv.disabled = true; sv.textContent = 'بيحفظ…';
rpc('servant_update', { p_code:s.code, p_name:n2, p_email:e2 }).then(function(r){
if(!(r && r.ok)){ done((r && r.error) ? r.error : 'ماحصلش'); return; }
ME.prof.name = n2; ME.prof.email = e2;
var cur = servant() || {}; cur.name = n2; setServant(cur);
if(b2 === birthISO()){ done('اتحفظت بياناتك'); hdr(); birthNudge(); return; }
rpc('servant_set_birth', { p_code:s.code, p_birth:b2 }).then(function(r2){
if(r2 && r2.ok){ birthSet(r2.birth); SVBD_CACHE = null; done('اتحفظت بياناتك'); hdr(); birthNudge(); }
else done((r2 && r2.error) ? r2.error : 'تاريخ الميلاد ما اتحفظش');
}).catch(function(err){ done(errMsg(err)); });
}).catch(function(err){ done(errMsg(err)); });
};
}
/* ---------- باسورد التعديل ---------- */
function withEdit(fn){
if(MEM.edit){
var uu = editUnlockGet();
if(uu && uu.t === MEM.edit) return fn();
MEM.edit = null; paintEditState();
}
var u = editUnlockGet();
if(u && u.cls === MEM.cls){ MEM.edit = u.t; paintEditState(); return fn(); }
modal('<h2>باسورد التعديل</h2><p class="lead">باسورد التعديل بتاع الفصل. هيتكتب مرة واحدة على الجهاز ده، وبعد كده مش هيسألك تاني لمدة ' + ar(EDIT_HOURS) + ' ساعات — ولو الجهاز مش بتاعك اقفليه من زرار «اقفل الإضافة». الباسورد نفسه مش بيتحفظ على الموبايل.</p>' +
'<div class="field" id="m-f"><label for="m-p">الباسورد</label><input id="m-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="m-ok" style="width:100%">تمام</button>');
setTimeout(function(){ var el=$('#m-p'); if(el) el.focus(); }, 60);
$('#m-ok').onclick = function(){
var v = ($('#m-p').value || '').trim();
var em1 = $('#m-f').querySelector('.errmsg');
if(!v){ if(em1) em1.textContent = 'اكتب الباسورد'; $('#m-f').classList.add('err'); return; }
if(em1) em1.textContent = 'الباسورد غلط';
var btn = $('#m-ok'); btn.disabled = true; btn.textContent = 'بيتأكد…';
rpc('edit_unlock', { p_code:servant().code, p_class:MEM.cls, p_pass:v, p_device:devId() }).then(function(res){
btn.disabled = false; btn.textContent = 'تمام';
if(!res || res.ok !== true){ $('#m-f').classList.add('err'); return; }
admProbe(v);
MEM.edit = res.token;
editUnlockSet(res.token, res.expires_at ? new Date(res.expires_at).getTime() : 0);
paintEditState(); closeModal(); fn();
}).catch(function(err){ btn.disabled = false; btn.textContent = 'تمام'; toast(errMsg(err)); });
};
}
/* ---------- باسورد الإضافة والتعديل: كل مرة (للحذف) ----------
الحذف مش بيعتمد على التصريح المحفوظ على الجهاز. بيسأل كل مرة،
والسيرفر هو اللي بيتحقق من الباسورد ويرجّع تصريح للحذف ده بس. */
function withEditFresh(fn){
modal('<h2>باسورد الإضافة والتعديل</h2><p class="lead">الحذف بيطلب باسورد الإضافة والتعديل بتاع الفصل ده كل مرة — الباسورد بيتحقق منه على السيرفر ومش بيتحفظ على الجهاز.</p>' +
'<div class="field" id="mf-f"><label for="mf-p">الباسورد</label><input id="mf-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="mf-ok" style="width:100%">تمام</button>');
setTimeout(function(){ var el=$('#mf-p'); if(el) el.focus(); }, 60);
$('#mf-ok').onclick = function(){
var v = ($('#mf-p').value || '').trim();
var em1 = $('#mf-f').querySelector('.errmsg');
if(!v){ if(em1) em1.textContent = 'اكتب الباسورد'; $('#mf-f').classList.add('err'); return; }
var btn = $('#mf-ok'); btn.disabled = true; btn.textContent = 'بيتأكد…';
rpc('edit_unlock', { p_code:servant().code, p_class:MEM.cls, p_pass:v, p_device:devId() }).then(function(res){
btn.disabled = false; btn.textContent = 'تمام';
if(!res || res.ok !== true){ $('#mf-f').classList.add('err'); return; }
admProbe(v);
MEM.edit = res.token;
editUnlockSet(res.token, res.expires_at ? new Date(res.expires_at).getTime() : 0);
paintEditState(); closeModal(); fn(res.token);
}).catch(function(err){ btn.disabled = false; btn.textContent = 'تمام'; toast(errMsg(err)); });
};
}
/* ---------- المخدومين ---------- */
/* حاجات لسه ما اترفعتش (النت كان مقطوع): لازم تبان، وإلا الخادم يفتكرها ما اتحفظتش
   ويعيدها — وساعتها ممكن يتعمل مخدومين بنفس الاسم، أو تتحسب علامات مرتين. */
function qPendingForClass(){
var out = { students:[], marks:0, follows:0 };
try{
qRead().forEach(function(e){
if(!e || !e.fn) return;
var a = e.args || {};
if(String(a.p_class || '') !== String(MEM.cls || '')) return;
var sec = String(a.p_section || '');
if(sec && sec !== 'all' && MEM.section && sec !== String(MEM.section)) return;
if(e.fn === 'student_save'){
var st = a.p_student;
if(st && !st.id) out.students.push(st);
} else if(e.fn === 'weekly_set' || e.fn === 'weekly_set_safe'){
out.marks++;
} else if(e.fn === 'followup_set'){
out.follows++;
}
});
}catch(err){}
return out;
}
function qPendingHtml(){
var p = qPendingForClass();
var bits = [];
if(p.students.length) bits.push(ar(p.students.length) + (p.students.length === 1 ? ' مخدوم جديد' : ' مخدومين جداد') + ' (' + p.students.map(function(x){ return x.name || 'بدون اسم'; }).join('، ') + ')');
if(p.marks) bits.push(ar(p.marks) + (p.marks === 1 ? ' علامة حضور' : ' علامات حضور'));
if(p.follows) bits.push(ar(p.follows) + (p.follows === 1 ? ' افتقاد' : ' افتقاد'));
if(!bits.length) return '';
return '<div class="banner blue qpending" style="margin-bottom:10px"><span>⏳</span><div><b>لسه ما اترفعش للسيرفر</b> (النت كان مقطوع): ' +
esc(bits.join(' · ')) +
'<div class="muted" style="margin-top:6px">متكررهاش — هتتحفظ لوحدها أول ما النت يرجع، والشاشة هتتحدّث بعدها.</div></div></div>';
}
function paintStudents(p){
var list = MEM.data.students || [];
var ciP = classInfo(MEM.cls) || {};
if(!ciP.split){ var gord = { boys:0, girls:1 }; list = list.slice().sort(function(a, b){ var x = gord[a.section] == null ? 2 : gord[a.section], y = gord[b.section] == null ? 2 : gord[b.section]; return x - y; }); }
if(!list.length){
p.innerHTML = '<div class="card empty"><div class="i">🧒</div><b>لسه مفيش مخدومين</b><div>ضيف أول مخدوم من زرار «+ ضيف مخدوم».</div></div>';
return;
}
p.innerHTML = '<div class="field" style="margin-bottom:8px"><input id="q" maxlength="40" placeholder="دوّر بالاسم أو الموبايل…"></div>' +
'<div class="tw sw"><table class="t stu"><thead><tr><th scope="col">الاسم</th><th scope="col">السنة</th><th scope="col">الميلاد</th><th scope="col">موبايل</th><th scope="col"></th></tr></thead><tbody id="tb"></tbody></table></div>';
function paint(q){
q = (q||'').trim();
var rows = (window.stFilter ? stFilter(list, q) : list.filter(function(st){
if(!q) return true;
var hay = nrm((st.name||'')+' '+(st.phone||'')+' '+(st.phone_father||'')+' '+(st.phone_mother||''));
return hay.indexOf(nrm(q)) !== -1;
}));
$('#tb').innerHTML = rows.map(function(st){
return '<tr data-id="' + st.id + '"><td><div class="nmrow">' + avaHTML(st) + '<div class="nmtx"><b>' + esc(st.name) + '</b>' +
(st.notes ? '<div class="muted">' + esc(String(st.notes).slice(0,40)) + '</div>' : '') + '</div></div></td>' +
'<td>' + esc(st.school_year||'—') + '</td>' +
'<td style="text-align:right">' + esc(arDate(st.birth)||'—') + '</td>' +
'<td dir="ltr" style="text-align:right">' + esc(st.phone || st.phone_father || st.phone_mother || '—') + '</td>' +
'<td><button class="btn small ghost" data-open="' + st.id + '">البطاقة</button></td></tr>';
}).join('') || '<tr><td colspan="5" class="muted">مفيش نتايج</td></tr>';
$$('#tb tr[data-id]').forEach(function(tr){
tr.onclick = function(){ studentCard(tr.getAttribute('data-id')); };
});
}
paint('');
$('#q').oninput = function(e){ paint(e.target.value); };
/* «افتح» من البحث الشامل: الفصل بيتفتح وبحث القايمة بيتحط فيه اسم المخدوم على طول */
try{
  var _focusN = sessionStorage.getItem('ss.focusName');
  if(_focusN){
    sessionStorage.removeItem('ss.focusName');
    var _qi = document.querySelector('#q');
    if(_qi){ _qi.value = _focusN; paint(_focusN); }
  }
}catch(e){}
}
function studentCard(id){
var st = (MEM.data.students||[]).filter(function(x){ return x.id===id; })[0];
if(!st) return;
var f = [
['تاريخ الميلاد', fmtDate(st.birth)],
['السنة الدراسية', st.school_year],
['العنوان', st.address],
['موبايل الولد', st.phone],
['موبايل الأب', st.phone_father],
['موبايل الأم', st.phone_mother],
['وظيفة الأب', st.job_father],
['وظيفة الأم', st.job_mother],
['الأخوات', st.siblings],
['تواريخ ميلاد الأخوات', st.siblings_births],
['أب اعتراف الولد', st.confessor],
['أب اعتراف الأب', st.confessor_father],
['أب اعتراف الأم', st.confessor_mother],
['ملاحظات', st.notes]
];
modal('<div class="row between"><div class="row">' + avaHTML(st, 'lg') + '<h2 style="margin:0">' + esc(st.name) + '</h2></div>' +
'<button class="btn small ghost" onclick="closeModal()">قفل</button></div>' +
'<div class="kv" style="margin-top:12px">' + f.map(function(x){
return '<div><span>' + x[0] + '</span>' + (x[1] ? esc(x[1]) : '<span class="muted">—</span>') + '</div>';
}).join('') + '</div>' +
'<div class="row" style="margin-top:14px">' +
'<button class="btn small" id="c-edit">تعديل البيانات</button>' +
'<button class="btn small ghost" id="c-arch" style="color:#a13a3a;border-color:#f0c2c2">حذف المخدوم</button>' +
'</div>');
$('#c-edit').onclick = function(){ withEdit(function(){ studentForm(st); }); };
$('#c-arch').onclick = function(){
askConfirm('حذف مخدوم', 'هيتشال ' + st.name + ' من القايمة، ومعاه الافتقاد والمتابعة والنقاط بتاعته. هيروح الأرشيف 30 يوم، وتقدر ترجّعه من صفحة الأدمن.', 'احذف', function(){
withEdit(function(tok){
rpcWithToken('student_delete', { p_code:servant().code, p_class:MEM.cls, p_device:devId(), p_id:st.id }, tok || MEM.edit)
.then(function(ok){ if(ok===true){ cvClear(); toast('اتحذف — في الأرشيف 30 يوم'); closeModal(); MEM.data=null; loadClass(); }
else { /* السيرفر بيرجّع سبب الرفض — بنمرّره على rejText بدل رسالة «ماحصلش» العامة */
Q.rejCode = (ok && ok.code) ? String(ok.code) : '';
Q.rejMsg  = (ok && (ok.error || ok.message)) ? String(ok.error || ok.message) : '';
toast(rejText('ماحصلش الحذف — جرّب تاني')); } })
.catch(function(err){ toast(errMsg(err)); });
});
});
};
}
function studentForm(st){
st = st || {};
var fields = [
['name','الاسم', true],
['birth','تاريخ الميلاد (سنة-شهر-يوم)', false, 'date'],
['school_year','السنة الدراسية', false],
['address','العنوان', false],
['phone','موبايل الولد', false, 'tel'],
['phone_father','موبايل الأب', false, 'tel'],
['phone_mother','موبايل الأم', false, 'tel'],
['job_father','وظيفة الأب', false],
['job_mother','وظيفة الأم', false],
['siblings','الأخوات', false],
['siblings_births','تواريخ ميلاد الأخوات', false],
['confessor','أب اعتراف الولد', false],
['confessor_father','أب اعتراف الأب', false],
['confessor_mother','أب اعتراف الأم', false],
['notes','ملاحظات', false]
];
var photoVal = st.photo || '';
var photoLoaded = !!photoVal, photoRemoved = false;
var dupOK = false;   /* المستخدم شاف تنبيه الاسم المتكرر وقال «كمّل» */
function photoGet(cb){
if(photoVal){ cb(); return; }
var a = phArgs(st.id, st.section || '');
if(!a){ cb(); return; }
rpc('photo_get', a).then(function(d){
var src = (typeof d === 'string') ? d : ((d && (d.photo || d.p)) || '');
if(src){ photoVal = src; photoLoaded = true; paintAva(); }
cb();
}).catch(function(){ cb(); });
}
modal('<h2>' + (st.id ? 'تعديل بيانات' : 'مخدوم جديد') + '</h2>' +
'<div class="ph">' +
'<span class="ava lg" id="s-ava"></span>' +
'<div class="ph-b">' +
'<label class="btn small ghost" for="s-photo">📷 صورة المخدوم</label>' +
'<input type="file" id="s-photo" aria-label="صورة المخدوم" accept="image/*" class="filehide">' +
'<button class="btn small ghost" type="button" id="s-photo-del">شيل الصورة</button>' +
'</div>' +
'</div>' +
'<div class="muted" id="s-photo-note" style="margin:8px 0 0"></div>' +
'<div class="kv" style="margin-top:10px">' + '' + fields.map(function(f){
var v = f[0]==='birth' ? fmtDate(st[f[0]]) : (st[f[0]]||'');
if(f[0]==='school_year'){
var YEARS = yearOptionsFor(classStage(MEM.cls || (st && st.class_code) || 'nurs'));
var cur = String(v||'').trim();
var oo = '<option value="">—</option>' + YEARS.map(function(y){ return '<option value="' + y + '"' + (y === cur ? ' selected' : '') + '>' + y + '</option>'; }).join('');
if(cur && YEARS.indexOf(cur) < 0) oo += '<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>';
return '<div><span>' + f[1] + '</span><select data-k="school_year" style="width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff">' + oo + '</select></div>';
}
return '<div><span>' + f[1] + '</span><input data-k="' + f[0] + '" type="' + (f[3]||'text') + '" value="' + esc(v) + '"' +
/* سقف طول الاسم زي سقف الاستيراد بالظبط (60) — كان الاستيراد بيرفض الأطول
   والإضافة اليدوية بتقبل أي طول، فالأسماء الطويلة كانت بتكسر عرض الجدول والتقرير */
(f[0]==='name' ? ' maxlength="' + NAME_MAX + '"' : '') + '></div>';
}).join('') + '</div>' +
'<div class="muted" id="s-msg" style="color:#a11;margin-top:8px"></div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="s-save">حفظ</button>' +
'<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
function paintAva(){
var el = $('#s-ava'); if(!el) return;
var nmEl = $('#modalbox input[data-k="name"]');
var nm = (nmEl ? nmEl.value : '') || st.name || '';
el.innerHTML = photoVal ? avaImg(photoVal, String(nm).trim().charAt(0)) : esc(String(nm).trim().charAt(0) || '؟');
var note = $('#s-photo-note');
if(note) note.textContent = photoVal ? 'الصورة جاهزة وهتتحفظ مع البيانات.' : 'اختياري — لو مفيش صورة هيظهر أول حرف من الاسم.';
var del = $('#s-photo-del');
if(del) del.style.display = photoVal ? '' : 'none';
}
paintAva();
var nmInput = $('#modalbox input[data-k="name"]');
if(nmInput) nmInput.oninput = function(){ if(!photoVal) paintAva(); };
var phIn = $('#s-photo'); if(phIn) phIn.onchange = function(e){
var f = e.target.files && e.target.files[0];
if(!f) return;
var note = $('#s-photo-note'); if(note) note.textContent = 'بيصغّر الصورة…';
shrinkImage(f, function(data){ if(data==='big'){ toast('الصورة كبيرة أوي — اختار صورة أقل من 8 ميجا'); return; } if(data==='type'){ toast('الملف ده مش صورة — اختار صورة'); return; }
if(!data){ toast('الصورة مش مقروة — جرّب صورة تانية'); paintAva(); return; }
photoVal = data; photoLoaded = true; photoRemoved = false; paintAva();
});
};
var phDel = $('#s-photo-del'); if(phDel) phDel.onclick = function(){
photoVal = ''; photoLoaded = false; photoRemoved = true; var inp = $('#s-photo'); if(inp) inp.value = ''; paintAva();
};
if(!st.photo && st.ph) photoGet(function(){});
$('#s-save').onclick = function(){
var obj = { id: st.id || '' };
$$('#modalbox input[data-k], #modalbox select[data-k]').forEach(function(el){ obj[el.getAttribute('data-k')] = el.value.trim(); });
if(st.id && st.ph && !photoLoaded && !photoRemoved && !photoVal){ photoGet(function(){ if(photoLoaded){ var b2 = $('#s-save'); if(b2 && !b2.disabled) b2.click(); } else toast('الصورة مش وصلت — استنى لحظة وجرّب تاني'); }); return; }
obj.photo = photoVal;
if(!isSplitCls()) obj.section = 'all';
if(!obj.name || obj.name.length < 2){ toast('اكتب الاسم'); return; }
var badPh = '';
['phone','phone_father','phone_mother'].forEach(function(k){
var orig = normPhone(st[k]);
var now2 = normPhone(obj[k]);
obj[k] = now2;
if(now2 && now2 !== orig && !/^01[0-9]{9}$/.test(now2)) badPh = k;
});
if(badPh){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
/* تنبيه بس — مش منع: لو فيه مخدوم بنفس الاسم في نفس الفصل (نفس اللي الاستيراد بيعمله).
   المستخدم يقدر يكمّل أو يرجع يعدّل، والبيانات اللي كتبها بتفضل زي ما هي. */
if(!st.id && !dupOK){
var dn = nrm(obj.name);
var hit = null;
(MEM.data && MEM.data.students || []).forEach(function(s2){
if(!hit && nrm(s2.name) === dn) hit = s2;
});
if(hit){
if(!document.querySelector('#s-dup')){
var dd = document.createElement('div');
dd.id = 's-dup';
dd.style.cssText = 'margin-top:10px;padding:10px 12px;border:1px solid #e0c98a;background:#fdf6e3;border-radius:10px;font-size:13px;line-height:1.8';
dd.innerHTML = '<b>فيه مخدوم بنفس الاسم في الفصل</b> — متأكد إنه مش مكرر؟' +
'<div class="row" style="margin-top:8px;gap:8px">' +
'<button type="button" class="btn small primary" id="s-dup-go">كمّل الحفظ</button>' +
'<button type="button" class="btn small ghost" id="s-dup-back">رجوع</button></div>';
var msgEl = document.querySelector('#s-msg');
if(msgEl && msgEl.parentNode) msgEl.parentNode.insertBefore(dd, msgEl.nextSibling);
else document.querySelector('#modalbox').appendChild(dd);
try{ dd.scrollIntoView({block:'nearest'}); }catch(e){ try{ dd.scrollIntoView(false); }catch(_e){} }
document.querySelector('#s-dup-go').onclick = function(){ dupOK = true; $('#s-save').click(); };
document.querySelector('#s-dup-back').onclick = function(){ var x = document.querySelector('#s-dup'); if(x && x.parentNode) x.parentNode.removeChild(x); };
}
return;
}
}
var btn = $('#s-save'); btn.disabled = true; btn.textContent = 'بيحفظ…';
qSave('student_save', secArg({ p_code:servant().code, p_class:MEM.cls, p_edit:'', p_token:MEM.edit, p_device:devId(), p_student:obj, p_section:(isSplitCls() ? MEM.section : 'all') })).then(function(r){
btn.disabled = false; btn.textContent = 'حفظ';
if(r === 'conflict'){ closeModal(); conflictReload(); return; }
if(r === 'reject'){ var msg=rejText('ماحصلش الحفظ', r); toast(msg); var nmEl=document.querySelector('#s-msg'); if(nmEl) nmEl.textContent=msg; return; }
if(r === 'retry') toast('اتحفظ على جهازك — هيترفع لما النت يرجع');
else if(r === 'reject') toast(rejText('ماحصلش الحفظ — جرّب تاني', r));
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ');
closeModal(); MEM.data = null; loadClass();
});
};
}
/* ---------- الافتقاد ---------- */
function folMap(){
var m = {};
(MEM.fol || []).forEach(function(f){
m[f.sid] = m[f.sid] || {};
m[f.sid][String(f.day).slice(0,10)] = f;
});
return m;
}
var FOL_SKIP = 0;
function folLoad(ym, cb){
FOL_SKIP = 0;
MEM.folErr = 0;
var y2 = +ym.slice(0,4), m2 = +ym.slice(5,7), lastD = new Date(y2, m2, 0).getDate();
rpc('followup_month', { p_code:servant().code, p_class:MEM.cls, p_entry:MEM.entry, p_from:(ym + '-01'), p_to:(ym + '-' + p2(lastD)) })
.then(function(res){
var okArr = Array.isArray(res);
MEM.fol = okArr ? res : []; MEM.folLoaded = ym; MEM.folErr = okArr ? 0 : 1;
if(!okArr && !window.FOL_WARNED){ window.FOL_WARNED = 1; toast('مش قادر أجيب متابعة الشهر — جرّب تاني'); }
if(cb) cb();
if(!okArr && !document.querySelector('#fol-err')){ FOL_SKIP = 1; var fp3 = document.querySelector('#pane'); if(fp3) paintFollow(fp3); else FOL_SKIP = 0; }
})
.catch(function(){ MEM.fol = []; MEM.folLoaded = ym; MEM.folErr = 1;
if(!window.FOL_WARNED){ window.FOL_WARNED = 1; toast('مش قادر أجيب متابعة الشهر — جرّب تاني'); }
if(cb) cb();
/* نعيد رسم التاب عشان التحذير الثابت يظهر فوق الجدول، من غير ما نعيد النداء */
if(!document.querySelector('#fol-err')){
var fp2 = document.querySelector('#pane');
/* بنسلّح التخطي بس لو فعلاً هيعيد الرسم، عشان الفلاج ما يفضلش ١ ويلغي التحميل الجاي */
if(fp2){ FOL_SKIP = 1; paintFollow(fp2); }
}
});
}
/* الاسم + سطر السنة الدراسية تحته لو متسجلة (زي تقرير الشهر) */
function friCountPast(days){
/* الجمعة الاستثنائية بتفضل في الجدول بعلامة، بس مش بتتحسب في عدد الجمعات */
var real = days.filter(function(d){ return !isExceptional(d); });
if(classStage(MEM.cls) !== 'prep') return real.length;
var t = todayISO();
return real.filter(function(d){ return d <= t; }).length;
}
/* عدد الجمعات في الشهر بصياغة واضحة: لإعدادي بنقول «عدّت في الشهر» لأن الجمعة اللي لسه مجتش مش محسوبة */
function friMonthTxt(days){
return friCountTxt(friCountPast(days)) + (classStage(MEM.cls) === 'prep' ? ' عدّت في الشهر' : ' في الشهر');
}
/* ١ جمعة / ٢ جمعات — صيغة صحيحة للعدد */
function friCountTxt(n){ n = +n || 0; if(n === 1) return ar(n) + ' جمعة'; if(n === 2) return 'جمعتين'; return ar(n) + ' جمعات'; }
function nameCellHtml(st, style){
var yr = String((st && st.school_year) || '').trim();
return '<td style="' + style + '">' + esc(st.name) + (yr ? '<div style="font-size:9.5px;color:#6b6353;font-weight:600;margin-top:1px;line-height:1.15">' + esc(yr) + '</div>' : '') + '</td>';
}
/* ---------- الافتقاد: النوع + النتيجة + تنبيهات الأسبوع ----------
   الترتيب: نوع الافتقاد (تليفوني/منزلي) الأول، وبعده النتيجة، وتحتهم
   تنبيهات الأسبوع اللي الأدمن ضافها. مفيش خانة ملاحظات خلاص — الملاحظات
   القديمة لسه في قاعدة البيانات ومش بتتعرض ولا بتتكتب تاني. */
var FOL_OUT = [
{ k:'unavail',  t:'غير متاح',    c:'#a33a3a' },
{ k:'noanswer', t:'مبيردش',      c:'#a86a00' },
{ k:'done',     t:'تم الافتقاد', c:'#1f6b3b' }
];
/* أيقونات SVG بدل الإيموجي — مضمونة على كل الأجهزة */
var FOL_IC = {
phone: '<svg class="folp-ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 3.5h2.2l1.5 3.6-1.9 1.3a12 12 0 0 0 5.2 5.2l1.3-1.9 3.6 1.5v2.2a2.4 2.4 0 0 1-2.6 2.4A15.6 15.6 0 0 1 4.2 6.1a2.4 2.4 0 0 1 2.4-2.6z"/></svg>',
home: '<svg class="folp-ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.6 12 4l8 6.6V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19z"/><path d="M9.6 20.4v-5.8h4.8v5.8"/></svg>'
};
function folOutLabel(k){
for(var i = 0; i < FOL_OUT.length; i++){ if(FOL_OUT[i].k === k) return FOL_OUT[i].t; }
return '';
}
function folOutColor(k){
for(var i = 0; i < FOL_OUT.length; i++){ if(FOL_OUT[i].k === k) return FOL_OUT[i].c; }
return '';
}
function folPanel(sid, day, name){
var cur = (folMap()[sid] || {})[day] || {};
var kind = cur.kind || '';
var outk = cur.outcome || '';
var picked = {};
(cur.alerts || []).forEach(function(a){ if(a && a.id) picked[String(a.id)] = 1; });
var alerts;   /* undefined = لسه بيحمّل، [] = مفيش، null = فشل */
modal('<div class="folp">' +
'<h2>' + esc(name) + '</h2>' +
'<p class="lead" style="margin-top:4px">' + friLabel(day) + '</p>' +
'<div class="folp-lbl">1. نوع الافتقاد</div>' +
'<div class="folp-kind">' +
'<button type="button" class="folp-k" data-k="phone">' + FOL_IC.phone + 'تليفوني</button>' +
'<button type="button" class="folp-k" data-k="home">' + FOL_IC.home + 'منزلي</button>' +
'</div>' +
'<div id="fp-phone" hidden>' +
'<div class="folp-lbl">2. النتيجة <span class="folp-hint">اختار واحدة</span></div>' +
'<div class="folp-out" id="fp-out">' + FOL_OUT.map(function(o){
return '<button type="button" class="folp-o" data-o="' + o.k + '">' + o.t + '</button>';
}).join('') + '</div>' +
'<div id="fp-alerts"></div>' +
'</div>' +
'<div id="fp-home" hidden>' +
'<div class="folp-lbl">ملاحظات <span class="folp-hint">اختياري</span></div>' +
'<textarea id="fp-note" maxlength="500" placeholder="اكتب ملاحظة عن الافتقاد المنزلي…" ' +
'style="width:100%;min-height:96px;padding:10px 12px;border:1.5px solid var(--line,#e2e8f0);border-radius:12px;font-family:inherit;font-size:14px;line-height:1.8;resize:vertical"></textarea>' +
'</div>' +
'<div class="row" style="margin-top:16px;gap:8px">' +
'<button class="btn primary" id="fp-save">حفظ</button>' +
'<button class="btn ghost" id="fp-cancel">إلغاء</button>' +
'</div></div>');
var kbs = document.querySelectorAll('#modalbox .folp-k');
var obs = document.querySelectorAll('#modalbox .folp-o');
var ta = document.querySelector('#fp-note');
if(ta) ta.value = cur.note || '';
function paintKinds(){
for(var i = 0; i < kbs.length; i++){ kbs[i].classList.toggle('on', kbs[i].getAttribute('data-k') === kind); }
var ph = document.querySelector('#fp-phone'), hm = document.querySelector('#fp-home');
if(ph) ph.hidden = (kind !== 'phone');
if(hm) hm.hidden = (kind !== 'home');
var off = (kind !== 'phone');
for(var j = 0; j < obs.length; j++){
obs[j].disabled = off;
obs[j].classList.toggle('dim', off);
obs[j].classList.toggle('on', !off && obs[j].getAttribute('data-o') === outk);
}
paintAlerts();
}
function paintAlerts(){
var box = document.querySelector('#fp-alerts');
if(!box) return;
/* التنبيهات في التليفوني بس، وبتظهر لما يختار «تم الافتقاد» */
if(kind !== 'phone' || outk !== 'done'){ box.innerHTML = ''; return; }
if(alerts === undefined){ box.innerHTML = ''; return; }
if(alerts === null){
box.innerHTML = '<div class="folp-lbl">تنبيهات الأسبوع</div>' +
'<div class="folp-err">مش قادر أجيب تنبيهات الأسبوع — الحفظ شغال عادي.</div>';
return;
}
if(!alerts.length){ box.innerHTML = ''; return; }
box.innerHTML = '<div class="folp-lbl">تنبيهات الأسبوع <span class="folp-hint">علّم على اللي نبّه عليه</span></div>' +
alerts.map(function(a){
return '<label class="folp-a"><input type="checkbox" value="' + esc(a.id) + '"' +
(picked[String(a.id)] ? ' checked' : '') + '><span>' + esc(a.t) + '</span></label>';
}).join('');
}
paintKinds();
function loadAlerts(){
if(alerts !== undefined) return;
alerts = undefined;
rpc('alert_week', { p_code:(servant() || {}).code, p_class:MEM.cls, p_entry:MEM.entry, p_week:day })
.then(function(d){ alerts = Array.isArray(d) ? d : []; paintAlerts(); })
.catch(function(){ alerts = null; paintAlerts(); });
}
if(kind === 'phone') loadAlerts();
for(var i = 0; i < kbs.length; i++){
kbs[i].onclick = function(){
var k = this.getAttribute('data-k');
kind = (kind === k) ? '' : k;
if(kind === 'phone') loadAlerts();
paintKinds();
};
}
for(var j = 0; j < obs.length; j++){
obs[j].onclick = function(){
if(kind !== 'phone') return;
var o = this.getAttribute('data-o');
outk = (outk === o) ? '' : o;
paintKinds();
};
}
var cs = document.querySelector('#fp-cancel');
if(cs) cs.onclick = function(){ closeModal(); };
var sv = document.querySelector('#fp-save');
if(sv) sv.onclick = function(){
var fst3 = folState(day);
if(fst3 !== 'open'){ toast(fst3 === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة'); return; }
var ids = [];
var cbs = document.querySelectorAll('#fp-alerts input[type=checkbox]');
for(var i2 = 0; i2 < cbs.length; i2++){ if(cbs[i2].checked) ids.push(cbs[i2].value); }
var noteTxt = (ta && kind === 'home') ? String(ta.value || '').trim() : '';
var args = { p_code:servant().code, p_class:MEM.cls, p_entry:MEM.entry, p_id:sid, p_week:day,
p_kind:kind, p_note:'', p_outcome:'', p_alerts:[], p_admin:(ADMIN_TOKS[folStage()] || null) };
if(kind === 'home'){ args.p_note = noteTxt; }
else { args.p_outcome = outk; args.p_alerts = ids; }
sv.disabled = true;
qSave('followup_set', args)
.then(function(r){
if(r === 'reject'){ sv.disabled = false; toast(rejText('ماحصلش الحفظ — جرّب تاني', r)); return; }
if(r === 'conflict'){ closeModal(); conflictReload(); return; }
if(r === 'retry') toast('بيحاول يحفظ… هيكمّل لوحده لما النت يرجع');
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ', true);
closeModal(); MEM.folLoaded = null; paintFollow(document.querySelector('#pane'));
});
};
}
function paintFollow(p){
/* الحفظ ممكن يرجع بعد ما المستخدم يسيب الفصل: مفيش بيانات = مفيش رسم،
   بدل ما الصفحة ترمي استثناء في الفاضي (كان بيطلع Uncaught in promise) */
if(!MEM.data) return;
var list = MEM.data.students || [];
if(!list.length){ p.innerHTML = '<div class="card empty"><div class="i">🧒</div>مفيش مخدومين</div>'; return; }
/* fx6: الغايبين اللي لسه محتاجين افتقاد بيطلعوا فوق أوتوماتيك */
if(typeof folSortList === 'function') list = folSortList(list);
var ym = MEM.folMonth || ((typeof folTargetDay === 'function' && folTargetDay()) || todayISO()).slice(0,7);   /* fx5: بنفتح على شهر الجمعة اللي بتتكتب دلوقتي بدل شهر النهاردة */
MEM.folMonth = ym;
var days = monthFridays(ym, true);
var __cst2 = classStart(MEM.cls);
if(__cst2) days = days.filter(function(x){ return x >= __cst2; });
var N = days.length;
var nmS = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:6px 4px;font-weight:800;font-size:11.5px;line-height:1.25;white-space:normal;word-break:break-word';
var hdS = 'background:#f8f4e9;padding:6px 2px;font-size:10.5px;font-weight:800;color:#5f5748;text-align:center;white-space:normal;line-height:1.2';
var sbS = 'background:#f8f4e9;padding:5px 2px;font-size:9.5px;font-weight:700;color:#6b6252;text-align:center';
var grid =
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:32%">' + days.map(function(){ return '<col style="width:' + (68 / days.length) + '%">'; }).join('') + '</colgroup>' +
'<thead><tr>' +
'<th scope="col" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' +
days.map(function(d){ return '<th scope="col" style="' + hdS + '">' + '<span dir="ltr">' + d.slice(8,10) + '/' + d.slice(5,7) + '</span>' + '</th>'; }).join('') +
'</tr></thead><tbody id="folb"></tbody></table></div>';
p.innerHTML =
(MEM.folErr ? '<div class="banner wine" id="fol-err"><span>⚠️</span><div><b>مش قادر أجيب متابعة الشهر من السيرفر.</b> الجدول والتقرير اللي تحت ناقصين — متعتمدهمش. جرّب تحديث الصفحة أو شوف النت.</div></div>' : '') +
'<div class="banner blue"><span>☎️</span><div>علّم الافتقاد لكل جمعة: اختار تليفوني أو منزلي، وبعدها النتيجة — وتنبيهات الأسبوع تحت لو فيه.</div></div>' +
'<div id="fol-need"></div>' +
'<div class="row" style="margin-bottom:10px;align-items:center;gap:8px">' +
'<label class="muted">الشهر</label>' +
'<button class="btn small ghost" id="fol-prev">›</button>' +
'<select id="fol-m" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
MONTH_AR.map(function(nm2, i2){ return '<option value="' + p2(i2+1) + '"' + (+ym.slice(5,7) === i2+1 ? ' selected' : '') + '>' + nm2 + '</option>'; }).join('') +
'</select>' +
'<label class="muted">السنة</label>' +
'<select id="fol-y" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
wkYearOpts(ym) +
'</select>' +
'<button class="btn small ghost" id="fol-next">‹</button>' +
'<span class="muted" id="fol-sum"></span>' +
'</div>' +
(N ? ('<div class="row" style="margin:0 0 8px;gap:8px;align-items:center">' +
 '<div class="field" style="flex:1;margin:0"><input id="fol-q" type="search" maxlength="60" value="' + esc(MEM.folQ||'') + '" placeholder="دوّر على مخدوم بالاسم أو الموبايل…" autocomplete="off"></div>' +
 '<button class="btn small ghost" id="fol-go" type="button" title="ينط على أول مخدوم لسه من غير افتقاد">كمّل من هنا</button></div>' +
 '<div class="muted" id="fol-left" style="font-size:12px;margin:-4px 0 8px"></div>') : '') +
(N ? grid : '<div class="card empty"><div class="i">📅</div>مفيش جمعات في الشهر ده</div>') +
'<div id="fol-rep" style="margin-top:16px"></div>';
function cell(sid, d){
var f = (folMap()[sid] || {})[d] || {};
var k = f.kind || '';
var fst = folState(d);
var lbl = k === 'phone' ? 'تليفوني' : (k === 'home' ? 'منزلي' : '—');
var _nt = String(f.note || '').trim();
var dot = folOutColor(f.outcome) || (_nt ? '#8a6a1e' : '');   /* الملاحظة القديمة للتليفوني بتفضل ظاهرة */
return '<td style="padding:2px 1px;text-align:center;border-top:1px solid var(--line2)">' +
'<button data-sid="' + sid + '" data-d="' + d + '" ' + ((fst !== 'open') ? ('disabled aria-disabled="true" title="' + (fst === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة') + '" ') : '') +
'style="position:relative;width:100%;height:36px;padding:0 2px;border-radius:9px;border:1px solid ' + (k ? '#bfe3ca' : (fst === 'open' ? 'var(--gold)' : '#e6dfd0')) + ';background:' + (k ? '#e8f5ec' : (fst === 'open' ? '#fff' : '#f4f1ea')) + ';color:' + (k ? '#1f6b3b' : (fst === 'open' ? '#8a7f6a' : '#d8d2c4')) + ';font-size:9.5px;font-weight:800;font-family:inherit;cursor:' + ((fst !== 'open' && !k) ? 'not-allowed' : 'pointer') + ';white-space:nowrap">' +
lbl +
(dot ? '<span title="' + esc([folOutLabel(f.outcome), _nt].filter(Boolean).join(' — ')) + '" style="position:absolute;top:-3px;inset-inline-start:-3px;width:8px;height:8px;border-radius:50%;background:' + dot + '"></span>' : '') +
'</button></td>';
}
function rows(){
var b = document.querySelector('#folb');
if(!b) return;
var shownF = (window.stFilter ? stFilter(list, MEM.folQ) : list);
b.innerHTML = shownF.map(function(st){
var row = '<tr data-fsid="' + esc(st.id) + '">' + nameCellHtml(st, nmS);
days.forEach(function(d){ row += cell(st.id, d); });
return row + '</tr>';
}).join('');
var btns = b.querySelectorAll('button[data-sid]');
for(var i = 0; i < btns.length; i++){
btns[i].onclick = function(){
var sid = this.getAttribute('data-sid'), d = this.getAttribute('data-d');
var st = list.filter(function(x){ return x.id === sid; })[0];
var fst2 = folState(d);
if(fst2 !== 'open'){ toast(fst2 === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة'); return; }
folPanel(sid, d, st ? st.name : '');
};
}
try{
  var flc = document.querySelector('#fol-left');
  if(flc){
    var openD1 = null;
    days.forEach(function(d){ if(folState(d) === 'open') openD1 = d; });
    var mmF = folMap(), leftF = 0;
    if(openD1) list.forEach(function(st){ if(!(mmF[st.id] || {})[openD1]) leftF++; });
    var bF = [];
    if(MEM.folQ) bF.push('معروض ' + ar(shownF.length) + ' من ' + ar(list.length));
    if(openD1) bF.push('فاضل ' + ar(leftF) + ' على ' + openD1.slice(8,10) + '/' + openD1.slice(5,7));
    else bF.push('مفيش جمعة مفتوحة للتسجيل دلوقتي');
    flc.textContent = bF.join(' · ');
  }
}catch(e){}
}
function report(){
var box = document.querySelector('#fol-rep');
if(!box) return;
if(!N){ box.innerHTML = ''; return; }
var mm = folMap();
var tp = 0, th = 0;
var nmR = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 8px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
var shownR = (window.stFilter ? stFilter(list, MEM.folQ) : list);
var rowsHtml = shownR.map(function(st){
var c = { p:0, h:0 };
days.forEach(function(d){ var f = (mm[st.id] || {})[d]; if(f){ if(f.kind === 'phone') c.p++; else if(f.kind === 'home') c.h++; } });
tp += c.p; th += c.h;
function one(v){ return '<td style="text-align:center;padding:8px 2px;border-top:1px solid var(--line2)"><b style="font-size:12.5px">' + ar(v) + '</b></td>'; }
return '<tr><td style="' + nmR + '">' + esc(st.name) + '</td>' + one(c.p) + one(c.h) + '</tr>';
}).join('');
box.innerHTML =
'<div class="row between" style="align-items:center;margin-bottom:8px">' +
'<h2 style="margin:0;font-size:15px">تقرير افتقاد ' + MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4) + '</h2>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:160px"><col style="width:64px"><col style="width:64px"></colgroup>' +
'<thead><tr>' +
'<th scope="col" style="' + nmR + 'background:#f8f4e9;z-index:5">الاسم</th>' +
'<th scope="col" style="' + sbS + '">تليفوني</th><th scope="col" style="' + sbS + '">منزلي</th>' +
'</tr></thead><tbody>' + rowsHtml +
'<tr style="background:#fdfbf5"><td style="' + nmR + 'background:#fdfbf5">' + (MEM.folQ ? ('إجمالي المعروض (' + ar(shownR.length) + ')') : 'إجمالي الفصل') + '</td>' +
'<td style="text-align:center;padding:9px 2px"><b>' + ar(tp) + '</b></td>' +
'<td style="text-align:center;padding:9px 2px"><b>' + ar(th) + '</b></td></tr>' +
'</tbody></table></div>';
}
function render(){ rows(); report(); try{ if(window.folNeedPanel) folNeedPanel(); }catch(e){} }
render();
var _fq = document.querySelector('#fol-q'), _fg = document.querySelector('#fol-go');
if(_fq){ _fq.oninput = function(){ MEM.folQ = this.value; rows(); report(); }; }
if(_fg){ _fg.onclick = function(){ if(window.folJumpUnmarked) folJumpUnmarked(); }; }
if(FOL_SKIP){ FOL_SKIP = 0; } else folLoad(ym, render);
var ms = document.querySelector('#fol-m'), ys = document.querySelector('#fol-y');
function setYM(){ var m3 = ms ? ms.value : ym.slice(5,7), y3 = ys ? ys.value : ym.slice(0,4); MEM.folMonth = y3 + '-' + m3; MEM.folLoaded = null; paintFollow(p); }
if(ms) ms.onchange = setYM;
if(ys) ys.onchange = setYM;
var fsum = document.querySelector('#fol-sum'); if(fsum) fsum.textContent = friMonthTxt(days) + skipNote(ym, true);
var fp = document.querySelector('#fol-prev'), fn2 = document.querySelector('#fol-next');
if(fp) fp.onclick = function(){ MEM.folMonth = shiftMonth(ym, -1); MEM.folLoaded = null; paintFollow(p); };
if(fn2) fn2.onclick = function(){ MEM.folMonth = shiftMonth(ym, 1); MEM.folLoaded = null; paintFollow(p); };
}
/* ---------- المتابعة الأسبوعية ---------- */
function weeklyMap(){
var m = {};
(MEM.data.weekly||[]).forEach(function(w){
m[w.sid] = m[w.sid] || {};
m[w.sid][String(w.day).slice(0,10)] = w;
});
return m;
}
function askConfirm(title, text, okLabel, fn){
modal('<h2>' + esc(title) + '</h2>' +
'<p class="lead" style="margin-top:8px">' + esc(text) + '</p>' +
'<div class="row" style="margin-top:16px;gap:9px">' +
'<button class="btn ghost" id="ac-no">إلغاء</button>' +
'<button class="btn" id="ac-yes" style="background:#a13a3a;border-color:#a13a3a;color:#fff">' + esc(okLabel) + '</button>' +
'</div>');
var n = document.querySelector('#ac-no'), y = document.querySelector('#ac-yes');
/* الزرار بيتقفل بعد أول ضغطة: قبل كده الضغط السريع المتكرر كان بينفّذ العملية
   أكتر من مرة (مثال: ضغط «احذف» ٣ مرات كان بيبعت ٣ طلبات حذف) */
if(n) n.onclick = function(){ if(n.disabled) return; n.disabled = true; closeModal(); };
if(y) y.onclick = function(){ if(y.disabled) return; y.disabled = true; closeModal(); fn(); };
}
function askLogout(doIt){
modal('<h2>تسجيل الخروج</h2>' +
'<p class="lead" style="margin-top:8px">هل أنت متأكد من تسجيل الخروج؟</p>' +
'<div class="row" style="margin-top:16px;gap:9px">' +
'<button class="btn ghost" id="lo-cancel">إلغاء</button>' +
'<button class="btn" id="lo-ok">موافق</button>' +
'</div>');
var c = document.querySelector('#lo-cancel'), o = document.querySelector('#lo-ok');
if(c) c.onclick = function(){ closeModal(); };
if(o) o.onclick = function(){ closeModal(); clearSharePasses(); try{ PH_STORE.clear(); PH_MEM = {}; admCacheClear(); }catch(e){} doIt(); };
}
var MONTH_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var SKIP_DAYS = {'2026-12-04': 1};
/* 11/12: كيرلس طلب شيلها من الافتقاد بس (17/12) - المتابعة الأسبوعية بتعدّها عادي،
   فبقت في قائمة لوحدها. 4/12 لسه متشالة من كل حاجة. */
var FOL_SKIP_DAYS = {'2026-12-11': 1};
/* ---------- جمعة استثنائية: رحلة/عيد/إلغاء — بيخرج من النسب ومن الغياب المتكرر ----------
   التخزين على السيرفر (app_settings.exceptional_fridays) عن طريق دالة ss_setting،
   عشان كل الأجهزة تشوف نفس العلامات. القراءة عامة، والكتابة محمية بباسورد الأدمن. */
var EXC_KEY_NAME = 'exceptional_fridays';
var EXC_MEM = null;
function excParse(v){
  try{ var a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; }
}
function excLoad(cb){
  try{
    rpc('ss_setting', { p_key: EXC_KEY_NAME }).then(function(v){
      EXC_MEM = excParse(v);
      if(cb) cb(true);
    }).catch(function(){ if(EXC_MEM === null) EXC_MEM = []; if(cb) cb(false); });
  }catch(e){ if(EXC_MEM === null) EXC_MEM = []; if(cb) cb(false); }
}
function excList(){ return EXC_MEM || []; }
function excMap(){
  var m = {};
  excList().forEach(function(x){ if(x && x.d) m[String(x.d).slice(0,10)] = x; });
  return m;
}
function isExceptional(x){ return !!excMap()[String(x).slice(0,10)]; }
function excReason(x){ var e = excMap()[String(x).slice(0,10)]; return e ? String(e.r || '') : ''; }
function excInMonth(ym){
  var out = [], y = +ym.slice(0,4), mo = +ym.slice(5,7), last = new Date(y, mo, 0).getDate();
  for(var dd = 1; dd <= last; dd++){
    var d = new Date(y, mo - 1, dd);
    if(d.getDay() !== 5) continue;
    var k = y + '-' + p2(mo) + '-' + p2(dd);
    if(excMap()[k]) out.push(k);
  }
  return out;
}
/* كتابة: بترجع Promise بنتيجة 'ok' | 'denied' | 'invalid' */
function excSet(d, reason){
  var k = String(d).slice(0, 10);
  var list = excList().filter(function(x){ return x && String(x.d).slice(0,10) !== k; });
  if(reason) list.push({ d: k, r: String(reason), at: new Date().toISOString() });
  var payload = JSON.stringify(list);
  return rpc('ss_setting', { p_key: EXC_KEY_NAME, p_val: payload, p_admin: adminPass() }).then(function(res){
    if(res === 'ok'){ EXC_MEM = list; return 'ok'; }
    return (res === 'invalid') ? 'invalid' : 'denied';
  }).catch(function(){ return 'denied'; });
}
/* تحميل الأيام الاستثنائية مرة واحدة عند فتح الموقع، وبعدها نعيد رسم اللي مفتوح */
try{
  setTimeout(function(){
    excLoad(function(ok){
      if(!ok) return;
      try{ excRepaint(); }catch(e){}
      try{ if(typeof renderClassSub === 'function' && MEM.cls) renderClassSub(); }catch(e){}
    });
  }, 250);
}catch(e){}
function isSkippedDay(x){ var k = String(x).slice(0,10); return !!SKIP_DAYS[k] || !!excMap()[k]; }
function isFolSkippedDay(x){ return isSkippedDay(x) || !!FOL_SKIP_DAYS[String(x).slice(0,10)]; }
/* الجمعات المتشالة من الشهر (SKIP_DAYS): لازم تبان للمستخدم — قبل كده العمود كان
   بيختفي والعدد بيقل من غير أي تفسير، وأي علامة عليها كانت بتختفي من النسب في صمت */
function skippedInMonth(ym, fol){
var out = [], y = +ym.slice(0,4), mo = +ym.slice(5,7), last = new Date(y, mo, 0).getDate();
for(var dd = 1; dd <= last; dd++){
if(new Date(y, mo-1, dd).getDay() === 5){ var k = y + '-' + p2(mo) + '-' + p2(dd); if(fol ? isFolSkippedDay(k) : isSkippedDay(k)) out.push(k); }
}
return out;
}
function skipNote(ym, fol){
var sk = skippedInMonth(ym, fol); if(!sk.length) return '';
return ' · ' + sk.map(function(d){ return 'جمعة ' + ar(+d.slice(8,10)) + '/' + ar(+d.slice(5,7)) + ' مش محسوبة'; }).join(' · ');
}
function monthFridays(ym, fol){
var y = +ym.slice(0,4), mo = +ym.slice(5,7), out = [], last = new Date(y, mo, 0).getDate();
for(var dd = 1; dd <= last; dd++){
if(new Date(y, mo-1, dd).getDay() === 5){
var key = y + '-' + p2(mo) + '-' + p2(dd);
if(!(fol ? isFolSkippedDay(key) : isSkippedDay(key))) out.push(key);
}
}
return out;
}
function friLabel(d){
return 'الجمعة ' + ar(+d.slice(8,10)) + ' ' + MONTH_AR[+d.slice(5,7)-1];
}
function shiftMonth(ym, n){
var y = +ym.slice(0,4), mo = +ym.slice(5,7) + n;
while(mo < 1){ mo += 12; y--; }
while(mo > 12){ mo -= 12; y++; }
if(y < 2026){ y = 2026; mo = 1; }
if(y > 2030){ y = 2030; mo = 12; }
return y + '-' + p2(mo);
}
function wkYearOpts(ym){
var sel = +ym.slice(0,4), ys = [];
for(var y2 = 2026; y2 <= 2030; y2++) ys.push(y2);
if(ys.indexOf(sel) < 0) sel = 2026;
return ys.map(function(y2){ return '<option value="' + y2 + '"' + (sel === y2 ? ' selected' : '') + '>' + y2 + '</option>'; }).join('');
}
/* ---------- حفظ علامة أسبوعية (مساعد مشترك: الضغط + «الكل حاضر» + التراجع) ---------- */
function wkSave(id, d, f, val){
  return qSave('weekly_set', { p_code:servant().code, p_class:MEM.cls, p_entry:MEM.entry, p_id:id, p_day:d, p_field:f, p_val:val, p_admin:(ADMIN_TOKS[folStage()] || null) });
}
function wkLocal(id, d, f, val){
  var old = (weeklyMap()[id] || {})[d] || {};
  MEM.data.weekly = (MEM.data.weekly || []).filter(function(w){ return !(w.sid === id && String(w.day).slice(0,10) === d); });
  MEM.data.weekly.push({ sid:id, day:d, m: f === 'm' ? !!val : !!old.m, t: f === 't' ? !!val : !!old.t, s: f === 's' ? !!val : !!old.s });
}
function paintWeekly(p){
if(!MEM.data) return;
var list = MEM.data.students || [];
if(!list.length){ p.innerHTML = '<div class="card empty"><div class="i">🧒</div>مفيش مخدومين</div>'; return; }
var ym = MEM.weekMonth || todayISO().slice(0,7);
MEM.weekMonth = ym;
/* المرحلة اللي لسه بادئة (إعدادي) مالهاش جمعات قبل تاريخ بدايتها — نفس قاعدة الافتقاد */
var days = monthFridays(ym);
var __cstW = classStart(MEM.cls);
if(__cstW) days = days.filter(function(x){ return x >= __cstW; });
/* الجمعة الاستثنائية بتتشال من monthFridays (عشان متتحسبش)، بس لازم تفضل ظاهرة في الجدول */
excInMonth(ym).forEach(function(d){
  if(__cstW && d < __cstW) return;
  if(days.indexOf(d) < 0) days.push(d);
});
days.sort();
var N = days.length;
var nmS = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:6px 4px;font-weight:800;font-size:11.5px;line-height:1.25;white-space:normal;word-break:break-word';
var hdS = 'background:#f8f4e9;padding:6px 2px;font-size:10.5px;font-weight:800;color:#5f5748;text-align:center;white-space:normal;line-height:1.2';
var sbS = 'background:#f8f4e9;padding:4px 2px;font-size:9.5px;font-weight:700;color:#6b6252;text-align:center;white-space:normal;line-height:1.15;word-break:break-word';
var grid =
'<div id="wk-grid" style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:' + (60 + days.length * 99) + 'px;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:60px">' + days.map(function(){ return '<col style="width:33px"><col style="width:33px"><col style="width:33px">'; }).join('') + '</colgroup>' +
'<thead><tr>' +
'<th scope="col" rowspan="2" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' +
days.map(function(d){
var ex = isExceptional(d);
return '<th scope="col" colspan="3" style="' + hdS + (ex ? ';background:#fdf1e3;color:#8a5a1c' : '') + '"><span dir="ltr">' + d.slice(8,10) + '/' + d.slice(5,7) + '</span>' +
(ex ? '<div style="font-size:8.5px;font-weight:800;line-height:1.1;margin-top:1px">استثنائي<div style="font-weight:600">مش محسوبة</div></div>' : '') + '</th>'; }).join('') +
'</tr><tr>' +
days.map(function(){
return '<th scope="col" style="' + sbS + '">قداس</th><th scope="col" style="' + sbS + 'font-size:8.5px;line-height:1.05">تونية / إيشارب</th><th scope="col" style="' + sbS + '">خدمة</th>';
}).join('') +
'</tr></thead><tbody id="wkb"></tbody></table></div>';
p.innerHTML =
'<div class="row" style="margin-bottom:10px;align-items:center;gap:8px">' +
'<label class="muted">الشهر</label>' +
'<button class="btn small ghost" id="wk-prev">›</button>' +
'<select id="wk-m" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
MONTH_AR.map(function(nm2, i2){ return '<option value="' + p2(i2+1) + '"' + (+ym.slice(5,7) === i2+1 ? ' selected' : '') + '>' + nm2 + '</option>'; }).join('') +
'</select>' +
'<select id="wk-y" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
wkYearOpts(ym) +
'</select>' +
'<button class="btn small ghost" id="wk-next">‹</button>' +
'<span class="muted" id="wk-sum"></span>' +
'</div>' +
(N ? ('<div class="row" style="margin:0 0 8px;gap:8px;align-items:center">' +
 '<div class="field" style="flex:1;margin:0"><input id="wk-q" type="search" maxlength="60" value="' + esc(MEM.wkQ||'') + '" placeholder="دوّر على مخدوم بالاسم أو الموبايل…" autocomplete="off"></div>' +
 '<button class="btn small ghost" id="wk-go" type="button" title="ينط على أول مخدوم لسه معلّمش عليه">كمّل من هنا</button>' +
 '<button class="btn small primary" id="wk-all" type="button" title="يعلّم القداس لكل مخدومين الفصل على الجمعة المفتوحة، وبعدين تشيل الغياب">الكل حاضر</button></div>' +
 '<div class="muted" id="wk-left" style="font-size:12px;margin:-4px 0 8px"></div>') : '') +
(N ? grid : '<div class="card empty"><div class="i">📅</div>مفيش جمعات في الشهر ده</div>') +
'<div id="wk-miss" style="margin-top:14px"></div>' +
'<div id="wk-rep" style="margin-top:16px"></div>';
function cellHTML(id, d, f, on){
if(isExceptional(d)){
  return '<td style="padding:2px 1px;text-align:center;border-top:1px solid var(--line2);background:#fdf7ee">' +
    '<span title="جمعة استثنائية — مش محسوبة في النسب" style="display:block;color:#b98a4a;font-weight:800">—</span></td>';
}
var wst = folState(d), fut = (wst !== 'open');
var wt = wst === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : (wst === 'closed' ? 'الجمعة دي اتقفلت — كلّم أمين الخدمة' : '');
return '<td style="padding:2px 1px;text-align:center;border-top:1px solid var(--line2)">' +
'<button class="pill' + (on ? ' p' : '') + '" data-f="' + f + '" data-id="' + id + '" data-d="' + d + '" ' + (fut ? 'disabled aria-disabled="true" title="' + wt + '" ' : '') +
'style="display:flex;align-items:center;justify-content:center;margin:0 auto;box-sizing:border-box;width:100%;max-width:33px;aspect-ratio:1/1;height:auto;min-height:0;padding:0;border-radius:50%;font-size:13px;font-weight:900;line-height:1;' +
(on ? 'background:#e8f5ec;border-color:#bfe3ca;color:#1f6b3b;' : (fut ? 'background:#f4f1ea;border-color:#e6dfd0;color:#d8d2c4;cursor:not-allowed;' : 'background:#fff;border-color:var(--gold);color:#8a7f6a;')) +
'" aria-label="' + (f==='m'?'قداس':f==='t'?'تونية / إيشارب':'خدمة') + '">' + (on ? '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" style="display:block"><path d="M12 3.2v17.6M7.2 8.6h9.6" stroke="#111" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>' : '') + '</button></td>';
}
function paintMiss(){
var box = document.querySelector('#wk-miss');
if(!box) return;
var openD = null;
days.forEach(function(d){ if(folState(d) === 'open') openD = d; });
if(!openD){ box.innerHTML = ''; return; }
var mm0 = weeklyMap();
var miss = list.filter(function(st){ var w0 = (mm0[st.id] || {})[openD] || {}; return !(w0.m || w0.t || w0.s); });
var dd = openD.slice(8,10) + '/' + openD.slice(5,7);
if(!miss.length){
box.innerHTML = '<div class="card" style="padding:12px 14px;border:1px solid #bfe3ca;background:#f4fbf6"><b style="font-size:13.5px">كل المخدومين متسجلين على ' + dd + '</b><div class="muted" style="font-size:11.5px;margin-top:2px">مفيش حد محتاج افتقاد.</div></div>';
return;
}
box.innerHTML = '<div class="card" style="padding:14px 16px">' +
'<div style="display:flex;align-items:center;gap:8px;margin:0 0 4px;flex-wrap:wrap"><span aria-hidden="true">\ud83d\udcde</span><b style="font-size:14px">\u0645\u062d\u062a\u0627\u062c \u0627\u0641\u062a\u0642\u0627\u062f</b><span class="chip gold">' + ar(miss.length) + '</span></div>' +
'<div class="muted" style="font-size:11.5px;margin:0 0 8px">\u0644\u0633\u0647 \u0645\u0646 \u063a\u064a\u0631 \u0639\u0644\u0627\u0645\u0629 \u0639\u0644\u0649 ' + dd + ' \u2014 \u0643\u0644\u0651\u0645\u0647\u0645 \u0623\u0648 \u0627\u0628\u0639\u062a\u0644\u0647\u0645 \u0648\u0627\u062a\u0633\u0627\u0628.</div>' +
'<div style="border:1px solid var(--line2);border-radius:12px;background:#fff;overflow:hidden">' + miss.map(function(st){
var ph = egIntl(st.phone || '').replace('+', '');
var acts;
if(ph){
acts = '<a class="btn small ghost" href="tel:+' + ph + '" style="text-decoration:none;padding:6px 10px;font-size:12px;white-space:nowrap">\u0627\u062a\u0635\u0627\u0644</a>' +
'<a class="btn small" href="https://wa.me/' + ph + '?text=' + encodeURIComponent('\u0625\u0632\u064a\u0643 ' + String(st.name || '') + '\u060c \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647 \u0645\u062c\u062a\u0634 \u0627\u0644\u0643\u0646\u064a\u0633\u0629 \u2014 \u0639\u0627\u064a\u0632\u064a\u0646 \u0646\u0637\u0645\u0646 \u0639\u0644\u064a\u0643') + '" target="_blank" rel="noopener" style="text-decoration:none;padding:6px 10px;font-size:12px;white-space:nowrap">\u0648\u0627\u062a\u0633\u0627\u0628</a>';
} else {
acts = '<span class="muted" style="font-size:11px">\u0645\u0641\u064a\u0634 \u0631\u0642\u0645</span>';
}
return '<div class="missrow"><span class="mn">' + esc(st.name) + '</span><span style="display:flex;gap:6px;align-items:center">' + acts + '</span></div>';
}).join('') + '</div></div>';
}
function rows(){
paintMiss();
var mm = weeklyMap();
var shown = (window.stFilter ? stFilter(list, MEM.wkQ) : list);
var html = shown.map(function(st){
var row = '<tr data-wid="' + esc(st.id) + '">' + nameCellHtml(st, nmS);
days.forEach(function(d){
var w = (mm[st.id] || {})[d] || {};
['m','t','s'].forEach(function(f){ row += cellHTML(st.id, d, f, !!w[f]); });
});
return row + '</tr>';
}).join('');
var b = document.querySelector('#wkb');
if(b) b.innerHTML = html;
/* عدّاد «فاضل كام» على الجمعة المفتوحة + عدد المعروض لو فيه بحث */
try{
  var lc = document.querySelector('#wk-left');
  if(lc){
    var openD0 = null;
    days.forEach(function(d){ if(folState(d) === 'open') openD0 = d; });
    var leftN = 0;
    /* «فاضل» رقم شغل ثابت للفصل كله — مش بيتأثر بالبحث (زي الافتقاد) */
    if(openD0) list.forEach(function(st){ var w0 = (mm[st.id] || {})[openD0] || {}; if(!(w0.m || w0.t || w0.s)) leftN++; });
    var bits = [];
    if(MEM.wkQ) bits.push('معروض ' + ar(shown.length) + ' من ' + ar(list.length));
    if(openD0) bits.push('فاضل ' + ar(leftN) + ' على ' + openD0.slice(8,10) + '/' + openD0.slice(5,7));
    else bits.push('مفيش جمعة مفتوحة للتسجيل دلوقتي');
    lc.textContent = bits.join(' · ');
  }
}catch(e){}
var sum = document.querySelector('#wk-sum');
if(sum){
var recN0 = recordedFridays(days.filter(function(d){ return !isExceptional(d); }), weeklyMap(), list).length;
var _skM = MEM.weekMonth || todayISO().slice(0,7), _skD = skippedInMonth(_skM), _skN = 0;
_skD.forEach(function(d){ list.forEach(function(st){ var w0 = (weeklyMap()[st.id] || {})[d]; if(w0 && (w0.m || w0.t || w0.s)) _skN++; }); });
sum.textContent = friMonthTxt(days) + ' — منها ' + ar(recN0) + ' مسجّلة' + skipNote(_skM) +
  (_skN ? (' · فيه ' + ar(_skN) + ' علامة على جمعات مش محسوبة') : '');
}
var btns = document.querySelectorAll('#wkb button[data-f]');
for(var i = 0; i < btns.length; i++){
btns[i].onclick = function(){
var btn = this;
var id = btn.getAttribute('data-id'), f = btn.getAttribute('data-f'), d = btn.getAttribute('data-d');
var old = (weeklyMap()[id] || {})[d] || {};
var cur = !!old[f];
var wst = folState(d);
if(wst !== 'open'){ toast(wst === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة'); return; }
wkSave(id, d, f, !cur)
.then(function(r){
if(r === 'reject'){ toast(rejText('ماحصلش الحفظ — جرّب تاني', r)); return; }
if(r === 'conflict'){ conflictReload(); return; }
if(r === 'retry') toast('اتحفظ على جهازك — هيترفع لما النت يرجع');
else if(r === 'reject') toast(rejText('ماحصلش الحفظ — جرّب تاني', r));
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ');
wkLocal(id, d, f, !cur);
renderClassSub(); rows(); report();
});
};
}
}
/* «الكل حاضر» + شريط تراجع — بيعلّم القداس لكل مخدومين الفصل على الجمعة المفتوحة */
function wkUndoBar(day, ids){
  var prev = document.getElementById('wk-undo');
  if(prev && prev.parentNode) prev.parentNode.removeChild(prev);
  var bar = document.createElement('div');
  bar.id = 'wk-undo';
  bar.setAttribute('role','status');
  bar.style.cssText = 'position:fixed;inset-inline:12px;bottom:16px;z-index:9999;background:#1f2a24;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:14px';
  var txt = document.createElement('span');
  txt.textContent = 'اتعلّم ' + ar(ids.length) + ' حاضرين';
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn small';
  b.style.cssText = 'background:#fff;color:#1f2a24;border-color:#fff;font-weight:800';
  b.textContent = 'تراجع';
  var timer = setTimeout(function(){ if(bar.parentNode) bar.parentNode.removeChild(bar); }, 12000);
  b.onclick = function(){
    clearTimeout(timer);
    b.disabled = true;
    b.textContent = 'بيرجع…';
    var queue = ids.slice();
    (function step(){
      if(!queue.length){ if(bar.parentNode) bar.parentNode.removeChild(bar); renderClassSub(); toast('رجعت العلامات'); return; }
      var id = queue.shift();
      wkSave(id, day, 'm', false).then(function(rr){
        if(rr === 'reject' || rr === 'conflict'){ toast('التراجع وقف — جرّب تاني'); return; }
        wkLocal(id, day, 'm', false); step();
      }).catch(function(){ toast('التراجع وقف — جرّب تاني'); });
    })();
  };
  bar.appendChild(txt); bar.appendChild(b);
  document.body.appendChild(bar);
}
function wkAllPresent(day){
  var list = MEM.data.students || [];
  var mm = weeklyMap();
  var need = list.filter(function(st){ var w0 = (mm[st.id] || {})[day] || {}; return !w0.m; }).map(function(st){ return st.id; });
  if(!need.length){ toast('كل المخدومين معلّمين حاضرين خلاص'); return; }
  var btn = document.querySelector('#wk-all');
  if(btn){ btn.disabled = true; btn.textContent = 'بيعلّم…'; }
  function stop(msg){
    if(btn){ btn.disabled = false; btn.textContent = 'الكل حاضر'; }
    toast(msg);
  }
  var done = [];
  (function step(){
    if(!need.length){
      if(btn){ btn.disabled = false; btn.textContent = 'الكل حاضر'; }
      renderClassSub();
      wkUndoBar(day, done);
      toast('اتعلّم ' + ar(done.length) + ' حاضرين');
      return;
    }
    var id = need.shift();
    wkSave(id, day, 'm', true).then(function(rr){
      if(rr === 'reject' || rr === 'conflict'){
        if(done.length){ renderClassSub(); wkUndoBar(day, done); }
        stop('التحضير وقف — جرّب تاني');
        return;
      }
      wkLocal(id, day, 'm', true); done.push(id); step();
    }).catch(function(){ stop('التحضير وقف — جرّب تاني'); });
  })();
}
var allBtn = document.querySelector('#wk-all');
if(allBtn) allBtn.onclick = function(){
  var openD = null;
  days.forEach(function(d){ if(folState(d) === 'open') openD = d; });
  if(!openD){ toast('مفيش جمعة مفتوحة للتسجيل دلوقتي'); return; }
  wkAllPresent(openD);
};
function report(){
var box = document.querySelector('#wk-rep');
if(!box) return;
if(!N){ box.innerHTML = ''; return; }
var mm = weeklyMap();
/* النسب على الجمعات اللي اتسجلت فعلًا (زي التقرير المطبوع) — مش على كل جمعات الشهر */
var repDays = days.filter(function(d){ return !isExceptional(d); });
var recD = recordedFridays(repDays, mm, list), Nr = recD.length;
if(!Nr){ box.innerHTML = '<div class="muted" style="margin-top:10px">لسه مفيش جمعات متسجلة في الشهر ده — النسب هتبدأ تظهر أول ما تتعلّم أول جمعة.</div>'; return; }
var tot = { m:0, t:0, s:0 };
var nmR = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 8px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
var sumN = 0;
var shownW = (window.stFilter ? stFilter(list, MEM.wkQ) : list);
var rowsHtml = shownW.map(function(st){
/* نفس قاعدة لوحة الشرف: المقام من تاريخ تسجيل المخدوم */
var since = String(st.created_at || '').slice(0, 10);
var recS = since ? recD.filter(function(d){ return d >= since; }) : recD;
var nS = recS.length; sumN += nS;
var c = { m:0, t:0, s:0 };
recS.forEach(function(d){ var w = (mm[st.id] || {})[d]; if(w){ if(w.m) c.m++; if(w.t) c.t++; if(w.s) c.s++; } });
tot.m += c.m; tot.t += c.t; tot.s += c.s;
function one(v){
if(!nS) return '<td style="text-align:center;padding:8px 2px;border-top:1px solid var(--line2);white-space:normal"><b style="font-size:12.5px">—</b><div style="font-size:10.5px;color:#6b6252">مفيش جمعات من تسجيله</div></td>';
return '<td style="text-align:center;padding:8px 2px;border-top:1px solid var(--line2);white-space:normal">' +
'<b style="font-size:12.5px">' + ar(v) + ' من ' + ar(nS) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252">' + ar(Math.round(v * 100 / nS)) + '%</div></td>';
}
return '<tr><td style="' + nmR + '">' + esc(st.name) + '</td>' + one(c.m) + one(c.t) + one(c.s) + '</tr>';
}).join('');
var allN = sumN;
function oneT(v){
if(!allN) return '<td style="text-align:center;padding:9px 2px;white-space:normal"><b>—</b></td>';
return '<td style="text-align:center;padding:9px 2px;white-space:normal"><b>' + ar(v) + ' من ' + ar(allN) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252">' + ar(Math.round(v * 100 / allN)) + '%</div></td>';
}
box.innerHTML =
'<div class="row between" style="align-items:center;margin-bottom:8px">' +
'<h2 style="margin:0;font-size:15px">تقرير ' + MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4) + '</h2>' +
'<span class="muted" style="font-size:11.5px">' + (Nr ? ('على ' + friWord(Nr) + ' متسجلة') : 'لسه مفيش جمع متسجلة') + '</span>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:96px"><col style="width:64px"><col style="width:64px"><col style="width:64px"></colgroup>' +
'<thead><tr>' +
'<th scope="col" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' +
'<th scope="col" style="' + sbS + '">قداس</th><th scope="col" style="' + sbS + '">تونية / إيشارب</th><th scope="col" style="' + sbS + '">خدمة</th>' +
'</tr></thead><tbody>' + rowsHtml +
'<tr style="background:#fdfbf5"><td style="' + nmR + 'background:#fdfbf5">' + (MEM.wkQ ? ('إجمالي المعروض (' + ar(shownW.length) + ')') : 'إجمالي الفصل') + '</td>' + oneT(tot.m) + oneT(tot.t) + oneT(tot.s) + '</tr>' +
'</tbody></table></div>';
}
rows(); report();
var _wq = document.querySelector('#wk-q'), _wg = document.querySelector('#wk-go');
if(_wq){ _wq.oninput = function(){ MEM.wkQ = this.value; rows(); report(); }; }
if(_wg){ _wg.onclick = function(){ if(window.wkJumpUnmarked) wkJumpUnmarked(); }; }
var ms = document.querySelector('#wk-m'), ys = document.querySelector('#wk-y');
function setYM(){ var m3 = ms ? ms.value : ym.slice(5,7), y3 = ys ? ys.value : ym.slice(0,4); MEM.weekMonth = y3 + '-' + m3; paintWeekly(p); renderClassSub(); }
if(ms) ms.onchange = setYM;
if(ys) ys.onchange = setYM;
var pv = document.querySelector('#wk-prev'), nx = document.querySelector('#wk-next');
if(pv) pv.onclick = function(){ MEM.weekMonth = shiftMonth(ym, -1); paintWeekly(p); renderClassSub(); };
if(nx) nx.onclick = function(){ MEM.weekMonth = shiftMonth(ym, 1); paintWeekly(p); renderClassSub(); };
}
/* ---------- أمناء الخدمة ---------- */
function renderAmanahPage(){
var app = $('#app');
if(!servant()){ app.innerHTML = '<div class="card empty">سجّل دخول الأول.</div>'; return; }
app.innerHTML = '<h1>أمناء الخدمة</h1><div id="am-pane" style="margin-top:12px"></div>';
var p = document.querySelector('#am-pane');
if(!MEM.amPass) return amGate(p);
paintAmanah(p);
}
function amGate(p){
p.innerHTML =
'<div class="row" style="gap:8px;margin:10px 0;flex-wrap:wrap">' + STAGES.map(function(x){ return '<button class="btn small' + (AM_STAGE === x.code ? ' primary' : '') + '" type="button" onclick="amSwitch(\'' + x.code + '\')">' + esc(x.name) + '</button>'; }).join('') + '<button class="btn small' + (AM_STAGE === 'prep' ? ' primary' : '') + '" type="button" onclick="amSwitch(\'prep\')">إعدادي</button></div>' +
'<div class="banner blue"><span>🔐</span><div>' + (AM_STAGE === 'primary' ? 'الصفحة دي بتتفتح بالجوكر (باسورد أمناء الخدمة).' : ('الصفحة دي بتتفتح بباسورد ' + stageInfo(AM_STAGE).amanah + '.')) + '</div></div>' +
'<div class="card" style="max-width:420px">' +
'<div class="field" id="am-f"><label for="am-p">' + (AM_STAGE === 'primary' ? 'باسورد الجوكر' : ('باسورد ' + stageInfo(AM_STAGE).amanah)) + '</label><input id="am-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="am-ok" style="width:100%">فتح</button>' +
'</div>';
var b = document.querySelector('#am-ok'), inp = document.querySelector('#am-p');
function go(){
var v = (inp.value || '').trim();
var emj = document.querySelector('#am-f .errmsg');
if(!v){ if(emj) emj.textContent = 'اكتب الباسورد'; document.querySelector('#am-f').classList.add('err'); return; }
if(emj) emj.textContent = 'الباسورد غلط';
b.disabled = true; b.textContent = 'بيتأكد…';
adminUnlockCall(AM_STAGE, v, 8).then(function(res){
b.disabled = false; b.textContent = 'فتح';
if(!res || !res.ok || !res.token){ pwFail('أمناء الخدمة / الجوكر', '', (servant() || {}).name, v); var emAm = document.querySelector('#am-f .errmsg'); if(emAm) emAm.textContent = gateErr(res, 'الباسورد غلط'); document.querySelector('#am-f').classList.add('err'); return; }
pwFailClear('أمناء الخدمة / الجوكر', '');
MEM.amPass = res.token; AM_TOK_AT = Date.now();
paintAmanah(p);
}).catch(function(err){ b.disabled = false; b.textContent = 'فتح'; toast(errMsg(err)); });
}
b.onclick = go;
inp.onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); go(); } };
}
/* ---------- ملخص الخدام ---------- */
/* ---------- اجتماعات الشهر: بندين منفصلين لكل خادم ---------- */
var MEET_BOXES = 2;   /* عدد المربعات لكل بند في الشهر */
var MEET_ITEMS = [
  { k:'gen', label:'اجتماع الخدمة العام' },
  { k:'pri', label:'اجتماع خدمة ابتدائي' }
];
var MEET_KEY = 'ss.svmeet.v1';
var MEET_NOTE = 'البنود دي محفوظة على الجهاز اللي بتعلّم منه بس لحد ما تتضاف في السيرفر — بعد كده هتتشارك وتطلع في التقرير من أي جهاز.';
function meetAll(){
  try{ return JSON.parse(localStorage.getItem(MEET_KEY) || '{}') || {}; }catch(e){ return {}; }
}
function meetMonth(ym){ var a = meetAll(); return a[ym] || {}; }
/* MEET_SERVER: null = لسه مش عارف، 0 = الدوال مش موجودة (محلي)، 1 = سيرفر */
var MEET_SERVER = null, MEET_MEM = {}, MEET_TOK = {}, MEET_ERR = 0;
function meetLoad(ym, code, pass, cb){
  if(MEET_SERVER === 0){ cb(); return; }
  MEET_ERR = 0;
  rpc('sv_meet_get', { p_code: code, p_pass: pass, p_ym: ym }).then(function(r){
    if(r && r.ok && r.tok){
      MEET_SERVER = 1;
      var m = {};
      (r.rows || []).forEach(function(x){ m[x.sid] = m[x.sid] || {}; m[x.sid][x.item + x.box] = 1; });
      MEET_MEM[ym] = m;
      MEET_TOK[ym] = { exp: r.exp, tok: r.tok };
    } else if(MEET_SERVER !== 0){ MEET_ERR = 1; }
    cb();
  }).catch(function(e){
    if(e && (e.status === 404 || e.status === 400)) MEET_SERVER = 0;
    else MEET_ERR = 1;
    cb();
  });
}
/* لو العلامة اتحفظت على الجهاز بس (السيرفر مش راضي يستقبل)، الخادم لازم يشوف ده
   بوضوح بدل ما يفتكر إنه سجّل. شريط + زرار محاولة رفع تاني. */
function meetWarnHide(){ try{ var o = document.getElementById('meet-warn'); if(o && o.parentNode) o.parentNode.removeChild(o); }catch(e){} }
function meetWarnShow(ym){
try{
meetWarnHide();
var d = document.createElement('div');
d.id = 'meet-warn';
d.setAttribute('role','alert');
d.style.cssText = 'position:fixed;z-index:9997;left:8px;right:8px;bottom:8px;background:#8a5a00;color:#fff;padding:10px 12px;border-radius:12px;display:flex;gap:8px;align-items:center;font-family:inherit;box-shadow:0 6px 20px rgba(0,0,0,.25)';
var tx = document.createElement('div');
tx.style.cssText = 'flex:1;font-size:14px';
tx.textContent = 'العلامة اتحفظت على الجهاز ده بس — مش متزامنة مع السيرفر.';
var b = document.createElement('button');
b.type = 'button'; b.id = 'meet-warn-retry';
b.style.cssText = 'background:#fff;color:#8a5a00;border:0;border-radius:8px;padding:8px 12px;font-weight:700;font-family:inherit;cursor:pointer';
b.textContent = 'حاول ترفعها للسيرفر تاني';
b.onclick = function(){ meetRetry(ym); };
d.appendChild(tx); d.appendChild(b);
document.body.appendChild(d);
}catch(e){}
}
function meetRetry(ym){
var b = document.getElementById('meet-warn-retry');
if(b){ b.disabled = true; b.textContent = 'بيحاول…'; }
MEET_SERVER = null; MEET_ERR = 0;
meetLoad(ym, (servant() || {}).code, MEM.amPass, function(){
if(MEET_SERVER !== 1 || !MEET_TOK[ym]){ if(b){ b.disabled = false; b.textContent = 'لسه مش قادر — جرّب تاني'; } return; }
var m = meetAll()[ym] || {}, jobs = [];
Object.keys(m).forEach(function(sid){ Object.keys(m[sid] || {}).forEach(function(key){ if(m[sid][key]) jobs.push({ sid:sid, key:key }); }); });
if(!jobs.length){ meetWarnHide(); return; }
var i = 0, bad = 0;
function next(){
if(i >= jobs.length){
if(!bad){
meetWarnHide();
try{ var a = meetAll(); delete a[ym]; localStorage.setItem(MEET_KEY, JSON.stringify(a)); }catch(e){}
toast('اترفعت للسيرفر');
} else if(b){ b.disabled = false; b.textContent = 'حاول ترفعها للسيرفر تاني'; }
return;
}
var j = jobs[i++];
var item = String(j.key).replace(/[0-9]+$/, '');
var box = +String(j.key).replace(/[^0-9]/g, '');
svMeetSet({ p_code:(servant() || {}).code, p_ym:ym, p_sid:j.sid, p_item:item, p_box:box, p_val:true, p_exp:MEET_TOK[ym].exp, p_tok:MEET_TOK[ym].tok })
.then(function(ok){ if(ok !== true) bad++; next(); })
.catch(function(){ bad++; next(); });
}
next();
});
}
function meetGet(ym, sid, key){
  if(MEET_SERVER === 1){ var mm = MEET_MEM[ym] || {}; return !!((mm[sid] || {})[key]); }
  var m = meetMonth(ym); return !!((m[sid] || {})[key]);
}
function meetSet(ym, sid, key, val, done){
  function fin(){ if(done) done(); }
  if(MEET_SERVER === 1 && MEET_TOK[ym]){
    var item = String(key).replace(/[0-9]+$/, '');
    var box = +String(key).replace(/[^0-9]/g, '');
    svMeetSet({ p_code:(servant() || {}).code, p_ym:ym, p_sid:sid, p_item:item, p_box:box,
      p_val:!!val, p_exp:MEET_TOK[ym].exp, p_tok:MEET_TOK[ym].tok }).then(function(ok){
      if(ok === 'conflict'){ conflictReload('sv'); fin(); return; }
      if(ok !== true){ toast(rejText('ماحصلش الحفظ — جرّب تاني')); fin(); return; }
      var m = MEET_MEM[ym] || (MEET_MEM[ym] = {});
      m[sid] = m[sid] || {};
      if(val) m[sid][key] = 1; else delete m[sid][key];
      fin();
    }).catch(function(err){ toast(errMsg(err)); fin(); });
    return;
  }
  var a = meetAll(); a[ym] = a[ym] || {}; a[ym][sid] = a[ym][sid] || {};
  if(val) a[ym][sid][key] = 1; else delete a[ym][sid][key];
  try{ localStorage.setItem(MEET_KEY, JSON.stringify(a)); }catch(e){}
  meetWarnShow(ym);
  fin();
}
function meetCount(ym, sid, k){
  var n = 0;
  for(var i = 1; i <= MEET_BOXES; i++){ if(meetGet(ym, sid, k + i)) n++; }
  return n;
}
function meetTotals(list, ym){
  var out = { total:{ got:0, max:0 } };
  MEET_ITEMS.forEach(function(it){
    var got = 0, pctSum = 0, cnt = 0;
    (list || []).forEach(function(sv){
      var n = meetCount(ym, sv.id, it.k);
      got += n; pctSum += Math.round(n * 100 / MEET_BOXES); cnt++;
    });
    out[it.k] = { label: it.label, got: got, max: (list || []).length * MEET_BOXES,
      avg: cnt ? Math.round(pctSum / cnt) : 0 };
    out.total.got += got; out.total.max += (list || []).length * MEET_BOXES;
  });
  out.total.avg = out.total.max ? Math.round(out.total.got * 100 / out.total.max) : 0;
  return out;
}
function svSummary(d, ym){
var days = monthFridays(ym);
var __cstS = classStart(AM_STAGE); if(__cstS && __cstS !== LAUNCH_DATE){ days = days.filter(function(x){ return x >= __cstS; }); }
var N = days.length;
var map = {};
(d.rows || []).forEach(function(r){ var dd = String(r.day).slice(0,10); if(days.indexOf(dd) < 0) return; map[r.sid] = map[r.sid] || {}; map[r.sid][dd] = r; });
var recDays = days.filter(function(dd){ return (d.rows || []).some(function(r){ var x = String(r.day).slice(0,10); return x === dd && (r.mass || r.service || r.prep); }); });
var Nr = recDays.length;
function pct(v){ return Nr ? Math.round(v * 100 / Nr) : 0; }
var list = (d.servants || []).map(function(sv){
var m = 0, sv2 = 0, pr = 0;
days.forEach(function(dd){ var r = (map[sv.id] || {})[dd]; if(!r) return; if(r.mass) m++; if(r.service) sv2++; if(r.prep) pr++; });
return { id: sv.id, name: sv.name, cls: sv.class_code || '',
m: m, s: sv2, p: pr, mPct: pct(m), sPct: pct(sv2), pPct: pct(pr) };
});
list.sort(function(a,b){ return (b.mPct - a.mPct) || (b.sPct - a.sPct) || (b.pPct - a.pPct) || String(a.name).localeCompare(String(b.name), 'ar'); });
list.forEach(function(x){ x.mg = meetCount(ym, x.id, 'gen'); x.mp = meetCount(ym, x.id, 'pri'); });
var tM = 0, tS = 0, tP = 0;
list.forEach(function(x){ tM += x.m; tS += x.s; tP += x.p; });
var marks = 0;
(d.rows || []).forEach(function(r){ var dd2 = String(r.day).slice(0,10); if(days.indexOf(dd2) < 0) return; if(r.mass || r.service || r.prep) marks++; });
var denom = Nr * list.length;
return { days: days, recDays: recDays, N: N, Nr: Nr, list: list, totM: tM, totS: tS, totP: tP, marks: marks, firstDay: days[0] || '',
avgM: denom ? Math.round(tM * 100 / denom) : 0,
avgS: denom ? Math.round(tS * 100 / denom) : 0,
avgP: denom ? Math.round(tP * 100 / denom) : 0,
meet: meetTotals(list, ym) };
}
function svNotice(sm, ym){
if(sm.marks) return '';
var mn2 = MONTH_AR[+ym.slice(5,7) - 1] || '';
var d1 = sm.firstDay ? String(+sm.firstDay.slice(8,10)) : '';
return 'لسه مفيش جمعات متسجلة في ' + mn2 + ' — الأرقام هتبدأ من أول جمعة تتسجل فعلًا (مش من ' + (d1 ? ar(d1) + ' ' + mn2 : 'أول جمعة في الشهر') + ').';
}
function meetSummaryHtml(sm, ym){
if(!sm || !sm.meet) return '';
var mt = sm.meet;
var nmM2 = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
function one(v){
return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap">' +
'<b style="font-size:13px">' + ar(v) + ' من ' + ar(MEET_BOXES) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252;margin-top:2px">' + ar(Math.round(v * 100 / MEET_BOXES)) + '%</div></td>';
}
var body = sm.list.map(function(x){
return '<tr><td style="' + nmM2 + '">' + esc(x.name) + '</td>' + one(x.mg || 0) + one(x.mp || 0) + '</tr>';
}).join('');
return '<h2 style="margin:24px 0 9px;font-size:15px">اجتماعات الشهر</h2>' +
'<div class="row" style="gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[0].label) + ': ' + ar(mt.gen.avg) + '%</span>' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[1].label) + ': ' + ar(mt.pri.avg) + '%</span>' +
'<span class="chip">المربعات المتعلّمة: ' + ar(mt.total.got) + ' من ' + ar(mt.total.max) + '</span>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:40%"><col style="width:30%"><col style="width:30%"></colgroup>' +
'<thead><tr><th scope="col" style="background:#f8f4e9;text-align:right;padding:9px;font-size:11.5px">اسم الخادم</th>' +
MEET_ITEMS.map(function(it){ return '<th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">' + esc(it.label) + '</th>'; }).join('') +
'</tr></thead><tbody>' + body + '</tbody></table></div>' +
'<div class="muted" style="margin-top:8px;font-size:11.5px;line-height:1.8">كل بند منفصل: ' + esc(MEET_ITEMS[0].label) + ' و' + esc(MEET_ITEMS[1].label) + ' — ' + ar(MEET_BOXES) + ' مربعات لكل بند في الشهر، والنسبة من ' + ar(MEET_BOXES) + '.</div>';
}
function svSummaryHTML(sm, ym){
var mn = MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4);
var nmS2 = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
function cellHtml(v, p){
return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap"><b style="font-size:13px">' + ar(v) + ' من ' + ar(sm.Nr) + '</b><div style="font-size:10.5px;color:#6b6252;margin-top:2px">' + ar(p) + '%</div></td>';
}
var body = sm.list.map(function(x){
var cn = classInfo(x.cls) ? classInfo(x.cls).name : '';
return '<tr><td style="' + nmS2 + '">' + esc(x.name) + (cn && cn !== 'بدون فصل' ? '<div style="font-size:10px;color:#6b6252;font-weight:700;margin-top:1px">' + esc(cn) + '</div>' : '') + '</td>' +
cellHtml(x.m, x.mPct) + cellHtml(x.s, x.sPct) + cellHtml(x.p, x.pPct) + '</tr>';
}).join('');
var nt = svNotice(sm, ym);
return '<h2 style="margin:24px 0 9px;font-size:15px">ملخص الخدام — ' + esc(mn) + '</h2>' +
(nt ? '<div class="banner blue" style="margin-bottom:10px"><span>ℹ️</span><div>' + esc(nt) + '</div></div>' : '') +
'<div class="row" style="gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
'<span class="chip">الخدام: ' + ar(sm.list.length) + '</span>' +
'<span class="chip">الجمعات: ' + ar(sm.N) + ' · مسجّلة: ' + ar(sm.Nr) + '</span>' +
'<span class="chip green">متوسط القداس: ' + ar(sm.avgM) + '%</span>' +
'<span class="chip green">متوسط الخدمة: ' + ar(sm.avgS) + '%</span>' +
'<span class="chip green">متوسط التحضير: ' + ar(sm.avgP) + '%</span>' +
'<button class="btn small primary" id="am-sum-print">طباعة الملخص / PDF</button>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:37%"><col style="width:21%"><col style="width:21%"><col style="width:21%"></colgroup>' +
'<thead><tr><th scope="col" style="background:#f8f4e9;text-align:right;padding:9px;font-size:11.5px">اسم الخادم</th><th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">القداس</th><th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">الخدمة</th><th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">تحضير الدرس</th></tr></thead>' +
'<tbody>' + body + '</tbody></table></div>' +
'<div class="muted" style="margin-top:8px;font-size:11.5px;line-height:1.8">كل بند بيتحسب لوحده: القداس = اتعلم له «قداس»، الخدمة = اتعلم له «خدمة»، التحضير = اتعلم له «تحضير». النسب من الجمعات المسجّلة في الشهر (' + ar(sm.Nr) + ' من ' + ar(sm.N) + ')، والجمعات اللي مش في التقويم مش محسوبة.</div>';
}
function svPrintHtml(sm, ym){
var mn = MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4);
var by = (servant() || {}).name || '';
var stamp = arDate(new Date()) + ' — ' + p2(new Date().getHours()) + ':' + p2(new Date().getMinutes());
var rows = sm.list.map(function(x, i){
var cn = classInfo(x.cls) ? classInfo(x.cls).name : '';
return '<tr><td class="r">' + (i+1) + '</td><td class="nm">' + esc(x.name) + '</td><td class="c sm">' + esc(cn && cn !== 'بدون فصل' ? cn : '—') + '</td>' +
'<td class="c"><b>' + ar(x.m) + '</b><span class="of"> / ' + ar(sm.Nr) + '</span></td><td class="c"><b>' + ar(x.mPct) + '%</b></td>' +
'<td class="c"><b>' + ar(x.s) + '</b><span class="of"> / ' + ar(sm.Nr) + '</span></td><td class="c"><b>' + ar(x.sPct) + '%</b></td>' +
'<td class="c"><b>' + ar(x.p) + '</b><span class="of"> / ' + ar(sm.Nr) + '</span></td><td class="c"><b>' + ar(x.pPct) + '%</b></td>' +
'<td class="c"><b>' + ar(x.mg || 0) + '</b><span class="of"> / ' + ar(MEET_BOXES) + '</span></td><td class="c"><b>' + ar(Math.round((x.mg || 0) * 100 / MEET_BOXES)) + '%</b></td>' +
'<td class="c"><b>' + ar(x.mp || 0) + '</b><span class="of"> / ' + ar(MEET_BOXES) + '</span></td><td class="c"><b>' + ar(Math.round((x.mp || 0) * 100 / MEET_BOXES)) + '%</b></td></tr>';
}).join('');
return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ملخص الخدام — ' + esc(mn) + '</title>' +
'<style>' + fontFaceCss() + '</style>' +
'<style>' +
'@page{size:A4;margin:14mm 12mm}' +
'*{box-sizing:border-box}' +
'body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;color:#22303f;margin:0;padding:18px 20px 26px;background:#fff}' +
'.bar{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}' +
'.bar button{font-family:inherit;font-size:13px;font-weight:800;padding:9px 16px;border-radius:10px;border:1px solid #1f4f8b;background:#1f4f8b;color:#fff;cursor:pointer}' +
'.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #e6dfd0;padding-bottom:12px;margin-bottom:14px}' +
'.hd h1{margin:0;font-size:19px;font-weight:800;letter-spacing:-.2px}' +
'.hd .sub{margin:4px 0 0;font-size:11.5px;color:#5f5748;font-weight:600}' +
'.hd .rt{text-align:left;font-size:10.5px;color:#6b6252;line-height:1.7;font-weight:600}' +
'.kpis{display:flex;gap:8px;margin:0 0 14px}' +
'.kpi{flex:1;border:1px solid #e6dfd0;border-radius:12px;padding:9px 10px;background:#fbf8f0}' +
'.kpi b{display:block;font-size:17px;font-weight:800;color:#1f4f8b}' +
'.kpi span{display:block;font-size:10px;color:#5f5748;font-weight:700;margin-top:2px}' +
'table{width:100%;border-collapse:collapse;font-size:11.5px}' +
'thead th{background:#f4efe2;color:#5f5748;font-size:10.5px;font-weight:800;padding:7px 4px;border-bottom:1px solid #e6dfd0;text-align:center}' +
'thead th.nm-h{text-align:right;padding-inline-start:8px}' +
'tbody td{border-bottom:1px solid #f0ebdf;padding:6px 4px}' +
'tbody tr:nth-child(even) td{background:#fcfaf4}' +
'td.nm{font-weight:700;text-align:right;padding-inline-start:8px}' +
'td.r{text-align:center;font-size:10px;color:#6f6657}' +
'td.c{text-align:center;font-weight:700}' +
'td.sm{font-size:10px;color:#6f6657;font-weight:600}' +
'.of{color:#6f6657;font-weight:600;font-size:10px}' +
'.ntc{border:1px solid #cfdff5;background:#eef4fd;color:#1f4f8b;border-radius:10px;padding:8px 11px;font-size:11px;font-weight:700;margin:0 0 12px}' +
'.note{margin-top:12px;font-size:10px;color:#6f6657;line-height:1.9;border-top:1px solid #e6dfd0;padding-top:9px}' +
'.ft{margin-top:14px;display:flex;justify-content:space-between;font-size:10px;color:#6b6252;font-weight:600}' +
'@media print{.bar{display:none}body{padding:0}}' +
'</style></head><body>' +
'<div class="bar"><button onclick="window.print()">طباعة / حفظ PDF</button></div>' +
'<div class="hd"><div><h1>كنيسة العذراء مريم برك الخيام</h1><p class="sub">مدارس الأحد · ملخص الخدام — ' + esc(mn) + '</p></div>' +
'<div class="rt">الجمعات: ' + ar(sm.N) + ' (مسجّلة ' + ar(sm.Nr) + ')<br>الخدام: ' + ar(sm.list.length) + '<br>madaraesalahad.github.io</div></div>' +
(svNotice(sm, ym) ? '<div class="ntc">' + esc(svNotice(sm, ym)) + '</div>' : '') +
'<div class="kpis">' +
'<div class="kpi"><b>' + ar(sm.N) + '</b><span>' + (sm.N === 1 ? 'جمعة الشهر' : 'جمعات الشهر') + '</span></div>' +
'<div class="kpi"><b>' + ar(sm.list.length) + '</b><span>خدام مسجّلين</span></div>' +
'<div class="kpi"><b>' + ar(sm.avgM) + '%</b><span>متوسط القداس</span></div>' +
'<div class="kpi"><b>' + ar(sm.avgS) + '%</b><span>متوسط الخدمة</span></div>' +
'<div class="kpi"><b>' + ar(sm.avgP) + '%</b><span>متوسط التحضير</span></div>' +
(sm.meet ? '<div class="kpi"><b>' + ar(sm.meet.gen.avg) + '%</b><span>متوسط ' + esc(MEET_ITEMS[0].label) + '</span></div>' +
'<div class="kpi"><b>' + ar(sm.meet.pri.avg) + '%</b><span>متوسط ' + esc(MEET_ITEMS[1].label) + '</span></div>' : '') +
'</div>' +
'<table><thead><tr><th scope="col" style="width:24px">#</th><th scope="col" class="nm-h">اسم الخادم</th><th scope="col">الفصل</th><th scope="col">قداس</th><th scope="col">نسبة القداس</th><th scope="col">خدمة</th><th scope="col">نسبة الخدمة</th><th scope="col">تحضير</th><th scope="col">نسبة التحضير</th>' +
(sm.meet ? '<th scope="col">' + esc(MEET_ITEMS[0].label) + '</th><th scope="col">نسبته</th><th scope="col">' + esc(MEET_ITEMS[1].label) + '</th><th scope="col">نسبته</th>' : '') +
'</tr></thead><tbody>' + rows + '</tbody></table>' +
(sm.meet ? '<div class="note" style="border-top:0;padding-top:0">اجتماعات الشهر: ' + esc(MEET_ITEMS[0].label) + ' و' + esc(MEET_ITEMS[1].label) + ' — ' + ar(MEET_BOXES) + ' مربعات لكل بند، والنسبة من ' + ar(MEET_BOXES) + ' مش من جمعات الشهر.</div>' : '') +
'<div class="note">كل بند محسوب لوحده: القداس = اتعلم له «قداس» في الجمعة. الخدمة = اتعلم له «خدمة» في الجمعة. التحضير = اتعلم له «تحضير» في الجمعة. النسب محسوبة على الجمعات المسجّلة في تقويم الموقع (' + ar(sm.Nr) + ' من ' + ar(sm.N) + ')، والجمعات اللي مش في التقويم مش داخلة في الحساب.</div>' +
'<div class="ft"><span>اتولّد آليًا من موقع مدارس الأحد — ' + esc(stamp) + '</span><span>بواسطة: ' + esc(by) + '</span></div>' +
'</body></html>';
}
function svPrint(sm, ym){
var w = null;
try{ w = window.open('', '_blank'); }catch(e){ w = null; }
if(!w){ toast('المتصفح منع فتح النافذة'); return; }
var html = svPrintHtml(sm, ym);
w.document.open(); w.document.write(html); w.document.close();
}

/* ---------- ترتيب عرض أمناء الخدمة ----------
   عرض بس: مفيش أي تغيير في البيانات ولا في الحفظ.
   الافتراضي ترتيب الفصول (حضانة، أولى وتانية، تالتة ورابعة، خامسة وسادسة)
   وجوّه كل فصل بالاسم A → Z. الاختيار بيتحفظ في localStorage على الجهاز. */
var AM_SORT_KEY = 'ss.amsort.v1';
var AM_CLASS_ORDER = ['nurs', 'g12', 'g34', 'g56'];
function amClassOrder(){ try{ if(CFG && CFG.classes && CFG.classes.length) return CFG.classes.map(function(c){ return c.code; }); }catch(e){} return AM_CLASS_ORDER; }
var AM_SORTS = [['cls', 'الفصل'], ['az', 'الاسم A → Z'], ['za', 'الاسم Z → A'], ['ar', 'الاسم أ → ي'], ['ra', 'الاسم ي → أ']];
function amSortGet(){
try{ var v = localStorage.getItem(AM_SORT_KEY); for(var i = 0; i < AM_SORTS.length; i++){ if(AM_SORTS[i][0] === v) return v; } }catch(e){}
return 'cls';
}
function amSortSet(v){ try{ localStorage.setItem(AM_SORT_KEY, v); }catch(e){} }
function amColl(){ try{ return new Intl.Collator('ar', { numeric:true, sensitivity:'base' }); }catch(e){ return null; } }
function amLatin(x){ return /^[A-Za-z]/.test(String(x == null ? '' : x).replace(/^[\s"'«»\-_.]+/, '')); }
function amSorted(src, mode){
mode = mode || amSortGet();
var out = (src || []).slice();
var col = amColl();
var cmpN = function(a, b){ return col ? col.compare(a, b) : (a < b ? -1 : (a > b ? 1 : 0)); };
if(mode === 'cls'){
out.sort(function(x, y){
var _ord = amClassOrder();
var ix = _ord.indexOf(String(x.class_code || '')), iy = _ord.indexOf(String(y.class_code || ''));
ix = ix < 0 ? 99 : ix; iy = iy < 0 ? 99 : iy;
if(ix !== iy) return ix - iy;
return cmpN(String(x.name || ''), String(y.name || ''));
});
return out;
}
var arabicFirst = (mode === 'ar' || mode === 'ra');
out.sort(function(x, y){
var a = String(x.name || ''), b = String(y.name || '');
var la = amLatin(a), lb = amLatin(b);
if(la !== lb){ var first = arabicFirst ? !la : la; return first ? -1 : 1; }
return cmpN(a, b);
});
if(mode === 'za' || mode === 'ra') out.reverse();
return out;
}
function paintAmanah(p){
MEET_ITEMS[1].label = meetLbl2();
if(!p) return;
var ym = MEM.amMonth || todayISO().slice(0,7);
MEM.amMonth = ym;
p.innerHTML = '<div class="card empty"><div class="i">⏳</div>بيحمّل…</div>';
var wasExp = amTokExpired();
function amUse(d){
if(!d || !d.ok){ MEM.amPass = null; AM_TOK_AT = 0; if(wasExp) toast('التصريح خلص بعد ٨ ساعات — اكتب باسورد الجوكر تاني'); amGate(p); return false; }
var svIds = [];
(d.servants || []).forEach(function(x){ if(x && x.id !== undefined && x.id !== null) svIds.push(String(x.id)); });
var svYr = revYear();
revSync(['servant', 'meet'], svIds, svYr.from, svYr.to);
return true;
}
function amMeet(g){
if(!g || !g.ok || !g.tok) return false;
MEET_SERVER = 1;
var m = {};
(g.rows || []).forEach(function(x){ m[x.sid] = m[x.sid] || {}; m[x.sid][x.item + x.box] = 1; });
MEET_MEM[ym] = m;
MEET_TOK[ym] = { exp:g.exp, tok:g.tok };
return true;
}
/* نداء واحد بيرجّع الشهر + اجتماعات الشهر مع بعض. لو الدالة مش موجودة أو فشلت
   بنرجع للطريق القديم (نداءين) — مفيش طريق مسدود. */
rpc('sv_month_all', { p_code:servant().code, p_pass:MEM.amPass, p_ym:ym }).then(function(r){
if(!r || !r.ok || !r.month) throw { status:404 };
if(!amUse(r.month)) return;
var hadMeet = amMeet(r.meet);
drawAmanah(p, ym, r.month);
if(!hadMeet){
meetLoad(ym, servant().code, MEM.amPass, function(){
if(document.getElementById('am-pane') === p) drawAmanah(p, ym, r.month);
});
}
}).catch(function(){
rpc('sv_month', { p_code:servant().code, p_pass:MEM.amPass, p_ym:ym }).then(function(d){
if(!amUse(d)) return;
drawAmanah(p, ym, d);
meetLoad(ym, servant().code, MEM.amPass, function(){
if(document.getElementById('am-pane') === p) drawAmanah(p, ym, d);
});
}).catch(function(err){ p.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>'; });
});
}
function amAddServant(after){
var opts = '<option value="">بدون فصل</option>' + CFG.classes.map(function(cl){ return '<option value="' + esc(cl.code) + '">' + esc(cl.name) + '</option>'; }).join('');
modal('<h2>ضيف خادم</h2>' +
'<div class="kv" style="margin-top:10px">' +
'<div><span>الاسم</span><input id="am-n" placeholder="اسم الخادم"></div>' +
'<div><span>الموبايل</span><input id="am-ph" dir="ltr" placeholder="01xxxxxxxxx"></div>' +
'<div><span>الفصل</span><select id="am-c" style="width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff">' + opts + '</select></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">هيتولد له كود دخول تلقائي.</div>' +
'<div class="row" style="margin-top:14px;gap:9px"><button class="btn primary" id="am-save">ضيف</button><button class="btn ghost" id="am-cancel">إلغاء</button></div>');
document.querySelector('#am-cancel').onclick = closeModal;
document.querySelector('#am-save').onclick = function(){
var nm = (document.querySelector('#am-n').value || '').trim();
var ph = normPhone(document.querySelector('#am-ph').value || '');
var cc = (document.querySelector('#am-c').value || '');
if(nm.length < 2){ toast('اكتب الاسم'); return; }
if(!phoneOk(ph)){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
var b = document.querySelector('#am-save'); b.disabled = true; b.textContent = 'بيضيف…';
rpc('sv_add', { p_code:servant().code, p_pass:MEM.amPass, p_name:nm, p_phone:ph, p_class:cc }).then(function(r){
b.disabled = false; b.textContent = 'ضيف';
if(!r || !r.ok){ toast(srvErr(r, 'ماحصلش')); return; }
closeModal(); toast('اتضاف — كوده ' + r.code);
if(after) after();
}).catch(function(err){ b.disabled = false; b.textContent = 'ضيف'; toast(errMsg(err)); });
};
}
/* ---------- أعياد ميلاد الخدام بالشهور ----------
   قايمة صغيرة في آخر صفحة أمناء الخدمة: الشهور اللي فيها أعياد ميلاد بس،
   والخدام اللي مسجلين تاريخ ميلاد بس — اللي مالهوش تاريخ مبيظهرش ومش بنخمنه. */
var BD_CACHE = null, BD_KEY = '';
function paintBirthdays(code, pass, stage){
var box = document.querySelector('#am-bd');
if(!box) return;
var k = String(code) + '|' + String(stage);
if(BD_CACHE && BD_KEY === k){ bdRender(box, BD_CACHE); return; }
rpc('sv_birthdays', { p_code: code, p_pass: pass }).then(function(r){
if(!r || !r.ok) return;
BD_CACHE = r.servants || []; BD_KEY = k;
if(document.querySelector('#am-bd') === box) bdRender(box, BD_CACHE);
}).catch(function(){
/* قبل كده الكارت كان بيفضل فاضي من غير أي كلمة لو النداء فشل */
var b2 = document.querySelector('#am-bd');
if(b2) b2.innerHTML = '<div class="muted" style="font-size:12px">مش قادر أجيب أعياد الميلاد دلوقتي — جرّب تحديث الصفحة.</div>';
});
}
/* تاريخ الميلاد لازم يكون تاريخ حقيقي مش شكل تاريخ بس:
   الشهر من ١ لـ ١٢، واليوم موجود في الشهر ده فعلًا (وفبراير ٢٩ في السنة الكبيسة بس).
   أي صف قديم شكله صح ومحتواه مستحيل (زي ١٩٩٠-١٣-٤٠) بيتجاهل بهدوء ومبيظهرش في القايمة. */
function bdValidISO(v){
var b = String(v == null ? '' : v);
if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(b)) return false;
var y = +b.slice(0, 4), m = +b.slice(5, 7), dd = +b.slice(8, 10);
if(y < 1900 || y > 2100) return false;
if(m < 1 || m > 12) return false;
if(dd < 1) return false;
var leap = (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0));
var dim = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
return dd <= dim;
}
function bdRender(box, list){
var by = {};
(list || []).forEach(function(x){
var b = String(x.birth || '');
if(!bdValidISO(b)) return;
var m = +b.slice(5, 7), dd = +b.slice(8, 10);
(by[m] = by[m] || []).push({ name: x.name, day: dd, cls: x.class_code || '' });
});
var months = Object.keys(by).map(Number).sort(function(a, b){ return a - b; });
var head = '<h2 style="margin:0 0 4px;font-size:14px">أعياد ميلاد الخدام بالشهور</h2>';
if(!months.length){
box.innerHTML = head + '<div class="muted" style="font-size:12px">لسه مفيش خادم مسجل تاريخ ميلاده — بيتسجل من صفحة «صفحتي».</div>';
return;
}
var rows = months.map(function(m){
var items = by[m].sort(function(a, b){ return a.day - b.day; }).map(function(x){
var cn = classInfo(x.cls) ? classInfo(x.cls).name : '';
return '<span style="display:inline-block;margin:0 0 2px 10px;font-size:12.5px">' + ar(x.day) + ' — ' + esc(x.name) +
(cn && cn !== 'بدون فصل' ? ' <span class="muted" style="font-size:11px">(' + esc(cn) + ')</span>' : '') + '</span>';
}).join('');
return '<div style="display:flex;gap:8px;align-items:baseline;padding:5px 0;border-top:1px solid var(--line2)">' +
'<span class="chip" style="min-width:58px;text-align:center">' + esc(MONTH_AR[m - 1]) + '</span>' +
'<div style="flex:1;min-width:0;line-height:1.9">' + items + '</div></div>';
}).join('');
box.innerHTML = head + '<div style="font-size:11.5px;color:#6b6252;margin-bottom:2px">الشهور اللي فيها أعياد ميلاد بس — اليوم والاسم والفصل.</div>' + rows;
}
/* ---------- أعياد ميلاد الخدام الأسبوع ده ----------
   كارت في الرئيسية لأي خادم داخل: خدام نفس المرحلة بس اللي عيد ميلادهم
   من السبت للجمعة — بالاسم والفصل ويوم عيد الميلاد، وجنب كل واحد زرار
   واتساب برسالة «كل سنه وانت طيب». مفيش أعياد في الأسبوع = مفيش كارت خالص.
   فلترة المرحلة بتحصل على السيرفر (sv_birthdays_week) مش هنا. */
var SVBD_CACHE = null, SVBD_KEY = '';
var SVBD_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
function svbdWhen(day, inDays){
var d = String(day || '').slice(0, 10);
if(!bdValidISO(d)) return '';
var i = (inDays === null || inDays === undefined || inDays === '') ? -1 : +inDays;
if(i === 0) return 'النهاردة';
if(i === 1) return 'بكرة';
var wd = SVBD_DAYS[new Date(d + 'T12:00:00').getDay()] || '';
return (wd ? wd + ' ' : '') + d.slice(8, 10) + '/' + d.slice(5, 7);
}
function svbdHomeCardHTML(d, s){
var list = ((d && d.list) || []).filter(function(x){
return x && x.name && bdValidISO(String(x.day || ''));
});
if(!list.length) return '';
var mine = null;
list.forEach(function(x){ if(x.is_me === true) mine = x; });
var h = '<div class="card" style="margin-top:16px;padding:14px 16px">';
if(mine){
h += '<div class="banner blue" style="margin:0 0 12px"><span aria-hidden="true">🎉</span><div>' +
'<b>كل سنه وانت طيب</b><div style="margin-top:2px;font-size:13px">' + esc(mine.name) + '</div></div></div>';
}
h += '<div style="display:flex;align-items:center;gap:8px;margin:0 0 4px"><span aria-hidden="true">🎂</span>' +
'<b style="font-size:14px">أعياد ميلاد الخدام الأسبوع ده</b></div>' +
'<div class="muted" style="font-size:11.5px;margin:0 0 8px">من السبت للجمعة — ابعتله «كل سنه وانت طيب» على واتساب.</div>' +
'<div style="border:1px solid var(--line2);border-radius:12px;background:#fff;overflow:hidden">' + list.map(function(x){
var nm = String(x.name || '');
var cn = classInfo(x.class_code) ? classInfo(x.class_code).name : '';
var ph = egIntl(x.phone).replace('+', '');
var act = ph
? '<a class="btn small" href="https://wa.me/' + ph + '?text=' + encodeURIComponent('كل سنه وانت طيب') + '" target="_blank" rel="noopener" style="text-decoration:none;padding:6px 12px;font-size:12px;white-space:nowrap">واتساب</a>'
: '<span class="muted" style="font-size:11px">مفيش رقم</span>';
return '<div class="missrow"><span class="mn">' + esc(nm) +
(cn && cn !== 'بدون فصل' ? ' <span class="muted" style="font-size:11px">(' + esc(cn) + ')</span>' : '') +
'<span class="bd">' + esc(svbdWhen(x.day, x.in_days)) + '</span></span>' + act + '</div>';
}).join('') + '</div></div>';
return h;
}
function paintServantWeek(s){
var box = document.querySelector('#svbd');
if(!box) return;
box.innerHTML = '';
if(!s || !s.code) return;
if(SVBD_CACHE && SVBD_KEY === s.code){ box.innerHTML = svbdHomeCardHTML(SVBD_CACHE, s); return; }
rpc('sv_birthdays_week', { p_code: s.code }).then(function(r){
if(!r || !r.ok) return;
SVBD_CACHE = r; SVBD_KEY = s.code;
var b = document.querySelector('#svbd');
if(b) b.innerHTML = svbdHomeCardHTML(r, s);
}).catch(function(){
var b2 = document.querySelector('#svbd');
if(b2) b2.innerHTML = '<div class="muted" style="font-size:12px">مش قادر أجيب أعياد الميلاد — جرّب تحديث الصفحة.</div>';
});
}
function drawAmanah(p, ym, d){
var dRef = d;
var isDemo = (servant() && servant().class_code === 'demo');
var isDm = function(s){ return s && (s.class_code === 'demo' || String(s.code || '').toUpperCase() === 'DEMO01'); };
var list = (d.servants || []).filter(function(s){ return isDemo || !isDm(s); });
var all = monthFridays(ym);
var F = [['mass','قداس'],['service','خدمة'],['prep','تحضير']];
var days = all;
var N = all.length;
var CW = 44, NW = 120, RCW = 78;
var map = {};
(d.rows || []).forEach(function(r){
var day = String(r.day).slice(0, 10);
map[r.sid] = map[r.sid] || {};
map[r.sid][day] = r;
});
var nmS = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:800;font-size:12.5px;line-height:1.3;white-space:normal;word-break:break-word';
var hdS = 'background:#f8f4e9;padding:7px 2px;font-size:11px;font-weight:800;color:#6f6657;text-align:center;white-space:normal;line-height:1.2;border-inline-start:1px solid var(--line2)';
var sbS = 'background:#fbf8f0;padding:6px 1px;font-size:9.5px;font-weight:700;color:#6b6252;text-align:center;white-space:normal;line-height:1.15;word-break:break-word';
function cell(sid, day, f, on){
/* صفحة أمناء الخدمة مفتوحة لأي جمعة في الشهر — اللي عدّت واللي لسه مجتش (قرار كيرلس ١٧/١٢). مسار المخدومين مش متأثر. */
return '<td style="padding:6px 0;text-align:center;border-top:1px solid var(--line2)">' +
'<button class="pill" data-sid="' + sid + '" data-f="' + f + '" data-d="' + day + '" aria-label="' + (f==='mass'?'قداس':f==='service'?'خدمة':'تحضير') + '" ' +
'style="display:flex;align-items:center;justify-content:center;margin:0 auto;box-sizing:border-box;width:30px;height:30px;padding:0;border-radius:50%;font-size:14px;font-weight:900;line-height:1;' +
(on ? 'background:#e8f5ec;border-color:#bfe3ca;color:#1f6b3b;' : 'background:#fff;color:#c9c1b2;') +
'">' + (on ? '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" style="display:block"><path d="M12 3.2v17.6M7.2 8.6h9.6" stroke="#111" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>' : '') + '</button></td>';
}
var grid =
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:' + (NW + days.length * F.length * CW) + 'px;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:' + NW + 'px">' + days.map(function(){ var s = ''; for(var q = 0; q < F.length; q++){ s += '<col style="width:' + CW + 'px">'; } return s; }).join('') + '</colgroup>' +
'<thead><tr>' +
'<th scope="col" rowspan="2" style="' + nmS + 'background:#f8f4e9;z-index:5">اسم الخادم</th>' +
days.map(function(dd){ return '<th scope="col" colspan="' + F.length + '" style="' + hdS + '">' + friLabel(dd) + '</th>'; }).join('') +
'</tr><tr>' +
days.map(function(){ return F.map(function(x){ return '<th scope="col" style="' + sbS + '">' + x[1] + '</th>'; }).join(''); }).join('') +
'</tr></thead><tbody id="amb"></tbody></table></div>';
p.innerHTML =
'<div class="banner blue"><span>🙋</span><div>علّم لكل خادم في كل جمعة تلات حاجات منفصلة: قداس، خدمة، تحضير الدرس — وكل واحدة بتتحسب لوحدها في الملخص اللي تحت.</div></div>' +
'<div class="row" style="margin-bottom:10px;align-items:center;gap:8px;flex-wrap:wrap">' +
'<select id="am-m" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
MONTH_AR.map(function(nm2, i2){ return '<option value="' + p2(i2 + 1) + '"' + (+ym.slice(5, 7) === i2 + 1 ? ' selected' : '') + '>' + nm2 + '</option>'; }).join('') +
'</select>' +
'<select id="am-y" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' + wkYearOpts(ym) + '</select>' +
'<select id="am-sort" aria-label="ترتيب الأسماء" title="ترتيب الأسماء" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
AM_SORTS.map(function(s2){ return '<option value="' + s2[0] + '"' + (amSortGet() === s2[0] ? ' selected' : '') + '>' + esc(s2[1]) + '</option>'; }).join('') +
'</select>' +
'<span class="muted">' + friCountTxt(N) + ' في الشهر</span>' +
'</div>' +
(days.length ? grid : '<div class="card empty"><div class="i">📅</div>مفيش جمعات في الشهر ده</div>') +
'<div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap">' +
'<button class="btn small primary" id="am-add">+ ضيف خادم</button>' +
'<button class="btn small ghost" id="am-ex">تصدير الشهر (CSV)</button>' +
'<label class="btn small ghost" for="am-file" style="cursor:pointer;margin:0">استيراد خدام (إكسل)</label>' +
'<input type="file" id="am-file" aria-label="ملف استيراد الخدام" accept=".xlsx,.xls,.csv" class="filehide">' +
'</div>' +
'<div id="am-meet" style="margin-top:18px"></div>' +
'<div id="am-rep" style="margin-top:18px"></div>' +
'<div id="am-bd" style="margin-top:18px"></div>';
function rows(){
var tb = document.querySelector('#amb');
if(!tb) return;
if(!list.length){ tb.innerHTML = '<tr><td colspan="' + (1 + days.length * F.length) + '" class="muted" style="padding:14px">مفيش خدام مسجلين</td></tr>'; return; }
tb.innerHTML = amSorted(list).map(function(sv){
var cn = classInfo(sv.class_code).name;
var row = '<tr><td style="' + nmS + '">' + esc(sv.name) + (cn && cn !== 'بدون فصل' ? '<div style="font-size:10px;color:#6b6252;font-weight:700;margin-top:1px">' + esc(cn) + '</div>' : '') + '</td>';
days.forEach(function(dd){
var r = (map[sv.id] || {})[dd] || {};
F.forEach(function(x){ row += cell(sv.id, dd, x[0], !!r[x[0]]); });
});
return row + '</tr>';
}).join('');
var btns = document.querySelectorAll('#amb button[data-f]');
for(var i = 0; i < btns.length; i++){
btns[i].onclick = function(){
var btn = this;
var sid = btn.getAttribute('data-sid'), f = btn.getAttribute('data-f'), dd = btn.getAttribute('data-d');
var cur = !!(((map[sid] || {})[dd] || {})[f]);
svSet({ p_code:servant().code, p_pass:MEM.amPass, p_sid:sid, p_day:dd, p_field:f, p_val:!cur }).then(function(ok){
if(ok === 'conflict'){ conflictReload('sv'); return; }
if(ok !== true){ toast(rejText('ماحصلش الحفظ — جرّب تاني')); return; }
map[sid] = map[sid] || {};
map[sid][dd] = map[sid][dd] || { sid:sid, day:dd };
map[sid][dd][f] = !cur;
rows(); report();
}).catch(function(err){ toast(errMsg(err)); });
};
}
}
function paintMeet(){
var box = document.querySelector('#am-meet');
if(!box) return;
if(!list.length){ box.innerHTML = ''; return; }
var nmM = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
function sq(sid, key, on){
return '<button class="pill" data-msid="' + sid + '" data-mkey="' + key + '" type="button" style="display:inline-flex;align-items:center;justify-content:center;margin:0 2px;box-sizing:border-box;width:30px;height:30px;padding:0;border-radius:8px;font-size:13px;font-weight:900;line-height:1;' +
(on ? 'background:#e8f5ec;border-color:#bfe3ca;color:#1f6b3b;' : 'background:#fff;color:#c9c1b2;') + '">' + (on ? '✔' : '') + '</button>';
}
var body = amSorted(list).map(function(sv){
return '<tr><td style="' + nmM + '">' + esc(sv.name) + '</td>' + MEET_ITEMS.map(function(it){
var cells = '', n = 0;
for(var i = 1; i <= MEET_BOXES; i++){ var on = meetGet(ym, sv.id, it.k + i); if(on) n++; cells += sq(sv.id, it.k + i, on); }
return '<td style="text-align:center;padding:8px 4px;border-top:1px solid var(--line2);white-space:nowrap">' + cells +
'<div style="font-size:10.5px;color:#6b6252;margin-top:3px">' + ar(n) + ' من ' + ar(MEET_BOXES) + ' · ' + ar(Math.round(n * 100 / MEET_BOXES)) + '%</div></td>';
}).join('') + '</tr>';
}).join('');
var mt = meetTotals(list, ym);
box.innerHTML =
'<h2 style="margin:0 0 4px;font-size:15px">اجتماعات الشهر — ' + MONTH_AR[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4) + '</h2>' +
'<div class="muted" style="margin:0 0 9px;font-size:11.5px">بندين منفصلين، وكل بند ليه ' + ar(MEET_BOXES) + ' مربعات في الشهر — دوس على المربع لما الخادم يحضر.</div>' +
'<div class="row" style="gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[0].label) + ': ' + ar(mt.gen.avg) + '%</span>' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[1].label) + ': ' + ar(mt.pri.avg) + '%</span>' +
'<span class="chip">المربعات المتعلّمة: ' + ar(mt.total.got) + ' من ' + ar(mt.total.max) + '</span>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:40%"><col style="width:30%"><col style="width:30%"></colgroup>' +
'<thead><tr><th scope="col" style="' + nmM + 'background:#f8f4e9;z-index:5">اسم الخادم</th>' +
MEET_ITEMS.map(function(it){ return '<th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">' + esc(it.label) + '</th>'; }).join('') +
'</tr></thead><tbody>' + body + '</tbody></table></div>' +
'<div class="' + (MEET_ERR ? 'banner wine' : 'muted') + '" style="margin-top:8px;font-size:11.5px;line-height:1.8">' +
esc(MEET_ERR ? 'مش قادر أجيب مربعات الاجتماعات من السيرفر دلوقتي — اللي تحت ممكن يكون ناقص، وعلامتك ممكن متظهرش. جرّب تحديث الصفحة.'
: (MEET_SERVER === 1 ? 'البنود دي بتتحفظ على السيرفر، وبتظهر لأي حد بيدخل الصفحة من أي جهاز.' : MEET_NOTE)) + '</div>';
var bs = box.querySelectorAll('button[data-mkey]');
for(var i = 0; i < bs.length; i++){
bs[i].onclick = function(){
var sid = this.getAttribute('data-msid'), key = this.getAttribute('data-mkey');
var v = !meetGet(ym, sid, key);
this.disabled = true;
meetSet(ym, sid, key, v, function(){ report(); });
};
}
}
function report(){
var box = document.querySelector('#am-rep');
if(!box) return;
if(!N || !list.length){ box.innerHTML = ''; return; }
var nmR = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
/* المقام = الجمعات اللي فيها تسجيل فعلًا (نفس قاعدة ملخص الخدام) — الجمعات الجاية
   بتفضل أعمدة فاضية ومش بتدخل في المقام */
var recDays = all.filter(function(dd){
for(var i = 0; i < list.length; i++){
var r0 = (map[list[i].id] || {})[dd];
if(r0 && (r0.mass || r0.service || r0.prep)) return true;
}
return false;
});
var Nr2 = recDays.length;
var body = amSorted(list).map(function(sv){
var c = { mass:0, service:0, prep:0 };
recDays.forEach(function(dd){ var r = (map[sv.id] || {})[dd]; if(r){ F.forEach(function(x){ if(r[x[0]]) c[x[0]]++; }); } });
function one(v){
if(!Nr2) return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap"><b style="font-size:13px">—</b><div style="font-size:10.5px;color:#6b6252;margin-top:2px">مفيش جمعات مسجلة</div></td>';
return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap">' +
'<b style="font-size:13px">' + ar(v) + ' من ' + ar(Nr2) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252;margin-top:2px">' + ar(Math.round(v * 100 / Nr2)) + '%</div></td>';
}
return '<tr><td style="' + nmR + '">' + esc(sv.name) + '</td>' + F.map(function(x){ return one(c[x[0]]); }).join('') + '</tr>';
}).join('');
box.innerHTML =
'<h2 style="margin:0 0 9px;font-size:15px">تقرير ' + MONTH_AR[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4) + '</h2>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:' + NW + 'px">' + F.map(function(){ return '<col style="width:' + RCW + 'px">'; }).join('') + '</colgroup>' +
'<thead><tr><th scope="col" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' + F.map(function(x){ return '<th scope="col" style="' + sbS + 'background:#f8f4e9;font-size:10.5px;padding:8px 2px">' + x[1] + '</th>'; }).join('') + '</tr></thead>' +
'<tbody>' + body + '</tbody></table></div>';
var sm = svSummary(dRef, ym);
box.innerHTML += svSummaryHTML(sm, ym);
paintMeet();
var pb = document.querySelector('#am-sum-print');
if(pb) pb.onclick = function(){ svPrint(sm, ym); };
}
rows(); report();
try{ paintBirthdays(servant().code, MEM.amPass, AM_STAGE); }catch(e){}
var ms = document.querySelector('#am-m'), ys = document.querySelector('#am-y');
function setYM(){ var m3 = ms ? ms.value : ym.slice(5, 7), y3 = ys ? ys.value : ym.slice(0, 4); MEM.amMonth = y3 + '-' + m3; MEM.amPage = 0; paintAmanah(p); }
if(ms) ms.onchange = setYM;
if(ys) ys.onchange = setYM;
var srt = document.querySelector('#am-sort');
if(srt) srt.onchange = function(){ amSortSet(srt.value); rows(); paintMeet(); };
document.querySelector('#am-add').onclick = function(){ amAddServant(function(){ paintAmanah(p); }); };
document.querySelector('#am-ex').onclick = function(){
var head = ['الاسم', 'الكود', 'الموبايل'];
all.forEach(function(dd){ F.forEach(function(x){ head.push(friLabel(dd) + ' - ' + x[1]); }); });
for(var mi = 1; mi <= MEET_BOXES; mi++) head.push(MEET_ITEMS[0].label + ' ' + mi);
for(var mj = 1; mj <= MEET_BOXES; mj++) head.push(MEET_ITEMS[1].label + ' ' + mj);
var out = [head];
list.forEach(function(sv){
var r = [sv.name, sv.code || '', sv.phone || ''];
all.forEach(function(dd){
var rr = (map[sv.id] || {})[dd] || {};
F.forEach(function(x){ r.push(rr[x[0]] ? '✔' : ''); });
});
for(var mi = 1; mi <= MEET_BOXES; mi++) r.push(meetGet(ym, sv.id, MEET_ITEMS[0].k + mi) ? '✔' : '');
for(var mj = 1; mj <= MEET_BOXES; mj++) r.push(meetGet(ym, sv.id, MEET_ITEMS[1].k + mj) ? '✔' : '');
out.push(r);
});
download('أمناء-الخدمة-' + ym + '.csv', '\ufeff' + out.map(function(r){ return r.map(csvEsc).join(','); }).join('\r\n'));
toast('اتنزّل');
};
document.querySelector('#am-file').onchange = function(e){
var f = e.target.files && e.target.files[0];
if(!f) return;
if(typeof XLSX === 'undefined'){ ensureXLSX(function(ok){ if(ok){ e.target.dispatchEvent(new Event('change')); } else toast('مفيش نت لتحميل مكتبة الإكسل — جرّب بعد ما النت يرجع'); }); return; }
var rd = new FileReader();
rd.onload = function(ev){
var recs = [];
try{
var wb = XLSX.read(new Uint8Array(ev.target.result), { type:'array' });
wb.SheetNames.forEach(function(sn){
var rs = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header:1, raw:true, defval:'' });
if(!rs.length) return;
var head = rs[0].map(function(h){ return String(h || '').replace(/^\ufeff/, '').trim(); });
var iN = -1, iP = -1, iC = -1;
head.forEach(function(h, i){
if(/اسم|name/i.test(h)) iN = i;
else if(/موبايل|تليفون|هاتف|phone|mobile/i.test(h)) iP = i;
else if(/فصل|class/i.test(h)) iC = i;
});
if(iN < 0) return;
for(var r = 1; r < rs.length; r++){
var nm = String(rs[r][iN] || '').trim();
if(!nm) continue;
var ph = iP >= 0 ? String(rs[r][iP] || '').replace(/[^0-9]/g, '') : '';
var cn = iC >= 0 ? String(rs[r][iC] || '').trim() : '';
var cc = '', cn2 = nrm(cn);
CFG.classes.forEach(function(cl){ if(cn2 && (cn2 === nrm(cl.name) || cn2.indexOf(nrm(cl.name)) >= 0)) cc = cl.code; });
if(!cc && cn2){
if(/حضان/.test(cn2)) cc = 'nurs';
else if(/اولي|اول/.test(cn2)) cc = 'g12';
else if(/تالت|ثالث/.test(cn2)) cc = 'g34';
else if(/خامس|سادس/.test(cn2)) cc = 'g56';
}
recs.push({ name:nm, phone:ph, cls:cc });
}
});
}catch(err){ toast('الملف مش مقروء'); return; }
if(!recs.length){ toast('مفيش أسماء في الملف'); return; }
askConfirm('استيراد خدام', 'هيتم إضافة ' + ar(recs.length) + ' خادم من الملف. اللي موجود بنفس الاسم والرقم هيتساب.', 'استورد', function(){
var i = 0, added = 0, skipped = 0, failed = 0;
(function next(){
if(i >= recs.length){
var msg = 'اتضاف ' + ar(added);
if(skipped) msg += '، واتخطّى ' + ar(skipped);
if(failed) msg += '، وفشل ' + ar(failed) + ' (مشكلة اتصال)';
toast(msg); paintAmanah(p); return; }
var r0 = recs[i++];
rpc('sv_add', { p_code:servant().code, p_pass:MEM.amPass, p_name:r0.name, p_phone:r0.phone, p_class:r0.cls }).then(function(r){
if(r && r.ok) added++; else skipped++;
next();
}).catch(function(){ failed++; next(); });
})();
});
};
rd.readAsArrayBuffer(f);
e.target.value = '';
};
}
/* النقاط = أوتوماتيك (متوسط نسب القداس والتونية والخدمة) + اليدوي اللي الخادم كتبه.
   اليدوي إضافة مش بديل: طفل عنده نسبة كاملة + نقطة يدوية يبقى فوق اللي معندوش نقط يدوية.
   الصفر اليدوي بيتخزن «0.0» عشان يتفرّق عن «مفيش نقاط متسجلة» — والاتنين بيضيفوا صفر. */
function autoPoints(st, hs){
var h = (hs && hs[st && st.id]) || { m:0, t:0, s:0, n:0 };
return Math.round(((h.m || 0) + (h.t || 0) + (h.s || 0)) / 3);
}
function manualPoints(st){
var raw = (st && st.points);
var txt = (raw === null || raw === undefined) ? '' : String(raw).trim();
if(txt === '0.0') return 0;
if(txt !== '' && isFinite(Number(txt))) return Number(txt);
return 0;
}
function effPoints(st, hs){ return autoPoints(st, hs) + manualPoints(st); }
function friWord(n){ n = +n || 0; if(n === 0) return 'مفيش جمع'; if(n === 1) return 'جمعة واحدة'; if(n === 2) return 'جمعتين'; if(n >= 3 && n <= 10) return ar(n) + ' جمعات'; return ar(n) + ' جمعة'; }
function kidN(n, fmt){ n = +n || 0; return n === 2 ? 'مخدومين' : (fmt ? fmt(n) : ar(n)) + ' مخدوم'; }
function kidWord(n){ n = +n || 0; if(n === 0) return 'مفيش مخدومين'; if(n === 1) return 'مخدوم واحد'; if(n === 2) return 'مخدومين'; if(n >= 3 && n <= 10) return ar(n) + ' مخدومين'; return ar(n) + ' مخدوم'; }
function recordedFridays(days, mm, list){
return (days || []).filter(function(d){
for(var i = 0; i < (list || []).length; i++){
var w = (mm[list[i].id] || {})[d];
if(w && (w.m || w.t || w.s)) return true;
}
return false;
});
}
function honorStats(){
var ym = MEM.weekMonth || todayISO().slice(0,7);
var days = monthFridays(ym), mm = weeklyMap(), out = {};
var __cstH = classStart(MEM.cls);
if(__cstH) days = days.filter(function(x){ return x >= __cstH; });
var list = MEM.data.students || [];
/* النسبة بتتحسب على الجمعات اللي اتسجلت فعلًا — زي التقرير المطبوع بالظبط.
   الجمعات اللي لسه مجتش أو مفيهاش تسجيل خالص مش بتتحسب صفر. */
var rec = recordedFridays(days, mm, list);
list.forEach(function(st){
/* مقام كل مخدوم بيبدأ من تاريخ تسجيله: الطفل اللي اتضاف بعد آخر جمعة مسجلة
   ما ينفعش تتحسب عليه جمعات كان لسه مش موجود فيها (كان بيطلع 0٪). */
var since = String(st.created_at || '').slice(0, 10);
var recS = since ? rec.filter(function(d){ return d >= since; }) : rec;
var n = recS.length;
var c = { m:0, t:0, s:0 };
recS.forEach(function(d){ var w = (mm[st.id] || {})[d]; if(w){ if(w.m) c.m++; if(w.t) c.t++; if(w.s) c.s++; } });
/* n = 0 معناها مفيش جمعات تتحسب عليه → null (تتعرض «—») مش صفر */
out[st.id] = { m: n ? Math.round(c.m*100/n) : null, t: n ? Math.round(c.t*100/n) : null, s: n ? Math.round(c.s*100/n) : null, n: n };
});
return out;
}
/* ---------- لوحة الشرف ---------- */
function pctTxt(v){ return (v === null || v === undefined) ? '—' : (ar(v) + '%'); }
function paintHonor(p){
if(!MEM.data) return;
var list = (MEM.data.students||[]).slice();
var hs = honorStats();
list.sort(function(a,b){
return (effPoints(b,hs) - effPoints(a,hs)) ||
((hs[b.id]?hs[b.id].m:0) - (hs[a.id]?hs[a.id].m:0)) ||
((hs[b.id]?hs[b.id].t:0) - (hs[a.id]?hs[a.id].t:0));
});
if(!list.length){ p.innerHTML = '<div class="card empty"><div class="i">🧒</div>مفيش مخدومين</div>'; return; }
p.innerHTML = '<div class="banner blue"><span>🏆</span><div>الترتيب بالنقاط، وبعدها نسبة القداس وتونية / إيشارب والخدمة. النسب بتتحسب أوتوماتيك من «المتابعة الأسبوعية».</div></div>' +
'<div class="podium">' + list.map(function(st, i){
return '<div class="rankrow">' +
'<div class="n' + (i===0?' g1':'') + '">' + ar(i+1) + '</div>' +
'<div class="nm">' + esc(st.name) +
'<div class="sub">قداس ' + pctTxt(hs[st.id] ? hs[st.id].m : null) + ' · تونية / إيشارب ' + pctTxt(hs[st.id] ? hs[st.id].t : null) + ' · خدمة ' + pctTxt(hs[st.id] ? hs[st.id].s : null) + ' · ' + ((hs[st.id]&&hs[st.id].n) ? ('من ' + friWord(hs[st.id].n)) : 'لسه مفيش جمعات من تسجيله') + '</div></div>' +
'<div class="sc">' + ar(effPoints(st,hs)) + ' نقطة</div>' +
'<button class="btn small ghost" data-p="' + st.id + '">تعديل النقاط</button></div>';
}).join('') + '</div>';
$$('#pane button[data-p]').forEach(function(b){
b.onclick = function(){
var st = list.filter(function(x){ return x.id === b.getAttribute('data-p'); })[0];
withEdit(function(){ pointsForm(st); });
};
});
}
function pointsForm(st){
modal('<h2>نقاط ' + esc(st.name) + '</h2>' +
'<div class="kv" style="margin-top:10px">' +
'<div><span>النقاط</span><input id="p-points" type="number" step="0.5" value="' + esc(st.points === '0.0' ? 0 : (st.points || 0)) + '"></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">النسب (قداس / تونية / خدمة) بتتحسب لوحدها من المتابعة الأسبوعية. لو كتبت 0، النقاط هتتصفّر فعلًا.</div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="p-save">حفظ</button>' +
'<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
$('#p-save').onclick = function(){
var pv = parseFloat($('#p-points').value);
if(!isFinite(pv) || pv < 0 || pv > 100){ toast('النقاط لازم رقم من 0 لـ 100'); return; }
var btn = $('#p-save'); btn.disabled = true; btn.textContent = 'بيحفظ…';
/* student_save بتدمج: الحقل الغايب بيفضل زي ما هو، والحقل المبعوت فاضي بيتمسح.
   فبنبعت id + points بس، والاسم كمان لو موجود فعلًا (حقل فاضي مش بنبعته خالص). */
var obj = { id: st.id, points: (pv === 0 ? '0.0' : String(pv)) };
if(st.name && String(st.name).trim()) obj.name = String(st.name).trim();
qSave('student_save', secArg({ p_code:servant().code, p_class:MEM.cls, p_edit:'', p_token:MEM.edit, p_device:devId(), p_student:obj, p_section:(isSplitCls() ? MEM.section : 'all') })).then(function(r){
btn.disabled = false; btn.textContent = 'حفظ';
if(r === 'conflict'){ closeModal(); conflictReload(); return; }
if(r === 'retry') toast('اتحفظ على جهازك — هيترفع لما النت يرجع');
else if(r === 'reject') toast(rejText('ماحصلش الحفظ — جرّب تاني', r));
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ');
closeModal(); MEM.data = null; loadClass();
});
};
}
/* ---------- استيراد وتصدير ---------- */
function csvEsc(v){ var s=String(v==null?'':v); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; }
function download(name, text, mime){
/* جوه الأبلكيشن: نروح للبريدج مباشرة بدل الشيم — Blob/`download` مش مضمونين هناك */
if(window.AndroidHost){ try{ var m = mime || (text && text.type) || '';
if(text && typeof text.arrayBuffer === 'function'){ text.arrayBuffer().then(function(ab){ var b=new Uint8Array(ab), s='', CH=0x8000, i;
for(i=0;i<b.length;i+=CH){ s+=String.fromCharCode.apply(null,b.subarray(i,i+CH)); }
try{ AndroidHost.saveBase64(name,m,btoa(s)); }catch(e){ toast('مش قادر أحفظ الملف على الجهاز — جرّب تاني'); } }); }
else { try{ AndroidHost.saveText(name,m,String(text==null?'':text)); }catch(e){ toast('مش قادر أحفظ الملف على الجهاز — جرّب تاني'); } }
return; }catch(e){ toast('مش قادر أحفظ الملف على الجهاز — جرّب تاني'); } }
var blob = new Blob([text], { type: mime || 'text/csv;charset=utf-8;' });
var url = URL.createObjectURL(blob);
var a = document.createElement('a');
a.href = url; a.download = name; a.style.display='none';
document.body.appendChild(a); a.click();
setTimeout(function(){ URL.revokeObjectURL(url); if(a.parentNode) a.parentNode.removeChild(a); }, 2000);
}
function exportStudents(){
var cols = [['name','الاسم'],['section','القسم'],['birth','تاريخ الميلاد'],['school_year','السنة الدراسية'],['address','العنوان'],
['phone','موبايل الولد'],['phone_father','موبايل الأب'],['phone_mother','موبايل الأم'],
['job_father','وظيفة الأب'],['job_mother','وظيفة الأم'],['siblings','الأخوات'],['siblings_births','تواريخ ميلاد الأخوات'],
['confessor','أب اعتراف الولد'],['confessor_father','أب اعتراف الأب'],['confessor_mother','أب اعتراف الأم'],
['notes','ملاحظات'],['points','النقاط']];
var rows = [cols.map(function(c){ return c[1]; })];
var hs = honorStats();
(MEM.data.students||[]).forEach(function(st){
rows.push(cols.map(function(c){
if(c[0]==='birth') return fmtDate(st.birth);
if(c[0]==='section') return st.section ? (secInfo(st.section).name || '') : '';
/* '0.0' علامة داخلية معناها «الخادم كتب صفر بنفسه» — في الملف بتظهر ٠ عادي */
if(c[0]==='points') return String(st.points) === '0.0' ? 0 : (st.points==null ? '' : st.points);
return st[c[0]]==null?'':st[c[0]];
}));
});
download('مخدومين-' + classInfo(MEM.cls).name + '-' + (MEM.weekMonth || todayISO().slice(0,7)) + '.csv', '\ufeff' + rows.map(function(r){ return r.map(csvEsc).join(','); }).join('\r\n'));
}
function normDate(v){
if(v == null || v === '') return '';
function ok(y, m, d){
if(!(y >= 1900 && y <= 2200)) return '';
if(!(m >= 1 && m <= 12)) return '';
if(!(d >= 1 && d <= 31)) return '';
var dt = new Date(y, m-1, d);
if(dt.getFullYear() !== y || dt.getMonth() !== m-1 || dt.getDate() !== d) return '';
return y + '-' + p2(m) + '-' + p2(d);
}
function yy(n){ if(n >= 100) return n; return n < 70 ? 2000 + n : 1900 + n; }
if(Object.prototype.toString.call(v) === '[object Date]'){
if(isNaN(v.getTime())) return '';
return ok(v.getFullYear(), v.getMonth()+1, v.getDate());
}
if(typeof v === 'number'){
var d0 = new Date(Math.round((v - 25569) * 86400 * 1000));
if(isNaN(d0)) return '';
return ok(d0.getUTCFullYear(), d0.getUTCMonth()+1, d0.getUTCDate());
}
var s = String(v).trim();
if(/[\u0660-\u0669\u06F0-\u06F9]/.test(s)){
s = s.replace(/[\u0660-\u0669]/g, function(ch){ return String(ch.charCodeAt(0) - 0x0660); })
.replace(/[\u06F0-\u06F9]/g, function(ch){ return String(ch.charCodeAt(0) - 0x06F0); });
}
var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
if(m) return ok(+m[1], +m[2], +m[3]);
/* سنة الأول بفاصل / أو . (نفس اللي إكسل بيصدّره كنص) */
m = s.match(/^(\d{4})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})$/);
if(m) return ok(+m[1], +m[2], +m[3]);
m = s.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/);
if(m) return ok(+m[3], +m[2], +m[1]);
m = s.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2})$/);
if(m) return ok(yy(+m[3]), +m[2], +m[1]);
var MON = {jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
m = s.match(/^(\d{1,2})[\s\-\/.,]+([A-Za-z]{3,9})[\s\-\/.,]+(\d{2,4})$/);
if(m && MON[m[2].toLowerCase()]) return ok(yy(+m[3]), MON[m[2].toLowerCase()], +m[1]);
m = s.match(/^([A-Za-z]{3,9})[\s\-\/.,]+(\d{1,2})[\s\-\/.,]+(\d{2,4})$/);
if(m && MON[m[1].toLowerCase()]) return ok(yy(+m[3]), MON[m[1].toLowerCase()], +m[2]);
return '';
}
var NAME_MAX = 60; /* أطول اسم مسموح في الاستيراد */
var IMP_SEC = ''; /* القسم اللي المستخدم اختاره في شاشة الاستيراد — مفيش قسم افتراضي */
function secFromText(v){
var s = nrm(v);
if(!s) return '';
/* الملفات الحقيقية بيكتبوا «قسم الأولاد» أو «الأولاد» أو «ذكور» — بنشيل «قسم/فصل» و«ال» قبل المطابقة */
s = s.replace(/^(قسم|فصل)\s+/, '').replace(/^(قسم|فصل)/, '').replace(/^ال/, '').trim();
if(!s) return '';
/* القسمين مع بعض في نفس الخانة («أولاد وبنات» / «الأولاد والبنات» / «اولاد/بنات»)
   مش قسم — لازم ترجع فاضي عشان التحذير يظهر والقسم اللي الخادم اختاره هو اللي يتطبق.
   (قبل كده كانت بتتقرا «أولاد» وتتغلّب على اختيار الخادم في صمت.) */
var _b = (s === 'boys' || s === 'boy' || s === 'm' || s === 'male' || s.indexOf('ذكر') >= 0 || s.indexOf('اولاد') >= 0 || s.indexOf('ولد') >= 0 || s.indexOf('بنين') >= 0);
var _g = (s === 'girls' || s === 'girl' || s === 'f' || s === 'female' || s.indexOf('اناث') >= 0 || s.indexOf('انثي') >= 0 || s.indexOf('بنات') >= 0 || s.indexOf('بنت') >= 0);
if(_b && _g) return '';
if(s === 'boys' || s === 'boy' || s === 'm' || s === 'male' || s === 'ذكر' || s === 'ذكور' || s.indexOf('اولاد') === 0 || s.indexOf('ولد') === 0 || s.indexOf('بنين') === 0) return 'boys';
if(s === 'girls' || s === 'girl' || s === 'f' || s === 'female' || s === 'انثي' || s === 'اناث' || s === 'انثى' || s.indexOf('بنات') === 0 || s.indexOf('بنت') === 0) return 'girls';
return '';
}
var IMPORT_HEAD = {
'الاسم رباعي':'name','الاسم':'name','القسم':'section','قسم':'section','تاريخ الميلاد':'birth','السنة الدراسية':'school_year','العنوان':'address',
'موبايل الولد':'phone','موبايل الأب':'phone_father','موبايل الأم':'phone_mother',
'الموبايل':'phone','موبايل':'phone','رقم الموبايل':'phone','موبايل الطالب':'phone','تليفون الولد':'phone',
'تليفون':'phone','التليفون':'phone','رقم التليفون':'phone','هاتف':'phone','الهاتف':'phone','رقم الهاتف':'phone',
'وظيفة الأب':'job_father','وظيفة الأم':'job_mother','الأخوات':'siblings',
'تواريخ ميلاد الأخوات':'siblings_births','ميلاد الأخوات':'siblings_births',
'أب اعتراف الولد':'confessor','أب اعتراف الأب':'confessor_father','أب اعتراف الأم':'confessor_mother','ملاحظات':'notes',
'المركز':'rank','النقاط':'points','القداس %':'mass_pct','تونية / إيشارب %':'tonia_pct','التونية %':'tonia_pct','الخدمة %':'service_pct'
};
var IMPORT_HEAD_N = null;
/* فهرس مطبّع لأعمدة الاستيراد: بيقبل مسافات زيادة، وحروف عربي مكتوبة بأشكال مختلفة */
function impHeadN(h){
if(!IMPORT_HEAD_N){ IMPORT_HEAD_N = {}; Object.keys(IMPORT_HEAD).forEach(function(k){ var nk = nrm(k); if(!Object.prototype.hasOwnProperty.call(IMPORT_HEAD_N, nk)) IMPORT_HEAD_N[nk] = IMPORT_HEAD[k]; }); }
var k = nrm(h);
return Object.prototype.hasOwnProperty.call(IMPORT_HEAD_N, k) ? IMPORT_HEAD_N[k] : '';
}
function ensureXLSX(cb){
  if(window.XLSX){ cb(true); return; }
  if(window.__xlsxLoading){ window.__xlsxQ.push(cb); return; }
  window.__xlsxQ = [cb]; window.__xlsxLoading = true;
  function done(ok){ window.__xlsxLoading = false; var q = window.__xlsxQ || []; window.__xlsxQ = []; q.forEach(function(f){ try{ f(!!ok); }catch(e){} }); }
  function add(src, integ, next){
    var sc = document.createElement('script'); sc.src = src;
    if(integ){ sc.integrity = integ; sc.crossOrigin = 'anonymous'; }
    sc.onload = function(){ done(!!window.XLSX); };
    sc.onerror = function(){ next ? next() : done(false); };
    document.head.appendChild(sc);
  }
  add('xlsx.full.min.js', 0, 0);
}
function xlsxCols(){
return [['name','الاسم'],['section','القسم'],['birth','تاريخ الميلاد'],['school_year','السنة الدراسية'],['address','العنوان'],
['phone','موبايل الولد'],['phone_father','موبايل الأب'],['phone_mother','موبايل الأم'],
['job_father','وظيفة الأب'],['job_mother','وظيفة الأم'],['siblings','الأخوات'],['siblings_births','تواريخ ميلاد الأخوات'],
['confessor','أب اعتراف الولد'],['confessor_father','أب اعتراف الأب'],['confessor_mother','أب اعتراف الأم'],
['notes','ملاحظات'],['points','النقاط']];
}
function exportStudentsXLSX(){
toast('بيتجهّز…');
ensureXLSX(function(ok){
if(!ok){ toast('مكتبة الإكسل مش جاهزة — استخدم «تصدير المخدومين (<bdi dir="ltr">CSV</bdi>)» أو افتح الصفحة مرة والنت شغال'); return; }
var cols = xlsxCols(), aoa = [cols.map(function(c){ return c[1]; })];
var hs = honorStats();
(MEM.data.students||[]).forEach(function(st){
aoa.push(cols.map(function(c){
if(c[0]==='birth') return fmtDate(st.birth);
if(c[0]==='section') return st.section ? (secInfo(st.section).name || '') : '';
/* '0.0' علامة داخلية معناها «الخادم كتب صفر بنفسه» — في الملف بتظهر ٠ عادي */
if(c[0]==='points') return String(st.points) === '0.0' ? 0 : (st.points==null ? '' : st.points);
return st[c[0]]==null?'':st[c[0]];
}));
});
var ws = XLSX.utils.aoa_to_sheet(aoa), wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'المخدومين');
var out = XLSX.write(wb, { bookType:'xlsx', type:'array' });
download('مخدومين-' + classInfo(MEM.cls).name + '-' + (MEM.weekMonth || todayISO().slice(0,7)) + '.xlsx', new Blob([out], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
toast('اتنزّل');
});
}
function downloadTemplate(){
toast('بيتجهّز…');
ensureXLSX(function(ok){
if(!ok){ toast('مكتبة الإكسل مش جاهزة — استخدم «تصدير المخدومين (<bdi dir="ltr">CSV</bdi>)» أو افتح الصفحة مرة والنت شغال'); return; }
var head = ['الاسم رباعي','تاريخ الميلاد','السنة الدراسية','العنوان','موبايل الولد','موبايل الأب','موبايل الأم','وظيفة الأب','وظيفة الأم','الأخوات','تواريخ ميلاد الأخوات','أب اعتراف الولد','أب اعتراف الأب','أب اعتراف الأم','ملاحظات','النقاط'];
var ex = ['مثال: مينا سمير فؤاد','2016-05-12','أولى ابتدائي','العنوان','01000000000','01000000000','01000000000','موظف','ربة منزل','أخ وأخت','2019-01-01','أب اعتراف الولد','أب اعتراف الأب','أب اعتراف الأم','ملاحظات','20'];
var ws = XLSX.utils.aoa_to_sheet([head, ex]), wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'المخدومين');
var out = XLSX.write(wb, { bookType:'xlsx', type:'array' });
download('قالب-استيراد-مخدومين.xlsx', new Blob([out], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
toast('القالب اتنزّل');
});
}
function paintIO(p){
var impSplit = !!classInfo(MEM.cls).split;
IMP_SEC = '';
p.innerHTML =
'<div class="grid g2">' +
'<div class="card"><h2>استيراد من إكسل</h2>' +
'<div class="banner blue"><span>📥</span><div>أول خطوة: <b>اختار القسم</b>. الصفوف اللي في الملف عمود «القسم» بتاعها فيه قسم واضح بتروح قسمها زي ما هو مكتوب، والصفوف اللي من غير قسم بتروح القسم اللي هتختاره هنا. مفيش قسم افتراضي ومفيش تخمين.</div></div>' +
(impSplit ?
'<div class="field" id="imp-sec-f" style="margin-bottom:10px"><label for="imp-sec">القسم <span style="color:#a13a3a">*</span></label>' +
'<select id="imp-sec"><option value="">— اختار القسم —</option>' +
SECTIONS.map(function(s){ return '<option value="' + s.code + '">' + s.icon + ' ' + s.name + '</option>'; }).join('') +
'</select>' +
'<div class="muted" id="imp-gate">مش هينفع ترفع الملف غير لما تختار القسم.</div></div>' :
'<div class="banner green"><span>✓</span><div>الفصل ده مش مقسّم أقسام، فالاستيراد بيدخل على الفصل كله.</div></div>') +
'<p class="lead">ارفع ملف .xlsx أو .csv. البيانات بتتعرض قبل الحفظ، ومش بيتحفظ حاجة غير لما توافق.</p>' +
'<label class="filebox' + (impSplit ? ' off' : '') + '" id="imp-box" for="imp-file"><span class="fb-ic">📄</span>' +
'<span id="imp-name">اختار ملف من جهازك <span dir="ltr">(.xlsx / .csv)</span></span></label>' +
'<input type="file" id="imp-file" aria-label="ملف المخدومين" accept=".xlsx,.xls,.csv" class="filehide"' + (impSplit ? ' disabled' : '') + '>' +
'<div id="imp-prev" style="margin-top:12px"></div></div>' +
'<div class="card"><h2>تصدير</h2>' +
'<p class="lead">بيتفتح في إكسل على الموبايل أو الكمبيوتر.</p>' +
'<div class="row" style="flex-wrap:wrap"><button class="btn primary" id="ex-students">تصدير المخدومين (CSV)</button>' +
'<button class="btn" id="ex-xlsx">تصدير إكسل (xlsx)</button></div>' +
'<div class="muted" style="margin-top:8px">تصدير CSV شغال من غير إنترنت. تصدير إكسل محتاج نت أول مرة بس.</div>' +
'<div class="row" style="margin-top:8px"><button class="btn small ghost" id="ex-tpl">نزّل قالب استيراد</button></div>' +
'<div class="muted" style="margin-top:10px">التصدير بيشمل كل بيانات المخدومين والنقاط. النسب بتتحسب على شهر «المتابعة الأسبوعية» المختار، والشهر مكتوب في اسم الملف.</div></div>' +
'</div>';
$('#ex-students').onclick = exportStudents;
$('#ex-xlsx').onclick = exportStudentsXLSX;
$('#ex-tpl').onclick = downloadTemplate;
$('#imp-file').onchange = handleImport;
var secSel = $('#imp-sec');
if(secSel){
secSel.onchange = function(){
IMP_SEC = secSel.value || '';
var fin = $('#imp-file'), bx = $('#imp-box'), gate = $('#imp-gate'), pv = $('#imp-prev');
if(fin) fin.disabled = !IMP_SEC;
if(bx){ if(IMP_SEC) bx.classList.remove('off'); else bx.classList.add('off'); }
if(gate) gate.textContent = IMP_SEC ? ('هتستورد في قسم ' + secInfo(IMP_SEC).name + '. أي صف في الملف ليه قسم تاني هيروح قسمه زي ما هو مكتوب.') : 'مش هينفع ترفع الملف غير لما تختار القسم.';
if(pv && !IMP_SEC) pv.innerHTML = '';
};
}
}
function handleImport(e){
var f = e.target.files && e.target.files[0];
if(!f) return;
if(classInfo(MEM.cls).split && !IMP_SEC){
var b0 = $('#imp-prev');
if(b0) b0.innerHTML = '<div class="banner wine"><span>⚠️</span><div>اختار القسم الأول من فوق، وبعد كده ارفع الملف. مش هستورد من غير ما أعرف الصفوف دي بتاعة قسم إيه.</div></div>';
try{ e.target.value = ''; }catch(err0){}
var nm0 = document.getElementById('imp-name');
if(nm0) nm0.innerHTML = 'اختار ملف من جهازك <span dir="ltr">(.xlsx / .csv)</span>';
return;
}
if(typeof XLSX === 'undefined'){
var pb0 = $('#imp-prev'); if(pb0) pb0.innerHTML = '<div class="muted">بيحمّل مكتبة الإكسل…</div>';
ensureXLSX(function(ok){ if(ok){ handleImport(e); } else { var q0 = $('#imp-prev'); if(q0) q0.innerHTML = '<div class="banner wine">مفيش نت لتحميل مكتبة الإكسل. حوّل الملف لـ <bdi dir="ltr">CSV</bdi> وارفعه، أو جرّب تاني بعد ما النت يرجع.</div>'; } });
return;
}
var nm = document.getElementById('imp-name');
if(nm) nm.textContent = f.name;
var fb = document.querySelector('.filebox'); if(fb) fb.classList.add('has');
var box = $('#imp-prev');
box.innerHTML = '<div class="muted">بيقرا الملف…</div>';
var rd = new FileReader();
var isCsv = /\.csv$/i.test(f.name || '') || /csv/i.test(f.type || '');
rd.onerror = function(){ box.innerHTML = '<div class="banner wine">مش قادر أقرا الملف من الجهاز. جرّب تختاره تاني.</div>'; };
rd.onload = function(ev){
try{
if(isCsv && /\ufffd/.test(String(ev.target.result))){ box.innerHTML = '<div class="banner wine">ترميز الملف مش UTF-8. احفظه من إكسل بصيغة CSV UTF-8 أو xlsx وجرّب تاني.</div>'; return; }
var wb = isCsv ? XLSX.read(String(ev.target.result).replace(/^\ufeff/,''), { type:'string', cellDates:true }) : XLSX.read(new Uint8Array(ev.target.result), { type:'array', cellDates:true });
var students = [], points = {}, warns = [], anyNameCol = false, firstHead = [];
wb.SheetNames.forEach(function(sn){
var rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header:1, raw:true, cellDates:true, defval:'' });
if(!rows.length) return;
var head = rows[0].map(function(h){ return String(h||'').replace(/^\ufeff/,'').replace(/[\u200e\u200f]/g,'').trim(); });
var map = {};
var unknownCols = [];
head.forEach(function(h, i){
var k = IMPORT_HEAD[h] || impHeadN(h);
if(k){ map[k] = i; } else if(h){ unknownCols.push(h); }
});
if(!firstHead.length) firstHead = head.filter(function(x){ return !!x; });
if(map.name === undefined) return;
anyNameCol = true;
if(unknownCols.length){ warns.push('عمود مش معروف في الشيت «' + sn + '» واتجاهل: ' + unknownCols.join('، ') + ' — لو فيه بيانات مهمة غيّر اسم العمود في الملف.'); }
for(var r=1; r<rows.length; r++){
var row = rows[r];
var obj = {};
Object.keys(map).forEach(function(k){ obj[k] = row[map[k]]; });
var name = String(obj.name||'').trim();
if(!name) continue;
if(obj.rank !== undefined || obj.points !== undefined){
var key = name.replace(/\s+/g,' ');
points[key] = { rank: obj.rank, points: obj.points, mass_pct: obj.mass_pct, tonia_pct: obj.tonia_pct, service_pct: obj.service_pct };
}
if(String(name).length > NAME_MAX){ warns.push('اسم أطول من ' + ar(NAME_MAX) + ' حرف واتشال: ' + String(name).slice(0, 30) + '…'); continue; }
var rec = { name:name };
var secRaw = secFromText(obj.section);
if(obj.section != null && String(obj.section).trim() !== '' && !secRaw){ warns.push('قسم مش معروف: ' + name + ' — «' + String(obj.section).slice(0, 20) + '»'); }
if(secRaw) rec.section = secRaw;
['school_year','address','phone','phone_father','phone_mother','job_father','job_mother',
'siblings','siblings_births','confessor','confessor_father','confessor_mother','notes'].forEach(function(k){
var v = obj[k]; if(v != null && String(v).trim() !== '-' && String(v).trim() !== '') rec[k] = String(v).trim();
});
['phone','phone_father','phone_mother'].forEach(function(k){
var pv = rec[k]; if(pv && /^1\d{9}$/.test(pv)) rec[k] = '0' + pv;
});
['phone','phone_father','phone_mother'].forEach(function(k){
var pv = rec[k];
if(pv && !/^0?1\d{9}$/.test(String(pv).replace(/[\s\-]/g,''))){ warns.push('رقم مش صحيح في ' + (k === 'phone' ? 'موبايل الولد' : k === 'phone_father' ? 'موبايل الأب' : 'موبايل الأم') + ': ' + name + ' — «' + String(pv).slice(0, 20) + '» (اتحفظ زي ما هو، راجعه)'); }
});
var bRaw = obj.birth;
if(typeof bRaw === 'string' && /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}$/.test(bRaw.trim())){
var pp = bRaw.trim().split(/[\/\-.]/);
if(+pp[0] <= 12 && +pp[1] <= 12) warns.push('تاريخ ممكن يتقلب (يوم/شهر): ' + name + ' — ' + bRaw.trim());
}
var b = normDate(obj.birth);
if(b){
var yr = +b.slice(0,4);
var nowY = new Date().getFullYear();
if(yr < 1990 || yr > nowY - 2){ warns.push('تاريخ ميلاد مش منطقي: ' + name + ' — ' + b + ' (هيتساب فاضي)'); }
else rec.birth = b;
} else if(String(obj.birth||'').trim() && String(obj.birth).trim() !== '-'){
warns.push('تاريخ ميلاد مش مقروء: ' + name + ' — ' + String(obj.birth).slice(0,20));
}
students.push(rec);
}
});
var nameCount = {}, dupWarned = {};
students.forEach(function(st){ var k0 = st.name.replace(/\s+/g,' '); nameCount[k0] = (nameCount[k0] || 0) + 1; });
students.forEach(function(st){
var k = st.name.replace(/\s+/g,' ');
/* الاسم المتكرر في نفس الملف: مستحيل نعرف النقاط بتاعة مين — ما نطبّقهاش ونقول */
if(points[k] && nameCount[k] > 1){
if(!dupWarned[k]){ dupWarned[k] = 1; warns.push('الاسم «' + k + '» متكرر ' + ar(nameCount[k]) + ' مرات في الملف — النقاط/المركز ما اتحفظوش له تلقائيًا، ظبطهم من «تعديل النقاط».'); }
return;
}
if(points[k]){
var p = points[k];
if(p.rank !== '' && p.rank != null) st.rank = String(p.rank);
if(p.points !== '' && p.points != null) st.points = String(p.points);
if(p.mass_pct !== '' && p.mass_pct != null) st.mass_pct = String(p.mass_pct);
if(p.tonia_pct !== '' && p.tonia_pct != null) st.tonia_pct = String(p.tonia_pct);
if(p.service_pct !== '' && p.service_pct != null) st.service_pct = String(p.service_pct);
}
});
if(!students.length){
var why;
if(typeof XLSX === 'undefined') why = 'مكتبة قراءة الإكسل مش محمّلة — اتأكد من النت وجرّب تاني.';
else if(!anyNameCol && firstHead.length) why = 'الملف اتقري، بس مفيش فيه عمود اسمه «الاسم». الأعمدة اللي لقيتها: ' + esc(firstHead.slice(0,8).join(' · ')) + '. غيّر اسم عمود الأسماء لـ«الاسم» وجرّب تاني.';
else why = 'الملف مش مقروء أو مفيهوش صفوف فيها أسماء. احفظه من إكسل بصيغة xlsx أو CSV UTF-8.';
box.innerHTML = '<div class="banner wine">' + why + '</div>'; return; }
window.__imp = students;
var secCount = {}, noSec = 0, otherSec = 0;
students.forEach(function(st){
var k = st.section || IMP_SEC || '';
if(st.section && classInfo(MEM.cls).split && IMP_SEC && st.section !== IMP_SEC) otherSec++;
if(k) secCount[k] = (secCount[k] || 0) + 1; else noSec++;
});
var secLine = Object.keys(secCount).map(function(k){ return (secInfo(k).name || k) + ': ' + ar(secCount[k]); }).join(' — ');
box.innerHTML =
'<div class="banner green"><span>✓</span><div>اتقري <b>' + ar(students.length) + '</b> مخدوم.' + (secLine ? ' التوزيع: <b>' + esc(secLine) + '</b>.' : '') + ' راجعهم قبل الحفظ.</div></div>' +
(otherSec ? '<div class="banner blue"><span>📥</span><div>فيه <b>' + ar(otherSec) + '</b> صف قسمهم في الملف مختلف عن القسم اللي اخترته (' + esc(secInfo(IMP_SEC).name) + ') — دول هيتحفظوا في القسم اللي مكتوب في الملف، مش في قسمك. شوف عمود «القسم» تحت.</div></div>' : '') +
(noSec ? '<div class="banner wine"><span>⚠️</span><div>فيه <b>' + ar(noSec) + '</b> صف من غير قسم خالص، ومش هيتحفظوا. ضيف عمود «القسم» في الملف أو راجع الصفوف دي.</div></div>' : '') +
(warns.length ? '<div class="banner wine"><span>⚠️</span><div>' + warns.map(esc).join('<br>') + '</div></div>' : '') +
'<div style="max-height:260px;overflow:auto"><table class="t"><thead><tr><th scope="col">الاسم</th><th scope="col">القسم</th><th scope="col">الموبايل</th><th scope="col">الميلاد</th><th scope="col">السنة</th><th scope="col">نقاط</th></tr></thead><tbody>' +
students.map(function(st){
var effSec = isSplitCls() ? (st.section || IMP_SEC || '') : 'all';
var secTxt = effSec ? (secInfo(effSec).name || effSec) : 'مش محدد';
var secSrc = st.section ? ' <span class="chip green">من الملف</span>' : (IMP_SEC ? ' <span class="chip">اللي اخترته</span>' : '');
return '<tr><td>' + esc(st.name) + '</td><td>' + esc(secTxt) + secSrc + '</td><td dir="ltr" style="text-align:right">' + esc(st.phone||'—') + '</td><td dir="ltr" style="text-align:right">' + esc(st.birth||'—') + '</td>' +
'<td>' + esc(st.school_year||'—') + '</td><td>' + esc(st.points||'—') + '</td></tr>';
}).join('') + '</tbody></table></div>' +
'<div class="muted" style="margin-top:8px;font-size:11.5px;line-height:1.8">الجدول ده بيعرض الأساسي بس. باقي أعمدة الملف (العنوان، موبايل الأب والأم، الوظايف، الأخوات، أب الاعتراف) بتتبعت مع الصفوف — راجعها من بطاقة المخدوم بعد الحفظ.</div>' +
'<button class="btn primary" id="imp-go" style="margin-top:12px;width:100%">حفظ في الفصل</button>';
$('#imp-go').onclick = function(){ withEdit(function(){
var rowsIn = window.__imp || [];
var impSplit2 = !!classInfo(MEM.cls).split;
if(impSplit2 && !IMP_SEC){ toast('اختار القسم الأول — مفيش استيراد من غير قسم'); return; }
var groups = {}, bad = 0;
rowsIn.forEach(function(st){
if(!impSplit2){ st.section = 'all'; }
var s = impSplit2 ? (st.section || IMP_SEC || '') : 'all';
if(impSplit2 && !s){ bad++; return; }
(groups[s] = groups[s] || []).push(st);
});
if(bad){ toast('مش هينفع أحفظ — فيه ' + ar(bad) + ' صف من غير قسم. اختار القسم من فوق أو ضيف عمود «القسم» في الملف'); return; }
var keys = Object.keys(groups);
if(!keys.length){ toast('مفيش صفوف تتحفظ'); return; }
var btn = $('#imp-go'); btn.disabled = true; btn.textContent = 'بيحفظ…';
var added = 0, updated = 0, doneN = 0, failed = '', dupN = 0;
/* الملفات الكبيرة بتتبعت على دفعات — دفعة واحدة ضخمة بتترفض أو بتقع على الشبكة الضعيفة */
var CHUNK = 200, jobs = [];
keys.forEach(function(sec){
var arr = groups[sec];
for(var i = 0; i < arr.length; i += CHUNK) jobs.push({ sec: sec, rows: arr.slice(i, i + CHUNK) });
});
(function next(){
if(doneN >= jobs.length){
btn.disabled = false; btn.textContent = 'حفظ في الفصل';
/* فشل في نص الاستيراد: لازم نقول اللي اتحفظ فعلًا قبل الفشل،
   وإلا الخادم يفتكر إن مفيش حاجة اتحفظت ويعيد الاستيراد كله ويتعمل تكرار. */
if(failed){
if(added + updated + dupN > 0){
toast('الاستيراد وقف في النص: ' + failed + ' — اللي اتحفظ قبل الوقفة: جديد ' + ar(added) + ' · متحدّث ' + ar(updated) + (dupN ? (' · ' + ar(dupN) + ' اسم مكرر') : '') + '. متعيدش الملف كله — راجع القايمة وكمّل الباقي.');
} else {
toast('الاستيراد ما اتحفظش: ' + failed + ' — مفيش ولا صف اتضاف، تقدر تجرب تاني.');
}
MEM.data = null; loadClass();
return;
}
/* السيرفر ممكن يرد «تم» من غير أي عدّاد: لازم ما نقولش «تم» وإحنا بعتنا صفوف وملقيناش ولا صف اتضاف */
var sentN = 0; keys.forEach(function(k2){ sentN += groups[k2].length; });
if(sentN > 0 && (added + updated + dupN) === 0){
toast('السيرفر قال تم، بس مفيش ولا صف اتضاف (' + ar(sentN) + ' صف اتبعتوا) — راجع قايمة المخدومين قبل ما تعيد الاستيراد');
MEM.data = null; loadClass();
return;
}
toast('تم: جديد ' + ar(added) + ' — متحدّث ' + ar(updated) + (dupN ? (' — ' + ar(dupN) + ' اسم مكرر اتراجع يدوي') : ''));
MEM.data = null; loadClass();
return;
}
var job = jobs[doneN++];
btn.textContent = 'بيحفظ ' + ar(doneN) + '/' + ar(jobs.length) + '…';
rpc('import_students', secArg({ p_code:servant().code, p_class:MEM.cls, p_edit:'', p_token:MEM.edit, p_device:devId(), p_rows:job.rows, p_section:(impSplit2 ? job.sec : 'all') }))
.then(function(res){
if(!res || !res.ok){ failed = srvErr(res, 'ماحصلش الحفظ'); next(); return; }
cvClear(); added += Number(res.added) || 0; updated += Number(res.updated) || 0; dupN += Number(res.dup) || 0; next();
}).catch(function(err){ failed = errMsg(err); next(); });
})();
}); };
}catch(err){
box.innerHTML = '<div class="banner wine">' + (typeof XLSX === 'undefined' ? 'مكتبة قراءة الإكسل مش محمّلة — اتأكد من النت وجرّب تاني، أو حوّل الملف لـ CSV.' : 'الملف مش مقروء. احفظه من إكسل بصيغة xlsx أو CSV UTF-8 وجرّب تاني.') + '</div>';
}
};
if(isCsv){ rd.readAsText(f, 'utf-8'); } else { rd.readAsArrayBuffer(f); }
}
/* ================= الخصوصية ================= */
function renderPrivacy(){
var app = $('#app');
app.innerHTML =
'<div class="fr-crumb"><a href="#/">الرئيسية</a> › الخصوصية</div>' +
'<h1>سياسة الخصوصية</h1>' +
'<div class="card"><div class="muted" style="line-height:2">' +
'<p><b>مين إحنا:</b> موقع «مدارس الأحد» تابع لكنيسة العذراء مريم برك الخيام، وبيدير خدمة مدارس الأحد.</p>' +
'<p><b>إيه اللي بنجمعه:</b> لما تدخل بحساب جوجل بناخد اسمك وإيميلك، وبنسألك عن رقم موبايلك والفصل اللي بتخدم فيه. الخدام بيدخلوا بيانات المخدومين: الاسم، تاريخ الميلاد، بيانات التواصل، أسماء آباء الاعتراف، الحضور، الافتقاد، المتابعة الأسبوعية والنقاط.</p>' +
'<p><b>الصور:</b> الموقع بيخزّن صور المخدومين وصور الخدام اللي بتترفع اختياري، وبتظهر لأمين الفصل والأدمن بس.</p>' +
'<p><b>ليه:</b> البيانات دي بتستخدم لإدارة الخدمة فقط: حضور وغياب، افتقاد، متابعة أسبوعية، ولوحة شرف.</p>' +
'<p><b>مين بيشوفها:</b> خدام الفصل المسؤول والأدمن فقط. مفيش إعلانات ولا تتبع، ومفيش بيع أو مشاركة للبيانات مع أي جهة. وخطوط الموقع محفوظة جوه الموقع نفسه — مفيش أي اتصال بجوجل عشان الخط. أما مكتبة قراءة إكسل فبتتحمّل من نفس الموقع مش من سيرفر خارجي.</p>' +
'<p><b>مساعد الموقع (الشات):</b> لما تكتب سؤال في شات الموقع، السؤال بيتبعت لخدمة ذكاء اصطناعي خارجية عشان تجهّز الرد، ومعاه جزء من نص دليل الموقع وآخر رسايل المحادثة. الشات مبياخدش منك اسم ولا رقم ولا كود، ومبيتبعتش مع السؤال أي بيانات مخدومين ولا أي حاجة من صفحات الفصول. لو مش عايز سؤالك يخرج لخدمة خارجية، استخدم «كلّم كيرلس» على واتساب.</p>' +
'<p><b>التخزين:</b> البيانات محفوظة على قاعدة بيانات مؤمّنة على سيرفر مستضيف. الباسوردات مش بنخزنها زي ما هي: بنخزن «بصمة» منها بس، يعني حتى إحنا مش نقدر نقراها ولا نرجّعها. ولو حد نسي باسورده بنعمله واحد جديد.</p>' +
'<p><b>حذف البيانات:</b> لو عايز بياناتك أو بيانات مخدوم تتشال، كلّم أمين الخدمة في كنيستك وهو هيوصّلك للمسؤول.</p>' +
'<p><b>التواصل:</b> أي سؤال عن الخصوصية كلّم أمين الخدمة في كنيستك.</p>' +
'</div>' +
'<div class="row" style="margin-top:14px;gap:8px"><a class="btn ghost" href="#/">رجوع للموقع</a></div>' +
'</div>';
}
/* ================= الأدمن ================= */
var ADM_CACHE_K = 'ss.adm.cache.v2';
function admCacheGet(){ try{ var v = JSON.parse(localStorage.getItem(ADM_CACHE_K + '.' + ADM_STAGE) || 'null'); if(v && v.d && (Date.now() - v.t) < 86400000) return v; }catch(e){} return null; }
/* كم من الوقت عدّى على الأرقام المحفوظة — بتتعرض جنب تحذير «أرقام قديمة» */
function admAgo(t){ try{ var m = Math.round((Date.now() - t) / 60000); if(!(m >= 0)) return ''; if(m < 1) return ' (من أقل من دقيقة)'; if(m < 60) return ' (من ' + ar(m) + ' دقيقة)'; var h = Math.round(m / 60); if(h < 24) return ' (من ' + ar(h) + ' ساعة)'; return ' (من ' + ar(Math.round(h / 24)) + ' يوم)'; }catch(e){ return ''; } }
function admCacheSet(d){ try{ localStorage.setItem(ADM_CACHE_K + '.' + ADM_STAGE, JSON.stringify({ t: Date.now(), d: d })); }catch(e){} }
/* ---------- حدّ محاولات بوابة الأدمن ----------
   البوابة بقت باسورد بس على لينك عام، فمحتاجة حدّ: ٥ محاولات غلط من نفس الجهاز
   → قفل مؤقت ١٥ دقيقة. القفل محفوظ على الجهاز، بينتهي لوحده بالوقت (مش دائم)،
   وبيتصفّر أول ما الدخول ينجح — يعني الأدمن الحقيقي مبيتقفلش بره للأبد. */
var K_ADMLOCK = 'ss.admlock.v1';
var ADM_LOCK_N = 5, ADM_LOCK_MIN = 15;
function admLockRaw(){ try{ return JSON.parse(localStorage.getItem(K_ADMLOCK) || 'null'); }catch(e){ return null; } }
function admLockActive(){ var v = admLockRaw(); return (v && v.until && v.until > Date.now()) ? v : null; }
function admLockBump(){
var v = admLockRaw() || {}, n = (v.n || 0) + 1, until = v.until || 0;
if(n >= ADM_LOCK_N) until = Date.now() + ADM_LOCK_MIN * 60000;
try{ localStorage.setItem(K_ADMLOCK, JSON.stringify({ n:n, until:until, at:Date.now() })); }catch(e){}
return { n:n, until:until, locked: until > Date.now() };
}
function admLockClear(){ try{ localStorage.removeItem(K_ADMLOCK); }catch(e){} }
function admLockTime(ts){ try{ var d = new Date(ts); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }catch(e){ return ''; } }
function admLockHtml(v){
return '<h1>صفحة الأدمن</h1>' +
'<div class="card" style="max-width:560px">' +
'<div class="banner wine"><span>🔒</span><div><b>البوابة مقفولة مؤقتًا.</b> دخلت باسورد غلط ' + ar(ADM_LOCK_N) + ' مرات من الجهاز ده، فقفلنا المحاولة ' + ar(ADM_LOCK_MIN) + ' دقيقة.' +
(v && v.until ? '<div style="margin-top:6px">هترجع تفتح لوحدها الساعة <b>' + esc(admLockTime(v.until)) + '</b>.</div>' : '') +
'<div style="margin-top:6px">مفيش أي حاجة اتغيرت في بيانات الموقع، والباسورد الصح هيفتح عادي بعد ما القفل يخلص.</div>' +
'</div></div>' +
'<a class="btn primary" href="#/">رجوع للرئيسية</a></div>';
}
function renderAdmin(sub){
/* بوابة الأدمن بقت باسورد بس: لو فيه باسورد أدمن متعيّن (admin_ready === true)، خانة الباسورد
   بتظهر لأي حد — لأن الأدمن ممكن يبقى على جهاز مش مسجّل عليه كخادم. الرسالة المقفولة بتفضل
   للحالة الوحيدة اللي مينفعش فيها: أول مرة ولسه مفيش باسورد (محدش يبقى «أول أدمن» بالصدفة).
   ومفيش أي بيانات بتظهر قبل توكن سليم — الرسم بالبيانات لسه مربوط بـadminPass(). */
if(sub === 'month'){ if(!adminPass()){ renderAdminInner(); return; } return renderMonthPage(); }
renderAdminInner();
}
/* ---------- كارت النسخة الاحتياطية: آخر نسخة اتعملت من الجهاز ده ---------- */
/* ---------- كارت «جمعة استثنائية» في الأدمن ---------- */
var EXC_REASONS = ['رحلة', 'عيد', 'إلغاء', 'أخرى'];
function excFridays(){
  var now = new Date(), out = [];
  [0, 1].forEach(function(k){
    var y = now.getFullYear(), m = now.getMonth() + k;
    var last = new Date(y, m + 1, 0).getDate();
    for(var i = 1; i <= last; i++){
      var dd = new Date(y, m, i);
      if(dd.getDay() === 5) out.push(dd.getFullYear() + '-' + p2(dd.getMonth() + 1) + '-' + p2(dd.getDate()));
    }
  });
  return out;
}
function excAdminCardHTML(){
  var fs = excFridays();
  var n = fs.filter(isExceptional).length;
  var rows = fs.map(function(d){
    var ex = isExceptional(d);
    var sel = '<select data-excr="' + d + '" style="padding:6px 8px;border:1px solid var(--line);border-radius:9px;font-family:inherit;font-size:12px;background:#fff"' + (ex ? ' disabled' : '') + '>' +
      EXC_REASONS.map(function(r){ return '<option value="' + r + '"' + (ex && excReason(d) === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>';
    return '<div class="missrow" style="gap:8px">' +
      '<span class="mn"><span dir="ltr">' + d.slice(8,10) + '/' + d.slice(5,7) + '</span>' +
      (ex ? (' <span class="chip gold">معلّمة: ' + esc(excReason(d) || 'استثنائي') + '</span>') : ' <span class="muted" style="font-size:11px">مش معلّمة — يوم خدمة عادي</span>') + '</span>' +
      '<span style="display:flex;gap:6px;align-items:center">' + sel +
      '<button class="btn small ' + (ex ? 'ghost' : 'primary') + '" type="button" data-exc="' + d + '" style="white-space:nowrap">' + (ex ? 'شيل العلامة' : 'علّمها استثنائي') + '</button>' +
      '</span></div>';
  }).join('');
  return '<div class="card" style="margin-top:12px;padding:14px 16px;border:1px solid ' + (n ? '#e9c86a' : 'var(--line)') + '">' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">📌</span><b style="font-size:14px">جمعة استثنائية</b>' +
    (n ? ('<span class="chip gold">' + ar(n) + ' معلّمة</span>') : '') + '</div>' +
    '<div class="muted" style="font-size:11.5px;margin:6px 0 10px">الجمعة المعلّمة استثنائي (رحلة/عيد/إلغاء) بتخرج من حساب النسب ومن «الغياب المتكرر»، وبتفضل ظاهرة في الجدول بعلامة. العلامة قابلة للشيل والنسب بترجع زي ما كانت.</div>' +
    '<div style="border:1px solid var(--line2);border-radius:12px;background:#fff;overflow:hidden">' + rows + '</div></div>';
}
function excRepaint(){
  var box = document.querySelector('#adm-exc');
  if(box) box.innerHTML = excAdminCardHTML();
}
function bkLast(){
  try{ var r = JSON.parse(localStorage.getItem('ss.lastBackup') || 'null'); return (r && r.at) ? r : null; }catch(e){ return null; }
}
function bkAgo(iso){
  try{
    var ms = Date.now() - new Date(iso).getTime();
    var d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000);
    if(d > 0) return 'من ' + ar(d) + ' يوم';
    if(h > 0) return 'من ' + ar(h) + ' ساعة';
    if(m > 0) return 'من ' + ar(m) + ' دقيقة';
    return 'من شوية';
  }catch(e){ return ''; }
}
function bkCardHTML(){
  var r = bkLast();
  var stale = true, line;
  if(r){
    var days = (Date.now() - new Date(r.at).getTime()) / 86400000;
    stale = days > 7;
    line = 'آخر نسخة على الجهاز ده: ' + bkAgo(r.at) + ' — ' + ar(r.classes || 0) + ' قسم، ' + ar(r.students || 0) + ' مخدوم' + ((r.notIncluded ? ar(r.notIncluded) : 0) ? (' · ' + ar(r.notIncluded) + ' جزء مش جوه النسخة') : '');
  } else {
    line = 'معملتش نسخة من على الجهاز ده قبل كده.';
  }
  return '<div class="card" style="margin-top:12px;padding:14px 16px;border:1px solid ' + (stale ? '#e6c9c9' : '#bfe3ca') + ';background:' + (stale ? '#fdf6f6' : '#f4fbf6') + '">' +
  '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">\ud83d\uddc4\ufe0f</span><b style="font-size:14px">\u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629</b>' +
  '<span class="chip gold">' + (stale ? '\u0645\u062d\u062a\u0627\u062c\u0629 \u0646\u0633\u062e\u0629' : '\u0622\u062e\u0631 \u0646\u0633\u062e\u0629 \u0642\u0631\u064a\u0628\u0629') + '</span></div>' +
  '<div class="muted" style="font-size:12px;margin:6px 0 10px">' + esc(line) + '</div>' +
  '<button class="btn small primary" type="button" id="adm-backup2">\u0646\u0632\u0651\u0644 \u0646\u0633\u062e\u0629 \u062f\u0644\u0648\u0642\u062a\u064a</button></div>';
}
function renderAdminInner(){
var app = $('#app');
var pass = adminPass();
if(!pass){
var _admRt = window.__RT || 0;
rpc(adminReadyRpc(ADM_STAGE)).then(function(ready){
/* لو المستخدم ساب صفحة الأدمن قبل ما الرد يوصل: نرمي الرد بدل ما نرسم فوق صفحته */
if((window.__RT || 0) !== _admRt) return;
if(!ready && !servant()){
/* أول مرة ولسه مفيش باسورد أدمن: مفيش حد يبقى «أول أدمن» من غير ما يكون داخل بحسابه */
app.innerHTML = '<h1>صفحة الأدمن</h1>' +
'<div class="card" style="max-width:560px">' +
'<div class="banner wine"><span>🔒</span><div><b>الصفحة مش متاحة لسه.</b> مفيش باسورد أدمن متعيّن لحد دلوقتي، وأول باسورد بيتحط من حساب خادم داخل. سجّل دخولك الأول وبعدها افتح صفحة الأدمن.</div></div>' +
'<a class="btn primary" href="#/">رجوع للرئيسية</a></div>';
return;
}
var _lk = admLockActive();
if(_lk){ app.innerHTML = admLockHtml(_lk); return; }
app.innerHTML = '<h1>صفحة الأدمن</h1>' +
(window.__ADM_EXPIRED ? '<div class="banner wine" style="margin:10px 0"><span>🔒</span><div><b>التصريح بتاعك انتهى أو اتلغى.</b> اكتب باسورد الأدمن تاني عشان تدخل.</div></div>' : '') +
admSeg() +
(ready ? '<p class="lead">اكتب باسورد الأدمن.</p>' : '<div class="banner blue"><span>🔑</span><div><b>أول مرة:</b> اختار باسورد الأدمن. خليه 6 حروف على الأقل، ومتقولهوش لحد.</div></div>') +
'<div class="card" style="max-width:420px">' +
'<form id="f-adm" novalidate>' +
(ready ? '' : '<div class="field" id="a-old"><label>باسورد قديم (سيبها فاضية أول مرة)</label><input id="ad-old" type="password"></div>') +
'<div class="field" id="a-pass"><label for="ad-pass">' + (ready ? (ADM_STAGE === 'primary' ? 'باسورد الأدمن' : ('باسورد ' + stageAdmLabel(ADM_STAGE))) : 'الباسورد الجديد') + '</label><input id="ad-pass" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" type="submit" style="width:100%">' + (ready ? 'دخول' : 'تعيين وحفظ') + '</button>' +
'</form></div>';
$('#f-adm').onsubmit = function(e){
e.preventDefault();
var _lk2 = admLockActive();
if(_lk2){ toast('البوابة مقفولة مؤقتًا لحد الساعة ' + admLockTime(_lk2.until)); renderAdmin(); return; }
var v = ($('#ad-pass').value || '').trim();
/* نفس اللي بوابة الفصل وأمناء الخدمة بيعملوه: مفيش طلب فاضي للسيرفر */
if(!String(v||'').trim()){
var em0 = document.querySelector('#a-pass .errmsg'); if(em0) em0.textContent = 'اكتب الباسورد';
document.querySelector('#a-pass').classList.add('err');
var pi0 = $('#ad-pass'); if(pi0) pi0.focus();
return;
}
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيتأكد…';
var call = ready
? Promise.resolve(true)
: adminSetPassCall(ADM_STAGE, '', v);
call.then(function(ok){
if(ok !== true) return null;
return adminUnlockCall(ADM_STAGE, v);
}).then(function(res){
btn.disabled = false; btn.textContent = ready ? 'دخول' : 'تعيين وحفظ';
if(!res || !res.ok || !res.token){
pwFail('صفحة الأدمن', '', (servant() || {}).name, v);
var _bk = admLockBump();
if(_bk.locked){ renderAdmin(); toast('محاولات كتير غلط — البوابة مقفولة ' + ar(ADM_LOCK_MIN) + ' دقيقة، وترجع الساعة ' + admLockTime(_bk.until)); return; }
var _left = ADM_LOCK_N - _bk.n;
/* رسالة واحدة ثابتة مهما كان سبب الرفض من السيرفر: مفيش تفريق بين «باسورد غلط»
   و«مفيش باسورد» و«الباسورد قديم» — والسبب الخام بيتسجل في الكونسول بس. */
try{ if(res && (res.error || res.message)) console.warn('[adm-gate-reject] ' + String(res.error || res.message)); }catch(e){}
var emAd = document.querySelector('#a-pass .errmsg');
if(emAd) emAd.textContent = 'الباسورد غلط' + (_left > 0 && _left <= 2 ? ' — فاضل ' + ar(_left) + ' محاولة' : '');
$('#a-pass').classList.add('err');
return;
}
pwFailClear('صفحة الأدمن', '');
admLockClear();
/* عدّاد الساعتين بيبدأ من هنا. قبل كده لو التصريح القديم كان خلص، ADMIN_TOK_AT بيفضل
   بالقيمة القديمة، فالحساب يطلع «الوقت خلص من زمان» ويحوّله لثانية واحدة — ويتقفل تاني. */
ADMIN_TOK_AT = Date.now();
ADMIN_TOKS[ADM_STAGE] = res.token; ADMIN_TOK = res.token; adminTokStart(); admSave(); render();
}).catch(function(err){ btn.disabled = false; btn.textContent = 'دخول'; toast(errMsg(err)); });
};
}).catch(function(err){ app.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>'; });
return;
}
var __c = admCacheGet();
var _admRt2 = window.__RT || 0;
if(__c){ MEM.admin = __c.d; paintAdmin(__c.d, __c.t || 1); }
else app.innerHTML = '<h1>صفحة الأدمن</h1><div class="muted">بيحمّل…</div>';
rpc('admin_data', { p_admin:pass }).then(function(d){
/* لو المستخدم ساب صفحة الأدمن قبل ما الرد يوصل: نرمي الرد بدل ما نرسم فوق صفحته */
var _pgNow = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || '';
if((window.__RT || 0) !== _admRt2 || _pgNow !== 'admin') return;
if(!d || d.ok === false){
/* التوكن بقى مرفوض على السيرفر: بنمسحه من الجهاز ومن الذاكرة، وبنمسح أرقام الكاش
   (مينفعش حد يقرا أرقام قديمة على إنها حالية)، وبنطلب الباسورد برسالة واضحة
   بدل ما الصفحة تفضل على «بيحمّل» أو على بانر «بيانات محفوظة» للأبد. */
ADMIN_TOKS[ADM_STAGE] = null;
if(ADMIN_TOK === pass) ADMIN_TOK = null;
if(!ADMIN_TOKS.primary && !ADMIN_TOKS.prep){ ADMIN_TOK_AT = 0; adminTokStop(); }
admSave(); admCacheClear(); MEM.admin = null;
window.__ADM_EXPIRED = 1;
renderAdmin();
return;
}
window.__ADM_EXPIRED = 0;
MEM.admin = d;
admCacheSet(d);
paintAdmin(d);
}).catch(function(err){
var _pgNow2 = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || '';
if((window.__RT || 0) !== _admRt2 || _pgNow2 !== 'admin') return;
app.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>';
});
}
/* تاريخ بصيغة مقروءة بتوقيت الجهاز (مش UTC) */
function fmDay(x){
try{
if(window.fmDate) return window.fmDate(x);
var _s2 = String(x == null ? '' : x).slice(0, 10);
if(/^\d{4}-\d{2}-\d{2}$/.test(_s2) && String(x).length <= 10){ var _q = _s2.split('-'); return (+_q[2]) + '/' + (+_q[1]) + '/' + _q[0]; }
var d = new Date(x); if(isNaN(d.getTime())) return '';
return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
}catch(e){ return ''; }
}
/* ---------- رسالة أبونا: قسم الأدمن ---------- */
function fmAdminLoad(){
var ta = document.getElementById('fm-body');
if(!ta) return;
rpc('father_msg_get', {}).then(function(d){
var ta2 = document.getElementById('fm-body');
if(!ta2) return;
if(d && d.body && !String(ta2.value || '').trim()) ta2.value = String(d.body);
var l = document.getElementById('fm-last');
if(l) l.textContent = (d && d.body) ? ('آخر رسالة محفوظة: ' + fmDay(d.at)) : 'مفيش رسالة محفوظة لحد دلوقتي';
}).catch(function(){
var l = document.getElementById('fm-last');
if(l) l.textContent = 'مش قادر أقرا الرسالة دلوقتي — جرّب تحديث الصفحة';
});
}
/* ---------- fx8: نجاح أي عملية كتابة = أي رد truthy ----------
   السيرفر بيرجّع أحيانًا true وأحيانًا قيمة تانية (أو نص)، والمقارنة الصارمة
   ok === true كانت بتطلّع رسالة فشل كاذبة بعد ما العملية تنجح فعلاً. */
function okTrue(v){ return v === true || v === 'true' || v === 1 || v === '1' || (v && v.ok === true); }
/* ---------- تنبيهات الافتقاد: قسم الأدمن ---------- */
function faAdminLoad(){
var box = document.getElementById('fa-list');
if(!box) return;
rpc('alert_admin_list', { p_admin:adminPass() }).then(function(d){
var box2 = document.getElementById('fa-list');
if(!box2) return;
var wk = document.getElementById('fa-week');
if(wk && d && d.week) wk.textContent = arDate(String(d.week).slice(0, 10));
if(!d || !Array.isArray(d.rows)){ box2.innerHTML = '<li class="muted">مش قادر أجيب التنبيهات — جرّب تحديث الصفحة</li>'; return; }
if(!d.rows.length){ box2.innerHTML = '<li class="muted">مفيش تنبيهات الأسبوع ده</li>'; return; }
box2.innerHTML = d.rows.map(function(r, i){
return '<li class="fa-item"><span class="fa-n">' + ar(i + 1) + '</span><span class="fa-t">' + esc(r.t) +
'<span class="fa-m">' + esc(r.by || 'أدمن') + ' — ' + esc(fmDay(r.at)) + '</span></span>' +
'<button class="btn small ghost fa-del" type="button" data-id="' + esc(r.id) + '">امسح</button></li>';
}).join('');
var ds = box2.querySelectorAll('.fa-del');
for(var i = 0; i < ds.length; i++){
ds[i].onclick = function(){
var id = String(this.getAttribute('data-id') || '');
if(!id) return;
var self = this;
askConfirm('مسح تنبيه', 'هيتشال من نافذة الافتقاد. سجلات الافتقاد اللي الخدام علموا عليها هتفضل محفوظة زي ما هي.', 'امسح', function(){
self.disabled = true;
/* fx8: مش بنحكم من رد الحذف لوحده — بنسأل السيرفر عن القايمة الجديدة،
   فمفيش رسالة فشل كاذبة، والقايمة بتترسم من الرد الجديد مش من القديم. */
function afterDel(){
rpc('alert_admin_list', { p_admin:adminPass() }).then(function(d){
var rows = (d && Array.isArray(d.rows)) ? d.rows : [];
var still = rows.some(function(r){ return String(r.id) === id; });
if(!still){ toast('اتمسح التنبيه', true); }
else { toast('مش قادر أمسح التنبيه — جرّب تاني'); }
faAdminLoad();
}).catch(function(){
toast('مش قادر أمسح التنبيه — جرّب تاني');
faAdminLoad();
});
}
rpc('alert_del', { p_admin:adminPass(), p_id:id }).then(function(ok){
if(okTrue(ok)){ toast('اتمسح التنبيه', true); faAdminLoad(); return; }
afterDel();
}).catch(function(){ afterDel(); });
});
};
}
}).catch(function(){
var b2 = document.getElementById('fa-list');
if(b2) b2.innerHTML = '<li class="muted">مش قادر أجيب التنبيهات — جرّب تحديث الصفحة</li>';
});
}
/* عدّاد الافتقاد لازم يعدّ الصفوف زي مجموع اللي جوه الفصول (قرار ٢٣/١٢).
   الرقم الجاي من السيرفر بيعدّ حاجة تانية، فبنحسبه من صفوف الفصول بعد الرسم.
   تصحيح العدّ بس — مفيش أي حذف أو تعديل لصف. */
function recountFollowups(){
var el = document.getElementById('st-fu');
if(!el) return;
setTimeout(function(){ var e3 = document.getElementById('st-fu');
if(e3 && String(e3.textContent).trim() === '…'){ e3.textContent = '—'; e3.title = 'مش قادر أحسب العدد دلوقتي'; } }, 25000);
try{
allClassData(function(rows){
rows = rows || [];
var failed = 0, okN = 0;
rows.forEach(function(r){ if(!r) return; if(r.failed) failed++; else okN++; });
var e2 = document.getElementById('st-fu');
if(failed || !okN){
/* لو أي فصل ما اتقراش، الرقم بيبقى ناقص — بنكتب شرطة بدل رقم غلط */
if(e2){ e2.textContent = '—'; e2.title = 'مش قادر أقرا كل الفصول دلوقتي'; }
return;
}
var n = 0;
rows.forEach(function(r){ n += ((r.data && r.data.followups) || []).length; });
/* لو مجموع الصفوف صفر وفي مخدومين مسجّلين، ده مش «صفر افتقاد» — ده قراءة فاضية.
   بنكتب شرطة بدل ما نعرض رقم غلط يخلي الأدمن يفتكر السجلات اتمسحت. */
if(n === 0){
var stuEl = document.getElementById('st-stu');
var stuN = stuEl ? (parseInt(stuEl.getAttribute('data-n') || '0', 10) || 0) : 0;
if(stuN > 0){
if(e2){ e2.textContent = '—'; e2.title = 'في ' + ar(stuN) + ' مخدوم مسجّل، بس الفصول رجعت من غير صفوف افتقاد — جرّب تحديث الصفحة'; }
return;
}
}
if(e2){ e2.textContent = ar(n); e2.title = 'عدد صفوف الافتقاد المسجّلة'; }
}, ADM_STAGE);
}catch(e){}
}
function paintAdmin(d, stale){
d = d || {};
var _staleAt = (typeof stale === 'number' && stale > 0) ? stale : (stale ? Date.now() : 0);
var isDemoSv = function(s){ return s && (s.class_code === 'demo' || String(s.code || '').toUpperCase() === 'DEMO01'); };
var dm = {}, realNm = {};
(d.servants||[]).forEach(function(s){ if(!s) return; if(isDemoSv(s)) dm[s.name] = 1; else realNm[s.name] = 1; });
/* فصل كل خادم قبل الفلترة — بنستخدمه لتصفية سجل النشاط كمان */
var __actCls = {};
(d.servants||[]).forEach(function(s){ if(s && s.name) __actCls[s.name] = s.class_code || ''; });
/* الخدام: مرحلة الأدمن بس. اللي مالوش فصل خالص بيفضل ظاهر (مش تابع لمرحلة، ولازم يتحلّ له فصل) */
if(d.servants) d.servants = d.servants.filter(function(s){ return s && !isDemoSv(s) && (!s.class_code || admInStage(s.class_code)); });
if(d.activity) d.activity = d.activity.filter(function(x){
  if(!x) return false;
  if(dm[x.actor] && !realNm[x.actor]) return false;
  if(String(x.detail || '').toLowerCase().indexOf('demo') >= 0) return false;
  var ac = __actCls[x.actor];
  if(ac && !admInStage(ac)) return false;
  return true;
});
var app = $('#app');
var c = d.counts || {};
if(c.servants != null) c.servants = Math.max(0, (Number(c.servants)||0) - Object.keys(dm).length);
/* العدّاد لازم يطابق اللي في الجدول: بعد ما فلترنا الخدام على مرحلة الأدمن،
   رقم «خادم مسجّل» لازم يبقى عدد الخدام اللي هو شايفهم فعلًا. */
if(Array.isArray(d.servants)) c.servants = d.servants.length;
app.innerHTML =
'<div class="row between"><h1 style="margin:0">صفحة الأدمن</h1>' +
'<button class="btn small ghost" id="adm-out">خروج من الأدمن</button></div>' +
(_staleAt ? '<div class="banner wine" style="margin-top:10px"><span>⏳</span><div><b>أرقام قديمة</b> — دي بيانات محفوظة من آخر زيارة لصفحة الأدمن' + admAgo(_staleAt) + '، ولسه بتتحدّث. متعتمدش على الأرقام اللي تحت لحد ما الرسالة دي تختفي.</div></div>' : '') +
admSeg() +
'<div class="grid stats" style="margin-top:12px">' +
'<div class="stat"><b>' + ar(c.servants||0) + '</b><span>خادم مسجّل</span></div>' +
'<div class="stat"><b id="st-stu" data-n="' + (c.students||0) + '">' + ar(c.students||0) + '</b><span>مخدوم</span></div>' +
'<div class="stat"><b>' + ar(c.service_month||0) + '</b><span>خدمة الشهر</span></div>' +
'<div class="stat"><b id="st-fu" title="بيتحسب من صفوف الفصول">…</b><span>افتقاد (من التأسيس)</span></div>' +
'</div>' +
'<div class="muted" id="adm-health" style="margin-top:10px;font-size:12px;line-height:1.9">' + (window.healthLine ? healthLine() : '') + '</div>' +
'<h2 style="margin:20px 0 8px">دوّر على مخدوم في كل الفصول</h2>' +
'<div class="card" style="max-width:680px">' +
'<div class="field" style="margin:0"><input id="adm-q" type="search" maxlength="60" placeholder="اسم المخدوم أو موبايله…" autocomplete="off"></div>' +
'<div class="muted" id="adm-qhint" style="font-size:12px;margin-top:6px">بيدوّر في فصول المرحلتين مرة واحدة، وبيقولك الفصل والقسم والمرحلة — وفيه زرار «افتح» بيوصلك للمخدوم على طول.</div>' +
'<div id="adm-qres" style="margin-top:10px"></div></div>' +

'<h2 style="margin:20px 0 8px">أدوات</h2>' +
'<div class="row adm-tools"><button class="btn primary" id="adm-month">ملخص الشهر</button>' +
'<button class="btn" id="adm-report">تقرير الشهر للطباعة</button></div>' +
'<h2 style="margin:20px 0 8px">جمعة استثنائية</h2>' +
'<div id="adm-exc">' + excAdminCardHTML() + '</div>' +
'<h2 style="margin:20px 0 8px">الخدام</h2>' +
'<div class="tw sw sc svw"><table class="t sv"><thead><tr><th scope="col">الاسم</th><th scope="col">الكود</th><th scope="col">الفصل</th><th scope="col">الموبايل</th><th scope="col">آخر دخول</th><th scope="col"></th></tr></thead><tbody id="svb"></tbody></table></div>' +
'<h2 style="margin:20px 0 8px">باسوردات الفصول</h2>' +
'<div class="grid g2" id="pwb"></div>' +
'<h2 style="margin:20px 0 8px">رسالة أبونا</h2>' +
'<div class="card" style="max-width:640px">' +
'<div class="muted" style="margin-bottom:10px">الرسالة دي بتظهر لأي زائر في الموقع من زرار «رسالة أبونا» اللي تحت على الشمال، من غير تسجيل دخول. اللي بيظهر آخر رسالة محفوظة.</div>' +
'<div class="field"><label for="fm-body">نص الرسالة</label><textarea id="fm-body" rows="5" maxlength="2000" style="width:100%;min-height:112px;padding:10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;resize:vertical"></textarea></div>' +
'<div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><button class="btn primary" id="fm-save">حفظ الرسالة</button><span class="muted" id="fm-last"></span></div>' +
'</div>' +
'<h2 style="margin:20px 0 8px">تنبيهات الافتقاد</h2>' +
'<div class="card" style="max-width:640px">' +
'<div class="muted" style="margin-bottom:10px">بتظهر للخدام جوه نافذة الافتقاد بتاعة أسبوع <b id="fa-week">—</b>، وبيعلّم على اللي نبّه عليه بس. مسح التنبيه مش بيمسح سجلات الافتقاد اللي اتعلمت.</div>' +
'<div class="row" style="gap:8px;align-items:stretch;flex-wrap:nowrap">' +
'<input id="fa-body" maxlength="300" placeholder="تنبيه جديد…" style="flex:1;min-width:0;padding:10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px">' +
'<button class="btn primary" id="fa-add" style="flex:0 0 auto">أضف</button>' +
'</div>' +
'<ol id="fa-list" class="fa-list"><li class="muted">بيحمّل…</li></ol>' +
'</div>' +
'<h2 style="margin:20px 0 8px">الأرشيف — سلة المهملات (30 يوم)</h2>' +
'<div class="card">' +
'<div class="banner wine" style="margin-bottom:10px"><span>🗑️</span><div><b>الأرشيف ده سلة المهملات.</b> أي حذف — مخدوم، خادم، أو علامة متابعة — بيروح هنا لمدة 30 يوم. <b>«رجّعه» بيرجّعه زي ما كان.</b> وبعد الـ30 يوم بيتشال نهائي لوحده ومش بيرجع.</div></div>' +
'<div id="arch-box"><div class="muted">بيحمّل…</div></div>' +
'</div>' +
(ADM_STAGE === 'prep' ? '' :
'<h2 style="margin:20px 0 8px">باسورد الأدمن</h2>' +
'<div class="card" style="max-width:520px">' +
'<div class="field"><label>الباسورد الحالي</label><input id="ap-old" type="password" autocomplete="current-password"></div>' +
'<div class="field"><label>الباسورد الجديد</label><input id="ap-new" type="password" autocomplete="new-password"></div>' +
'<div class="field"><label>تأكيد الباسورد الجديد</label><input id="ap-new2" type="password" autocomplete="new-password"></div>' +
'<button class="btn primary" id="ap-save">غيّر باسورد الأدمن</button>' +
'<div class="muted" style="margin-top:8px">الباسورد بيتحفظ مشفّر ومش بيتعرض. لازم تكتب الحالي عشان تغيّره.</div>' +
'</div>') +
'<div class="card" id="arch-purge-card" style="display:none;margin-top:20px;border:2px solid #9b1c1c;background:#fff6f6">' +
'<h2 style="margin:0 0 8px;color:#9b1c1c">تفريغ الأرشيف نهائيًا</h2>' +
'<div id="arch-purge-info" class="muted">بيحسب الأعداد…</div>' +
'<div class="muted" style="margin:8px 0 0">ده بيمسح كل حاجة في الأرشيف خلاص — مش بترجع تاني، ومفيش تراجع.</div>' +
'<button class="btn" id="arch-purge-btn" style="margin-top:12px;background:#9b1c1c;border-color:#9b1c1c;color:#fff">فضّي الأرشيف نهائيًا</button>' +
'</div>' +
'<h2 style="margin:20px 0 8px">باسورد الجوكر</h2>' +
'<div class="card" style="max-width:520px">' +
'<div class="muted" style="margin-bottom:10px">باسورد واحد بيفتح أي فصل (دخول وإضافة) وبيفتح صفحة الأدمن كمان، وكل فصل بباسورده زي ما هو.</div>' +
'<div class="field" data-pw="joker" data-saved="' + (d.master ? '1' : '0') + '"><label>باسورد الجوكر</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="password" id="jk-pass" autocomplete="new-password" placeholder="' + (d.master ? '••••••' : '4 حروف على الأقل') + '" style="flex:1;min-width:0">' +
(d.master ? '<span class="chip green">محفوظ ✓</span>' : '') +
'<button class="btn small ' + (d.master ? 'ghost' : 'primary') + '" id="jk-btn">' + (d.master ? 'تغيير' : 'حفظ') + '</button>' +
'</div></div>' +
(d.master ? '<button class="btn small ghost" id="jk-clear" style="margin-top:8px">امسح باسورد الجوكر</button>' : '') +
'</div>' +
'<div class="row between" style="margin:20px 0 8px"><h2 style="margin:0">سجل النشاط</h2>' +
'<button class="btn small ghost" id="adm-clear-log">مسح السجل</button></div>' +
'<div class="row" style="margin-bottom:10px">' +
'<select id="act-who" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit"><option value="">كل الخدام</option>' +
Array.from(new Set((d.activity||[]).map(function(a){ return a.actor; }).filter(Boolean))).map(function(a){ return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('') +
'</select>' +
'<input id="act-q" placeholder="دور على كلمة…" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit">' +
'<input type="date" id="act-from" min="' + LAUNCH_DATE + '" value="' + LAUNCH_DATE + '" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit">' +
'<span class="muted" id="act-n"></span></div>' +
'<div style="max-height:360px;overflow:auto"><table class="t"><thead><tr><th scope="col">الوقت</th><th scope="col">مين</th><th scope="col">عمل إيه</th><th scope="col">تفاصيل</th></tr></thead><tbody id="actb"></tbody></table></div>';
function paintAct(){
var who = ($('#act-who')||{}).value || '';
var q = (($('#act-q')||{}).value || '').trim();
var from = ($('#act-from')||{}).value || '';
var rows = (d.activity||[]).filter(function(a){
if(who && a.actor !== who) return false;
if(from && String(a.at).slice(0,10) < from) return false;
if(q && nrm((a.actor||'')+' '+(a.action||'')+' '+(a.detail||'')).indexOf(nrm(q)) < 0) return false;
return true;
});
var tb = $('#actb'); if(!tb) return;
tb.innerHTML = rows.length ? rows.map(function(a){
return '<tr><td dir="ltr" style="text-align:right;white-space:nowrap">' + esc(fmtDT(a.at)) + '</td><td>' + esc(a.actor) + '</td>' +
'<td>' + esc(a.action) + '</td><td class="muted">' + esc(a.detail||'') + '</td></tr>';
}).join('') : '<tr><td colspan="4" class="muted">مفيش نتايج</td></tr>';
var nn = $('#act-n'); if(nn) nn.textContent = 'بيبان ' + ar(rows.length) + ' من ' + ar((d.activity||[]).length);
}
['#act-who','#act-q','#act-from'].forEach(function(sel){ var el = $(sel); if(el){ el.oninput = paintAct; el.onchange = paintAct; } });
paintAct();
if(ADM_STAGE === 'prep'){
  var jp0 = document.getElementById('jk-pass');
  if(jp0){
    var card0 = jp0.closest('.card');
    var h0 = card0 && card0.previousElementSibling;
    if(h0 && h0.tagName === 'H2') h0.textContent = 'باسورد أدمن إعدادي';
    if(card0){
      card0.innerHTML = '<div class="muted" style="margin-bottom:10px">الباسورد ده بيفتح قسم إعدادي وشبكة أمناء إعدادي مع بعض. غيّره من هنا.</div>' +
        '<div class="field"><label>الباسورد الحالي</label><input id="pp-old" type="password" autocomplete="current-password"></div>' +
        '<div class="field"><label>الباسورد الجديد</label><input id="pp-new" type="password" autocomplete="new-password"></div>' +
        '<button class="btn primary" id="pp-save">غيّر باسورد إعدادي</button>';
      var ppb = document.getElementById('pp-save');
      if(ppb) ppb.onclick = function(){
        var o = ((document.getElementById('pp-old')||{}).value||''), n2 = ((document.getElementById('pp-new')||{}).value||'');
        if(!o || n2.length < 6){ toast('الباسورد الجديد 6 حروف على الأقل'); return; }
        ppb.disabled = true; ppb.textContent = 'بيحفظ…';
        rpc('admin_set_prep_password', { p_old:o, p_new:n2 }).then(function(ok){
          ppb.disabled = false; ppb.textContent = 'غيّر باسورد إعدادي';
          if(okTrue(ok)){ toast('اتغيّر — ادخل بالباسورد الجديد'); ADMIN_TOKS.prep = null; ADMIN_TOK = null; admSave(); renderAdmin(); }
          else toast('الباسورد الحالي غلط');
        }).catch(function(e){ ppb.disabled = false; ppb.textContent = 'غيّر باسورد إعدادي'; toast(errMsg(e)); });
      };
    }
  }
}
$('#adm-out').onclick = function(){
modal('<h2>تسجيل الخروج</h2><p class="lead" style="margin-top:8px">هتقفل صفحة الأدمن على الجهاز ده. أي جهاز تاني فاتح صفحة الأدمن هيفضل فاتح لحد ما تصريحه يخلص لوحده (ساعتين على الأقصى).</p>' +
'<div class="row" style="margin-top:16px;gap:9px"><button class="btn ghost" id="lo-cancel">إلغاء</button><button class="btn" id="lo-ok">موافق</button></div>');
var c0 = document.querySelector('#lo-cancel'), o0 = document.querySelector('#lo-ok');
if(c0) c0.onclick = function(){ closeModal(); };
if(o0) o0.onclick = function(){ closeModal(); clearSharePasses(); try{ PH_STORE.clear(); PH_MEM = {}; admCacheClear(); }catch(e){} adminLockNow(); renderAdmin(); };
};
$('#adm-clear-log').onclick = function(){
askConfirm('مسح سجل النشاط', 'هيمسح كل سجل النشاط نهائي، ومش هيرجع تاني. متأكد؟', 'امسح السجل', function(){
var b = $('#adm-clear-log'); b.disabled = true; b.textContent = 'بيمسح…';
rpc('admin_clear_activity', { p_admin:adminPass() }).then(function(n){
b.disabled = false; b.textContent = 'مسح السجل';
if(typeof n === 'number' && n >= 0){
toast(n > 0 ? 'اتمسح السجل: ' + ar(n) + ' سطر' : 'السجل فاضي أصلاً');
renderAdmin();
} else toast(srvErr(n, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ b.disabled = false; b.textContent = 'مسح السجل'; toast(errMsg(err)); });
});
};
var __svRows = (d.servants||[]).map(function(s){
return '<tr><td>' + avaHTML({name:s.name, photo:s.photo}) + ' <b>' + esc(s.name) + '</b>' + (s.blocked ? ' <span class="chip wine">محظور</span>' : '') +
'<div class="sv-sub">' + esc(s.email || '—') + ' · آخر دخول <span dir="ltr">' + esc(fmtDT(s.last_login)) + '</span></div></td>' +
'<td><code>' + esc(s.code) + '</code></td><td>' + esc(classInfo(s.class_code).name) + '</td>' +
'<td dir="ltr" style="text-align:right">' + esc(s.phone||'—') + '</td>' +
'<td dir="ltr" style="text-align:right;white-space:nowrap">' + esc(fmtDT(s.last_login)) + '</td>' +
'<td style="white-space:normal">' +
waCell(s) +
'<button class="btn small ' + (s.blocked?'wine':'ghost') + '" data-b="' + s.id + '" data-v="' + (s.blocked?0:1) + '">' +
(s.blocked ? 'فك الحظر' : 'حظر') + '</button>' +
' <button class="btn small ghost" data-ed="' + s.id + '" data-n="' + esc(s.name) + '" data-p="' + esc(s.phone || '') + '" data-c="' + esc(s.class_code || '') + '">تعديل</button>' +
(s.photo ? ' <button class="btn small ghost" data-ph="' + s.id + '" data-n="' + esc(s.name) + '">مسح الصورة</button>' : '') +
' <button class="btn small ghost" data-del="' + s.id + '" data-n="' + esc(s.name) + '" data-code="' + esc(s.code || '') + '" data-c="' + esc(s.class_code || '') + '" style="color:#a13a3a;border-color:#f0c2c2">حذف الحساب</button>' +
'</td></tr>';
});
var __svBind = function(){
$$('#svb button[data-b]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-b'), block = b.getAttribute('data-v') === '1';
function goBlock(){
if(b.disabled) return;   /* ضغطتين بسرعة = طلبين حظر */
b.disabled = true;
rpc('admin_block', { p_admin:adminPass(), p_id:id, p_blocked:block }).then(function(ok){
b.disabled = false;
if(okTrue(ok)){ toast(block?'اتحظر':'اتفك الحظر'); renderAdmin(); } else toast(srvErr(ok, 'ماحصلش الحظر — جرّب تاني'));
}).catch(function(err){ b.disabled = false; toast(errMsg(err)); });
}
if(block){ askConfirm('حظر خادم', 'تحظر الخادم؟ مش هيقدر يدخل الموقع.', 'احظره', goBlock); return; }
goBlock();
};
});
$$('#svb button[data-ph]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-ph'), nm = b.getAttribute('data-n');
askConfirm('مسح صورة الخادم', 'هتمسح صورة ' + nm + '، وبيظهر أول حرف من اسمه.', 'امسح الصورة', function(){
rpc('admin_servant_photo_clear', { p_admin:adminPass(), p_id:id }).then(function(ok){
if(okTrue(ok)){ toast('اتمسحت الصورة'); renderAdmin(); } else toast(srvErr(ok, 'ماحصلش مسح الصورة — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
});
$$('#svb button[data-ed]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-ed'), nm0 = b.getAttribute('data-n'), ph0 = b.getAttribute('data-p'), cl0 = b.getAttribute('data-c') || '';
modal('<h2>تعديل بيانات خادم</h2>' +
'<div class="kv" style="margin-top:10px">' +
'<div><span>الاسم</span><input id="as-name" value="' + esc(nm0) + '"></div>' +
'<div><span>رقم الموبايل</span><input id="as-phone" dir="ltr" value="' + esc(ph0) + '"></div>' +
'<div><span>الفصل</span><select id="as-class" style="width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff">' +
'<option value=""' + (cl0 ? '' : ' selected') + '>بدون فصل</option>' +
admStageClasses().map(function(cl){ return '<option value="' + esc(cl.code) + '"' + (cl.code === cl0 ? ' selected' : '') + '>' + esc(cl.name) + '</option>'; }).join('') +
'</select></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">لو غيّرت الفصل هنا، بيتغيّر فعلًا على السيرفر. الكود مش بيتغير من هنا.</div>' +
'<div class="row" style="margin-top:14px;gap:9px"><button class="btn" id="as-save">حفظ</button><button class="btn ghost" id="as-cancel">إلغاء</button></div>');
document.querySelector('#as-cancel').onclick = function(){ closeModal(); };
document.querySelector('#as-save').onclick = function(){
var n2 = ((document.querySelector('#as-name') || {}).value || '').trim();
var p2 = normPhone((document.querySelector('#as-phone') || {}).value || '');
var c2 = ((document.querySelector('#as-class') || {}).value || '');
if(n2.length < 2){ toast('اكتب الاسم'); return; }
if(p2 !== normPhone(ph0) && !phoneOk(p2)){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
askConfirm('تأكيد التعديل', 'هتحفظ بيانات ' + n2 + '؟', 'حفظ', function(){
rpc('admin_servant_update', { p_admin:adminPass(), p_id:id, p_name:n2, p_phone:p2, p_class:c2 }).then(function(r){
if(okTrue(r)){ toast('اتحفظ'); renderAdmin(); } else toast(srvErr(r, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
};
});
function adminStagePass(cls, code, cb){
if(!cls){ cb(''); return; }
modal('<h2>باسورد الإضافة والتعديل</h2><p class="lead">الحذف بيطلب باسورد الإضافة والتعديل بتاع مرحلة «' + esc(classInfo(cls).name) + '» كل مرة، والتحقق بيحصل على السيرفر.</p>' +
'<div class="field" id="ap-f"><label for="ap-p">الباسورد</label><input id="ap-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="ap-ok" style="width:100%">تمام</button>');
setTimeout(function(){ var el=$('#ap-p'); if(el) el.focus(); }, 60);
$('#ap-ok').onclick = function(){
var v = ($('#ap-p').value || '').trim();
var em1 = $('#ap-f').querySelector('.errmsg');
if(!v){ if(em1) em1.textContent = 'اكتب الباسورد'; $('#ap-f').classList.add('err'); return; }
var btn = $('#ap-ok'); btn.disabled = true; btn.textContent = 'بيتأكد…';
rpc('edit_unlock', { p_code:code, p_class:cls, p_pass:v, p_device:devId() }).then(function(res){
btn.disabled = false; btn.textContent = 'تمام';
if(!res || res.ok !== true){
var em = document.querySelector('#ap-f .errmsg');
if(em) em.textContent = (res && res.error) ? String(res.error) : 'الباسورد غلط';
document.querySelector('#ap-f').classList.add('err');
pwFail('باسورد المرحلة', cls || '', (servant() || {}).name, v);
return;
}
closeModal(); cb(res.token || '');
}).catch(function(err){ btn.disabled = false; btn.textContent = 'تمام'; toast(errMsg(err)); });
};
}
$$('#svb button[data-del]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-del'), nm = b.getAttribute('data-n');
var code = b.getAttribute('data-code') || '', cls = b.getAttribute('data-c') || '';
askConfirm('حذف حساب خادم', 'هيتشال حساب ' + nm + ' ومش هيعرف يدخل الموقع. الحساب هيروح الأرشيف 30 يوم، وتقدر ترجّعه من نفس الصفحة.', 'احذف الحساب', function(){
adminStagePass(cls, code, function(tok){
/* التحقق من باسورد المرحلة اتعمل على السيرفر في adminStagePass (edit_unlock)،
وموصلناش هنا غير لما رجع تصريح صحيح. الحذف نفسه بنفس المسار القديم.
لو الدالة اتقفلت على السيرفر بعدين، هنا المكان اللي بيتبعت فيه p_class/p_token. */
var delArgs = { p_admin:adminPass(), p_id:id };
delArgs[ADM_DEL_TOKEN_FIELD] = tok || '';
rpc('admin_servant_delete', delArgs).then(function(ok){
if(okTrue(ok)){ toast('اتشال — في الأرشيف 30 يوم'); renderAdmin(); }
else { toast('الحذف اترفض من السيرفر — جرّب تاني، ولو اتكرر كلّم المسؤول'); renderAdmin(); }
}).catch(function(err){ toast(errMsg(err)); });
});
});
};
});
};
(function drawSv(i){ var el=document.getElementById('svb'); if(!el) return; el.insertAdjacentHTML('beforeend', __svRows.slice(i, i+50).join('')); if(i+50 < __svRows.length){ setTimeout(function(){ drawSv(i+50); }, 0); } else { __svBind(); } })(0);
$('#pwb').innerHTML = admStageClasses().map(function(cl){
var row = (d.classes||[]).filter(function(x){ return x.code === cl.code; })[0] || {};
function pwRow(kind, label, saved){
return '<div class="field" style="margin-top:10px" data-pw="' + cl.code + '-' + kind + '" data-saved="' + (saved ? '1' : '0') + '">' +
'<label>' + label + '</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="password" data-c="' + cl.code + '" data-k="' + kind + '" autocomplete="new-password" placeholder="' + (saved ? '••••••' : '4 حروف على الأقل') + '" style="flex:1;min-width:0">' +
(saved ? '<span class="chip green">محفوظ ✓</span>' : '') +
'<button class="btn small ' + (saved ? 'ghost' : 'primary') + '" data-chg="' + cl.code + '-' + kind + '">' + (saved ? 'تغيير' : 'حفظ') + '</button>' +
'</div></div>';
}
/* خانة الملاحظة: الأدمن بيكتب فيها باسورد الفصل عشان يفتكره ويقوله للخدام.
   بتتخزن على مفتاح `ss.note.<class>` — مسار فتح الفصل مابيقراش منها ولا من أي تخزين. */
function shareRow(){
return '<div class="field" style="margin-top:10px">' +
'<label>باسورد الدخول للفصل (ملاحظة ليك — اللي بتقوله للخدام)</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="text" data-note="' + cl.code + '" value="' + esc(notePass(cl.code)) + '" placeholder="اكتب باسورد الفصل هنا" autocomplete="off" style="flex:1;min-width:0">' +
'<button class="btn small ghost" data-note-save="' + cl.code + '">حفظ</button>' +
'</div>' +
'<div class="muted" style="margin-top:6px">ملاحظة على جهازك بس (في التاب ده)، مش بتروح للسيرفر ومش بتغيّر باسورد الفصل. ومش هي اللي بتفتح الفصل — الفصل بيسأل الباسورد كل مرة.</div>' +
'</div>';
}
return '<div class="card"><b>' + cl.icon + ' ' + esc(cl.name) + '</b>' +
(row.ready ? ' <span class="chip green">جاهز</span>' : ' <span class="chip wine">لسه مقفول</span>') +
pwRow('entry', 'باسورد الدخول', !!row.ready) +
pwRow('edit', 'باسورد الإضافة والتعديل', !!row.ready_edit) +
shareRow() +
'</div>';
}).join('');
$$('#pwb button[data-note-save]').forEach(function(b){
b.onclick = function(){
var code = b.getAttribute('data-note-save');
var inp = b.parentNode.querySelector('input[data-note]');
var v = ((inp && inp.value) || '').trim();
setNotePass(code, v);
toast(v ? 'اتحفظت الملاحظة على جهازك ✓' : 'الملاحظة اتمسحت');
renderAdmin();
};
});
$$('#pwb button[data-chg]').forEach(function(b){
b.onclick = function(){
var wrap = b.parentNode.parentNode;
var inp = wrap.querySelector('input');
var v = (inp.value || '').trim();
if(!v){
inp.placeholder = 'الباسورد الجديد';
inp.focus();
b.textContent = 'حفظ';
b.className = 'btn small primary';
return;
}
if(v.length < 4){ toast('الباسورد 4 حروف على الأقل'); return; }
var lbl = b.textContent;
b.disabled = true; b.textContent = 'بيحفظ…';
rpc('class_set_one', { p_admin:adminPass(), p_class:inp.getAttribute('data-c'), p_kind:inp.getAttribute('data-k'), p_pass:v }).then(function(ok){
b.disabled = false;
if(ok === true){ toast('اتحفظ'); renderAdmin(); }
else { b.textContent = lbl; toast(srvErr(ok, 'ماحصلش — جرّب تاني')); }
}).catch(function(err){ b.disabled = false; b.textContent = lbl; toast(errMsg(err)); });
};
});
var __jkb = $('#jk-btn');
if(__jkb) __jkb.onclick = function(){
var b = $('#jk-btn'), inp = $('#jk-pass');
var v = (inp.value || '').trim();
if(!v){ inp.placeholder = 'باسورد الجوكر الجديد'; inp.focus(); b.textContent = 'حفظ'; b.className = 'btn small primary'; return; }
if(v.length < 4){ toast('الباسورد 4 حروف على الأقل'); return; }
b.disabled = true; b.textContent = 'بيحفظ…';
rpc('admin_set_master', { p_admin:adminPass(), p_pass:v }).then(function(ok){
b.disabled = false;
if(okTrue(ok)){ inp.value = ''; toast('اتحفظ باسورد الجوكر'); renderAdmin(); }
else { b.textContent = 'حفظ'; toast(srvErr(ok, 'ماحصلش — جرّب تاني')); }
}).catch(function(err){ b.disabled = false; b.textContent = 'حفظ'; toast(errMsg(err)); });
};
var jkc = $('#jk-clear');
if(jkc) jkc.onclick = function(){
askConfirm('مسح باسورد الجوكر', 'هيتوقف عن فتح الفصول وصفحة الأدمن. باقي الباسوردات زي ما هي.', 'امسح', function(){
rpc('admin_set_master', { p_admin:adminPass(), p_pass:'' }).then(function(ok){
if(okTrue(ok)){ toast('اتمسح'); renderAdmin(); } else toast(srvErr(ok, 'ماحصلش المسح — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
var __aps = $('#ap-save');
if(__aps) __aps.onclick = function(){
var o = ($('#ap-old') || {}).value || '', n1 = ($('#ap-new') || {}).value || '', n2 = ($('#ap-new2') || {}).value || '';
if(!o){ toast('اكتب الباسورد الحالي'); return; }
if(n1.length < 6){ toast('الباسورد الجديد 6 حروف على الأقل'); return; }
if(n1 !== n2){ toast('التأكيد مش مطابق'); return; }
var b = $('#ap-save'); b.disabled = true; b.textContent = 'بيغيّر…';
adminSetPassCall(ADM_STAGE, o, n1).then(function(ok){
b.disabled = false; b.textContent = 'غيّر باسورد الأدمن';
if(ok === true){
adminUnlockCall(ADM_STAGE, n1).then(function(res){
if(res && res.ok && res.token){ ADMIN_TOKS[ADM_STAGE] = res.token; ADMIN_TOK = res.token; }
else { ADMIN_TOKS[ADM_STAGE] = null; ADMIN_TOK = null; }
admSave();
['#ap-old','#ap-new','#ap-new2'].forEach(function(sl){ var el = $(sl); if(el) el.value = ''; });
toast('اتغير باسورد الأدمن');
if(!ADMIN_TOK) renderAdmin();
}).catch(function(){ ADMIN_TOK = null; admSave(); toast('اتغير باسورد الأدمن — ادخل تاني'); renderAdmin(); });
} else { pwFail('صفحة الأدمن / تغيير باسورد الأدمن', '', (servant() || {}).name, o); toast(srvErr(ok, 'الباسورد الحالي غلط')); }
}).catch(function(err){ b.disabled = false; b.textContent = 'غيّر باسورد الأدمن'; toast(errMsg(err)); });
};
var _bkEl = $('#adm-backup');
if(_bkEl) _bkEl.onclick = function(){
var btn = $('#adm-backup');
if(btn){ btn.disabled = true; btn.textContent = 'بنجهّز نسخة ' + admStageName() + '…'; }
function done(){ if(btn){ btn.disabled = false; btn.textContent = 'نسخة مرحلة ' + admStageName() + ' (ملف)'; } }
allClassData(function(rows){
rpc('admin_data', { p_admin:adminPass() }).then(function(adm){
var dump = { at: new Date().toISOString(), site: 'madaraesalahad', stage: ADM_STAGE, classes: [] };
var read = 0;
(rows || []).forEach(function(r){
if(!r || isDemoClass(r.cls) || !r.data) return;
read++;
dump.classes.push({ class_code:r.cls, section:r.sec,
students:(r.data.students||[]).filter(function(st){ return !isDemoClass(st.class_code); }),
weekly:r.data.weekly||[], followups:r.data.followups||[], attendance:r.data.attendance||[] });
});
if(adm){
dump.servants = (adm.servants||[]).filter(function(s){ return !isDemoClass(s.class_code) && String(s.code||'').toUpperCase() !== 'DEMO01'; });
dump.activity = adm.activity||[];
dump.classes_pw = adm.classes||[];
dump.master = !!adm.master;
dump.counts = adm.counts||{};
}
/* اجتماعات الخدام (sv_meet) والأرشيف: كانوا ناقصين من النسخة خالص.
   sv_meet_get بيتحقق بباسورد أمناء الخدمة (MEM.amPass) مش بباسورد الأدمن،
   وأي فشل لازم يظهر في الرسالة — ممنوع catch فاضي في مسار النسخة. */
var jx = [], msFail = 0, msMonths = 0, arFail = 0;
function lastMonths(n){
var out = [], d = new Date();
for(var i = 0; i < n; i++){ var dd = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(dd.getFullYear() + '-' + p2(dd.getMonth() + 1)); }
return out;
}
var svc = (servant() || {}).code, amP = MEM.amPass || '';
if(amP){
var months = lastMonths(12);
msMonths = months.length;
months.forEach(function(m){
jx.push(rpc('sv_meet_get', { p_code: svc, p_pass: amP, p_ym: m }).then(function(r){
if(r && r.ok && r.rows){
dump.sv_meet = dump.sv_meet || [];
r.rows.forEach(function(x){ dump.sv_meet.push({ ym: m, sid: x.sid, item: x.item, box: x.box }); });
} else { msFail++; }
}).catch(function(){ msFail++; }));
});
}
jx.push(rpc('archive_list', { p_admin: adminPass() }).then(function(l){
if(Array.isArray(l)) dump.archive = l; else arFail = 1;
}).catch(function(){ arFail = 1; }));

return Promise.all(jx).then(function(){
/* الملف لازم يقول بنفسه إيه اللي مش جواه — عشان محدش يفتكره نسخة كاملة.
   (قبل كده كان بيتكتب بعد ما الملف اتنزّل، فكان بيطلع من غير القسم ده خالص) */
dump.not_included = [];
if(!amP) dump.not_included.push('اجتماعات الخدام — محتاجة باسورد أمناء الخدمة في نفس الجلسة');
if(arFail) dump.not_included.push('الأرشيف — النداء فشل وقت التصدير');
if(msFail) dump.not_included.push('اجتماعات الخدام — فشل في ' + ar(msFail) + ' من ' + ar(msMonths) + ' شهر');
var _real0 = (rows || []).filter(function(r){ return r && !isDemoClass(r.cls); });
var _miss0 = _real0.filter(function(r){ return r.failed; }).length;
if(_miss0) dump.not_included.push('فصول مش اتقرأت: ' + ar(_miss0) + ' من ' + ar(_real0.length));
download('نسخة-مدارس-الأحد-' + stageName(ADM_STAGE) + '-' + todayISO() + '.json', JSON.stringify(dump, null, 2), 'application/json');
done();
try{
localStorage.setItem('ss.lastBackup', JSON.stringify({
at: new Date().toISOString(), stage: ADM_STAGE, classes: read,
students: (dump.classes || []).reduce(function(a, c){ return a + ((c.students || []).length); }, 0),
notIncluded: (dump.not_included || []).length
}));
}catch(e){}
var msTxt = !amP
? 'اجتماعات الخدام: مش اتقرأت (محتاج باسورد أمناء الخدمة — افتح صفحة «أمناء الخدمة» مرة في نفس الجلسة وجرّب تاني)'
: (msFail ? ('اجتماعات الخدام: فشل في ' + ar(msFail) + ' من ' + ar(msMonths) + ' شهر') : ('اجتماعات الخدام: ' + ar((dump.sv_meet || []).length) + ' علامة'));
var arTxt = arFail ? 'الأرشيف: فشل' : ('الأرشيف: ' + ar((dump.archive || []).length) + ' عنصر');
var ex = ' · ' + msTxt + ' · ' + arTxt;
if(!adm) toast(read ? ('نسخة مرحلة ' + admStageName() + ' اتنزّلت — ' + ar(read) + ' فصل' + ex + '، بس من غير الخدام والسجل (التصريح انتهى — ادخل الأدمن تاني)') : ('نسخة مرحلة ' + admStageName() + ' ما نزلتش — مقدرتش أقرا الفصول، جرّب تاني'));
else {
/* العدّاد على نفس أساس read: من غير فصول الديمو، والفشل الحقيقي بس اللي بيتحسب ناقص */
var real = (rows || []).filter(function(r){ return r && !isDemoClass(r.cls); });
var tot = real.length;
var miss = real.filter(function(r){ return r.failed; }).length;
toast(read ? ('نسخة مرحلة ' + admStageName() + ' اتنزّلت — ' + ar(read) + ' من ' + ar(tot) + ' قسم' + ex + (miss ? (' — فيه ' + ar(miss) + ' قسم مش اتقرا، جرّب تاني') : '')) : ('نسخة مرحلة ' + admStageName() + ' ما نزلتش — مقدرتش أقرا الفصول، جرّب تاني'));
}
});
}).catch(function(){ done(); toast('مش قادر أجيب النسخة — جرّب تاني'); });
}, ADM_STAGE);
};
$('#adm-report').onclick = function(){ printReport(d); };
/* رسالة أبونا + تنبيهات الافتقاد: تحميل وأزرار */
try{ fmAdminLoad(); faAdminLoad(); }catch(e){}
if($('#fm-save')) $('#fm-save').onclick = function(){
var fb = $('#fm-save'), ta = $('#fm-body');
var v = ta ? String(ta.value || '').trim() : '';
if(!v){ toast('اكتب الرسالة الأول'); return; }
fb.disabled = true; fb.textContent = 'بيحفظ…';
rpc('father_msg_set', { p_admin:adminPass(), p_body:v }).then(function(ok){
fb.disabled = false; fb.textContent = 'حفظ الرسالة';
if(okTrue(ok)){ toast('اتحفظت الرسالة — ظاهرة دلوقتي لكل زائر', true); fmAdminLoad(); }
else toast('مش قادر أحفظ الرسالة — جرّب تاني');
}).catch(function(){ fb.disabled = false; fb.textContent = 'حفظ الرسالة'; toast('مش قادر أحفظ الرسالة — جرّب تاني'); });
};
if($('#fa-add')) $('#fa-add').onclick = function(){
var ab = $('#fa-add'), inp = $('#fa-body');
var v = inp ? String(inp.value || '').trim() : '';
if(!v){ toast('اكتب التنبيه الأول'); return; }
ab.disabled = true;
rpc('alert_add', { p_admin:adminPass(), p_week:null, p_body:v, p_by:((servant() || {}).name || '') }).then(function(r){
ab.disabled = false;
if(r && r.id){ if(inp) inp.value = ''; toast('اتضاف التنبيه'); faAdminLoad(); }
else toast('مش قادر أضيف التنبيه — جرّب تاني');
}).catch(function(){ ab.disabled = false; toast('مش قادر أضيف التنبيه — جرّب تاني'); });
};
try{
  if(!window.__excHook){ window.__excHook = 1;
  document.addEventListener('click', function(e){
    var b = (e.target && e.target.closest) ? e.target.closest('[data-exc]') : null;
    if(!b) return;
    var d = b.getAttribute('data-exc');
    b.disabled = true;
    var wasEx = isExceptional(d);
    var sel = document.querySelector('[data-excr="' + d + '"]');
    var r = sel ? sel.value : 'استثنائي';
    excSet(d, wasEx ? null : r).then(function(res){
      b.disabled = false;
      if(res === 'ok'){ toast(wasEx ? 'اتشالت العلامة — النسب رجعت' : ('اتعلّمت استثنائي (' + r + ') — مش هتتحسب في النسب')); }
      else { toast('ماحصلش — لازم باسورد الأدمن أو النت فصل'); }
      excRepaint();
      try{ renderClassSub(); }catch(e){}
    });
  });
  }
}catch(e){}
if($('#adm-backup2')) $('#adm-backup2').onclick = function(){ var b1 = $('#adm-backup'); if(b1 && b1.onclick) b1.onclick(); };
if($('#adm-month')) $('#adm-month').onclick = function(){ location.hash = '#/admin/month'; };
archLoad();
archPurgeInit();
recountFollowups();
}
/* ---------- الأرشيف: كل حذف بيتحفظ ٣٠ يوم ---------- */
var ARCH_KIND = { student:'مخدوم', servant:'خادم', weekly:'متابعة أسبوعية', followup:'افتقاد' };
function archLoad(){
var box = document.getElementById('arch-box');
if(!box) return;
rpc('archive_list', { p_admin:adminPass() }).then(function(list){
var box2 = document.getElementById('arch-box');
if(!box2) return;
if(!Array.isArray(list)){
/* رد مش قائمة معناه إن النداء ما نجحش — ما ينفعش نعرضه كإن الأرشيف فاضي */
var why = (list && (list.error || list.message)) ? String(list.error || list.message) : 'مش قادر أجيب الأرشيف — جرّب تحديث الصفحة';
box2.innerHTML = '<div class="banner wine">' + esc(why) + '</div>'; return;
}
/* الأرشيف كمان مقصور على مرحلة الأدمن — اللي مالوش فصل خالص بيفضل ظاهر */
list = list.filter(function(a){ return a && (!a.class_code || admInStage(a.class_code)); });
if(!list.length){ box2.innerHTML = '<div class="muted">الأرشيف فاضي — مفيش حاجة اتشالت في آخر 30 يوم.</div>'; return; }
box2.innerHTML = list.map(function(a){
var ex = a && a.expires_at ? new Date(a.expires_at).getTime() : 0;
var days = ex ? Math.max(0, Math.floor((ex - Date.now()) / 86400000)) : 0;
return '<div class="archrow">' +
'<div class="archmain">' +
'<div class="archtop"><span class="chip">' + esc(ARCH_KIND[a.kind] || a.kind || '') + '</span><b>' + esc(a.label || '—') + '</b></div>' +
'<div class="muted archmeta">' + esc(a.class_code ? classInfo(a.class_code).name : '—') + ' — اتشال ' + esc(fmtDT(a.deleted_at)) + ' — ' + (days > 0 ? 'باقي ' + ar(days) + ' يوم' : 'آخر يوم') + '</div>' +
'</div>' +
'<button class="btn small" data-arch="' + esc(a.id) + '" data-n="' + esc(a.label || '') + '">رجّعه</button>' +
'</div>';
}).join('') +
'<div class="muted" style="margin-top:8px">اللي باقي له «آخر يوم» هيتمسح نهائي بعد آخر 24 ساعة.</div>';
$$('#arch-box button[data-arch]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-arch'), nm = b.getAttribute('data-n');
askConfirm('رجوع من الأرشيف', 'هترجّع ' + nm + ' زي ما كان؟', 'رجّعه', function(){
b.disabled = true; b.textContent = 'بيرجّع…';
rpc('archive_restore', { p_admin:adminPass(), p_id:Number(id) }).then(function(r){
if(r && r.ok === true){ toast('رجع'); renderAdmin(); return; }
b.disabled = false; b.textContent = 'رجّعه';
toast(srvErr(r, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ b.disabled = false; b.textContent = 'رجّعه'; toast(errMsg(err)); });
});
};
});
}).catch(function(err){
var box3 = document.getElementById('arch-box');
if(box3) box3.innerHTML = '<div class="banner wine">' + esc(errMsg(err)) + '</div>';
});
}

/* ---------- تفريغ الأرشيف نهائيًا: تحقق على السيرفر + معاينة أعداد + تأكيد صريح ---------- */
var ARCH_PURGE_WORD = 'امسح نهائي';
function archPurgeInit(){
  var card = document.getElementById('arch-purge-card');
  if(!card) return;
  /* مش أدمن (أو مرحلة إعدادي) = الكارت مش بيبان أصلًا */
  if(ADM_STAGE === 'prep' || !adminPass()){ card.style.display = 'none'; return; }
  card.style.display = '';
  var info = document.getElementById('arch-purge-info');
  var btn = document.getElementById('arch-purge-btn');
  if(info) info.textContent = 'بيحسب الأعداد…';
  if(btn) btn.disabled = true;
  rpc('admin_archive_purge', { p_admin: adminPass(), p_mode: 'info' }).then(function(r){
    if(!r || r.ok !== true){
      if(info) info.textContent = 'مش قادر أجيب أعداد الأرشيف — ' + (srvErr(r, 'جرّب تحديث الصفحة'));
      return;
    }
    var c = r.counts || {};
    var total = Number(r.total || 0);
    if(info){
      info.innerHTML = total
        ? '<b>هيتمسح نهائيًا ' + ar(total) + ' عنصر</b> — ' + archBreak(c)
        : 'الأرشيف فاضي — مفيش حاجة تتفضّي.';
    }
    if(btn){
      btn.disabled = !total;
      btn.onclick = function(){ archPurgeAsk(c, total); };
    }
  }).catch(function(err){
    if(info) info.textContent = 'مش قادر أجيب أعداد الأرشيف — ' + errMsg(err);
  });
}
/* تفصيل الأعداد بكلام واضح — كل نوع موجود في الأرشيف بيتكتب باسمه */
var ARCH_PURGE_LABEL = { student:'مخدوم', servant:'خادم', weekly:'علامة متابعة', followup:'افتقاد', attendance:'حضور', other:'أخرى' };
function archBreak(c){
  var parts = [];
  Object.keys(c || {}).forEach(function(k){
    var n = Number(c[k] || 0); if(!n) return;
    parts.push(ar(n) + ' ' + (ARCH_PURGE_LABEL[k] || k));
  });
  return parts.length ? parts.join(' / ') : '—';
}
function archPurgeAsk(c, tot){
  var total = Number(tot || 0);
  if(!total){ toast('الأرشيف فاضي'); return; }
  modal('<h2 style="color:#9b1c1c;margin:0 0 10px">تفريغ الأرشيف نهائيًا</h2>' +
    '<p class="lead" style="margin:0 0 10px">هيتمسح <b>' + ar(total) + ' عنصر</b> نهائي: ' +
    archBreak(c) + '. ' +
    '<b>مش هيرجع تاني.</b></p>' +
    '<div class="field"><label>اكتب «' + ARCH_PURGE_WORD + '» عشان تأكّد</label>' +
    '<input id="apg-word" autocomplete="off" placeholder="' + ARCH_PURGE_WORD + '"></div>' +
    '<div class="row" style="margin-top:12px">' +
    '<button class="btn" id="apg-go" disabled style="background:#9b1c1c;border-color:#9b1c1c;color:#fff">امسح نهائيًا</button>' +
    '<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>' +
    '<div class="muted" id="apg-msg" style="margin-top:8px"></div>');
  var w = document.getElementById('apg-word');
  var go = document.getElementById('apg-go');
  var msg = document.getElementById('apg-msg');
  if(w && go){
    w.oninput = function(){ go.disabled = (w.value.trim() !== ARCH_PURGE_WORD); };
    w.focus();
  }
  if(go) go.onclick = function(){
    go.disabled = true; go.textContent = 'بيمسح…';
    rpc('admin_archive_purge', { p_admin: adminPass(), p_mode: 'purge', p_confirm: ARCH_PURGE_WORD }).then(function(r){
      if(r && r.ok === true){
        closeModal();
        toast('اتفضّى نهائي — ' + ar(Number(r.total||0)) + ' عنصر اتمسحوا خلاص');
        renderAdmin();
        return;
      }
      go.disabled = false; go.textContent = 'امسح نهائيًا';
      if(msg) msg.textContent = srvErr(r, 'ماحصلش المسح — جرّب تاني');
    }).catch(function(err){
      go.disabled = false; go.textContent = 'امسح نهائيًا';
      if(msg) msg.textContent = errMsg(err);
    });
  };
}
function askRange(cb){
var t = todayISO();
var t0 = floorDate(t.slice(0,8) + '01');
modal('<h2>تقرير الشهر للطباعة</h2><p class="lead">اختار الفترة اللي عايز تطبعها.</p>' +
'<div class="kv" style="margin-top:10px"><div><span>من تاريخ</span><input id="rg-from" type="date" min="' + LAUNCH_DATE + '" value="' + t0 + '"></div>' +
'<div><span>لحد تاريخ</span><input id="rg-to" type="date" min="' + LAUNCH_DATE + '" value="' + t + '"></div></div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="rg-ok">اطبع التقرير</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
var o = $('#rg-ok');
if(o) o.onclick = function(){
var f = $('#rg-from').value, tt = $('#rg-to').value;
if(!f || !tt){ toast('اختار التاريخين'); return; }
f = floorDate(f);
if(tt < f) tt = f;
if(tt < LAUNCH_DATE){ toast('الموقع بدأ ' + arDate(LAUNCH_DATE) + ' — مفيش بيانات قبل كده'); return; }
if(f < LAUNCH_DATE) f = LAUNCH_DATE;
closeModal(); cb(f, tt);
};
}
/* ---------- تجميع بيانات كل الفصول (نسخة احتياطية + تقرير) ---------- */
/* تصريح المرحلة نفسها: إعدادي بتصريح إعدادي وابتدائي بتصريح ابتدائي */
function stageTok(stage){ if(!stage) return adminPass(); return ADMIN_TOKS[stage] || null; }
function allClassData(cb, stage){
var combos = [];
CFG.classes.forEach(function(c){
if(stage && (c.stage || 'primary') !== stage) return;
if(c.split && !c.mixReports){ SECTIONS.forEach(function(sec){ combos.push([c.code, sec.code]); }); }
else combos.push([c.code, null]);
});
/* كل الفصول بتتجاب مع بعض (مش واحدة ورا التانية) — نفس النتيجة بنفس الترتيب،
   بس الوقت بقى وقت أبطأ نداء واحد بدل مجموع النداءات كلها. */
var out = new Array(combos.length), done = 0;
if(!combos.length){ cb(out); return; }
combos.forEach(function(pair, idx){
var cc = pair[0], sc = pair[1];
rpc('admin_class_view', secArg({ p_atok:stageTok(stage), p_class:cc, p_section:sc })).then(function(d){
out[idx] = { cls:cc, sec:sc, data:d || null };
}).catch(function(){
out[idx] = { cls:cc, sec:sc, data:null, failed:1 };
}).then(function(){
done++;
if(done >= combos.length) cb(out);
});
});
}
function isDemoClass(c){ return String(c || '') === 'demo'; }
/* ---------- تجميع بيانات التقرير ---------- */
function buildReport(from, to, cb, stage){
allClassData(function(rows){
var any = (rows || []).some(function(r){ return r && r.data; });
if(!any){ cb(null); return; }
var f = floorDate(from), t = String(to).slice(0,10);
if(t < f) t = f;
var today = todayISO();
var stop = t < today ? t : today;
function countFri(a, b){
if(!a || !b || a > b) return 0;
var d = new Date(+a.slice(0,4), +a.slice(5,7)-1, +a.slice(8,10));
var e = new Date(+b.slice(0,4), +b.slice(5,7)-1, +b.slice(8,10));
var n = 0;
while(d <= e){
var kk = d.getFullYear() + '-' + p2(d.getMonth()+1) + '-' + p2(d.getDate());
if(d.getDay() === 5 && !isSkippedDay(kk)) n++;
d.setDate(d.getDate()+1);
}
return n;
}
var byClass = {}, absentees = [], topList = [], fus = [], allDays = {}, missing = [];
var cal = {};
(function(){
var y = +f.slice(0,4), m = +f.slice(5,7), y2 = +t.slice(0,4), m2 = +t.slice(5,7);
while(y < y2 || (y === y2 && m <= m2)){
monthFridays(y + '-' + p2(m)).forEach(function(d){ if(d >= f && d <= t) cal[d] = 1; });
m++; if(m > 12){ m = 1; y++; }
}
})();
function gOf(r, st){
if(!isSplitCls(r.cls)) return 'all';
if(r.sec === 'boys' || r.sec === 'girls') return r.sec;
if(st && (st.section === 'boys' || st.section === 'girls')) return st.section;
return 'unk';
}
rows.forEach(function(r){
if(!r || isDemoClass(r.cls)) return;
if(!r.data){ missing.push({ cls:r.cls, sec:r.sec || null }); return; }
var sts = (r.data.students||[]).filter(function(x){ return !isDemoClass(x.class_code); });
var byId = {}; sts.forEach(function(st){ byId[st.id] = st; });
var wc = mbWeeklyCounts(r.data.weekly, f, t, function(d){ return !!cal[d]; });
var marks = wc.marks, daySet = wc.daySet;
Object.keys(daySet).forEach(function(d){ allDays[d] = 1; });
var days = Object.keys(daySet).sort();
var c = byClass[r.cls] = byClass[r.cls] || { class_code:r.cls, groups:{}, students:0, present:0, absent:0, expected:0, daySet:{} };
days.forEach(function(d){ c.daySet[d] = 1; });
var buckets = {};
sts.forEach(function(st){ var g = gOf(r, st); (buckets[g] = buckets[g] || []).push(st); });
Object.keys(buckets).forEach(function(g){
var grp = c.groups[g] = c.groups[g] || { g:g, students:0, present:0, absent:0, expected:0, daySet:{} };
days.forEach(function(d){ grp.daySet[d] = 1; });
buckets[g].forEach(function(st){
var reg = st.created_at ? String(st.created_at).slice(0,10) : f;
var denom = 0;
for(var i = 0; i < days.length; i++){ if(days[i] >= reg) denom++; }
var rec = marks[st.id] || { m:0, t:0, s:0 };
var ab = Math.max(0, denom - rec.s);
grp.students++; grp.present += rec.s; grp.absent += ab; grp.expected += denom;
c.students++; c.present += rec.s; c.absent += ab; c.expected += denom;
if(ab > 0) absentees.push({ name:st.name, class_code:r.cls, sec:g, absent:ab });
var pts = rec.m + rec.t + rec.s;
if(pts > 0) topList.push({ name:st.name, class_code:r.cls, sec:g, m:rec.m, t:rec.t, s:rec.s, pts:pts });
});
});
(r.data.followups||[]).forEach(function(x){
var wk = String(x.week || '').slice(0,10);
if(!wk || wk < f || wk > t) return;
if(!cal[wk]) return;
var st = byId[x.sid];
fus.push({ week:wk, name:st ? st.name : '—', class_code:r.cls, sec:(st ? gOf(r, st) : (r.sec || 'unk')), kind:x.kind || '', note:x.note || '', outcome:x.outcome || '', by:x.by || '' });
});
});
var GORD = { girls:0, boys:1, unk:2 };
var classes = Object.keys(byClass).map(function(k){
var c = byClass[k];
c.days = Object.keys(c.daySet).length;
c.pct = c.expected > 0 ? Math.round(c.present * 100 / c.expected) : null;
c.list = Object.keys(c.groups).map(function(g){
var grp = c.groups[g];
grp.class_code = c.class_code;
grp.days = Object.keys(grp.daySet).length;
grp.pct = grp.expected > 0 ? Math.round(grp.present * 100 / grp.expected) : null;
return grp;
}).sort(function(a, b){
var ga = GORD[a.g] == null ? 3 : GORD[a.g], gb = GORD[b.g] == null ? 3 : GORD[b.g];
return ga - gb;
});
c.unk = (c.groups.unk || {}).students || 0;
return c;
}).sort(function(a, b){
var pa = a.pct == null ? -1 : a.pct, pb = b.pct == null ? -1 : b.pct;
if(pb !== pa) return pb - pa;
return a.class_code < b.class_code ? -1 : 1;
});
var groups = [];
classes.forEach(function(c){ c.list.forEach(function(g){ groups.push(g); }); });
absentees.sort(function(a, b){ return b.absent - a.absent; });
topList.sort(function(a, b){ return (b.pts - a.pts) || (b.s - a.s) || (b.m - a.m); });
/* نفس استثناء الافتقاد اللي في الشاشة: 11/12 مش محسوبة، عشان التقرير والشاشة يقولوا نفس الرقم */
fus = fus.filter(function(x){ return !isFolSkippedDay(x.week); });
fus.sort(function(a, b){ return a.week < b.week ? 1 : (a.week > b.week ? -1 : 0); });
/* رقم التقرير = عدد الصفوف المعروضة بالظبط */
/* التقرير يعرض كل سجلات الافتقاد في الفترة — مفيش قص. التقسيم على صفحات A4 بيتعامل مع العدد. */
var students = classes.reduce(function(s, c){ return s + c.students; }, 0);
var unkStudents = classes.reduce(function(s, c){ return s + c.unk; }, 0);
cb({
from: f, to: t, stop: stop,
expected: countFri(f, stop),
recorded: Object.keys(allDays).sort(),
classes: classes,
groups: groups,
missing: missing,
unkStudents: unkStudents,
absentees: absentees.slice(0, 10),
absentTotal: absentees.length,
top: topList.slice(0, 5),
followups: fus,
followTotal: fus.length,
students: students,
stage: (stage || 'primary')
});
}, (stage || 'primary'));
}
/* ---------- بناء مستند الطباعة (A4) ---------- */
function rptPctTxt(p){ return p == null ? '—' : ar(p) + '%'; }
function rptDocHtml(rep, meta){
meta = meta || {};
var cname = function(code){ return (classInfo(code) || {}).name || code || '—'; };
var glabel = function(code, g){
var n = cname(code);
if(g === 'boys') return n + ' أولاد';
if(g === 'girls') return n + ' بنات';
return n;
};
var cls = rep.classes || [];
var grps = [];
cls.forEach(function(c){
if(c.list && c.list.length){ c.list.forEach(function(g){ grps.push(g); }); }
else { grps.push({ g:'unk', class_code:c.class_code, students:c.students, present:c.present, absent:c.absent, expected:c.expected, days:c.days, pct:c.pct }); }
});
var withData = grps.filter(function(g){ return g.pct != null; }).slice().sort(function(a, b){ return b.pct - a.pct; });
var best = withData.length ? withData[0] : null;
var worst = withData.length > 1 ? withData[withData.length - 1] : null;
var totPresent = cls.reduce(function(s, c){ return s + c.present; }, 0);
var totExp = cls.reduce(function(s, c){ return s + c.expected; }, 0);
var totPct = totExp > 0 ? Math.round(totPresent * 100 / totExp) : null;
var recN = (rep.recorded || []).length;
var nBoys = 0, nGirls = 0, nUnk = 0;
grps.forEach(function(g){
if(g.g === 'boys') nBoys += g.students;
else if(g.g === 'girls') nGirls += g.students;
else nUnk += g.students;
});
var gen = meta.at || new Date();
var by = meta.by || 'مشرف الموقع';
var units = [];

units.push({ t:'block', html:
'<div class="rcov">' +
'<div class="rch">كنيسة العذراء مريم برك الخيام</div>' +
'<div class="rsi">مدارس الأحد · madaraesalahad.github.io</div>' +
'<h1 class="rti">تقرير الحضور والغياب</h1>' +
'<div class="rper">المرحلة: <b>' + stageName(rep.stage) + '</b></div>' +
'<div class="rper">الفترة: من <b>' + esc(arDate(rep.from)) + '</b> إلى <b>' + esc(arDate(rep.to)) + '</b>' +
(rep.stop && rep.to && rep.stop < rep.to ? ' — والجمعات محسوبة لحد <b>' + esc(arDate(rep.stop)) + '</b>' : '') + '</div>' +
'<div class="rmeta">' +
'<div><span>عدد الجمعات في الفترة</span><b>' + ar(rep.expected) + '</b></div>' +
'<div><span>جمعات اتسجل فيها حضور</span><b>' + ar(recN) + '</b></div>' +
'<div><span>المخدومين</span><b>' + ar(rep.students) + '</b></div>' +
'</div>' +
'<div class="rwho">اتولّد آليًا من الموقع في ' + esc(fmtDT(gen.toISOString())) + ' — اتصدّر بواسطة: <b>' + esc(by) + '</b></div>' +
'</div>' });

var sumLines = [];
sumLines.push('من ' + esc(arDate(rep.from)) + ' لحد ' + esc(arDate(rep.stop || rep.to)) + ' فيها <b>' + friCountTxt(rep.expected) + '</b>، واتسجل حضور في <b>' + ar(recN) + '</b> منهم.' + ((rep.stop && rep.to && rep.stop < rep.to) ? ' (الجمعات اللي لسه مجتش مش بتتحسب.)' : ''));
sumLines.push('عدد المخدومين <b>' + ar(rep.students) + '</b>، ونسبة الحضور الكلية <b>' + rptPctTxt(totPct) + '</b> من العلامات المتوقعة في الجمعات المسجّلة.');
if(nBoys + nGirls > 0){
var parts = [];
if(nGirls) parts.push('بنات <b>' + ar(nGirls) + '</b>');
if(nBoys) parts.push('أولاد <b>' + ar(nBoys) + '</b>');
sumLines.push('التوزيع: ' + parts.join(' · ') + (nUnk ? ' · جنسهم مش مسجّل <b>' + ar(nUnk) + '</b>' : '') + '.');
} else if(nUnk){
sumLines.push('الجنس مش مسجّل في بيانات الفصول دي، فالمخدومين معروضين بإجمالي الفصل من غير تقسيم.');
}
if(best && worst){
sumLines.push('أعلى نسبة حضور خدمة: <b>' + esc(glabel(best.class_code, best.g)) + '</b> (' + rptPctTxt(best.pct) + ') — أقل نسبة حضور خدمة: <b>' + esc(glabel(worst.class_code, worst.g)) + '</b> (' + rptPctTxt(worst.pct) + ').');
} else if(best){
sumLines.push('القسم اللي فيه بيانات: <b>' + esc(glabel(best.class_code, best.g)) + '</b> (' + rptPctTxt(best.pct) + ').');
} else {
sumLines.push('مفيش حضور متسجل في الفترة دي، فمفيش نسب تتحسب.');
}
units.push({ t:'block', html: '<h2 class="rh2">ملخص تنفيذي</h2><ul class="rsum">' + sumLines.map(function(l){ return '<li>' + l + '</li>'; }).join('') + '</ul>' });

function rowHtml(label, students, days, present, absent, pct, sub){
return '<tr' + (sub ? ' class="rsub"' : '') + '><td class="rn">' + esc(label) + '</td><td>' + ar(students) + '</td><td>' + ar(days) + '</td>' +
'<td>' + (days ? ar(present) : '<span class="rnd">—</span>') + '</td><td>' + (days ? ar(absent) : '<span class="rnd">—</span>') + '</td>' +
'<td class="rb">' + (pct == null ? '<span class="rnd">—</span>' : ar(pct) + '%') + '</td></tr>';
}
units.push({ t:'block', html: '<h2 class="rh2">ملخص الفصول والأقسام</h2>' });
var rows = [];
cls.forEach(function(c){
if(c.list && c.list.length){
c.list.forEach(function(g){ rows.push(rowHtml(glabel(c.class_code, g.g), g.students, g.days, g.present, g.absent, g.pct, false)); });
if(c.list.length > 1){ rows.push(rowHtml('إجمالي ' + cname(c.class_code), c.students, c.days, c.present, c.absent, c.pct, true)); }
} else {
rows.push(rowHtml(cname(c.class_code), c.students, c.days, c.present, c.absent, c.pct, false));
}
});
units.push({ t:'table', head: '<tr><th scope="col">الفصل / القسم</th><th scope="col">مخدومين</th><th scope="col">جمعات مسجّلة</th><th scope="col">حاضر</th><th scope="col">غايب</th><th scope="col">نسبة حضور الخدمة</th></tr>',
rows: rows });
units.push({ t:'block', html: '<p class="rnote">النسبة = حاضر ÷ (حاضر + غايب). المخدوم اللي اتسجل بعد الجمعات المسجّلة مبيتحسبش في المقام.</p>' });

var bars = grps.map(function(g){
var w = g.pct == null ? 0 : Math.max(0, Math.min(100, g.pct));
return '<div class="rbar"><span class="rl">' + esc(glabel(g.class_code, g.g)) + '</span>' +
'<span class="rtrack"><i style="width:' + w + '%"></i></span>' +
'<span class="rv">' + (g.pct == null ? '—' : ar(g.pct) + '%') + '</span></div>';
}).join('');
var notes = ['النسبة بتتحسب من الجمعات اللي اتسجل فيها حضور فعلًا، مش من كل جمعات الشهر. «—» يعني مفيش بيانات مسجلة للقسم في الفترة.'];
/* الجمعات المتشالة من الشهر: لازم تتقال في الورق كمان، مش في الشاشة بس */
(function(){
var sk = [], y = +String(rep.from).slice(0,4), mo = +String(rep.from).slice(5,7);
var y2 = +String(rep.stop || rep.to).slice(0,4), mo2 = +String(rep.stop || rep.to).slice(5,7);
if(!y || !mo || !y2 || !mo2) return;
while(y < y2 || (y === y2 && mo <= mo2)){
skippedInMonth(y + '-' + p2(mo)).forEach(function(d){ sk.push(d); });
mo++; if(mo > 12){ mo = 1; y++; }
}
if(sk.length){ notes.push('الجمعات دي مش محسوبة في التقرير لأنها متشالة من الشهر: <b>' + sk.map(function(x){ return esc(arDate(new Date(x + 'T12:00:00'))); }).join('، ') + '</b>.'); }
})();
if(nUnk){
var unkNames = [];
cls.forEach(function(c){ if(c.unk) unkNames.push(cname(c.class_code) + ' (' + ar(c.unk) + ')'); });
notes.push('فيه <b>' + ar(nUnk) + '</b> مخدوم مالهمش جنس مسجّل في البيانات — ' + esc(unkNames.join('، ')) + ' — وعرضتهم بإجمالي الفصل من غير ما أوزعهم على قسم.');
}
if(rep.missing && rep.missing.length){
var missNames = rep.missing.map(function(m){ return glabel(m.cls, m.sec || 'unk'); });
notes.push('أقسام مفيش لها بيانات راجعة في التقرير: ' + esc(missNames.join('، ')) + '.');
}
units.push({ t:'block', html: '<h2 class="rh2">نسبة الحضور لكل قسم</h2><div class="rchart">' + bars + '</div>' +
'<p class="rnote">' + notes.join('<br>') + '</p>' });

units.push({ t:'block', html: '<h2 class="rh2">أكثر غياب</h2>' });
if(rep.absentees && rep.absentees.length){
units.push({ t:'table', head:'<tr><th scope="col">الاسم</th><th scope="col">الفصل / القسم</th><th scope="col">جمعات غايب</th></tr>',
rows: rep.absentees.map(function(a){
return '<tr><td class="rn">' + esc(a.name) + '</td><td>' + esc(glabel(a.class_code, a.sec)) + '</td><td>' + ar(a.absent) + '</td></tr>';
}) });
units.push({ t:'block', html: '<p class="rnote">أعلى ' + ar(rep.absentees.length) + ' حالات من إجمالي ' + kidN(rep.absentTotal) + ' عندهم غياب في الفترة.</p>' });
} else {
units.push({ t:'block', html: '<p class="rnote">مفيش غياب متسجل في الفترة دي 👌</p>' });
}

units.push({ t:'block', html: '<h2 class="rh2">أفضل المخدومين</h2>' });
if(rep.top && rep.top.length){
units.push({ t:'table', head:'<tr><th scope="col">#</th><th scope="col">الاسم</th><th scope="col">الفصل / القسم</th><th scope="col">قداس</th><th scope="col">خدمة</th><th scope="col">النقاط</th></tr>',
rows: rep.top.map(function(s, i){
return '<tr><td>' + ar(i + 1) + '</td><td class="rn">' + esc(s.name) + '</td><td>' + esc(glabel(s.class_code, s.sec)) + '</td><td>' + ar(s.m) + '</td><td>' + ar(s.s) + '</td><td class="rb">' + ar(s.pts) + '</td></tr>';
}) });
units.push({ t:'block', html: '<p class="rnote">النقاط = مجموع علامات القداس والخدمة والتحضير في الجمعات المسجّلة خلال الفترة.</p>' });
} else {
units.push({ t:'block', html: '<p class="rnote">مفيش علامات متابعة متسجلة في الفترة، فمفيش ترتيب للمخدومين.</p>' });
}

units.push({ t:'block', html: '<h2 class="rh2">الافتقاد والمتابعة</h2>' });
units.push({ t:'block', html: '<p class="rline">عدد زيارات/اتصالات الافتقاد المسجلة في الفترة: <b>' + ar(rep.followTotal) + '</b></p>' });
if(rep.followups && rep.followups.length){
units.push({ t:'table', head:'<tr><th scope="col">التاريخ</th><th scope="col">الاسم</th><th scope="col">الفصل / القسم</th><th scope="col">النوع</th><th scope="col">النتيجة</th></tr>',
rows: rep.followups.map(function(x){
var kind = x.kind === 'phone' ? 'تليفوني' : (x.kind === 'home' ? 'منزلي' : '—');
return '<tr><td>' + esc(arDate(x.week)) + '</td><td class="rn">' + esc(x.name) + '</td><td>' + esc(glabel(x.class_code, x.sec)) + '</td><td>' + kind + '</td><td class="rnt">' + esc([folOutLabel(x.outcome), String(x.note || '').trim()].filter(Boolean).join(' — ') || '—') + '</td></tr>';
}) });
} else {
/* الجمعات المستثناة من الافتقاد بس (مش من الشهر كله) — لازم تتقال،
   وإلا القارئ يفهم إن محدش سجّل حاجة خالص */
var _fsk = [];
(function(){
var lo = String(rep.from).slice(0,10), hi = String(rep.stop || rep.to).slice(0,10);
var y = +lo.slice(0,4), mo = +lo.slice(5,7), y2 = +hi.slice(0,4), mo2 = +hi.slice(5,7);
if(!y || !mo || !y2 || !mo2) return;
while(y < y2 || (y === y2 && mo <= mo2)){
skippedInMonth(y + '-' + p2(mo), true).forEach(function(d){
if(d >= lo && d <= hi && !isSkippedDay(d) && _fsk.indexOf(d) < 0) _fsk.push(d);
});
mo++; if(mo > 12){ mo = 1; y++; }
}
})();
var _fskTxt = _fsk.map(function(d){ return ar(+d.slice(8,10)) + '/' + ar(+d.slice(5,7)); });
units.push({ t:'block', html: '<p class="rnote">مفيش افتقاد متسجل في الفترة دي' +
(_fskTxt.length === 1 ? (' — وجمعة ' + _fskTxt[0] + ' مستثناة من الافتقاد.') :
(_fskTxt.length > 1 ? (' — والجمعات دي مستثناة من الافتقاد: ' + _fskTxt.join('، ') + '.') : '.')) + '</p>' });
}

var unitsJson = JSON.stringify(units).replace(/<\/script/gi, '<\\/script');
var pagSrc = rptPaginate.toString();
var docScript = '(function(){var UNITS=' + unitsJson + ';var RPT=' + pagSrc + ';' +
'var pages=RPT(UNITS);var root=document.getElementById("rroot");' +
'root.innerHTML=pages.map(function(inner,i){return \'<section class="rpg"><div class="rbody">\'+inner+\'</div>' +
'<div class="rfoot"><span>تقرير آلي من موقع مدارس الأحد — كنيسة العذراء مريم برك الخيام</span>' +
'<span>صفحة \'+(i+1)+\' من \'+pages.length+\'</span></div></section>\';}).join("");' +
'window.addEventListener("load",function(){setTimeout(function(){try{if(!window.AndroidHost)window.print()}catch(e){}},450)});})();';
var css = ''
+ '@page{size:A4;margin:0}'
+ '*{box-sizing:border-box}'
+ 'html,body{margin:0;padding:0}'
+ 'body{background:#e9edf2;color:#1f1b16;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;direction:rtl}'
+ '.rwrap{padding:8mm 0}'
+ '.rpg{position:relative;width:210mm;height:297mm;padding:14mm 13mm 22mm;background:#fff;margin:0 auto 8mm;box-shadow:0 2px 12px rgba(0,0,0,.14);overflow:hidden}'
+ '.rbody{height:100%;overflow:hidden}'
+ '.rfoot{position:absolute;bottom:9mm;left:13mm;right:13mm;display:flex;justify-content:space-between;gap:6mm;align-items:center;font-size:8.4pt;color:#6f6657;border-top:.35mm solid #e4dbc9;padding-top:2.2mm}'
+ '.rcov{border:.5mm solid #d9cfb9;border-radius:4mm;padding:10mm 9mm;background:linear-gradient(180deg,#fbf8f1,#fff)}'
+ '.rch{font-size:13pt;font-weight:800;color:#1f4f8b;letter-spacing:.2px}'
+ '.rsi{font-size:9.5pt;color:#6f6657;margin-top:1.5mm}'
+ '.rti{font-size:24pt;margin:9mm 0 4mm;color:#16396a;font-weight:900}'
+ '.rper{font-size:11.5pt;color:#2b2620}'
+ '.rmeta{display:flex;gap:4mm;margin-top:7mm;flex-wrap:wrap}'
+ '.rmeta>div{flex:1 1 40mm;border:.35mm solid #e4dbc9;border-radius:3mm;padding:3.5mm 4mm;background:#fff}'
+ '.rmeta span{display:block;font-size:8.6pt;color:#6b6252;margin-bottom:1.5mm}'
+ '.rmeta b{font-size:15pt;color:#1f4f8b}'
+ '.rwho{margin-top:8mm;font-size:9pt;color:#6f6657;border-top:.35mm dashed #ddd3bf;padding-top:3mm}'
+ '.rh2{font-size:13pt;color:#16396a;margin:0 0 3mm;padding-bottom:1.8mm;border-bottom:.45mm solid #e4dbc9}'
+ '.rsum{margin:0 0 4mm;padding-inline-start:5mm;font-size:10.5pt;line-height:1.9}'
+ '.rline{font-size:10.5pt;margin:0 0 3mm}'
+ '.rnote{font-size:8.8pt;color:#5f5748;margin:2.5mm 0 0;line-height:1.7}'
+ 'table.rt{width:100%;border-collapse:collapse;margin:0 0 3mm;table-layout:fixed}'
+ 'table.rt th{background:#f4efe2;color:#4a4237;font-size:9pt;font-weight:800;padding:2.4mm 2mm;border:.3mm solid #e0d7c3;text-align:center}'
+ 'table.rt td{font-size:9.5pt;padding:2.2mm 2mm;border:.3mm solid #ece4d4;text-align:center;color:#2b2620}'
+ 'table.rt td.rn{text-align:right;font-weight:700}'
+ 'table.rt td.rb{font-weight:800;color:#1f4f8b}'
+ 'table.rt td.rnt{text-align:right;font-size:8.8pt;color:#5a5145;white-space:normal;word-break:break-word}'
+ 'table.rt tbody tr:nth-child(even) td{background:#fcfaf4}'
+ '.rnd{color:#a99f8c}'
+ 'table.rt tr.rsub td{background:#f4efe2;font-weight:800;color:#16396a}'
+ 'table.rt tr.rsub td.rn{font-weight:800}'
+ '.rchart{margin:1mm 0 0}'
+ '.rbar{display:flex;align-items:center;gap:3mm;margin-bottom:2.6mm}'
+ '.rl{flex:0 0 34mm;font-size:9.5pt;font-weight:700;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+ '.rtrack{flex:1 1 auto;height:5.6mm;background:#eee9dd;border-radius:2.8mm;overflow:hidden;display:block}'
+ '.rtrack i{display:block;height:100%;background:linear-gradient(90deg,#2a6cb5,#1f4f8b);border-radius:2.8mm}'
+ '.rv{flex:0 0 16mm;font-size:9.5pt;font-weight:800;color:#1f4f8b;text-align:left}'
+ '.rbtn{position:fixed;inset-block-start:6mm;inset-inline-start:6mm;z-index:9;background:#1f4f8b;color:#fff;border:0;border-radius:3mm;padding:3mm 5mm;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)}'
+ '@media screen and (max-width:820px){.rwrap{zoom:.44}.rbtn{zoom:1}}'
+ '@media print{body{background:#fff}.rwrap{padding:0}.rpg{margin:0;box-shadow:none;break-after:page;page-break-after:always}.rpg:last-child{break-after:auto;page-break-after:auto}.rbtn{display:none!important}}';

return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
'<meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">' +
'<title>تقرير الحضور والغياب — ' + esc(arDate(rep.from)) + ' إلى ' + esc(arDate(rep.to)) + '</title>' +
'<style>' + fontFaceCss() + '</style>' +
'<style>' + css + '</style></head><body>' +
'<button class="rbtn" onclick="window.print()">طباعة / حفظ PDF</button>' +
'<div class="rwrap" id="rroot"></div>' +
'<script>' + docScript + '<\/script>' +
'</body></html>';

}
/* ---------- تقسيم المحتوى على صفحات A4 ---------- */
function rptPaginate(units){
var PH = 297, PADT = 14, PADB = 22, PADX = 13;
var mm = 3.7795275591;
var W = (210 - PADX * 2) * mm;
var H = (PH - PADT - PADB) * mm - 26;
var box = document.createElement('div');
box.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;width:' + W + 'px;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;font-size:16px;';
document.body.appendChild(box);
var pages = [], cur = document.createElement('div');
cur.style.overflow = 'hidden';
box.appendChild(cur);
function pageH(){ return cur.getBoundingClientRect().height; }
function next(){ pages.push(cur.innerHTML); cur = document.createElement('div'); cur.style.overflow = 'hidden'; box.appendChild(cur); }
function addBlock(html){
if(html.indexOf('<h2') === 0 && pageH() > H - 30 * mm){ next(); }
var d = document.createElement('div');
d.innerHTML = html;
cur.appendChild(d);
if(pageH() > H && cur.childNodes.length > 1){ cur.removeChild(d); next(); cur.appendChild(d); }
}
function addTable(head, rows){
var i = 0;
while(i < rows.length){
var t = document.createElement('table');
t.className = 'rt';
var th = document.createElement('thead'); th.innerHTML = head; t.appendChild(th);
var tb = document.createElement('tbody'); t.appendChild(tb);
cur.appendChild(t);
var placed = 0;
while(i < rows.length){
var tr = document.createElement('tr'); tr.innerHTML = rows[i]; tb.appendChild(tr);
if(pageH() > H){
tb.removeChild(tr);
if(placed === 0){ tb.appendChild(tr); i++; placed++; }
break;
}
i++; placed++;
}
if(i < rows.length){ next(); }
}
}
units.forEach(function(u){ if(u.t === 'table') addTable(u.head, u.rows || []); else addBlock(u.html); });
pages.push(cur.innerHTML);
document.body.removeChild(box);
return pages.length ? pages : [''];
}
function printReport(d){
askRange(function(from, to){
/* نفتح النافذة فورًا في نفس ضغطة المستخدم (المتصفح بيسقط صلاحية الفتح بعد ~5 ثواني)، ونكتب فيها مؤشر تحميل، وبعدين نكتب التقرير لما البيانات تجهز */
var w = null;
try{ w = window.open('', '_blank'); }catch(e){ w = null; }
if(w){
try{
w.document.open();
w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content"><title>بيتجهّز التقرير…</title><style>body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;background:#f7f4ec;color:#22303f;margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.b{padding:26px 20px}.sp{width:34px;height:34px;margin:0 auto 16px;border:4px solid #e2dbc9;border-top-color:#1f4f8b;border-radius:50%;animation:r 1s linear infinite}@keyframes r{to{transform:rotate(360deg)}}p{margin:0;font-size:15px;font-weight:700;line-height:1.9}</style></head><body><div class="b"><div class="sp"></div><p>بيتجهّز التقرير…</p><p style="font-size:12.5px;font-weight:600;color:#6b6353">استنى لحد ما البيانات تخلص، وبعدها هتلاقي زرار الطباعة.</p></div></body></html>');
w.document.close();
}catch(e){}
}else{ toast('المتصفح منع فتح النافذة — هنجهّز التقرير وأديك زرار يفتحه'); }
buildReport(from, to, function(rep){
if(!rep){ if(w && !w.closed){ try{ w.close(); }catch(e){} } toast('مش قادر أجيب التقرير — جرّب تاني'); return; }
var by = (servant() || {}).name || (d && d.master ? 'الأدمن الرئيسي' : 'مشرف الموقع');
var html = rptDocHtml(rep, { by: by, at: new Date() });
if(w && !w.closed){ w.document.open(); w.document.write(html); w.document.close(); return; }
reportFallback(html);
}, ADM_STAGE);
});
}
/* لو النافذة اتقفلت أو المتصفح منعها: نحتفظ بالتقرير ونعرض زرار يفتحه بضغطة جديدة */
var _rptHtml = '';
function reportFallback(html){
_rptHtml = html;
modal('<h2>التقرير جاهز</h2><p class="lead">نافذة الطباعة اتقفلت قبل ما التقرير يجهز. دوس الزرار عشان تفتحه.</p><div class="row" style="margin-top:14px"><button class="btn primary" id="rp-open">افتح التقرير للطباعة</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
var b = $('#rp-open');
if(b) b.onclick = function(){
var nw = window.open('', '_blank');
if(!nw){ toast('المتصفح منع فتح صفحة الطباعة'); return; }
nw.document.open(); nw.document.write(_rptHtml); nw.document.close();
closeModal();
};
}


/* ===== MB REPORT START ===== */
function isSplitCls(code){ var ci = classInfo(code || (typeof MEM !== 'undefined' && MEM && MEM.cls)); return !!(ci && ci.split); }
/* ================= التقرير الشهري الشامل — منطق التقرير ================= */
var MB_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function mbP2(n){ return (n < 10 ? '0' : '') + n; }
function mbEsc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
function mbAr(n){ return String(n == null ? '' : n); }
function mbToday(){ return (typeof todayISO === 'function') ? todayISO() : (function(){ var d = new Date(); return d.getFullYear() + '-' + mbP2(d.getMonth()+1) + '-' + mbP2(d.getDate()); })(); }
function mbSkipped(d){ return (typeof isSkippedDay === 'function') ? isSkippedDay(d) : false; }
function mbClassList(){ return (typeof CFG !== 'undefined' && CFG.classes) ? CFG.classes : []; }
function mbClassName(code){ if(typeof classInfo === 'function'){ return (classInfo(code) || {}).name || code; } return code; }
function mbIsDemo(c){ return String(c || '') === 'demo'; }
function mbSecName(sec){ return sec === 'boys' ? 'أولاد' : (sec === 'girls' ? 'بنات' : ''); }
/* ===== قاعدة واحدة للصفوف المكررة في «المتابعة الأسبوعية»: آخر صف بيكسب =====
   نفس الدالة مستخدمة في التقرير الشهري الجديد (monthlyData) وفي buildReport القديم،
   فمستحيل الاتنين يطلعوا رقمين مختلفين لنفس البيانات. */
function mbLastWeekly(weekly){
  var seen = {};
  (weekly || []).forEach(function(w){
    if(!w || !w.sid) return;
    var d = String(w.day || '').slice(0,10);
    if(!d) return;
    seen[w.sid + '|' + d] = w;
  });
  return seen;
}
/* نفس القاعدة بعدّ الجمعات: علامات كل مخدوم + الأيام اللي فيها تسجيل */
function mbWeeklyCounts(weekly, from, to, keepDay){
  var seen = mbLastWeekly(weekly), marks = {}, daySet = {};
  Object.keys(seen).forEach(function(k){
    var w = seen[k], d = String(w.day || '').slice(0,10);
    if(from && d < from) return;
    if(to && d > to) return;
    if(keepDay && !keepDay(d)) return;
    if(!(w.m || w.t || w.s)) return;
    daySet[d] = 1;
    var rec = marks[w.sid] = marks[w.sid] || { m:0, t:0, s:0 };
    if(w.m) rec.m++; if(w.t) rec.t++; if(w.s) rec.s++;
  });
  return { marks: marks, daySet: daySet };
}

function mbFridays(ym){
  var y = +ym.slice(0,4), mo = +ym.slice(5,7), out = [], last = new Date(y, mo, 0).getDate();
  for(var dd = 1; dd <= last; dd++){
    if(new Date(y, mo-1, dd).getDay() === 5){
      var key = y + '-' + mbP2(mo) + '-' + mbP2(dd);
      if(!mbSkipped(key)) out.push(key);
    }
  }
  return out;
}
function mbShortDate(d){ return mbAr(+d.slice(8,10)) + ' ' + MB_MONTHS[+d.slice(5,7)-1]; }
function mbAvg(arr){
  var s = 0, n = 0;
  for(var i = 0; i < arr.length; i++){ var v = arr[i]; if(v != null && !isNaN(v)){ s += v; n++; } }
  return n ? Math.round(s / n) : null;
}
function mbPctTxt(p){ return p == null ? '—' : mbAr(p) + '%'; }
function mbCairoISO(v){
  var d = (v instanceof Date) ? v : new Date(v);
  if(!d || isNaN(d.getTime())) return '';
  try{
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(d), o = {};
    parts.forEach(function(p){ o[p.type] = p.value; });
    if(o.year && o.month && o.day) return o.year + '-' + o.month + '-' + o.day;
  }catch(e){}
  var t = new Date(d.getTime() + 2*3600*1000);
  return t.getUTCFullYear() + '-' + mbP2(t.getUTCMonth()+1) + '-' + mbP2(t.getUTCDate());
}
function mbRegDate(st){
  var raw = (st && st.created_at) ? st.created_at : '';
  if(!raw) return '0000-00-00';
  if(typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  var c = mbCairoISO(raw);
  return c || String(raw).slice(0,10) || '0000-00-00';
}

/* الأيام: لكل جمعة عدد المسجلين وقتها، القداس، الخدمة، الافتقاد التليفوني والمنزلي، وهل اليوم متسجل أصلًا */
function mbDays(sec, fri){
  var out = [];
  fri.forEach(function(d){
    var denom = 0, mass = 0, serv = 0, phone = 0, home = 0, attRec = false, folRec = false;
    sec.students.forEach(function(st){
      var mk = (sec.marks[st.id] || {})[d];
      var fl = (sec.fol[st.id] || {})[d];
      if(mk && (mk.m || mk.t || mk.s)) attRec = true;
      if(fl && fl.kind) folRec = true;
      if(mbRegDate(st) > d) return;
      denom++;
      if(mk && mk.m) mass++;
      if(mk && mk.s) serv++;
      if(fl && fl.kind === 'phone') phone++;
      if(fl && fl.kind === 'home') home++;
    });
    out.push({
      d: d, denom: denom, mass: mass, serv: serv, phone: phone, home: home,
      attRec: attRec, folRec: folRec, secRec: attRec ? 1 : 0, secTotal: 1,
      pctM: (attRec && denom) ? Math.round(mass * 100 / denom) : null,
      pctS: (attRec && denom) ? Math.round(serv * 100 / denom) : null,
      pctP: (folRec && denom) ? Math.round(phone * 100 / denom) : null
    });
  });
  return out;
}
/* دمج أكتر من قسم في يوم واحد: نجمع الأعداد ونعيد حساب النسب */
function mbPool(dayLists, fri){
  var out = [];
  fri.forEach(function(d, i){
    var mass = 0, serv = 0, phone = 0, home = 0, attRec = false, folRec = false, secRec = 0;
    var denomAll = 0, denomAtt = 0, denomFol = 0;
    dayLists.forEach(function(list){
      var x = list[i]; if(!x) return;
      denomAll += x.denom;
      if(x.attRec){ attRec = true; secRec++; denomAtt += x.denom; mass += x.mass; serv += x.serv; }
      if(x.folRec){ folRec = true; denomFol += x.denom; phone += x.phone; home += x.home; }
    });
    out.push({
      d: d, denom: attRec ? denomAtt : denomAll, denomAll: denomAll, denomAtt: denomAtt, denomFol: denomFol,
      mass: mass, serv: serv, phone: phone, home: home,
      attRec: attRec, folRec: folRec, secRec: secRec, secTotal: dayLists.length,
      pctM: (attRec && denomAtt) ? Math.round(mass * 100 / denomAtt) : null,
      pctS: (attRec && denomAtt) ? Math.round(serv * 100 / denomAtt) : null,
      pctP: (folRec && denomFol) ? Math.round(phone * 100 / denomFol) : null
    });
  });
  return out;
}
/* المتوسط الحسابي لنسب الجمعات المسجّلة فقط — الجمعات اللي مفيهاش تسجيل مش بتتحسب صفر */
function mbRoll(days, students){
  /* الرقم الأساسي = مجموع العلامات ÷ مجموع المقامات (نفس قاعدة الشاشة والتقرير المطبوع).
     متوسط نسب الأيام بيتحفظ كرقم تانٍ واضح إنه «متوسط الأيام». */
  var dAtt = 0, dFol = 0;
  days.forEach(function(x){
    if(x.attRec) dAtt += (x.denom || 0);
    if(x.folRec) dFol += (x.denom || 0);
  });
  var sumM = days.reduce(function(s,x){ return s + x.mass; }, 0);
  var sumS = days.reduce(function(s,x){ return s + x.serv; }, 0);
  var sumP = days.reduce(function(s,x){ return s + x.phone; }, 0);
  var sumH = days.reduce(function(s,x){ return s + x.home; }, 0);
  return {
    pctM: dAtt ? Math.round(sumM * 100 / dAtt) : null,
    pctS: dAtt ? Math.round(sumS * 100 / dAtt) : null,
    pctP: dFol ? Math.round(sumP * 100 / dFol) : null,
    avgM: mbAvg(days.map(function(x){ return x.pctM; })),
    avgS: mbAvg(days.map(function(x){ return x.pctS; })),
    avgP: mbAvg(days.map(function(x){ return x.pctP; })),
    denAtt: dAtt, denFol: dFol,
    recM: days.filter(function(x){ return x.pctM != null; }).length,
    recS: days.filter(function(x){ return x.pctS != null; }).length,
    recP: days.filter(function(x){ return x.pctP != null; }).length,
    sumM: sumM, sumS: sumS, sumP: sumP, sumH: sumH,
    students: students || 0
  };
}
/* عدد الأطفال المختلفين اللي اتصلنا بيهم / اتزاروا في الشهر */
function mbKids(secs){
  var ph = {}, hm = {};
  secs.forEach(function(sec){
    sec.students.forEach(function(st){
      var f = sec.fol[st.id] || {};
      Object.keys(f).forEach(function(d){
        var k = f[d] && f[d].kind;
        if(k === 'phone') ph[st.id] = 1;
        if(k === 'home') hm[st.id] = 1;
      });
    });
  });
  return { phone: Object.keys(ph).length, home: Object.keys(hm).length };
}

function monthlyData(rows, ym, asOf, stageKey){
  asOf = String(asOf || mbToday()).slice(0,10);
  var y = +ym.slice(0,4), mo = +ym.slice(5,7), lastD = new Date(y, mo, 0).getDate();
  var mStart = ym + '-01', mEnd = ym + '-' + mbP2(lastD);
  var allFri = mbFridays(ym), fri = [], fut = [];
  allFri.forEach(function(d){ if(d <= asOf) fri.push(d); else fut.push(d); });
  var _csStage = classStart(stageKey); if(_csStage && _csStage !== LAUNCH_DATE){ fri = fri.filter(function(d){ return d >= _csStage; }); }
  var rep = { ym: ym, y: y, mo: mo, asOf: asOf, allFri: allFri, fri: fri, future: fut, classes: [], missing: [], students: 0,
    stage: stageKey, stageName: ('خدمة ' + stageName(stageKey)), stageNameOld: (stageKey === 'prep' ? 'خدمة إعدادي' : 'خدمات كنيسة العذراء مريم برك الخيام') };
  var acc = {}, order = [];
  (rows || []).forEach(function(r){
    if(!r || mbIsDemo(r.cls)) return;
    if(!r.data){ rep.missing.push({ cls: r.cls, sec: r.sec || null }); return; }
    var sts = (r.data.students || []).filter(function(x){ return x && !mbIsDemo(x.class_code); });
    var marks = {}, fol = {};
    var seenW = mbLastWeekly(r.data.weekly);
    Object.keys(seenW).forEach(function(k){
      var w = seenW[k];
      var d = String(w.day || '').slice(0,10);
      if(!d || d < mStart || d > mEnd) return;
      (marks[w.sid] = marks[w.sid] || {})[d] = { m: !!w.m, t: !!w.t, s: !!w.s };
    });
    (r.data.followups || []).forEach(function(x){
      if(!x || !x.sid) return;
      var d = String(x.week || '').slice(0,10);
      if(!d || d < mStart || d > mEnd) return;
      (fol[x.sid] = fol[x.sid] || {})[d] = { kind: String(x.kind || ''), note: String(x.note || '') };
    });
    sts.forEach(function(st){
      var g = isSplitCls(r.cls) ? ((r.sec === 'boys' || r.sec === 'girls') ? r.sec : ((st.section === 'boys' || st.section === 'girls') ? st.section : 'all')) : 'all';
      var key = r.cls + '|' + g, a = acc[key];
      if(!a){ a = acc[key] = { cls: r.cls, sec: g, students: [], marks: {}, fol: {} }; order.push(key); }
      a.students.push(st);
      if(marks[st.id]) a.marks[st.id] = marks[st.id];
      if(fol[st.id]) a.fol[st.id] = fol[st.id];
    });
  });
  var SECORD = { boys: 0, girls: 1, all: 2 };
  mbClassList().forEach(function(c){
    var secs = order.filter(function(k){ return acc[k].cls === c.code; }).map(function(k){ return acc[k]; });
    if(!secs.length) return;
    secs.sort(function(a, b){ return (SECORD[a.sec] || 0) - (SECORD[b.sec] || 0); });
    secs.forEach(function(s){ s.days = mbDays(s, fri); s.roll = mbRoll(s.days, s.students.length); });
    var cl = { code: c.code, name: c.name, split: !!c.split, sections: secs, students: 0 };
    secs.forEach(function(s){ cl.students += s.students.length; });
    cl.days = mbPool(secs.map(function(s){ return s.days; }), fri);
    cl.roll = mbRoll(cl.days, cl.students);
    var kids = mbKids(secs);
    cl.phoneKids = kids.phone; cl.homeKids = kids.home;
    cl.noPhone = Math.max(0, cl.students - cl.phoneKids);
    rep.classes.push(cl);
    rep.students += cl.students;
  });
  rep.days = mbPool(rep.classes.map(function(c){ return c.days; }), fri);
  rep.roll = mbRoll(rep.days, rep.students);
  var all = mbKids(rep.classes.reduce(function(a, c){ return a.concat(c.sections); }, []));
  rep.phoneKids = all.phone; rep.homeKids = all.home;
  rep.noPhone = Math.max(0, rep.students - rep.phoneKids);
  return rep;
}

/* ================= التقرير الشهري الشامل — التصميم ================= */
function mbKidWord(n){ n = +n; return (n >= 3 && n <= 10) ? 'أطفال' : 'طفل'; }
function mbMonthLabel(rep){ return MB_MONTHS[rep.mo-1] + ' ' + mbAr(rep.y); }
function mbStamp(d){
  var dt = (d instanceof Date) ? d : new Date(d);
  if(isNaN(dt.getTime())) return String(d);
  return mbAr(dt.getDate()) + ' ' + MB_MONTHS[dt.getMonth()] + ' ' + mbAr(dt.getFullYear()) + ' — ' + mbP2(dt.getHours()) + ':' + mbP2(dt.getMinutes());
}
function mbKpi(label, val, sub){
  var k2 = arguments[3];
  return '<div class="mb-kpi"><span>' + mbEsc(label) + '</span><b>' + val + '</b>' + (sub ? '<small>' + mbEsc(sub) + '</small>' : '') + (k2 ? '<small class="mb-kpi2">' + mbEsc(k2) + '</small>' : '') + '</div>';
}
function mbPctCell(p){ return p == null ? '<td class="mb-dash">—</td>' : '<td class="mb-v">' + mbAr(p) + '%</td>'; }

function mbAttTable(days, roll, students, kids, opts){
  opts = opts || {};
  var head = '<tr><th scope="col" style="width:15%">الجمعة</th><th scope="col">المسجلين</th>' +
    '<th scope="col" colspan="2">حضور القداس</th><th scope="col" colspan="2">حضور الخدمة</th>' +
    '<th scope="col" colspan="2">افتقاد تليفوني</th><th scope="col">افتقاد منزلي</th></tr>' +
    '<tr><th scope="col"></th><th scope="col"></th><th scope="col">عدد</th><th scope="col">%</th><th scope="col">عدد</th><th scope="col">%</th><th scope="col">عدد</th><th scope="col">%</th><th scope="col">عدد</th></tr>';
  var partial = false;
  var rows = days.map(function(x){
    var mark = '';
    if(opts.multi && x.attRec && x.secRec > 0 && x.secRec < x.secTotal){ mark = '<sup class="mb-star">*</sup>'; partial = true; }
    var cells = '<td>' + mbAr(x.denom) + '</td>';
    cells += x.attRec ? '<td>' + mbAr(x.mass) + '</td>' : '<td class="mb-dash">—</td>';
    cells += mbPctCell(x.pctM);
    cells += x.attRec ? '<td>' + mbAr(x.serv) + '</td>' : '<td class="mb-dash">—</td>';
    cells += mbPctCell(x.pctS);
    cells += x.folRec ? '<td>' + mbAr(x.phone) + '</td>' : '<td class="mb-dash">—</td>';
    cells += mbPctCell(x.pctP);
    cells += x.folRec ? '<td>' + mbAr(x.home) + '</td>' : '<td class="mb-dash">—</td>';
    return '<tr><td class="n">' + mbEsc(mbShortDate(x.d)) + mark + '</td>' + cells + '</tr>';
  });
  rows.push('<tr class="tot"><td class="n">إجمالي الشهر</td><td>' + mbAr(students) + '</td>' +
    '<td>' + mbAr(roll.sumM) + '</td><td class="mb-dash">—</td>' +
    '<td>' + mbAr(roll.sumS) + '</td><td class="mb-dash">—</td>' +
    '<td>' + mbAr(kids ? kids.phone : roll.sumP) + '</td><td class="mb-dash">—</td>' +
    '<td>' + mbAr(kids ? kids.home : roll.sumH) + '</td></tr>');
  rows.push('<tr class="tot"><td class="n">متوسط الشهر</td><td class="mb-dash">—</td>' +
    '<td class="mb-dash">—</td><td>' + mbPctTxt(roll.pctM) + '</td>' +
    '<td class="mb-dash">—</td><td>' + mbPctTxt(roll.pctS) + '</td>' +
    '<td class="mb-dash">—</td><td>' + mbPctTxt(roll.pctP) + '</td>' +
    '<td class="mb-dash">—</td></tr>');
  return { head: head, rows: rows, partial: partial };
}

function mbGridTable(sec, days, caption){
  var cols = 1 + days.length * 2;
  var head = '<tr><th scope="col" colspan="' + cols + '" class="mb-cap">' + mbEsc(caption) + '</th></tr>' +
    '<tr><th scope="col" rowspan="2" style="width:33%">الاسم</th>' +
    days.map(function(x){
      return x.attRec ? '<th scope="col" colspan="2">' + mbEsc(mbShortDate(x.d)) + '</th>'
        : '<th scope="col" colspan="2" class="mb-na-h">' + mbEsc(mbShortDate(x.d)) + '<br><span>مفيش تسجيل</span></th>';
    }).join('') + '</tr>' +
    '<tr>' + days.map(function(x){
      return x.attRec ? '<th scope="col" class="mb-mk">قداس</th><th scope="col" class="mb-mk">خدمة</th>' : '<th scope="col" class="mb-mk mb-na-h">—</th><th scope="col" class="mb-mk mb-na-h">—</th>';
    }).join('') + '</tr>';
  var CROSS = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="#dcf1e3" stroke="#7fc79a" stroke-width="1.2"/><path d="M12 5.2v13.6M6.6 10.4h10.8" stroke="#111" stroke-width="2.7" stroke-linecap="round" fill="none"/></svg>';
  var rows = sec.students.map(function(st){
    var cells = '';
    days.forEach(function(x){
      if(!x.attRec){ cells += '<td colspan="2" class="mb-na"></td>'; return; }
      if(mbRegDate(st) > x.d){ cells += '<td colspan="2" class="mb-na mb-nb">مش مسجل</td>'; return; }
      var mk = (sec.marks[st.id] || {})[x.d];
      cells += '<td class="mb-mk' + (mk && mk.m ? ' mb-on' : '') + '">' + (mk && mk.m ? CROSS : '') + '</td>';
      cells += '<td class="mb-mk' + (mk && mk.s ? ' mb-on' : '') + '">' + (mk && mk.s ? CROSS : '') + '</td>';
    });
    var _yr = String(st.school_year || '').trim();
    return '<tr class="mb-g"><td class="n">' + mbEsc(st.name) + (_yr ? '<div style="font-size:9pt;color:#6b6353;font-weight:600;margin-top:1px">' + mbEsc(_yr) + '</div>' : '') + '</td>' + cells + '</tr>';
  });
  return { head: head, rows: rows };
}

function mbRollStrip(roll, kids, students){
  return '<div class="mb-roll">' +
    '<div>حضور القداس <b>' + mbPctTxt(roll.pctM) + '</b></div>' +
    '<div>حضور الخدمة <b>' + mbPctTxt(roll.pctS) + '</b></div>' +
    '<div>افتقاد تليفوني <b>' + mbPctTxt(roll.pctP) + '</b> <span class="mb-sub2">(اتصلنا بـ ' + mbAr(kids.phone) + ' من ' + mbAr(students) + ')</span></div>' +
    '<div>افتقاد منزلي <b>' + mbAr(kids.home) + ' ' + mbKidWord(kids.home) + '</b></div>' +
    '</div>';
}
function mbClassBand(cl){
  var sub = kidN(cl.students, mbAr);
  if(cl.split) sub += ' · ' + cl.sections.map(function(s){ return mbSecName(s.sec) + ' ' + mbAr(s.students.length); }).join(' · ');
  return '<div class="mb-band"><h2>' + mbEsc(cl.name) + '</h2><div class="mb-sub">' + sub + '</div></div>';
}
function mbKpis(cl){
  return '<div class="mb-kpis">' +
    mbKpi('حضور القداس', mbPctTxt(cl.roll.pctM), mbAr(cl.roll.sumM) + ' من ' + mbAr(cl.roll.denAtt) + ' · متوسط الجمعات ' + mbPctTxt(cl.roll.avgM)) +
    mbKpi('حضور الخدمة', mbPctTxt(cl.roll.pctS), mbAr(cl.roll.sumS) + ' من ' + mbAr(cl.roll.denAtt) + ' · متوسط الجمعات ' + mbPctTxt(cl.roll.avgS)) +
    mbKpi('افتقاد تليفوني · متوسط التغطية الأسبوعية', mbPctTxt(cl.roll.pctP), 'اتصلنا بـ ' + mbAr(cl.phoneKids) + ' من ' + mbAr(cl.students) + ' مرة على الأقل', mbAr(cl.noPhone) + ' لسه من غير متابعة مسجّلة') +
    mbKpi('افتقاد منزلي', mbAr(cl.homeKids), mbKidWord(cl.homeKids) + ' في الشهر') +
    '</div>';
}
function mbRead(rep){
  var bits = [];
  var withS = rep.classes.filter(function(c){ return c.roll.pctS != null; });
  if(withS.length > 1){
    var best = withS.slice().sort(function(a,b){ return b.roll.pctS - a.roll.pctS; })[0];
    var worst = withS.slice().sort(function(a,b){ return a.roll.pctS - b.roll.pctS; })[0];
    bits.push('أعلى حضور خدمة: <b>' + mbEsc(best.name) + '</b> (' + mbPctTxt(best.roll.pctS) + ') — أقل حضور: <b>' + mbEsc(worst.name) + '</b> (' + mbPctTxt(worst.roll.pctS) + ').');
  }
  if(rep.roll.pctS != null && rep.roll.pctM != null){
    var d = rep.roll.pctS - rep.roll.pctM, ad = Math.abs(d);
    if(!ad){
      bits.push('حضور القداس وحضور الخدمة متساويين في المتوسط (<b>' + mbPctTxt(rep.roll.pctM) + '</b>).');
    } else {
      var hiN = d > 0 ? 'حضور الخدمة' : 'حضور القداس';
      var loN = d > 0 ? 'حضور القداس' : 'حضور الخدمة';
      bits.push(hiN + ' أعلى من ' + loN + ' بـ <b>' + mbAr(ad) + '</b> نقطة (' + mbPctTxt(rep.roll.pctM) + ' قداس مقابل ' + mbPctTxt(rep.roll.pctS) + ' خدمة).');
    }
  }
  var noAtt = 0, noFol = 0, tot = 0;
  rep.classes.forEach(function(c){ c.sections.forEach(function(s){ s.days.forEach(function(x){ tot++; if(!x.attRec) noAtt++; else if(!x.folRec) noFol++; }); }); });
  if(noAtt) bits.push('فيه <b>' + mbAr(noAtt) + '</b> جمعة/قسم من غير أي تسجيل حضور، مش محسوبة صفر.');
  if(noFol) bits.push('وفيه <b>' + mbAr(noFol) + '</b> جمعة متسجل فيها الحضور من غير تسجيل افتقاد.');
  if(!noAtt && !noFol && tot) bits.push('كل الجمعات في الشهر متسجلة حضور وافتقاد.');
  bits.push('أطفال اتصلناهم الشهر: <b>' + mbAr(rep.phoneKids) + ' من ' + mbAr(rep.students) + '</b>، واتزاروا في البيت: <b>' + mbAr(rep.homeKids) + '</b>.');
  return '<div class="mb-note"><b>قراءة سريعة:</b><br>' + bits.map(function(b){ return '• ' + b; }).join('<br>') + '</div>';
}
function mbBars(rep){
  var rows = rep.classes.map(function(c){
    var v = c.roll.pctS == null ? 0 : c.roll.pctS;
    return '<div class="mb-brow">' +
      '<span class="mb-bl">' + mbEsc(c.name) + '</span>' +
      '<span class="mb-bt"><i style="width:' + Math.max(0, Math.min(100, v)) + '%"></i></span>' +
      '<span class="mb-bv">' + mbPctTxt(c.roll.pctS) + '</span>' +
      '<span class="mb-bm">قداس ' + mbPctTxt(c.roll.pctM) + '</span>' +
      '</div>';
  }).join('');
  return '<h2 class="mb-h2">حضور الخدمة لكل فصل</h2><div class="mb-bars">' + rows + '</div>';
}

function monthlyUnits(rep, meta){
  meta = meta || {};
  var units = [], monthName = mbMonthLabel(rep);
  var friTxt = rep.fri.map(function(d){ return mbAr(+d.slice(8,10)); }).join(' · ');
  var cls = rep.classes;
  var missN = (rep.missing || []).length;

  if(!rep.fri.length){
    units.push({ t: 'block', html:
      '<div class="mb-cover">' +
      '<div class="mb-kick">كنيسة العذراء مريم برك الخيام</div>' +
      '<div class="mb-si">مدارس الأحد · ' + mbEsc(rep.stageName) + '</div>' +
      '<div class="mb-rule"></div>' +
      '<h1>تقرير ' + mbEsc(rep.stageName) + '</h1>' +
      '<div class="mb-mo">' + mbEsc(monthName) + '</div>' +
      '<div class="mb-per">لسه مفيش جمعة عدت في الشهر ده، فمفيش أرقام تتحسب. التقرير بيبقى جاهز بعد أول جمعة.</div>' +
      '</div>' });
    return units;
  }

  units.push({ t: 'block', html:
    '<div class="mb-cover">' +
    '<div class="mb-kick">كنيسة العذراء مريم برك الخيام</div>' +
    '<div class="mb-si">مدارس الأحد · ' + mbEsc(rep.stageName) + ' · madaraesalahad.github.io</div>' +
    '<div class="mb-rule"></div>' +
    '<h1>تقرير ' + mbEsc(rep.stageName) + '</h1>' +
    '<div class="mb-mo">' + mbEsc(monthName) + '</div>' +
    (meta.sample ? '<div class="mb-sample">عيّنة للشكل — الأرقام والأسماء وهمية</div>' : '') +
    '<div class="mb-per">الجمعات: <b>' + mbEsc(friTxt || '—') + ' ' + MB_MONTHS[rep.mo-1] + '</b>' +
    ' · عددها <b>' + mbAr(rep.fri.length) + '</b>' +
    (rep.future.length ? ' · لسه فاضل <b>' + mbAr(rep.future.length) + '</b> جمعة مش في التقرير' : '') + '</div>' +
    '</div>' });

  if(missN){
    var missNames = [];
    (rep.missing || []).forEach(function(m){
      var nm = mbClassName(m.cls) + (m.sec ? ' · ' + mbSecName(m.sec) : '');
      if(missNames.indexOf(nm) < 0) missNames.push(nm);
    });
    units.push({ t: 'block', html: '<div class="mb-warn"><b>التقرير ناقص: ' + mbAr(missN) + ' تحميل فصل فشل.</b> الفصول دي مش داخلة في الأرقام تحت: <b>' + mbEsc(missNames.join(' — ')) + '</b>. النسب محسوبة على الفصول اللي اتقرت بس، ومش بتغطي الخدمة كلها. اعمل تحديث للصفحة وجرّب تاني قبل الطباعة.</div>' });
  }

  units.push({ t: 'block', html:
    '<div class="mb-kpis">' +
    mbKpi('المخدومين المسجلين', mbAr(rep.students), missN ? 'الفصول المتاحة بس' : 'الخدمة كلها') +
    mbKpi('حضور القداس', mbPctTxt(rep.roll.pctM), 'متوسط الجمعات') +
    mbKpi('حضور الخدمة', mbPctTxt(rep.roll.pctS), 'متوسط الجمعات') +
    mbKpi('افتقاد تليفوني · متوسط التغطية الأسبوعية', mbPctTxt(rep.roll.pctP), 'متوسط ' + friCountTxt(rep.roll.recP) + ' مسجّلة') +
    mbKpi('افتقاد منزلي', mbAr(rep.homeKids), mbKidWord(rep.homeKids) + ' في الشهر') +
    '</div>' });

  units.push({ t: 'block', html: '<h2 class="mb-h2">الفصول في التقرير</h2>', keep: true });
  units.push({ t: 'table', head: '<tr><th scope="col" style="width:30%">الفصل</th><th scope="col">مخدومين</th><th scope="col">قداس</th><th scope="col">خدمة</th><th scope="col">تليفوني</th><th scope="col">منزلي</th></tr>',
    rows: cls.map(function(c){
      return '<tr><td class="n">' + mbEsc(c.name) + '</td><td>' + mbAr(c.students) + '</td><td>' + mbPctTxt(c.roll.pctM) + '</td><td>' +
        mbPctTxt(c.roll.pctS) + '</td><td>' + mbPctTxt(c.roll.pctP) + '</td><td>' + mbAr(c.homeKids) + '</td></tr>';
    }) });

  units.push({ t: 'block', html:
    '<div class="mb-note"><b>إزاي الأرقام بتتحسب:</b><br>' +
    '• نسبة كل جمعة = الحاضرين من المسجلين في الفصل يوم الجمعة دي (اللي اتسجل بعد الجمعة مش بيتحسب فيها).<br>' +
    '• الرقم الكبير (نسبة الشهر) = مجموع الحضور ÷ مجموع المسجلين في الجمعات المسجّلة — يعني بيدّي وزن أكبر للجمعة اللي فيها مسجلين أكتر.<br>' +'• «متوسط الجمعات» = متوسط نسب كل جمعة لوحدها. ممكن يختلف بنقطة أو اتنين عن الرقم الكبير لو عدد المسجلين اتغير بين الجمعات — الاتنين صح، والفرق في طريقة الحساب بس.<br>' +
    '• «—» يعني الجمعة دي مفيهاش أي تسجيل للفصل، فمش داخلة في الحساب ومش محسوبة صفر.<br>' +
    '• في جدول الجمعات صفّين تحت: «إجمالي الشهر» بيجمع أعداد الجمعات، و«متوسط الشهر» بيحط متوسط النسب — المجموع والنسبة مش في نفس الصف.<br>' +
    '• نسبة الفصل أو المرحلة في أي جمعة = الحاضرين من المسجلين في الأقسام اللي اتسجلت في الجمعة دي بس. القسم اللي مفيهوش تسجيل مش بيدخل في المقام.<br>' +
    '• «مش مسجل» في شبكة الأسماء = الطفل اتضاف بعد الجمعة دي، فمش غايب ومش داخل في نسبة اليوم.<br>' +
    '• الحضور في التقرير = علامة «خدمة» بس. اللي مش متعلّم عليه «خدمة» بيتحسب غايب، حتى لو متعلّم عليه «قداس» أو «تونية». الفاضي = غايب.<br>' +
    '• الافتقاد التليفوني نسبة من كل المسجلين في الفصل، والمنزلي عدد أطفال بس من غير نسبة. مفيش أرقام تونية في التقرير.' +
    '</div>' });

  units.push({ t: 'block', html:
    '<div class="mb-legend">' +
    '<div class="mb-lg"><span class="mb-lbox"><svg viewBox="0 0 24 24" width="11" height="11"><path d="M12 3.2v17.6M7.2 8.6h9.6" stroke="#111" stroke-width="2.8" stroke-linecap="round" fill="none"/></svg></span> حاضر في الجمعة دي</div>' +
    '<div class="mb-lg"><span class="mb-lbox mb-lna">—</span> مفيش تسجيل للجمعة</div>' +
    '<div class="mb-lg"><span class="mb-lbox mb-lem"></span> خانة فاضية = غايب</div>' +
    '<div class="mb-lg"><b>الفاضي = غايب، وعلامة «خدمة» = حاضر.</b></div>' +
    '<div class="mb-lg"><span class="mb-lbox mb-lna mb-nb">مش مسجل</span> الطفل اتضاف بعد الجمعة دي</div>' +
    '<div class="mb-lg"><b>ترتيب التقرير:</b> حضانة ← أولى وتانية ← تالتة ورابعة ← خامسة وسادسة ← الملخص</div>' +
    '</div>' });

  cls.forEach(function(cl){
    units.push({ t: 'break' });
    units.push({ t: 'block', html: mbClassBand(cl) });
    units.push({ t: 'block', html: mbKpis(cl) });
    if(cl.split){
      var at = mbAttTable(cl.days, cl.roll, cl.students, { phone: cl.phoneKids, home: cl.homeKids }, { multi: true });
      units.push({ t: 'block', html: '<h3 class="mb-h3">حضور الجمعات — الفصل كله<i>القداس والخدمة والافتقاد لكل جمعة</i></h3>', keep: true });
      units.push({ t: 'table', head: at.head, rows: at.rows, min: 3 });
      units.push({ t: 'block', html: '<div class="mb-foot-note"><b>الفاضي = غايب.</b> عمود القداس بيعد علامة «قداس»، وعمود الخدمة بيعد علامة «خدمة» — و«خدمة» هي الحضور في تقرير الحضور والغياب. أي جمعة فيها تسجيل ومفيش فيها ولا علامة قداس بتطلع نسبة القداس 0%.<br>«إجمالي الشهر» بيجمع أعداد الجمعات، و«متوسط الشهر» بيحط متوسط النسب. عمود الافتقاد بيعد أطفال مختلفين في الشهر.' + (at.partial ? ' * الجمعة دي متسجلة في قسم واحد بس، فالنسبة عليها لوحدها.' : '') + '</div>' });
    }
    cl.sections.forEach(function(sec){
      var title = cl.split ? (mbSecName(sec.sec) + ' · ' + kidN(sec.students.length, mbAr)) : 'ملخص حضور الجمعات';
      var kids = mbKids([sec]);
      units.push({ t: 'block', html: '<h3 class="mb-h3">' + mbEsc(title) + '<i>' + (cl.split ? cl.name : '') + '</i></h3>', keep: true });
      var t2 = mbAttTable(sec.days, sec.roll, sec.students.length, kids, { multi: false });
      units.push({ t: 'table', head: t2.head, rows: t2.rows, min: 3 });
      units.push({ t: 'block', html: '<div class="mb-foot-note"><b>الفاضي = غايب.</b> عمود القداس بيعد علامة «قداس»، وعمود الخدمة بيعد علامة «خدمة» — و«خدمة» هي الحضور في تقرير الحضور والغياب. أي جمعة فيها تسجيل ومفيش فيها ولا علامة قداس بتطلع نسبة القداس 0%.<br>«إجمالي الشهر» بيجمع أعداد الجمعات، و«متوسط الشهر» بيحط متوسط النسب. عمود الافتقاد بيعد أطفال مختلفين في الشهر.</div>' });
      if(cl.split) units.push({ t: 'block', html: mbRollStrip(sec.roll, kids, sec.students.length) });
    });
    cl.sections.forEach(function(sec){
      var cap = (cl.split ? cl.name + ' — ' + mbSecName(sec.sec) : cl.name) + ' · حضور الجمعات · قداس / خدمة';
      var gtitle = cl.split ? (mbSecName(sec.sec) + ' · حضور الجمعات') : 'حضور الجمعات';
      units.push({ t: 'block', html: '<h3 class="mb-h3">' + mbEsc(gtitle) + '<i>' + kidN(sec.students.length, mbAr) + ' · قداس / خدمة</i></h3>', keep: true });
      var g = mbGridTable(sec, sec.days, cap);
      units.push({ t: 'table', head: g.head, rows: g.rows, min: 10, cls: 'mb-grid' });
    });
  });

  units.push({ t: 'break' });
  units.push({ t: 'block', html:
    '<div class="mb-band mb-band-sum"><h2>ملخص ' + mbEsc(rep.stageName) + '</h2><div class="mb-sub">' + mbEsc(monthName) + ' · ' + kidWord(rep.students) + ' · ' + friWord(rep.fri.length) + (missN ? ' · ناقص ' + mbAr(missN) + ' تحميل فصل' : '') + '</div></div>' });
  units.push({ t: 'block', html:
    '<div class="mb-kpis">' +
    mbKpi('حضور الخدمة', mbPctTxt(rep.roll.pctS), ('كل ' + mbEsc(rep.stageName))) +
    mbKpi('حضور القداس', mbPctTxt(rep.roll.pctM), ('كل ' + mbEsc(rep.stageName))) +
    mbKpi('افتقاد تليفوني · متوسط التغطية الأسبوعية', mbPctTxt(rep.roll.pctP), 'اتصلنا بـ ' + mbAr(rep.phoneKids) + ' من ' + mbAr(rep.students) + ' مرة على الأقل', mbAr(rep.noPhone) + ' لسه من غير متابعة مسجّلة') +
    mbKpi('افتقاد منزلي', mbAr(rep.homeKids), mbKidWord(rep.homeKids) + ' في الشهر') +
    '</div>' });
  units.push({ t: 'block', html: '<h2 class="mb-h2">التفصيل لكل فصل</h2>', keep: true });
  var srow = cls.map(function(c){
    return '<tr><td class="n">' + mbEsc(c.name) + '</td><td>' + mbAr(c.students) + '</td><td>' + mbPctTxt(c.roll.pctM) + '</td><td>' +
      mbPctTxt(c.roll.pctS) + '</td><td>' + mbPctTxt(c.roll.pctP) + '</td><td>' + mbAr(c.homeKids) + '</td></tr>';
  });
  srow.push('<tr class="tot"><td class="n">إجمالي ' + mbEsc(rep.stageName) + '</td><td>' + mbAr(rep.students) + '</td><td>' + mbPctTxt(rep.roll.pctM) + '</td><td>' +
    mbPctTxt(rep.roll.pctS) + '</td><td>' + mbPctTxt(rep.roll.pctP) + '</td><td>' + mbAr(rep.homeKids) + '</td></tr>');
  units.push({ t: 'table', head: '<tr><th scope="col" style="width:30%">الفصل</th><th scope="col">مخدومين</th><th scope="col">قداس</th><th scope="col">خدمة</th><th scope="col">تليفوني</th><th scope="col">منزلي</th></tr>', rows: srow });
  units.push({ t: 'block', html: mbBars(rep) });
  units.push({ t: 'block', html: mbRead(rep) });
  units.push({ t: 'block', html:
    '<div class="mb-note">النسب فوق متوسط نسب الجمعات المسجّلة. الافتقاد التليفوني نسبة من كل المسجلين، والمنزلي عدد أطفال من غير نسبة.<br>«من غير متابعة مسجّلة» معناه مفيش سجل متابعة في الشهر، ومش معناه بالضرورة إن محدش اتصل: ممكن الطفل يكون اتضاف بعد آخر تسجيل، أو التسجيل نفسه ناقص.</div>' });

  units[units.length - 1].html += '<div class="mb-sign"><span>اتولّد آليًا من موقع مدارس الأحد — ' + mbEsc(mbStamp(meta.at || new Date())) + '</span><span>بواسطة: <b>' + mbEsc(meta.by || 'مشرف الموقع') + '</b></span></div>';

  return units;
}

/* ---------- تقسيم المحتوى على صفحات A4 ---------- */
function mbPaginate(units, fit){
  var mm = 3.7795275591;
  var W = (210 - 24) * mm;
  var H = ((297 - 13 - 19) * mm - 8) / (fit || 1);
  var box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;width:' + W + 'px;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;font-size:16px;direction:rtl';
  document.body.appendChild(box);
  var pages = [], cur = document.createElement('div');
  cur.style.overflow = 'hidden'; box.appendChild(cur);
  function pageH(){ return cur.getBoundingClientRect().height; }
  function next(){ pages.push(cur.innerHTML); cur = document.createElement('div'); cur.style.overflow = 'hidden'; box.appendChild(cur); }
  function addBlock(html){
    var d = document.createElement('div'); d.innerHTML = html; cur.appendChild(d);
    if(pageH() > H && cur.childNodes.length > 1){ cur.removeChild(d); next(); cur.appendChild(d); }
  }
  function addTable(head, rows, min, extra){
    var i = 0, balanced = false, pushed = false;
    if(cur.childNodes.length > 1 && rows.length > 3){
      var pr = document.createElement('table'); pr.className = 'mbt' + (extra ? ' ' + extra : '');
      var ph = document.createElement('thead'); ph.innerHTML = head; pr.appendChild(ph);
      var pb = document.createElement('tbody'); pb.appendChild(document.createElement('tr')); pr.appendChild(pb);
      var holder = document.createElement('div'); holder.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;width:' + W + 'px;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;font-size:16px;direction:rtl';
      holder.appendChild(pr); document.body.appendChild(holder);
      var hRow = pr.getBoundingClientRect().height;
      document.body.removeChild(holder);
      if(hRow > 0 && rows.length > 12 && Math.floor((H - pageH()) / hRow) < 5){ next(); pushed = true; }
    }
    while(i < rows.length){
      var t = document.createElement('table');
      t.className = 'mbt' + (extra ? ' ' + extra : '');
      var th = document.createElement('thead'); th.innerHTML = head; t.appendChild(th);
      var tb = document.createElement('tbody'); t.appendChild(tb);
      cur.appendChild(t);
      var placed = 0;
      while(i < rows.length){
        var tr = document.createElement('tr'); tr.innerHTML = rows[i]; tb.appendChild(tr);
        if(pageH() > H){
          tb.removeChild(tr);
          if(placed === 0){ tb.appendChild(tr); i++; placed++; }
          break;
        }
        i++; placed++;
      }
      if(i < rows.length){
        var rem = rows.length - i;
        if(placed < (min || 2) && cur.childNodes.length > 1){
          cur.removeChild(t);
          var hd = (cur.lastElementChild && cur.lastElementChild.querySelector && cur.lastElementChild.querySelector('.mb-h3')) ? cur.lastElementChild : null;
          if(hd) cur.removeChild(hd);
          next();
          if(hd) cur.appendChild(hd);
          i -= placed;
        } else next();
      }
    }
  }
  units.forEach(function(u){
    if(u.t === 'break'){ if(cur.childNodes.length) next(); return; }
    if(u.t === 'table'){ addTable(u.head, u.rows || [], u.min, u.cls); return; }
    if(u.keep && pageH() > H - 42 * mm && cur.childNodes.length){ next(); }
    addBlock(u.html);
  });
  pages.push(cur.innerHTML);
  document.body.removeChild(box);
  return pages.length ? pages : [''];
}

function monthlyDocHtml(rep, meta){
  meta = meta || {};
  var unitsJson = JSON.stringify(monthlyUnits(rep, meta)).replace(/<\/script/gi, '<\\/script');
  var docScript = '(function(){var UNITS=' + unitsJson + ';var PAG=' + mbPaginate.toString() + ';' +
    'var root=document.getElementById("rroot");var F=1;' +
    'function paint(){var pages=PAG(UNITS,F);' +
    'root.innerHTML=pages.map(function(inner,i){return \'<section class="mbpg"><div class="mbbody">\'+inner+\'</div>' +
    '<div class="mbfoot"><span>تقرير آلي من موقع مدارس الأحد — كنيسة العذراء مريم برك الخيام' + (meta.footNote ? ' · ' + mbEsc(meta.footNote) : '') + '</span>' +
    '<span>صفحة \'+(i+1)+\' من \'+pages.length+\'</span></div></section>\';}).join("");}' +
    'function ratio(){var ns=root.querySelectorAll(".mbbody"),r=1;' +
    'for(var i=0;i<ns.length;i++){ if(ns[i].clientHeight>0){ var q=ns[i].scrollHeight/ns[i].clientHeight; if(q>r) r=q; } } return r;}' +
    'function done(){' +
    'var over=false; try{ over = ratio()>1.004; }catch(e){ over=false; }' +
    'if(over){ try{var _w=document.createElement("div");_w.className="mb-overflow";_w.setAttribute("style","position:fixed;top:0;left:0;right:0;z-index:99999;background:#a13a3a;color:#fff;padding:8px 12px;font:700 13px Cairo,Tahoma,sans-serif;text-align:center");_w.textContent="فيه محتوى زيادة عن الصفحة — التقرير مطبوع ناقص. قلّل عدد المخدومين أو اطبع على جزئين.";document.body.appendChild(_w);}catch(e){} }' +
    (meta.noAutoPrint ? '' : 'try{if(!window.AndroidHost)setTimeout(function(){window.print()},80)}catch(e){}') +
    '}' +
    'function step(n){ paint(); setTimeout(function(){ var r=ratio();' +
    'if(r>1.004 && n<4){ F=F*Math.min(1.5,r+0.01); step(n+1); } else { done(); } }, 320); }' +
    'function ready(){' +
    'var ps=[]; if(document.fonts && document.fonts.load){ ["400 16px Cairo","700 16px Cairo","900 16px Cairo"].forEach(function(f){ try{ ps.push(document.fonts.load(f)); }catch(e){} }); }' +
    'Promise.all(ps).then(function(){ setTimeout(function(){ step(0); },150); }).catch(function(){ setTimeout(function(){ step(0); },150); });' +
    '}' +
    'if(document.readyState === "complete"){ ready(); } else { window.addEventListener("load", ready); }' +
    '})();';
  var css = ''
    + '@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}@media print{.mb-overflow{display:none!important}}'
    + 'body{background:#e9edf2;color:#1f1b16;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;direction:rtl}'
    + '.mbwrap{padding:8mm 0}'
    + '.mbpg{position:relative;width:210mm;height:297mm;padding:13mm 12mm 19mm;background:#fff;margin:0 auto 8mm;box-shadow:0 2px 12px rgba(0,0,0,.14);overflow:hidden}'
    + '.mbbody{height:100%;overflow:hidden}'
    + '.mbfoot{position:absolute;bottom:7mm;left:12mm;right:12mm;display:flex;justify-content:space-between;gap:6mm;align-items:center;font-size:7.4pt;color:#6b6252;border-top:.3mm solid #e4dbc9;padding-top:2mm}'
    + '.mb-cover{border:.5mm solid #d9cfb9;border-radius:4mm;padding:11mm 10mm;background:linear-gradient(180deg,#fbf8f1,#fff)}'
    + '.mb-kick{font-size:11pt;font-weight:800;color:#1f4f8b}'
    + '.mb-si{font-size:8.4pt;color:#6f6657;margin-top:1.2mm}'
    + '.mb-rule{height:.5mm;background:linear-gradient(90deg,#1f4f8b,#c9a227,#1f4f8b);margin:6mm 0 0;border-radius:.3mm}'
    + '.mb-cover h1{font-size:26pt;margin:6mm 0 1mm;color:#16396a;font-weight:900;line-height:1.15}'
    + '.mb-mo{font-size:13.5pt;color:#2b2620;font-weight:800}'
    + '.mb-per{font-size:9.2pt;color:#4a4237;margin-top:4mm}' + '.mb-sample{display:inline-block;margin-top:4mm;background:#fdecea;color:#a3352b;border:.3mm solid #f2c3bc;border-radius:2mm;padding:1.6mm 3mm;font-size:8.4pt;font-weight:800}'
    + '.mb-h2{font-size:12pt;color:#16396a;margin:6mm 0 2mm;padding-bottom:1.5mm;border-bottom:.4mm solid #e4dbc9}'
    + '.mb-kpis{display:flex;gap:2.6mm;margin:4mm 0 1mm}'
    + '.mb-kpi{flex:1 1 0;border:.3mm solid #e4dbc9;border-radius:2.5mm;padding:3mm;background:#fff}'
    + '.mb-kpi span{display:block;font-size:7.8pt;color:#6b6252;margin-bottom:1.2mm}'
    + '.mb-kpi b{font-size:15pt;color:#16396a;font-weight:900;line-height:1.1}'
    + '.mb-kpi .mb-kpi2{color:#8a5a1f;font-weight:700}'
    + '.mb-kpi small{display:block;font-size:7.2pt;color:#9a9080;margin-top:1mm}'
    + '.mb-band{background:linear-gradient(90deg,#16396a,#1f4f8b);color:#fff;border-radius:3mm;padding:4.4mm 5.5mm;margin:0 0 3mm}'
    + '.mb-band h2{margin:0;font-size:16pt;font-weight:900}'
    + '.mb-band .mb-sub{font-size:8.8pt;color:#cfe0f5;margin-top:1.2mm}'
    + '.mb-band-sum{background:linear-gradient(90deg,#12314f,#1f4f8b)}'
    + '.mb-h3{font-size:10.5pt;color:#16396a;font-weight:800;margin:5mm 0 1.8mm;display:flex;justify-content:space-between;align-items:baseline;gap:4mm}'
    + '.mb-h3 i{font-style:normal;font-size:7.8pt;color:#6b6252;font-weight:600}'
    + 'table.mbt{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 1mm}'
    + 'table.mbt th{background:#f4efe2;color:#4a4237;font-size:7.8pt;font-weight:800;padding:1.8mm 1.2mm;border:.25mm solid #e0d7c3;text-align:center;line-height:1.3}'
    + 'table.mbt td{font-size:8.8pt;padding:1.7mm 1.2mm;border:.25mm solid #ece4d4;text-align:center;color:#2b2620}'
    + 'table.mbt td.n{text-align:right;font-weight:700}'
    + 'table.mbt td.mb-v{font-weight:800;color:#1f4f8b}'
    + 'table.mbt td.mb-dash{color:#b5ab98}'
    + 'table.mbt tbody tr:nth-child(even) td{background:#fcfaf4}'
    + 'table.mbt tr.tot td{background:#f4efe2!important;font-weight:900;color:#16396a}'
    + 'table.mbt th.mb-cap{background:#16396a;color:#fff;font-size:8.6pt;text-align:right;padding:2mm 2.2mm;letter-spacing:.2px}'
    + 'table.mbt.mb-grid{table-layout:auto}' + 'table.mbt.mb-grid tr.mb-g td{padding:1mm 1.2mm;font-size:8.2pt}'
    + 'table.mbt td.mb-mk{width:7mm;padding:1mm 0}'
    + 'table.mbt th.mb-mk{width:7mm;font-size:6.6pt}'
    + 'table.mbt td.mb-on{background:#e8f5ec!important}'
    + 'table.mbt th.mb-na-h{color:#a89e8b;font-size:6.8pt;line-height:1.25}'
    + 'table.mbt th.mb-na-h span{font-size:6pt;font-weight:600}'
    + 'table.mbt td.mb-na{background:#f6f3ec!important}'
    + '.mb-star{color:#b45309;font-weight:800}'
    + '.mb-foot-note{font-size:7.6pt;color:#6b6252;margin:1.5mm 0 0}'
    + '.mb-roll{display:flex;flex-wrap:wrap;gap:1.5mm 7mm;margin:2mm 0 0;font-size:8.6pt;color:#2b2620}'
    + '.mb-roll b{color:#16396a}'
    + '.mb-sub2{color:#6b6252;font-size:7.6pt}'
    + '.mb-note{border:.3mm solid #e4dbc9;background:#fbf8f1;border-radius:2.5mm;padding:2.6mm 3.4mm;font-size:7.4pt;color:#6f6657;line-height:1.75;margin-top:2.4mm}'
    + '.mb-note b{color:#4a4237}'
    + '.mb-warn{border:.4mm solid #f2c3bc;background:#fdecea;color:#7d2b22;border-radius:2.5mm;padding:3mm 3.4mm;font-size:8.2pt;line-height:1.7;margin:0 0 3mm}'
    + '.mb-warn b{color:#a3352b}'
    + '.mb-nb{font-size:6.6pt!important;color:#a89e8b!important;font-weight:700}'
    + '.mb-legend{display:flex;flex-wrap:wrap;gap:2mm 6mm;margin-top:4mm;font-size:7.9pt;color:#5a5145;align-items:center}'
    + '.mb-lg{display:flex;align-items:center;gap:1.6mm}'
    + '.mb-lbox{display:inline-flex;align-items:center;justify-content:center;width:6mm;height:5mm;border:.25mm solid #bfe3ca;background:#e8f5ec;border-radius:1.2mm}'
    + '.mb-lbox.mb-lna{background:#f6f3ec;border-color:#ddd3bf;color:#a89e8b;font-size:7pt;font-weight:800}'
    + '.mb-lbox.mb-lem{background:#fff;border-color:#d9cfb9}'
    + '.mb-bars{margin-top:1mm}'
    + '.mb-brow{display:flex;align-items:center;gap:3mm;margin-bottom:2.6mm;font-size:8.8pt}'
    + '.mb-bl{flex:0 0 30mm;font-weight:700;color:#2b2620}'
    + '.mb-bt{flex:1 1 auto;height:5mm;background:#efe9dc;border-radius:2.5mm;overflow:hidden;display:block}'
    + '.mb-bt i{display:block;height:100%;background:linear-gradient(90deg,#2a6cb5,#1f4f8b);border-radius:2.5mm}'
    + '.mb-bv{flex:0 0 14mm;font-weight:800;color:#1f4f8b}'
    + '.mb-bm{flex:0 0 22mm;font-size:7.8pt;color:#6b6252}'
    + '.mb-sign{display:flex;justify-content:space-between;gap:6mm;margin-top:3.5mm;padding-top:2.5mm;border-top:.3mm dashed #ddd3bf;font-size:8pt;color:#6f6657}'
    + '.mb-sign b{color:#16397a}'
        + '@media print{body{background:#fff}.mbwrap{padding:0}.mbpg{margin:0;box-shadow:none;break-after:page;page-break-after:always}.mbpg:last-child{break-after:auto;page-break-after:auto}}'
    + (meta.extraCss || '');
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">' +
    '<title>التقرير الشهري الشامل — ' + mbEsc(mbMonthLabel(rep)) + '</title>' +
    '<style>' + fontFaceCss() + '</style>' +
    '<style>' + css + '</style></head><body><div class="mbwrap" id="rroot"></div>' +
    '<script>' + docScript + '<\/script></body></html>';
}


/* ---------- صفحة «ملخص الشهر» جوه لوحة الأدمن ---------- */
function mbScreenCss(){
  return '#mbp{--mbn:#16396a;--mbb:#1f4f8b;--mbln:#e4dbc9;--mbtx:#2b2620}'
  + '#mbp .mb-band{background:linear-gradient(90deg,#16396a,#1f4f8b);color:#fff;border-radius:14px;padding:14px 18px;margin:0 0 12px}'
  + '#mbp .mb-band h2{margin:0;font-size:19px;font-weight:900}'
  + '#mbp .mb-band .mb-sub{font-size:12.5px;color:#cfe0f5;margin-top:3px}'
  + '#mbp .mb-kpis{display:flex;gap:8px;margin:10px 0 4px;flex-wrap:wrap}'
  + '#mbp .mb-kpi{flex:1 1 140px;border:1px solid var(--mbln);border-radius:10px;padding:10px;background:#fff}'
  + '#mbp .mb-kpi span{display:block;font-size:11.5px;color:#6b6252;margin-bottom:4px;line-height:1.4}'
  + '#mbp .mb-kpi b{font-size:22px;color:var(--mbn);font-weight:900;line-height:1.1}'
  + '#mbp .mb-kpi small{display:block;font-size:11px;color:#9a9080;margin-top:4px;line-height:1.5}'
  + '#mbp .mb-kpi .mb-kpi2{color:#8a5a1f;font-weight:700}'
  + '#mbp .mb-h2{font-size:16px;color:var(--mbn);margin:16px 0 8px;padding-bottom:5px;border-bottom:1px solid var(--mbln)}'
  + '#mbp .mb-h3{font-size:14px;color:var(--mbn);font-weight:800;margin:14px 0 6px;display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}'
  + '#mbp .mb-h3 i{font-style:normal;font-size:11.5px;color:#6b6252;font-weight:600}'
  + '#mbp .mb-tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 0 6px}'
  + '#mbp table.mbt{width:100%;border-collapse:collapse;margin:0 0 4px;font-size:13px;min-width:520px}'
  + '#mbp table.mbt.mb-grid{min-width:560px}'
  + '#mbp table.mbt th{background:#f4efe2;color:#4a4237;font-size:11.5px;font-weight:800;padding:7px 5px;border:1px solid #e0d7c3;text-align:center;line-height:1.35}'
  + '#mbp table.mbt td{font-size:13px;padding:6px 5px;border:1px solid #ece4d4;text-align:center;color:var(--mbtx)}'
  + '#mbp table.mbt td.n{text-align:right;font-weight:700}'
  + '#mbp table.mbt td.mb-v{font-weight:800;color:var(--mbb)}'
  + '#mbp table.mbt td.mb-dash{color:#b5ab98}'
  + '#mbp table.mbt tbody tr:nth-child(even) td{background:#fcfaf4}'
  + '#mbp table.mbt tr.tot td{background:#f4efe2!important;font-weight:900;color:var(--mbn)}'
  + '#mbp table.mbt th.mb-cap{background:var(--mbn);color:#fff;font-size:12px;text-align:right;padding:8px 9px}'
  + '#mbp table.mbt tr.mb-g td{padding:4px 5px;font-size:12.5px}'
  + '#mbp table.mbt td.mb-mk{width:34px;padding:4px 0}'
  + '#mbp table.mbt th.mb-mk{width:34px;font-size:10px}'
  + '#mbp table.mbt td.mb-on{background:#e8f5ec!important}'
  + '#mbp table.mbt th.mb-na-h{color:#a89e8b;font-size:10.5px;line-height:1.3}'
  + '#mbp table.mbt th.mb-na-h span{font-size:9px;font-weight:600}'
  + '#mbp table.mbt td.mb-na{background:#f6f3ec!important}'
  + '#mbp .mb-star{color:#b45309;font-weight:800}'
  + '#mbp .mb-foot-note{font-size:11.5px;color:#6b6252;margin:2px 0 0;line-height:1.7}'
  + '#mbp .mb-roll{display:flex;flex-wrap:wrap;gap:6px 22px;margin:6px 0 0;font-size:12.5px;color:var(--mbtx)}'
  + '#mbp .mb-roll b{color:var(--mbn)}'
  + '#mbp .mb-sub2{color:#6b6252;font-size:11.5px}'
  + '#mbp .mb-note{border:1px solid var(--mbln);background:#fbf8f1;border-radius:10px;padding:11px 13px;font-size:12px;color:#6f6657;line-height:1.9;margin-top:12px}'
  + '#mbp .mb-note b{color:#4a4237}'
  + '#mbp .mb-warn{border:1px solid #f2c3bc;background:#fdecea;color:#7d2b22;border-radius:10px;padding:11px 13px;font-size:12.5px;line-height:1.8;margin:0 0 12px}'
  + '#mbp .mb-warn b{color:#a3352b}'
  + '#mbp .mb-nb{font-size:9.5px!important;color:#a89e8b!important;font-weight:700}'
  + '#mbp .mb-legend{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:10px;font-size:12px;color:#5a5145;align-items:center}'
  + '#mbp .mb-lg{display:flex;align-items:center;gap:6px}'
  + '#mbp .mb-lbox{display:inline-flex;align-items:center;justify-content:center;width:22px;height:18px;border:1px solid #bfe3ca;background:#e8f5ec;border-radius:4px}'
  + '#mbp .mb-lbox.mb-lna{background:#f6f3ec;border-color:#ddd3bf;color:#a89e8b;font-size:11px;font-weight:800}'
  + '#mbp .mb-lbox.mb-lem{background:#fff;border-color:#d9cfb9}'
  + '#mbp .mb-bars{margin-top:6px}'
  + '#mbp .mb-brow{display:flex;align-items:center;gap:10px;margin-bottom:9px;font-size:13px}'
  + '#mbp .mb-bl{flex:0 0 110px;font-weight:700;color:var(--mbtx)}'
  + '#mbp .mb-bt{flex:1 1 auto;height:12px;background:#efe9dc;border-radius:6px;overflow:hidden;display:block}'
  + '#mbp .mb-bt i{display:block;height:100%;background:linear-gradient(90deg,#2a6cb5,#1f4f8b);border-radius:6px}'
  + '#mbp .mb-bv{flex:0 0 46px;font-weight:800;color:var(--mbb)}'
  + '#mbp .mb-bm{flex:0 0 76px;font-size:11.5px;color:#6b6252}'
  + '#mbp .mb-sign{display:flex;justify-content:space-between;gap:12px;margin-top:18px;padding-top:9px;border-top:1px dashed #ddd3bf;font-size:12px;color:#6f6657;flex-wrap:wrap}'
  + '#mbp .mb-sign b{color:#16397a}'
  + '#mbp .mb-cover{border:2px solid #d9cfb9;border-radius:14px;padding:18px;background:linear-gradient(180deg,#fbf8f1,#fff);margin-bottom:12px}'
  + '#mbp .mb-kick{font-size:14px;font-weight:800;color:var(--mbb)}'
  + '#mbp .mb-si{font-size:12px;color:#6f6657;margin-top:4px}'
  + '#mbp .mb-rule{height:3px;background:linear-gradient(90deg,#1f4f8b,#c9a227,#1f4f8b);margin:12px 0 0;border-radius:2px}'
  + '#mbp .mb-cover h1{font-size:24px;margin:10px 0 2px;color:var(--mbn);font-weight:900;line-height:1.2}'
  + '#mbp .mb-mo{font-size:16px;color:var(--mbtx);font-weight:800}'
  + '#mbp .mb-per{font-size:12.5px;color:#4a4237;margin-top:8px}'
  + '#mbp .mb-sample{display:inline-block;margin-top:8px;background:#fdecea;color:#a3352b;border:1px solid #f2c3bc;border-radius:6px;padding:4px 9px;font-size:12px;font-weight:800}'
  + '@media(max-width:560px){#mbp .mb-kpi{flex:1 1 100%}#mbp .mb-bl{flex:0 0 82px}#mbp .mb-bm{display:none}#mbp table.mbt{min-width:0;font-size:12px}#mbp table.mbt th{font-size:10.5px;padding:6px 3px}#mbp table.mbt td{padding:5px 3px}#mbp table.mbt.mb-grid{min-width:470px}}';
}

function monthlyScreenHtml(rep, meta){
  meta = meta || {};
  var us = monthlyUnits(rep, meta), out = [];
  /* تحذير قبل الطباعة: فصل مالوش أي تسجيل حضور في الشهر هيطلع «—» في التقرير */
  try{
    var noRec = (rep.classes || []).filter(function(c){
      return !((c.days || []).some(function(x){ return x.attRec; }));
    });
    if(noRec.length){
      out.push('<div class="banner wine" style="margin:10px 0"><span>⚠️</span><div><b>قبل ما تطبع:</b> ' +
        noRec.map(function(c){ return esc(mbClassName(c.code)); }).join(' · ') +
        ' مفيهوش أي تسجيل حضور في الشهر ده — هيطلع «—» في التقرير. لو المفروض يتسجل، سجّله الأول وافتح الصفحة تاني.</div></div>');
    }
  }catch(e){}

  us.forEach(function(u){
    if(u.t === 'break') return;
    if(u.t === 'table'){
      out.push('<div class="mb-tw"><table class="mbt' + (u.cls ? ' ' + u.cls : '') + '"><thead>' + u.head + '</thead><tbody>' + (u.rows || []).join('') + '</tbody></table></div>');
      return;
    }
    out.push(u.html);
  });
  return out.join('');
}

var MB_FIRST_YM = '2026-12';
function mbMonthOpts(year, sel){
  var out = '';
  MB_MONTHS.forEach(function(nm, i){
    var m = mbP2(i + 1);
    if(String(year) === '2026' && m < '12') return;
    out += '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + nm + '</option>';
  });
  return out;
}
function renderMonthPage(){
  var app = $('#app');
  /* ملخص الشهر لازم يفتح على مرحلة الأدمن اللي فاتح الصفحة، مش على ابتدائي دايمًا */
  var __stg = ADM_STAGE;
  if(MEM.mbStage !== __stg){ MEM.mbStage = __stg; MEM.mbRows = null; }
  var cur = todayISO().slice(0,7);
  if(cur < MB_FIRST_YM) cur = MB_FIRST_YM;
  var ymv = MEM.mbMonth || cur;
  if(ymv < MB_FIRST_YM) ymv = MB_FIRST_YM;
  var moOpts = mbMonthOpts(ymv.slice(0, 4), ymv.slice(5, 7));
  var ys = '';
  for(var y = 2026; y <= 2030; y++){ ys += '<option value="' + y + '"' + (String(y) === ymv.slice(0, 4) ? ' selected' : '') + '>' + y + '</option>'; }
  app.innerHTML =
    '<div class="row between"><h1 style="margin:0">ملخص الشهر</h1>' +
    '<a class="btn small ghost" href="#/admin">رجوع للأدمن</a></div>' +
    '<div class="row" style="gap:8px;margin-top:10px"><button class="btn small" id="mbp-s1" type="button">ابتدائي</button><button class="btn small" id="mbp-s2" type="button">إعدادي</button></div>' +
    '<div class="card" style="margin-top:12px">' +
    '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">' +
    '<div class="field" style="margin:0;min-width:150px"><label>الشهر</label><select id="mbp-m">' + moOpts + '</select></div>' +
    '<div class="field" style="margin:0;min-width:110px"><label>السنة</label><select id="mbp-y">' + ys + '</select></div>' +
    '<button class="btn primary" id="mbp-print" disabled>طباعة التقرير</button>' +
    '</div>' +
    '<div class="muted" style="margin-top:6px;font-size:11.5px">التقارير متاحة من ديسمبر 2026 — بداية الموقع (مفيش بيانات قبل كده).</div>' +
'<div class="muted" id="mbp-hint" style="margin-top:8px">بيحمّل بيانات الشهر…</div>' +
    '</div>' +
    '<div id="mbp" style="margin-top:14px"></div>';
  var st = document.getElementById('mbp-screen-css');
  if(!st){ st = document.createElement('style'); st.id = 'mbp-screen-css'; document.head.appendChild(st); }
  st.textContent = mbScreenCss();

  var box = $('#mbp'), hint = $('#mbp-hint'), pbtn = $('#mbp-print');
  function paint(rep){
    var by = (servant() || {}).name || 'مشرف الموقع';
    var nf = (rep.fri || []).length;
    var anyRec = false;
    (rep.classes || []).forEach(function(c){
      (c.sections || []).forEach(function(sc){ (sc.days || []).forEach(function(x){ if(x.attRec) anyRec = true; }); });
    });
    if(!nf || !anyRec){
      var head = !nf
        ? 'الشهر ده لسه مفيش فيه جمعات عدّت.'
        : 'مفيش تسجيل حضور في الشهر ده.';
      var body = !nf
        ? 'التقرير بيحسب الجمعات اللي عدّت لحد النهارده بس. لو الشهر لسه ما بدأش أو الجمعات لسه جاية، مفيش حاجة تتطبع — ارجع للشهر ده بعد أول جمعة.'
        : 'فيه ' + friCountTxt(nf) + ' عدّت في الشهر ده، بس مفيش أي تسجيل حضور محفوظ فيها. ده مش معناه إن الحضور صفر — معناه إن الجمعات ما اتسجلتش. سجّل حضور جمعة واحدة على الأقل وبعدها التقرير هيطلع كامل.';
      box.innerHTML = '<div class="card empty">' +
        '<div style="margin-bottom:8px"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="4.6" width="17.6" height="16" rx="2.6" fill="#f4efe2" stroke="#c9bda3" stroke-width="1.4"/><path d="M3.2 9.4h17.6M8 2.8v3.4M16 2.8v3.4" stroke="#c9bda3" stroke-width="1.4" stroke-linecap="round"/><path d="M7.6 13.4h3.2M7.6 17h6.8" stroke="#b5ab98" stroke-width="1.6" stroke-linecap="round"/></svg></div>' +
        '<b>' + head + '</b>' +
        '<div class="muted" style="margin-top:6px;line-height:1.9">' + body + '</div>' +
        '<div class="muted" style="margin-top:8px">الشهر المختار: <b>' + mbEsc(MB_MONTHS[+rep.mo - 1] || '') + ' ' + ar(rep.y) + '</b></div></div>';
      hint.textContent = !nf ? 'مفيش جمعات عدّت في الشهر ده لحد النهارده، فمفيش تقرير يتطبع.' : 'الشهر ده مفيهوش تسجيل حضور، فمفيش تقرير يتطبع.';
      pbtn.disabled = true;
      return;
    }
    box.innerHTML = monthlyScreenHtml(rep, { by: by, at: new Date(), footNote: '' });
    var nstu = +(rep.students || 0);
    hint.textContent = (nstu
      ? ('الشهر ده فيه ' + kidWord(nstu) + '، ' + (nf ? ('و' + friWord(nf) + ' عدّت. ') : 'ولسه مفيش جمع عدّت. '))
      : ('الشهر ده مفيهوش مخدومين، ' + (nf ? ('و' + friWord(nf) + ' عدّت. ') : 'ولسه مفيش جمع عدّت. '))) + 'الطباعة بتطلع نفس التفصيل في PDF مرتب.';
    pbtn.disabled = false;
  }
  /* بوابة باسورد المرحلة: لو التصريح بتاع مرحلة تانية، بنطلب باسوردها هنا نفسها، ومنقفلش الجلسة */
  function stageLabel(){ return MEM.mbStage === 'primary' ? 'الأدمن' : ('أدمن ' + stageName(MEM.mbStage)); }
  function showGate(){
    MEM.mbRows = null;
    pbtn.disabled = true;
    hint.textContent = 'الشهر ده بيحتاج تصريح ' + stageName(MEM.mbStage) + '، مش التصريح اللي معاك.';
    box.innerHTML = '<div class="card" style="max-width:430px">' +
      '<h2 style="margin:0 0 6px;font-size:16px">باسورد ' + esc(stageLabel()) + '</h2>' +
      '<p class="lead" style="margin:0 0 10px">اكتب باسورد ' + esc(stageLabel()) + ' عشان تشوف ملخص الشهر بتاع المرحلة دي.</p>' +
      '<form id="mbg-f" novalidate><div class="field" id="mbg-pass"><label for="mbg-p">باسورد ' + esc(stageLabel()) + '</label>' +
      '<input id="mbg-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
      '<button class="btn primary" type="submit" style="width:100%">دخول</button></form></div>';
    var f = document.getElementById('mbg-f');
    if(!f) return;
    f.onsubmit = function(e){
      e.preventDefault();
      var inp = document.getElementById('mbg-p'), em = document.querySelector('#mbg-pass .errmsg');
      var v = (inp && inp.value ? inp.value : '').trim();
      if(!v){ if(em) em.textContent = 'اكتب الباسورد'; document.getElementById('mbg-pass').classList.add('err'); return; }
      var b = f.querySelector('button'); if(b){ b.disabled = true; b.textContent = 'بيدخل…'; }
      var stg = MEM.mbStage;
      adminUnlockCall(stg, v).then(function(res){
        if(res && res.ok && res.token){
          ADMIN_TOKS[stg] = res.token; ADMIN_TOK = res.token; ADMIN_TOK_AT = Date.now();
          adminTokStart(); admSave(); MEM.mbRows = null; load();
          return;
        }
        if(b){ b.disabled = false; b.textContent = 'دخول'; }
        if(em){ em.textContent = 'الباسورد غلط'; document.getElementById('mbg-pass').classList.add('err'); }
      }).catch(function(){
        if(b){ b.disabled = false; b.textContent = 'دخول'; }
        toast('محصلش الدخول — جرّب تاني');
      });
    };
  }
  function load(){
    var want = $('#mbp-m').value, wy = $('#mbp-y').value;
    if(!want || !wy) return;
    MEM.mbMonth = wy + '-' + want;
    if(!stageTok(MEM.mbStage)){ showGate(); return; }
    box.innerHTML = '<div class="muted">بيتجهّز…</div>';
    hint.textContent = 'بيحمّل بيانات الشهر…';
    pbtn.disabled = true;
    if(MEM.mbRows){ paint(monthlyData(MEM.mbRows, MEM.mbMonth, null, MEM.mbStage)); return; }
    allClassData(function(rows){
      var got = rows || [];
      var any = false;
      for(var k = 0; k < got.length; k++){ if(got[k] && got[k].data){ any = true; break; } }
      if(!any){
        /* البيانات فاضية مش دليل إن التصريح خلص — منقفلش الجلسة ومنرميش المستخدم بره */
        MEM.mbRows = null;
        pbtn.disabled = true;
        box.innerHTML = '';
        hint.textContent = 'مفيش بيانات رجعت للمرحلة دي بالتصريح اللي معاك. جرّب تدخل باسورد ' + stageLabel() + '.';
        showGate();
        return;
      }
      MEM.mbRows = got;
      paint(monthlyData(MEM.mbRows, MEM.mbMonth, null, MEM.mbStage));
    }, MEM.mbStage);
  }
  function paintStage(){ var a = document.getElementById('mbp-s1'), b = document.getElementById('mbp-s2');
    if(a) a.className = 'btn small' + (MEM.mbStage !== 'prep' ? ' primary' : '');
    if(b) b.className = 'btn small' + (MEM.mbStage !== 'primary' ? ' primary' : ''); }
  paintStage();
  (function(){ var a = document.getElementById('mbp-s1'), b = document.getElementById('mbp-s2');
    if(a) a.onclick = function(){ MEM.mbStage = 'primary'; MEM.mbRows = null; paintStage(); load(); };
    if(b) b.onclick = function(){ MEM.mbStage = 'prep'; MEM.mbRows = null; paintStage(); load(); }; })();
  $('#mbp-m').onchange = load;
  $('#mbp-y').onchange = function(){
    var y = $('#mbp-y').value, m = $('#mbp-m').value;
    if(y === '2026' && m < '12') m = '12';
    $('#mbp-m').innerHTML = mbMonthOpts(y, m);
    load();
  };
  pbtn.onclick = function(){ printMonthly(MEM.mbMonth || ymv, null, MEM.mbStage); };
  /* لو المرحلة المختارة معاهاش تصريح، البوابة بتظهر من أول مرة ومنغيرش الجلسة */
  if(!stageTok(MEM.mbStage)){ showGate(); return; }
  load();
}

/* ---------- طباعة تقرير الشهر (من صفحة ملخص الشهر) ---------- */
function printMonthly(ymv, d, stageKey){
  var w = null;
  try{ w = window.open('', '_blank'); }catch(e){ w = null; }
  if(w){
    try{
      w.document.open();
      w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>بيتجهّز التقرير…</title><style>body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;background:#f7f4ec;color:#22303f;margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.b{padding:26px 20px}.sp{width:34px;height:34px;margin:0 auto 16px;border:4px solid #e2dbc9;border-top-color:#1f4f8b;border-radius:50%;animation:r 1s linear infinite}@keyframes r{to{transform:rotate(360deg)}}p{margin:0;font-size:15px;font-weight:700;line-height:1.9}</style></head><body><div class="b"><div class="sp"></div><p>بيتجهّز التقرير…</p><p style="font-size:12.5px;font-weight:600;color:#6b6353">استنى لحد ما البيانات تجهز، وبعدها هتلاقي زرار الطباعة.</p></div></body></html>');
      w.document.close();
    }catch(e){}
  } else { toast('المتصفح منع فتح النافذة — هنحاول تاني'); }
  allClassData(function(rows){
    var rep = monthlyData(rows || [], ymv, null, stageKey);
    var by = (servant() || {}).name || 'مشرف الموقع';
    var html = monthlyDocHtml(rep, { by: by, at: new Date() });
    if(w && !w.closed){ w.document.open(); w.document.write(html); w.document.close(); return; }
    toast('المتصفح منع فتح صفحة الطباعة');
  }, stageKey);
}
/* ===== MB REPORT END ===== */

/* ================= قراءات الجمعة ================= */
/* سجل لكل جمعة في ملف friday-readings.v1.js، والصفحة بتختار الجمعة الجاية لوحدها:
   من السبت اللي قبلها لآخر يوم الجمعة بتوقيت القاهرة. مفيش أي تعديل يدوي أسبوعي. */
var FR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
/* شارة «جديد» على كارت الرئيسية: بتظهر لحد السبت ٢٦/١٢/٢٠٢٦ وبعدها بتختفي خالص */
var FR_BADGE_UNTIL = '2026-12-26';
var FR_ORDER = [
  { k:'paul', name:'البولس' },
  { k:'catholic', name:'الكاثوليكون' },
  { k:'acts', name:'الإبركسيس' },
  { k:'psalm', name:'المزمور' },
  { k:'gospel', name:'الإنجيل' }
];
function frData(){ var d = window.__FRIDAY_READINGS_V1; return (d && d.fridays && d.fridays.length) ? d : null; }
/* كارت الرئيسية مش محتاج ملف القراءات الكامل (٤١٢ كيلو): محتاج بس يعرف أي جمعات ليها سجل.
   fr-card.v1.js ملف صغير (حوالي كيلو) بيتولّد من نفس المصدر وقت البناء. */
function frCardData(){ return window.__FR_CARD_V1 || null; }
var FR_CARD_TRIED = false;
function frCardLoad(cb){
  if(window.__FR_CARD_V1){ if(cb) cb(); return; }
  if(FR_CARD_TRIED) return;
  FR_CARD_TRIED = true;
  var sc = document.createElement('script');
  sc.src = 'fr-card.v1.js';
  sc.onload = function(){ try{ if(cb) cb(); }catch(e){} };
  sc.onerror = function(){ try{ if(cb) cb(); }catch(e){} };
  document.head.appendChild(sc);
}
var FR_DATA_BUSY = false, FR_DATA_TRIES = 0, FR_DATA_FAILED = false, FR_DATA_CB = [];
function frDataFlush(){
  var q = FR_DATA_CB; FR_DATA_CB = [];
  for(var i = 0; i < q.length; i++){ try{ q[i](); }catch(e){} }
}
function frLoadData(cb){
  if(frData()){ FR_DATA_FAILED = false; if(cb) cb(); return; }
  if(FR_DATA_FAILED){ if(cb) cb(); return; }
  if(cb) FR_DATA_CB.push(cb);
  if(FR_DATA_BUSY) return;
  if(FR_DATA_TRIES >= 2){ FR_DATA_FAILED = true; frDataFlush(); return; }
  FR_DATA_BUSY = true; FR_DATA_TRIES++;
  var sc = document.createElement('script');
  sc.src = 'friday-readings.v1.js';
  sc.onload = function(){ FR_DATA_BUSY = false; frDataFlush(); };
  sc.onerror = function(){
    FR_DATA_BUSY = false;
    /* محاولة تانية سريعة بعد ثانية، وبعدها رسالة واضحة بدل التحميل الأبدي */
    setTimeout(function(){ frLoadData(); }, 1000);
  };
  document.head.appendChild(sc);
}
function frRetryData(){
  FR_DATA_FAILED = false; FR_DATA_TRIES = 0; FR_DATA_BUSY = false;
  try{ render(); }catch(e){}
}
function frCairoToday(){
  try{
    var s = new Intl.DateTimeFormat('en-CA', { timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  }catch(e){}
  var d = new Date();
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}
function frDay(iso){ var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
/* تاريخ حقيقي ولا لأ — «2026-13-45» بيعدّي regex الأرقام بس مش تاريخ */
function frValidISO(x){
  var t = String(x || '');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  var p = t.split('-'), y = +p[0], m = +p[1], d = +p[2];
  if(m < 1 || m > 12 || d < 1) return false;
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function frAdd(iso, n){ var d = new Date(frDay(iso).getTime() + n * 86400000); return d.toISOString().slice(0, 10); }
function frDateLabel(iso){ var p = iso.split('-'); return (+p[2]) + ' ' + FR_MONTHS[+p[1] - 1] + ' ' + p[0]; }
function frShortLabel(iso){ var p = iso.split('-'); return (+p[2]) + ' ' + FR_MONTHS[+p[1] - 1]; }
function frNextFriday(iso){ var d = (5 - frDay(iso).getUTCDay() + 7) % 7; return frAdd(iso, d); }
/* ---------- التاريخ القبطي ----------
   الجدول مخزّن بمفتاح قبطي (شهر-يوم) لأن قراءات اليوم بتتكرر كل سنة بنفس التاريخ القبطي.
   أول توت بييجي ١١ سبتمبر، وبيبقى ١٢ سبتمبر في السنة اللي بعدها سنة كبيسة.
   أيام الصوم الكبير والخمسين بتتحرك مع عيد القيامة، فبتتخزن بتاريخها الميلادي (سجل كامل). */
var FR_CMONTHS = ['توت','بابة','هاتور','كيهك','طوبة','أمشير','برمهات','برمودة','بشنس','بؤونة','أبيب','مسرى','نسئ'];
function frLeap(y){ return (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)); }
function frToutDate(gy){
  var d = frLeap(gy + 1) ? 12 : 11;
  return new Date(Date.UTC(gy, 8, d));
}
function frCoptic(iso){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null;
  var p = iso.split('-'), gy = +p[0];
  var t = frToutDate(gy), d = frDay(iso);
  if(d.getTime() < t.getTime()) t = frToutDate(gy - 1);
  var doy = Math.round((d.getTime() - t.getTime()) / 86400000);
  if(doy < 0) return null;
  var m = Math.floor(doy / 30) + 1, dd = (doy % 30) + 1;
  var cy = t.getUTCFullYear() - 283;  /* ١ توت سنة ١ قبطي = سبتمبر ٢٨٤ م */
  return { y:cy, m:m, d:dd, key:(m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd, label:dd + ' ' + FR_CMONTHS[m - 1] + ' ' + cy };
}
/* ---------- محرك السنة القبطية ----------
   المحرك مقسّم: e01..e13 (شهر قبطي لكل ملف) + el (الصوم الكبير) + ep (الخمسين).
   الصفحة بتحمّل جزء اليوم اللي بتعرضه بس، ولو اليوم ليه سجل مكتوب مش بتحمّل حاجة خالص.
   الفكرة: أي جمعة في أي سنة تتحل لوحدها — تاريخ ميلادي → يوم قبطي → قراءات.
   الصوم الكبير والخمسين بيمشوا مع عيد القيامة (حساب أرثوذكسي)، وباقي السنة بالتاريخ القبطي. */
/* الترقيم: البيانات محفوظة بترقيم المصدر (katameros = العبري، ونفس أرقام فان دايك)،
   والعرض بترقيم سبتواجنتي: ناقص ١ لمز ١٠–١٤٧، ومز ١–٩ و١٤٨–١٥٠ زي ما هم.
   مز ٩/١٠، ١١٤/١١٥، ١٤٦/١٤٧ ليهم نجمة لأن الترقيم السبتواجنتي فيهم محتاج تأكيد. */
var FR_PSALM_LXX = false;
function frEng(){ return window.__READINGS_ENGINE_V1 || null; }
function frEasterGreg(y){
  var a = y % 4, b = y % 7, c = y % 19;
  var d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  var mo = Math.floor((d + e + 114) / 31), da = ((d + e + 114) % 31) + 1;
  var t = Date.UTC(y, mo - 1, da) + 13 * 86400000;   /* فصح يوليانس + ١٣ يوم = جريجوري (١٩٠٠–٢٠٩٩) */
  return new Date(t).toISOString().slice(0, 10);
}
/* خريطة الترقيم العبري → السبتواجنتي (مكتوبة صريحة، مش قاعدة طرح):
   ١–٨ زي ما هم · ٩+١٠ = ٩ · ١١–١١٣ ناقص ١ · ١١٤+١١٥ = ١١٣ · ١١٦ = ١١٤/١١٥ ·
   ١١٧–١٤٦ ناقص ١ · ١٤٧ = ١٤٦/١٤٧ · ١٤٨–١٥٠ زي ما هم. */
function frPsLxx(n){
  var k = +n;
  if(k <= 8) return String(k);
  if(k === 9 || k === 10) return '9';
  if(k <= 113) return String(k - 1);
  if(k === 114 || k === 115) return '113';
  if(k === 116) return '114/115';
  if(k <= 146) return String(k - 1);
  if(k === 147) return '146/147';
  return String(k);
}
function frPsSplit(n){ return (+n === 116 || +n === 147); }
/* المزامير المقسمة: العبري ١١٦ آياته ١–٩ = سبتواجنتي ١١٤، وآياته ١٠–١٩ = ١١٥.
   والعبري ١٤٧ آياته ١–١١ = ١٤٦، وآياته ١٢–٢٠ = ١٤٧. بنوزّع الأعداد على المزمورين. */
function frPsSplitRef(ch, vs){
  var cut = (ch === 116) ? 9 : 11;
  var lowCh = (ch === 116) ? '114' : '146';
  var highCh = (ch === 116) ? '115' : '147';
  if(!vs) return { txt: lowCh + '/' + highCh, split: true };
  var toks = String(vs).replace(/،/g, ',').split(',');
  var low = [], high = [], cross = false;
  for(var i = 0; i < toks.length; i++){
    var t = toks[i].trim();
    if(!t) continue;
    var m = t.match(/^(\d+)(?:-(\d+))?$/);
    if(!m){ low.push(t); continue; }
    var lo = +m[1], hi = m[2] ? +m[2] : lo;
    if(hi <= cut) low.push(t);
    else if(lo > cut) high.push(t);
    else { cross = true; low.push(lo + '-' + cut); high.push((cut + 1) + '-' + hi); }
  }
  var parts = [];
  if(low.length) parts.push(lowCh + ':' + low.join('، '));
  if(high.length) parts.push(highCh + ':' + high.join('، '));
  return { txt: parts.join('؛ '), split: cross };
}
function frPsRef(ref){
  if(!ref || !FR_PSALM_LXX) return ref;
  var s = String(ref);
  if(s.indexOf('مزامير') < 0) return s;
  return s.split('؛').map(function(part){
    var p = part.trim(), hasName = false;
    if(p.indexOf('مزامير') === 0){ hasName = true; p = p.slice(6).trim(); }
    var m = p.match(/^(\d+)(?:\s*:\s*(.*))?$/);
    if(!m) return part;
    var k = +m[1], vs = m[2] || '', out = '', star = '';
    if(k === 116 || k === 147){
      var r = frPsSplitRef(k, vs);
      out = r.txt; star = r.split ? ' *' : '';
    } else {
      out = frPsLxx(k) + (vs ? ':' + vs : '');
    }
    return (hasName ? 'مزامير ' : '') + out + star;
  }).join('؛ ');
}
function frPsSpecial(ref){
  if(!FR_PSALM_LXX) return false;
  var hit = false;
  String(ref || '').split('؛').forEach(function(part){
    var p = part.trim();
    if(p.indexOf('مزامير') === 0) p = p.slice(6).trim();
    var m = p.match(/^(\d+)(?:\s*:\s*(.*))?$/);
    if(!m) return;
    var k = +m[1], vs = m[2] || '';
    if(k === 116 || k === 147){
      var r = frPsSplitRef(k, vs);
      if(r.split) hit = true;
    }
  });
  return hit;
}
function frRefStr(parts){
  var E = frEng(); if(!E || !parts || !parts.length) return '';
  return parts.map(function(p){
    var nm = (E.books && (E.books[p[0]] || E.books[String(p[0])])) || p[0];
    return nm + ' ' + p[1] + ':' + p[2];
  }).join('؛ ');
}
function frEngineDay(iso){
  var E = frEng(); if(!E) return null;
  var d = frDay(iso), y = +iso.slice(0, 4);
  var easter = frDay(frEasterGreg(y));
  var diff = Math.round((d.getTime() - easter.getTime()) / 86400000);
  var dow = d.getUTCDay(), rec = null, src = '', ekey = '';
  if(diff >= -55 && diff <= -1){
    var w = Math.floor((diff + 55) / 7) + 1;
    var k = 'W' + w + '-D' + dow;
    if(E.lent && E.lent[k]){ rec = E.lent[k]; src = 'lent'; ekey = k; }
  } else if(diff >= 0 && diff <= 49){
    var w2 = Math.floor(diff / 7);
    var k2 = 'W' + w2 + '-D' + dow;
    if(E.pent && E.pent[k2]){ rec = E.pent[k2]; src = 'pent'; ekey = k2; }
  }
  if(!rec){
    var cp = frCoptic(iso);
    if(cp){
      var k3 = (cp.m < 10 ? '0' : '') + cp.m + '-' + (cp.d < 10 ? '0' : '') + cp.d;
      if(E.annual && E.annual[k3]){ rec = E.annual[k3]; src = 'annual'; ekey = k3; }
    }
  }
  if(!rec) return null;
  return { src:src, key:ekey, name:rec.name || '', day:rec.day || {}, hours:rec.hours || null };
}
function frGenRecord(iso){
  var g = frEngineDay(iso); if(!g) return null;
  var cp = frCoptic(iso), rd = g.day;
  function one(parts){ var r = frRefStr(parts); return r ? { ref:r } : null; }
  var out = { date:iso, coptic:(cp ? cp.label : ''), generated:true, verified:null,
    sources:['katameros.app'], engineName:g.name, engineSrc:g.src,
    readings:{ paul:one(rd.paul), catholic:one(rd.catholic), acts:one(rd.acts),
      psalm:one(rd.liturgy_psalm), gospel:one(rd.liturgy_gospel) } };
  if(rd.prophecy && rd.prophecy.length) out.prophecy = { ref:frRefStr(rd.prophecy) };
  /* أسبوع الآلام: طقس الساعات — بنعرضه بطقس الساعات زي الجمعة العظيمة */
  if(g.hours && g.hours.length){
    out.rite = g.name || 'أسبوع الآلام';
    out.hours = g.hours.map(function(h){
      return { name:h.name || '', psalm:h.psalm || '', gospels:(h.gospels || []).slice() };
    });
  }
  return out;
}
/* المحرك مقسّم: ملف لكل شهر قبطي + ملف للصوم + ملف للخمسين. بنحمّل الجزء اللي محتاجه اليوم بس. */
var FR_ENG_FAILED = false, FR_ENG_CB = {}, FR_ENG_DONE = {};
function frEngNeed(iso){
  var d = frDay(iso), easter = frDay(frEasterGreg(+iso.slice(0, 4)));
  var diff = Math.round((d.getTime() - easter.getTime()) / 86400000);
  if(diff >= -55 && diff <= -1) return 'el';
  if(diff >= 0 && diff <= 49) return 'ep';
  var cp = frCoptic(iso);
  return cp ? ('e' + (cp.m < 10 ? '0' : '') + cp.m) : null;
}
function frEngLoaded(part){
  if(!part) return false;
  if(FR_ENG_DONE[part]) return true;
  /* لو الجزء اتحمّل قبل كده في نفس الجلسة من غير ما نسجله */
  var E = window.__READINGS_ENGINE_V1; if(!E) return false;
  return false;
}
function frLoadEngine(iso, cb){
  var part = frEngNeed(iso);
  if(!part){ if(cb) cb(); return; }
  if(frEngLoaded(part)){ if(cb) cb(); return; }
  if(FR_ENG_CB[part]){ if(cb) FR_ENG_CB[part].push(cb); return; }
  FR_ENG_CB[part] = cb ? [cb] : [];
  var sc = document.createElement('script');
  sc.src = part + '.v1.js';
  sc.onload = function(){ FR_ENG_DONE[part] = true; var q = FR_ENG_CB[part] || []; FR_ENG_CB[part] = null; for(var i = 0; i < q.length; i++){ try{ q[i](); }catch(e){ if(window.console) console.error(e); } } };
  sc.onerror = function(){ FR_ENG_CB[part] = null; FR_ENG_FAILED = true; frEngFailFlush(); };
  document.head.appendChild(sc);
}
function frEngFailFlush(){ try{ render(); }catch(e){} }
function frRetryEngine(){
  FR_ENG_FAILED = false;
  try{ render(); }catch(e){}
}
/* نصوص القراءات الكاملة: ملف لكل نص شهر قبطي (نصين للشهر) + ملف لكل أسبوع صوم/خمسين.
   الصفحة بتحمّل ملف اليوم اللي بتعرضه بس. */
var FR_T_CB = {};
function frTextSlot(iso){
  var g = frEngineDay(iso); if(!g || !g.key) return null;
  var cp = frCoptic(iso);
  if(g.src === 'annual'){
    if(!cp) return null;
    var m = (cp.m < 10 ? '0' : '') + cp.m;
    return { file:'m' + m + (cp.d <= 15 ? 'a' : 'b'), key:g.key };
  }
  if(g.src === 'lent') return { file:'l' + g.key.split('-')[0].toLowerCase(), key:g.key };
  if(g.src === 'pent') return { file:'p' + g.key.split('-')[0].toLowerCase(), key:g.key };
  return null;
}
function frTextFor(iso){
  var slot = frTextSlot(iso); if(!slot) return null;
  var store = window.__FR_T && window.__FR_T[slot.file];
  if(!store) return null;
  return store[slot.key] || null;
}
function frLoadTexts(iso, cb){
  var slot = frTextSlot(iso);
  if(!slot){ if(cb) cb(); return; }
  var store = window.__FR_T && window.__FR_T[slot.file];
  if(store){ if(cb) cb(); return; }
  if(FR_T_CB[slot.file]){ if(cb) FR_T_CB[slot.file].push(cb); return; }
  FR_T_CB[slot.file] = cb ? [cb] : [];
  var sc = document.createElement('script');
  sc.src = slot.file + '.v1.js';
  sc.onload = function(){ var q = FR_T_CB[slot.file] || []; FR_T_CB[slot.file] = null; for(var i=0;i<q.length;i++){ try{ q[i](); }catch(e){} } };
  sc.onerror = function(){ FR_T_CB[slot.file] = null; };
  document.head.appendChild(sc);
}
function frApplyTexts(rec, tx){
  if(!rec || !tx) return rec;
  var out = rec;
  out.readings = out.readings || {};
  var L = tx.l || {};
  ['paul','catholic','acts','psalm','gospel'].forEach(function(k){
    if(L[k] && L[k].text){
      out.readings[k] = out.readings[k] || {};
      out.readings[k].ref = L[k].ref || out.readings[k].ref;
      out.readings[k].full = L[k].text;
    }
  });
  out.hasTexts = true;
  return out;
}
/* اليوم ده واقع في الصوم الكبير أو الخمسين؟ (بيتحدد من فارق عيد القيامة، مش من المحرك) */
function frMovable(iso){
  var p = frEngNeed(iso);
  return p === 'el' || p === 'ep';
}
/* اليوم ده ليه سجل مكتوب بإيد؟ لو أيوه مش محتاجين نحمّل جزء المحرك خالص. */
function frWritten(iso){
  var data = frData(); if(!data) return false;
  var list = data.fridays || [], i;
  for(i = 0; i < list.length; i++){ if(list[i] && list[i].date === iso) return true; }
  if(frMovable(iso)) return false;
  var cp = frCoptic(iso);
  return !!(cp && (data.coptic || {})[cp.key]);
}
/* ---------- شرح الأيام القبطية (٣٦٦ يوم) ----------
   كل شهر قبطي له ملف fxMM.v1.js بيتحمّل بس لما الصفحة تعرض يوم من الشهر ده.
   الملف فيه لكل يوم: الآية المهمة بنصها + «يعني» + النبذة + نركز على إيه + الخيط + السنكسار. */
var FR_EXP_CB = {}, FR_EXP_FAILED = {};
function frExpKey(iso){
  /* الأيام المتحرّكة (صوم/خمسين) مفتاحها أسبوعها ويومها مش اليوم القبطي */
  if(frMovable(iso)){
    var g = frEngineDay(iso);
    if(g && g.key) return (g.src === 'pent' ? 'p' : 'l') + g.key;
    return null;
  }
  var cp = frCoptic(iso); return cp ? cp.key : null;
}
function frExpMonth(iso){
  if(frMovable(iso)) return 'fx-mov';
  var cp = frCoptic(iso); return cp ? ('fx' + (cp.m < 10 ? '0' : '') + cp.m) : null;
}
function frExpFor(iso){
  var k = frExpKey(iso); if(!k) return null;
  return (window.__FR_EXP && window.__FR_EXP[k]) || null;
}
function frLoadExp(iso, cb){
  var file = frExpMonth(iso);
  if(!file || !frExpKey(iso)){ if(cb) cb(); return; }
  if(frExpFor(iso)){ if(cb) cb(); return; }
  /* ملف الشرح لو فشل مرة، مش بنحاول تاني في نفس الجلسة (مافيش ٤٠٤ متكررة ولا رسايل كونسول) */
  if(FR_EXP_FAILED[file]){ if(cb) cb(); return; }
  if(FR_EXP_CB[file]){ if(cb) FR_EXP_CB[file].push(cb); return; }
  FR_EXP_CB[file] = cb ? [cb] : [];
  var sc = document.createElement('script');
  sc.src = file + '.v1.js';
  sc.onload = function(){ var q = FR_EXP_CB[file] || []; FR_EXP_CB[file] = null; for(var i=0;i<q.length;i++){ try{ q[i](); }catch(e){} } };
  sc.onerror = function(){ FR_EXP_CB[file] = null; FR_EXP_FAILED[file] = true; };
  document.head.appendChild(sc);
}
function frApplyExp(rec, exp){
  if(!rec || !exp) return rec;
  var rd = rec.readings = rec.readings || {};
  Object.keys(exp.r || {}).forEach(function(k){
    var e = exp.r[k] || {}, cur = rd[k] = rd[k] || {};
    if(e.ref && !cur.ref) cur.ref = e.ref;
    if(e.full && !cur.full) cur.full = e.full;
    if(e.note && (!cur.verse || !cur.verse.note)) cur.verse = { text:(cur.verse && cur.verse.text) || e.v || '', ref:(cur.verse && cur.verse.ref) || e.vref || '', note:e.note };
    if(e.summary && !cur.summary) cur.summary = e.summary;
    if(e.focus && !cur.focus) cur.focus = e.focus;
  });
  if(exp.thread && !rec.thread) rec.thread = exp.thread;
  /* «نركز على إيه» لليوم: بييجي في ملف الشرح ومكانه كان بيتوه لأيام البصخة (طقس الساعات) */
  if(exp.note && !rec.note) rec.note = exp.note;
  if(exp.s && (!rec.synaxarion || !rec.synaxarion.summary)) rec.synaxarion = exp.s;
  rec.explained = true;
  return rec;
}
function frLookup(date){
  var data = frData(); if(!data) return null;
  var list = data.fridays || [], i;
  /* سجل كامل بالتاريخ الميلادي (الصوم الكبير/الخمسين أو سجل مكتوب صريح) */
  for(i = 0; i < list.length; i++){ if(list[i] && list[i].date === date) return list[i]; }
  /* ولا سجل بالتاريخ القبطي: نفس اليوم القبطي في أي سنة.
     بس لو اليوم ده واقع في الصوم الكبير أو الخمسين، قراءات الصوم هي اللي تتقرأ مش قراءات اليوم القبطي. */
  var cp = frCoptic(date), idx = data.coptic || {};
  var eng = frEngineDay(date);
  var movable = frMovable(date) || !!(eng && (eng.src === 'lent' || eng.src === 'pent'));
  if(cp && idx[cp.key] && !movable){
    var t = idx[cp.key];
    return { date:date, coptic:cp.label, verified:(t.verified === true), sources:t.sources || [], readings:t.readings, synaxarion:t.synaxarion, thread:t.thread };
  }
  /* ولا مكتوب: محرك السنة القبطية يطلّع القراءات (من غير شرح لسه) */
  var gen = frGenRecord(date);
  if(gen) return gen;
  return null;
}
function frActive(iso){
  var data = frData(); if(!data) return null;
  var today = frCairoToday();
  var want = frValidISO(iso) ? iso : '';
  var date = want || frNextFriday(today);
  var rec = frLookup(date);
  return { today:today, date:date, rec:rec, opens:frAdd(date, -6), data:data, isNext:(date === frNextFriday(today)) };
}
function frChipsHTML(){
  return '<span class="fr-tag">البولس</span><span class="fr-tag">الكاثوليكون</span>' +
    '<span class="fr-tag">الإبركسيس</span><span class="fr-tag">المزمور</span><span class="fr-tag">الإنجيل</span><span class="fr-tag">السنكسار</span>';
}
/* أسبوع الآلام: مفيش قراءات خالص (قرار كيرلس ٢١/١٢/٢٠٢٦) — بيتعرض سطرين بس */
function frHolyWeek(iso, r){
  try{
    /* المدى اللي مالوش قراءات: من سبت لعازر (عيد القيامة − ٨) للتلات بعد شم النسيم (عيد القيامة + ٢).
       الحساب من محرك الموقع نفسه (frEasterGreg) — مش من تواريخ مكتوبة في الكود. */
    if(/^\d{4}-\d{2}-\d{2}$/.test(String(iso||''))){
      var _d = frDay(iso), _e = frDay(frEasterGreg(+String(iso).slice(0,4)));
      var _df = Math.round((_d.getTime() - _e.getTime()) / 86400000);
      if(_df >= -8 && _df <= 2) return true;   /* سبت لعازر (−٨) ← التلات بعد شم النسيم (+٢) */
    }
    var k = frExpKey(iso) || '';
    if(/^lW8-/.test(k)) return true;
    var g = frEngineDay(iso);
    if(g && /^lW8-/.test(String(g.key || ''))) return true;
    var nm = (r && (r.rite || r.engineName)) || '';
    if(nm.indexOf('البصخة') >= 0 || nm.indexOf('العظيمة') >= 0) return true;
  }catch(e){}
  return false;
}
/* الزراير في شاشة أسبوع الآلام: اللينك ممكن يكون أي يوم في الأسبوع (مش جمعة)،
   فبنقفش على أقرب جمعة حقيقية — مش ±٧ أيام أعمى (اللي كان بيودّي على أيام مش جمع). */
function frHolyWeekNext(iso){ return isFridayISO(iso) ? frAdd(iso, 7) : frNextFriday(iso); }
function frHolyWeekPrev(iso){ return frAdd(frHolyWeekNext(iso), isFridayISO(iso) ? -14 : -7); }
function frSubLine(r){
  if(!r) return '—';
  if(r.rite) return esc(r.rite) + ' · طقس الساعات';
  var cp = esc(r.coptic || '—');
  return (r.readings && (r.readings.paul || r.readings.gospel)) ? cp + ' · القداس' : cp;
}
/* شارة «جديد»: تظهر أول مرة تفتح فيها الصفحة والقراءات الجديدة لسه ما ابتدتش (قبل سبتها)،
   وبتتخزن إنها اتشافت فمش بترجع تظهر تاني لنفس الجمعة. */
function frBadgeNew(a){
  if(!a || !a.rec || a.today >= a.opens) return false;
  var seen = '';
  try{ seen = localStorage.getItem('fr.badge.v1') || ''; }catch(e){}
  return seen !== a.date;
}
function frBadgeMark(a){ try{ localStorage.setItem('fr.badge.v1', a.date); }catch(e){} }
function frRefHTML(ref){
  var t = String(ref || '');
  var m = t.match(/^(.*?)([0-9٠-٩][0-9٠-٩\s:؛\-–,]*)$/);
  if(!m) return esc(t);
  var name = m[1].trim(), nums = m[2].trim();
  return esc(name) + (name ? ' ' : '') + '<bdi dir="ltr" style="unicode-bidi:isolate">' + esc(nums) + '</bdi>';
}
function latIso(str){
  return esc(str).replace(/([A-Za-z][A-Za-z0-9._\-]*\.[A-Za-z]{2,})/g, '<bdi dir="ltr">$1</bdi>');
}
function frChipsHTML(rec){
  var h = '<span class="fr-tag">البولس</span><span class="fr-tag">الكاثوليكون</span>' +
    '<span class="fr-tag">الإبركسيس</span><span class="fr-tag">المزمور</span><span class="fr-tag">الإنجيل</span>';
  return h + '<span class="fr-tag">السنكسار</span>';
}
function frPsFootnote(r){
  if(!r) return '';
  var refs = [];
  var rd = r.readings || {};
  ['paul','catholic','acts','psalm','gospel'].forEach(function(k){ if(rd[k] && rd[k].ref) refs.push(rd[k].ref); });
  (r.hours || []).forEach(function(o){ if(o && o.psalm) refs.push(o.psalm); });
  var any = refs.some(function(x){ return frPsSpecial(x); });
  return any ? '<div class="fr-note" style="margin-top:6px">* المزمور ده من المزامير اللي انقسمت في السبتواجنتي (١١٦ = ١١٤+١١٥، و١٤٧ = ١٤٦+١٤٧)، فترقيم الآية جوّاه محتاج تأكيد — رقم الإصحاح نفسه صح.</div>' : '';
}
/* ضغطة مزدوجة على أزرار التنقل بين الجُمَع كانت بتعدّي جمعتين — قفل قصير */
try{
  if(!window.__frNavBound){
    window.__frNavBound = 1;
    document.addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== document && !(el.classList && el.classList.contains('fr-nav'))) el = el.parentNode;
      if(!el || el === document || !el.querySelector) return;
      var a = e.target && e.target.closest ? e.target.closest('.fr-nav a') : null;
      if(!a) return;
      var now = Date.now();
      if(window.__frNavT && now - window.__frNavT < 600){ e.preventDefault(); return; }
      window.__frNavT = now;
    }, true);
  }
}catch(e){}
function frNavHTML(a){
  var pd = frAdd(a.date, -7), nd = frAdd(a.date, 7);
  var h = '<div class="fr-nav">' +
    '<a class="btn" href="#/readings/' + pd + '">→ الجمعة اللي فاتت</a>';
  var _act = null; try{ var _a0 = frActive(); _act = _a0 && _a0.date; }catch(e){}
  if(_act && a.date !== _act) h += '<a class="btn" href="#/readings">الجمعة الحالية</a>';
  h += '<a class="btn" href="#/readings/' + nd + '">الجمعة اللي جاية ←</a>' +
  '</div>';
  return h;
}
function frHomeCardHTML(){
  var a = frActive();
  if(!a){
    /* مفيش ملف كامل محمّل — بنستخدم ملف الكارت الصغير بدل ما ننزّل ٤١٢ كيلو للكارت.
       اللي الكارت بيعرضه (التاريخ + سطر أسبوع الآلام + البنود) مش محتاج سجل القراءات نفسه. */
    var cd = frCardData();
    if(!cd){ frCardLoad(function(){ try{ render(); }catch(e){} }); return ''; }
    var _today = frCairoToday(), _date = frNextFriday(_today);
    var _hasRec = (cd.dates || []).indexOf(_date) >= 0;
    if(!_hasRec && !frHolyWeek(_date)) return '';
    a = { today:_today, date:_date, rec:{}, opens:frAdd(_date, -6), data:null, isNext:true };
  }
  if(frBadgeNew(a)) frBadgeMark(a);
  /* أسبوع الآلام مالوش سجل قراءات، فلازم الفحص ده قبل «مفيش سجل» — وإلا الكارت يختفي خالص */
  if(frHolyWeek(a.date)){
    return '<section class="fr-card">' +
      '<div class="fr-card-hd">' +
        '<div class="fr-card-title"><b>قراءات الجمعة</b></div>' +
        '<div class="fr-card-date">' + esc(frDateLabel(a.date)) + '</div>' +
      '</div>' +
      '<div class="fr-card-bd">' +
        '<p>أسبوع الآلام — كل سنة وانتم طيبين</p>' +
        '<div class="fr-card-go"><a class="btn primary" href="#/readings">افتح قراءات الجمعة ←</a></div>' +
      '</div>' +
    '</section>';
  }
  if(!a.rec) return '';
  return '<section class="fr-card">' +
    '<div class="fr-card-hd">' +
      '<div class="fr-card-title">' + (frBadgeNew(a) ? '<span class="chip gold">جديد</span>' : '') + '<b>قراءات الجمعة</b></div>' +
      '<div class="fr-card-date">' + esc(frDateLabel(a.date)) + '</div>' +
    '</div>' +
    '<div class="fr-card-bd">' +
      '<p>الآية المهمة بنصها + شرحها + «نركز على إيه» + الخيط اللي رابطهم — عشان الخادم يشرح للأطفال وهو فاهم.</p>' +
      '<div class="chips fr-card-chips">' + frChipsHTML(a.rec) + '</div>' +
      '<div class="fr-card-go"><a class="btn primary" href="#/readings">افتح قراءات الجمعة ←</a></div>' +
    '</div>' +
  '</section>';
}
function frItemHTML(n, name, ref, summary, focus, syn, verse, full){
  return '<article class="fr-item' + (syn ? ' syn' : '') + '">' +
    '<div class="top"><span class="fr-num">' + n + '</span><h3>' + esc(name) + '</h3>' +
    (ref ? '<span class="fr-ref">' + frRefHTML(frPsRef(ref)) + '</span>' : '') + '</div>' +
    (full ? '<p class="fr-full">' + esc(full) + '</p>' : '') +
    (verse && verse.text ? '<blockquote class="fr-verse">' + esc(verse.text) +
      (verse.ref ? '<cite>' + esc(frPsRef(verse.ref)) + '</cite>' : '') + '</blockquote>' : '') +
    (verse && verse.note ? '<p class="fr-vnote">' + esc(verse.note) + '</p>' : '') +
    (summary ? '<p class="fr-txt">' + esc(summary) + '</p>' : '') +
    (focus ? '<div class="fr-focus"><b>نركز على إيه؟</b> ' + esc(focus) + '</div>' : '') +
  '</article>';
}
function renderReadingsPage(){
  var app = $('#app');
  var _r = route();
  /* رابط فيه تاريخ مش صحيح: لازم رسالة واضحة، مش رجوع صامت للرئيسية */
  if(_r[1] && !frValidISO(_r[1])){
    try{ document.title = 'تاريخ مش صحيح — قراءات الجمعة — مدارس الأحد'; }catch(e){}
    app.innerHTML = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>' +
      '<section class="fr-head"><div class="fr-head-main">' +
        '<div class="fr-kicker">قراءات الجمعة</div>' +
        '<h1>تاريخ مش صحيح</h1>' +
        '<div class="fr-sub">الرابط اللي فتحته فيه تاريخ مش صحيح، أو الجمعة دي مش موجودة. اختار الجمعة اللي تقصدها من الصفحة.</div>' +
      '</div>' +
      '<div class="fr-window"><div class="t">تاريخ غير صحيح</div><div class="d">مفيش يوم بالتاريخ ده</div><div class="t">اختار جمعة من الصفحة</div></div>' +
      '</section>' +
      '<div class="card" style="margin-top:14px;text-align:center;padding:24px 18px">' +
      '<div style="font-size:26px;margin-bottom:6px" aria-hidden="true">📅</div>' +
      '<div class="muted" style="margin-top:6px;font-size:13px;line-height:1.7">الرابط اللي فتحته فيه تاريخ مش صحيح.<br>اختار جمعة من صفحة القراءات.</div>' +
      '<div class="row" style="justify-content:center;margin-top:14px;gap:8px"><a class="btn primary" href="#/readings" style="text-decoration:none">قراءات الجمعة</a><a class="btn ghost" href="#/" style="text-decoration:none">الرئيسية</a></div>' +
      '</div>';
    return;
  }
  var _want = frValidISO(_r[1]) ? _r[1] : frNextFriday(frCairoToday());
  /* أسبوع الآلام: من سبت لعازر لاتنين شم النسيم — سطر واحد بس، مفيش قراءات ولا سنكسار.
     بيتشاف قبل فحص «مش جمعة» عشان السبت والحد والاتنين دول يطلعوا نفس الشاشة. */
  if(frHolyWeek(_want)){
    app.innerHTML = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>' +
      '<section class="fr-head"><div class="fr-head-main">' +
        '<div class="fr-kicker">قراءات الجمعة</div>' +
        '<h1>أسبوع الآلام</h1>' +
        '<div class="fr-sub">كل سنة وانتم طيبين</div>' +
      '</div></section>' +
      '<div class="card" style="margin-top:14px;text-align:center">' +
        '<p class="lead" style="margin:0;font-size:18px;font-weight:700">أسبوع الآلام — كل سنة وانتم طيبين</p>' +
      '</div>' +
      '<div class="fr-nav">' +
        '<a class="btn" href="#/readings/' + esc(frHolyWeekPrev(_want)) + '">→ الجمعة اللي فاتت</a>' +
        '<a class="btn" href="#/readings/' + esc(frHolyWeekNext(_want)) + '">الجمعة اللي جاية ←</a>' +
      '</div>';
    return;
  }
  /* تاريخ صحيح بس مش جمعة: مانسميهوش «الجمعة» ولا نعرض قراءات يوم تاني باسمه */
  if(frValidISO(_r[1]) && !isFridayISO(_r[1])){
    var _wd = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    var _dd = _r[1], _nx = frNextFriday(_dd), _pv = frAdd(_nx, -7);
    var _dayName = _wd[frDay(_dd).getUTCDay()] || '';
    app.innerHTML = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>' +
      '<section class="fr-head"><div class="fr-head-main">' +
        '<div class="fr-kicker">قراءات الجمعة</div>' +
        '<h1>اليوم ده مش جمعة</h1>' +
        '<div class="fr-sub">التاريخ اللي في اللينك ' + esc(frDateLabel(_dd)) + (_dayName ? ' — ' + esc(_dayName) : '') +
        '، والقراءات بتتقرأ يوم الجمعة. اختار الجمعة اللي تقصدها:</div>' +
      '</div></section>' +
      '<div class="row" style="margin-top:14px;gap:10px;flex-wrap:wrap">' +
        '<a class="btn primary" href="#/readings/' + esc(_pv) + '">الجمعة ' + esc(frDateLabel(_pv)) + '</a>' +
        '<a class="btn" href="#/readings/' + esc(_nx) + '">الجمعة ' + esc(frDateLabel(_nx)) + '</a>' +
      '</div>';
    return;
  }
  /* بنستنى ملف البيانات الأول: السجل المكتوب بيتعرف منه، ولو اليوم ليه سجل مش بنحمّل جزء المحرك خالص */
  if(frData() && !frWritten(_want) && !frEngLoaded(frEngNeed(_want)) && !FR_ENG_FAILED){ frLoadEngine(_want, function(){ renderReadingsPage(); }); }
  if(frData() && frExpKey(_want) && !frExpFor(_want)){ frLoadExp(_want, function(){ renderReadingsPage(); }); }
  var a = frActive(_r[1]);
  if(!a){
    if(FR_DATA_FAILED){
      app.innerHTML = '<h1>قراءات الجمعة</h1><div class="card empty"><div class="i">📖</div>' +
        '<b>مش قادر أحمل القراءات</b>' +
        '<div>النت قطع لحظة تحميل ملف القراءات. جرّب تحديث الصفحة، أو اضغط الزرار تحت.</div>' +
        '<div style="margin-top:12px"><button class="btn primary" type="button" onclick="frRetryData()">جرّب تاني</button></div></div>';
      return;
    }
    frLoadData(function(){ render(); });
    app.innerHTML = '<h1>قراءات الجمعة</h1><div class="card empty"><div class="i">📖</div><b>بنحمّل قراءات الجمعة…</b><div>ثانية واحدة.</div></div>';
    return;
  }
  try{ setPageTitle('readings', a.date); }catch(e){}
  var r = a.rec, data = a.data;
  if(r) r = frApplyExp(r, frExpFor(a.date));
  /* السنكسار: ملف منفصل بيتحمّل مرة واحدة، ومصدره katameros.app — مش نص مكتوب عندنا */
  if(r && !(r.synaxarion && r.synaxarion.summary)){
    if(window.__SYNAX_V1){ if(window.__SYNAX_V1[a.date]) r.synaxarion = window.__SYNAX_V1[a.date]; }
    else if(!window.__SYNAX_TRIED){
      window.__SYNAX_TRIED = 1;
      var _sc = document.createElement('script');
      _sc.src = 'fr-synax.v1.js';
      _sc.onload = function(){ try{ renderReadingsPage(); }catch(e){} };
      document.head.appendChild(_sc);
    }
  }
  var _hw = frHolyWeek(a.date, r);

  if(r && r.generated){
    if(!frTextFor(a.date)){ frLoadTexts(a.date, function(){ renderReadingsPage(); }); }
    else { r = frApplyTexts(r, frTextFor(a.date)); }
  }
  /* الميعاد الرسمي للفتح لسه مجاش، بس القراءات ظاهرة فعلًا — النص لازم يقول الحقيقة */
  var _frToday = todayISO();
  var _frState = (!_frToday || !a.date) ? 'current' : (a.date < _frToday ? 'archive' : ((a.opens && _frToday >= a.opens) ? 'current' : 'preview'));
  var h = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>';
  if(r && r.verified === false && !r.pending) h += '<div class="fr-draft">بيانات تجريبية — المحتوى النهائي للسجل ده لسه مش متحط. الشكل والمنطق بس اللي بيتشاف هنا.</div>';
  h += '<section class="fr-head">' +
    '<div class="fr-head-main">' +
      '<div class="fr-kicker">قراءات الجمعة</div>' +
      '<h1>الجمعة ' + esc(frDateLabel(a.date)) + '</h1>' +
      '<div class="fr-sub">' + (_hw ? 'أسبوع الآلام' : frSubLine(r)) + '</div>' +
    '</div>' +
    '<div class="fr-window">' +
      (_frState === 'archive'
        ? '<div class="t">أرشيف</div>' +
          '<div class="d">الجمعة ' + esc(frShortLabel(a.date)) + '</div>' +
          '<div class="t">قراءات جمع قديمة — للمراجعة</div>'
        : (_frState === 'preview'
          ? '<div class="t">معاينة مبكرة</div>' +
            '<div class="d">الجمعة ' + esc(frShortLabel(a.date)) + '</div>' +
            '<div class="t">القراءات الرسمية من السبت ' + esc(frShortLabel(a.opens)) + '</div>'
          : '<div class="t">متاحة من</div>' +
            '<div class="d">السبت ' + esc(frShortLabel(a.opens)) + '</div>' +
            '<div class="t">لحد آخر يوم الجمعة</div>')) +
    '</div>' +
  '</section>' +
  frNavHTML(a);
  if(_frState === 'preview'){
    h += '<div class="card empty" style="margin-top:14px"><div class="i">🗓️</div><b>القراءات لسه معاينة مبكرة</b>' +
      '<div>القراءات الرسمية للجمعة دي بتتاح من السبت ' + esc(frShortLabel(a.opens)) + '. تعالى في ميعادها، أو اختار جمعة متاحة من اللي تحت.</div></div>' +
      frNavHTML(a);
    app.innerHTML = h;
    return;
  }
  if(_hw){
    h += '<div class="card" style="margin-top:14px;text-align:center">' +
      '<h2 style="margin:0 0 10px;font-size:20px">أسبوع الآلام</h2>' +
      '<p class="lead" style="margin:0">كل سنة وحضراتكم طيبين</p></div>';
    app.innerHTML = h;
    return;
  }
  if(!r){
    if(FR_ENG_FAILED){
      h += '<div class="card empty" style="margin-top:14px"><div class="i">📖</div><b>مش قادر أحمل قراءات اليوم</b>' +
        '<div>ملف المحرك اللي بيولّد قراءات أي يوم مش وصل. جرّب تحديث الصفحة، أو اضغط الزرار تحت.</div>' +
        '<div style="margin-top:12px"><button class="btn primary" type="button" onclick="frRetryEngine()">جرّب تاني</button></div></div>';
    } else if(!frEngLoaded(frEngNeed(_want))){
      h += '<div class="card empty" style="margin-top:14px"><div class="i">⏳</div><b>بنحمّل قراءات اليوم…</b>' +
        '<div>ثانية واحدة، بنجيب قراءات الجمعة ' + esc(frDateLabel(a.date)) + '.</div></div>';
    } else {
      var _tdy = todayISO();
      var _why = (a.opens && _tdy && _tdy < a.opens)
        ? 'القراءات الرسمية للجمعة دي بتتاح من السبت ' + esc(frShortLabel(a.opens)) + '، والنص لسه مش منزّل.'
        : 'مفيش سجل للجمعة ' + esc(frDateLabel(a.date)) + ' في ملف القراءات لحد دلوقتي.';
      h += '<div class="card empty" style="margin-top:14px"><div class="i">📖</div><b>قراءات الجمعة دي لسه مش منزّلة</b>' +
        '<div>' + _why + '</div></div>';
    }
    app.innerHTML = h;
    return;
  }
  if(r.pending){
    h += '<div class="fr-draft" style="background:#fdf3e7;border-color:#e6c88a;color:#7a5a1e;margin-top:14px">' +
      '<b>⏳ قراءات الجمعة دي لسه تحت المراجعة ومش منشورة.</b>' +
      '<div style="margin-top:6px">' +
      esc(r.dispute || r.note || 'في فرق بين المصادر على القراءات، فبنراجعها قبل ما تتنشر. اللي تحت هو اللي عندنا لحد دلوقتي وممكن يتغيّر.') +
      '</div></div>';
  }
  /* قرار كيرلس (٢١/١٢/٢٠٢٦): قراءات ساعات البصخة متتعرضش خالص — أسبوع الآلام مالوش قراءات.
     لو وصلنا هنا ولسه فيه rite، بنعرض سطر أسبوع الآلام وبس. */
  if(r.rite){
    h += '<div class="card" style="margin-top:14px;text-align:center"><p class="lead" style="margin:0;font-size:18px;font-weight:700">أسبوع الآلام — كل سنة وانتم طيبين</p></div>';
    app.innerHTML = h;
    return;
  }
  var rd = r.readings || {};
  if(r.generated && !r.explained){
    h += '<div class="fr-draft" style="background:#eef4fb;border-color:#b9cfe6;color:#2f4a63">' +
      (r.hasTexts ? 'القراءات كاملة بنصها لهذا اليوم من القطمارس — الشرح والنبذة لسه هيتكتبوا.' : 'القراءات دي من محرك السنة القبطية (كل يوم قبطي في السنة) — الشرح والآية بالتشكيل والنبذة لسه هييجوا لهذا اليوم.') +
      (r.engineName ? ' <b>' + esc(r.engineName) + '</b>' : '') + '</div>';
  }
  h += '<div class="fr-list">';
  for(var i = 0; i < FR_ORDER.length; i++){
    var it = rd[FR_ORDER[i].k] || {};
    h += frItemHTML(i + 1, FR_ORDER[i].name, it.ref || '', it.summary || '', it.focus || '', false, it.verse || null, it.full || '');
  }
  var nx = FR_ORDER.length;
  var sx = r.synaxarion || {};
  var _sxSum = sx.summary || '';
    try{ if(a.date !== frCairoToday()) _sxSum = _sxSum.replace(/الكنيسة بتفتكر النهاردة/g, 'الكنيسة بتفتكر في اليوم ده'); }catch(e){}
    h += frItemHTML(nx + 1, 'السنكسار', sx.title || '', _sxSum, sx.focus || '', true, null);
  h += '</div>';
  h += frPsFootnote(r);
  if(r.thread){
    var _th = String(r.thread);
    try{ if(a.date !== frCairoToday()) _th = _th.replace(/النهاردة/g, 'في الجمعة دي'); }catch(e){}
    h += '<section class="fr-thread"><b>✚ الخيط اللي رابطهم</b><p>' + esc(_th) + '</p></section>';
  }
  h += '<div class="fr-note">القراءات بتتنزل من السبت اللي قبل الجمعة وتفضل لحد آخر يوم الجمعة، وبعدها بتتغيّر لوحدها لقراءات الجمعة اللي بعدها — مفيش أي تعديل يدوي أسبوعي.' +
    (data.source && data.source.name ? ' المصدر الأساسي: ' + latIso(data.source.name) + '.' : '') + '</div>';
  app.innerHTML = h;
}
/* ================= دليل الاستخدام ================= */
function renderNotFound(){
  try{ document.title = 'الصفحة مش موجودة — مدارس الأحد'; }catch(e){}
  $('#app').innerHTML = '<div class="card" style="max-width:520px;margin:28px auto;text-align:center;padding:26px 20px">' +
    '<div style="font-size:30px;line-height:1;margin-bottom:8px" aria-hidden="true">\uD83E\uDDED</div>' +
    '<h1 style="margin:0 0 8px;font-size:20px">الصفحة مش موجودة</h1>' +
    '<p class="muted" style="margin:0 0 16px;line-height:1.8">الرابط اللي فتحته مش تابع للموقع أو اتغيّر. اختار من اللي تحت.</p>' +
    '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' +
      '<a class="btn primary" href="#/">الرئيسية</a>' +
      '<a class="btn" href="#/readings">قراءات الجمعة</a>' +
      '<a class="btn" href="#/guide">دليل الاستخدام</a>' +
    '</div></div>';
}
function renderGuide(){
$('#app').innerHTML =
'<h1>دليل الاستخدام</h1>' +
'<p class="lead">كل اللي محتاج تعرفه عشان تشتغل على الموقع، خطوة بخطوة.</p>' +
'<div class="card" style="margin-bottom:14px"><h2>١ · التسجيل والدخول</h2><ol>' +
'<li>افتح الموقع وسجّل: اسمك، رقم الموبايل، والفصل اللي بتخدم فيه. أو ادخل بحساب جوجل.</li>' +
'<li>الموقع هيديك كود من 6 حروف وأرقام. صوّره أو اكتبه في مكان أمين، لأنه بيدخّلك من أي جهاز.</li>' +
'<li>لو رجعت تاني، اكتب الكود في خانة «عندك كود؟» وهتدخل على طول.</li>' +
'</ol></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٢ · فتح الفصل واختيار القسم</h2><ol>' +
'<li><b>بعد ما تدخل</b>، الرئيسية بتعرض فصولك: اختار فصلك واكتب باسورد الفصل (بتاخده من أمين الفصل أو من الأدمن). قبل الدخول الرئيسية عامة ومفيهاش اختيار فصل.</li>' +
'<li>فصول أولى وتانية، وتالتة ورابعة، وخامسة وسادسة، وإعدادي مقسومة قسمين: أولاد وبنات. بعد الباسورد هيظهرلك اختيار القسم، تختار وتدخل على طول من غير باسورد تانية.</li>' +
'<li>حضانة مفيهاش تقسيم، بتدخل عليها مباشرة.</li>' +
'<li>كل حاجة جوه الصفحة بتخص القسم اللي انت فيه: المخدومين، الافتقاد، المتابعة الأسبوعية، ولوحة الشرف. لو عايز تشتغل في القسم التاني، دوس «تغيير القسم» من فوق.</li>' +
'<li>باسورد الفصل واحد للفصل كله، والقسمين بيدخلوا بيه.</li>' +
'</ol></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٣ · المخدومين</h2>' +
'<p>قايمة المخدومين بتظهر بالاسم. دوّر بالاسم أو الموبايل، ودوس «البطاقة» عشان تشوف بيانات المخدوم كاملة أو تعدّلها.</p>' +
'<p class="muted">الإضافة والتعديل محتاجين باسورد التعديل بتاع الفصل.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٤ · الحضور</h2>' +
'<p>مفيش صفحة حضور منفصلة. الحضور بيتحسب من «المتابعة الأسبوعية»: اللي بتعلّم عنده «خدمة» في يوم، بيتحسب حاضر في نفس اليوم.</p>' +
'<p>يعني خدمة واحدة كفاية، ومش محتاج تسجّل الحضور مرتين.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٥ · الافتقاد</h2>' +
'<p>صفحة الافتقاد شبكة شهرية: من فوق اختار الشهر والسنة، وهتلاقي جمعات الشهر كلها أعمدة، وأسماء المخدومين صفوف.</p>' +
'<p>دوس على خانة المخدوم في الجمعة اللي عايزها. أول حاجة تختار نوع الافتقاد: «تليفوني» أو «منزلي» — زرارين كبار جنب بعض.</p>' +
'<p>بعد كده تختار النتيجة: «غير متاح» أو «مبيردش» أو «تم الافتقاد». لازم تختار النوع الأول عشان النتيجة تفتح.</p>' +
'<p>وتحت النتيجة بتلاقي تنبيهات الأسبوع اللي أمين الخدمة ضافها، كل واحدة مربع — علّم على اللي نبّه عليه بس. لو مفيش تنبيهات، الجزء ده مش بيظهر.</p>' +
'<p>الخانة بعد الحفظ بتتحول خضرا ومكتوب فيها نوع الافتقاد، ونقطة صغيرة على طرفها بلون النتيجة (أخضر: تم الافتقاد، برتقالي: مبيردش، أحمر: غير متاح).</p>' +
'<p>لو عايز تشيل افتقاد اتسجل بالغلط: افتح الخانة تاني، ودوس على النوع المختار عشان يتشال، وشيل علامة التنبيهات، واحفظ.</p>' +
'<p>تحت الشبكة تقرير افتقاد الشهر: عدد الافتقادات التليفونية والمنزلية لكل مخدوم، وفي الآخر إجمالي الفصل.</p>' +
'<p><b>البحث والوصول السريع:</b> فوق الشبكة خانة بحث بتدوّر بالاسم أو الموبايل، وجنبها زرار «كمّل من هنا» بينطّك على أول مخدوم لسه من غير افتقاد في الجمعة المفتوحة. والعدّاد جنبهم بيقولك «معروض <bdi dir="ltr">X</bdi> من <bdi dir="ltr">N</bdi>» و«فاضل <bdi dir="ltr">Y</bdi> على الجمعة».</p>' +
'<p><b>لوحة الافتقاد:</b> فوق الشبكة لوحة بتجمّع اللي محتاج متابعة: «غايب جمعتين ورا بعض»، «من غير موبايل»، «من غير تاريخ ميلاد». ومنها زرار «اطبع ورقة الافتقاد» — ورقة فيها الغايبين على آخر جمعة مسجّلة، وموبايل كل واحد، وعمود «غايب جمعتين»، وعمود ملاحظات فاضي.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٦ · المتابعة الأسبوعية</h2>' +
'<p>من فوق اختار الشهر والسنة. الشبكة بتعرض جمعات الشهر أعمدة، وتحت كل جمعة 3 دواير لكل مخدوم: قداس، تونية / إيشارب، وخدمة.</p>' +
'<p>دوس على الدايرة عشان تعلّمها؛ الدايرة بتتحول خضرا وعليها علامة صليب سودا. تدوس عليها تاني عشان تشيل العلامة.</p>' +
'<p>تحت الشبكة تقرير الشهر: عدد كل نوع لكل مخدوم ونسبته، وسطر «إجمالي الفصل». مفيش زرار حساب، النسب بتتحدث لوحدها من اللي علّمته.</p>' +
'<p>فوق الشبكة خانة بحث بالاسم أو الموبايل، وزرار «كمّل من هنا» بينطّك على أول مخدوم لسه معلّمش عليه في الجمعة المفتوحة، والعدّاد بيقولك معروض كام من كام وفاضل كام على الجمعة.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٧ · لوحة الشرف</h2>' +
'<p>الترتيب بالنقاط، وبعده نسبة القداس والتونية / الإيشارب والخدمة لكل مخدوم في الشهر اللي مختاره في «المتابعة الأسبوعية». مفيش زرار حساب: النسب بتتحسب لوحدها من علامات المتابعة الأسبوعية.</p>' +
'<p>اللي بتعدله بنفسك هو النقاط، من «تعديل النقاط»، والزرار ده محتاج باسورد التعديل.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٨ · الاستيراد والتصدير</h2>' +
'<p>الاستيراد بياخد ملف إكسل (<bdi dir="ltr">xlsx</bdi>) أو <bdi dir="ltr">CSV</bdi> فيه شيت بأسماء المخدومين، وأعمدة زي تاريخ الميلاد والموبايلات والنقاط (لو موجودة في نفس الشيت).</p>' +
'<p><b>مهم:</b> أول خطوة في تاب «استيراد وتصدير» تختار القسم من خانة «القسم». الصفوف اللي في الملف وعمود «القسم» بتاعها فيه أولاد أو بنات بتروح قسمها زي ما هو مكتوب، والصفوف اللي من غير قسم بتروح القسم اللي اخترته. مفيش قسم افتراضي: لو مختارتش قسم، الموقع مش هيقبل ترفع الملف.</p>' +
'<p>الموقع بيعرض اللي اتقرا من الملف قبل الحفظ، وبيحذّرك من التواريخ الغلط، ومش بيحفظ حاجة غير لما توافق.</p>' +
'<p>في تاب «استيراد وتصدير»: «تصدير إكسل (<bdi dir="ltr">xlsx</bdi>)»، و«نزّل قالب استيراد» — ملف جاهز بأسماء الأعمدة الصح تملّاه وترفعه.</p>' +
'<p>ملف التصدير بياخد النسب من شهر «المتابعة الأسبوعية» اللي انت مختاره، والشهر مكتوب في اسم الملف.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٩ · صفحة الأدمن</h2>' +
'<p>صفحة الأدمن خاصة بأمين الخدمة، وبتتفتح بكلمة سر معاه. لو محتاج حاجة منها كلّم أمين الخدمة.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١٠ · صفحتي</h2>' +
'<p>من «صفحتي» فوق في شريط التنقل (بيبان لما تكون داخل بحسابك) تشوف بياناتك: اسمك، صورتك، الإيميل، رقم موبايلك، كودك، والفصل اللي بتخدم فيه.</p>' +
'<p>تقدر تغير صورتك (أو تشيلها)، وتعدّل اسمك والإيميل وتدوس «حفظ البيانات».</p>' +
'<p class="muted">رقم الموبايل والكود للعرض بس. الكود هو اللي بتدخل بيه وهو ثابت — لو ضاع، كلّم الأدمن وهو يبعتهولك من صفحة الخدام. ولو محتاج تغيّر رقمك، الأدمن بيغيّره.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١١ · أمناء الخدمة</h2>' +
'<p>«أمناء الخدمة» شبكة شهرية للخدام: لكل جمعة في الشهر ثلاث خانات — قداس، خدمة، تحضير. بتعلّم الخانة وبتتحفظ على طول، والصفحة نفسها بتقول لك محفوظة على السيرفر (وتظهر من أي جهاز) ولا على الجهاز ده بس.</p>' +
'<p>الصفحة بتتفتح بكلمة سر أمناء الخدمة (وهي مع أمين الخدمة)، وفيها زرار «ضيف خادم» وتصدير الشهر (<bdi dir="ltr">CSV</bdi>) واستيراد خدام من إكسل.</p>' +
'<p>تحت الشبكة تقرير الشهر: كل خادم وعدد القداس والخدمة والتحضير، ونسبتهم من عدد جمعات الشهر (مكتوب «<bdi dir="ltr">X</bdi> من <bdi dir="ltr">N</bdi>» جنب كل رقم).</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١٢ · لو النت قطع أو حصل خطأ</h2>' +
'<p>الحفظ شغال من غير نت: اللي بتعدّله بيتسجّل على جهازك، وبيتحاول يروح للسيرفر أول ما النت يرجع، وعدّاد صغير بيقولك فيه كام حاجة لسه مستنية.</p>' +
'<p>لو حد تاني عدّل نفس الخانة قبلك، بيظهرلك شريط مستمر (مش رسالة بتختفي) بيقولك إن فيه تعديل أحدث — عشان ترجع تراجع وتكتبه تاني.</p>' +
'<p>ولو حصل خطأ غير متوقع في الصفحة، بيطلع شريط أحمر «حصل خطأ غير متوقع — بياناتك محفوظة» فيه زرار تحديث.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١٣ · قراءات الجمعة</h2><ol>' +
'<li>من الرئيسية: كارت <b>قراءات الجمعة</b> اللي تحت. الصفحة بتفتح على الجمعة الجاية تلقائيًا.</li>' +
'<li>القراءات بتتاح من <b>السبت اللي قبل الجمعة</b> لحد آخر يوم الجمعة نفسه.</li>' +
'<li>جوه الصفحة: البولس، الكاثوليكون، الإبركسيس، المزمور، الإنجيل، والسنكسار — كل واحد بنصه وشرحه.</li>' +
'<li>أزرار <b>الجمعة اللي فاتت</b> و<b>الجمعة اللي جاية</b> بتنقلك أسبوع ورا أو قدام.</li>' +
'<li>لو فتحت جمع قديمة، الصفحة بتقول <b>أرشيف</b>؛ ولو جمع لسه ميعادها مجاش، بتقول <b>معاينة مبكرة</b>.</li>' +
'</ol></div>' +
'<div class="card"><h2>١٤ · محتاج مساعدة؟</h2>' +
'<p>لو نسيت الكود أو باسورد الفصل، أو حصلت مشكلة، دوس زرار «مساعدة» اللي فوق في شريط التنقل، واسأله، ولو مش عارف الجواب بيديك زرار تكلّم بيه كيرلس على واتساب. ولو حبيت تكلم كيرلس على واتساب على طول، من جوه المساعد فيه زرار «كلّم كيرلس عاطف».</p></div>';
}
/* ================= بداية ================= */
if(location.pathname.indexOf('demo') < 0){
try{ var _sv = servant(); if(_sv && _sv.class_code === 'demo'){ setServant(null); setAuthTok(null); } }catch(e){}
}
if('serviceWorker' in navigator && location.protocol === 'https:'){ try{ navigator.serviceWorker.register('sw.js?v=2026-12-23-cardoff').catch(function(){}); }catch(e){} }
var OAUTH = grabOAuth();
/* رجوع من جوجل لصفحة «الإدارة»: لو الدخول بدأ من هناك، نرجّعه لنفس الصفحة */
try{ if(OAUTH && OAUTH.ok && localStorage.getItem('ss.sa.back.v1')){ localStorage.removeItem('ss.sa.back.v1'); if((location.hash||'').indexOf('/sa') < 0) location.hash = '#/sa'; } }catch(e){}
render();
/* طابور الحفظ: يظهر العدد اللي لسه مش مرفوع، ويتحاول يرفعه أول ما الصفحة تفتح */
try{ qBadge(); if(qRead().length && navigator.onLine !== false){ qFlush().then(function(n){ qRefreshAfterFlush(n); if(n > 0) toast('اترفع ' + ar(n) + ' حفظ كان مستني النت'); }); } }catch(e){}
if(OAUTH && OAUTH.ok){ setTimeout(googleResolve, 400); }
else if(OAUTH && OAUTH.error){ setTimeout(function(){ modal('<h2>جوجل مارضيش يدخّلك</h2><p class="lead">حصلت مشكلة وقت الدخول بجوجل. جرّب تاني، ولو فضلت جرّب تدخل بكودك.</p><button class="btn primary" onclick="closeModal()">تمام</button>'); }, 60); }
else if(authTok()){ googleResolve(); }
    if(ttlHours) a.p_ttl_hours = ttlHours;
    return rpc('admin_unlock_stage', a);
  }
  var b = { p_pass:pass, p_device:devId(), p_scope:(st === 'prep' ? 'prep' : 'admin') };
  if(ttlHours) b.p_ttl_hours = ttlHours;
  return rpc('admin_unlock', b);
}
function adminSetPassCall(st, oldPass, newPass){
  if(st === 'sec' || st === 'uni') return rpc('admin_set_password_stage', { p_stage:st, p_old:oldPass || '', p_new:newPass });
  return rpc('admin_set_password', { p_old:oldPass || '', p_new:newPass });
}
/* حزام أمان: لو كود الديمو اتحقن في الموقع الحقيقي من غير طبقة العزل،
   امسح أي مفاتيح ss.* قبل ما الموقع يقراها — عشان بيانات الديمو ما تختلطش بالحقيقي */
try{
  if(window.__DEMO && !window.__DEMO_ISOLATED){
    var _ks = [];
    for(var _i = 0; _i < localStorage.length; _i++){ var _k = localStorage.key(_i); if(_k && _k.indexOf('ss.') === 0) _ks.push(_k); }
    for(var _j = 0; _j < _ks.length; _j++) localStorage.removeItem(_ks[_j]);
  }
}catch(e){}
var K_SERVANT = 'ss.servant.v1';
var K_ADMIN = 'ss.admin.v1';
var MEM = { cls:null, entry:null, edit:null, data:null, tab:'students', section:null, mbStage:'primary' };
/* ===== فتح باسورد الإضافة على الجهاز =====
الباسورد بيتكتب مرة واحدة على الجهاز ده، والسيرفر بيدّي تصريح مؤقت
بدل ما الباسورد نفسه يتحفظ على الموبايل. التصريح مربوط بالجهاز ده
وبالفصل وبالخادم، وبينتهي بعد المدة اللي تحت (بالساعات)، أو لما
الخادمة تدوس «اقفل». أي جهاز تاني بيفضل مقفول ويطلب الباسورد. */
var K_EDIT = 'ss.edit.v2';
var K_DEV = 'ss.dev.v1';
var EDIT_HOURS = 8;
var EDIT_MS = EDIT_HOURS * 60 * 60 * 1000;
function devId(){
try{
var d = localStorage.getItem(K_DEV);
if(!d){ d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(K_DEV, d); }
return d;
}catch(e){ return 'nodev'; }
}
function editUnlockGet(){
try{
var v = JSON.parse(localStorage.getItem(K_EDIT) || 'null');
if(!v || !v.t || !v.exp){ localStorage.removeItem(K_EDIT); return null; }
if(Date.now() > Number(v.exp)){ localStorage.removeItem(K_EDIT); return null; }
var s = servant();
if(!s || !s.code || s.code !== v.code) return null;
return v;
}catch(e){ return null; }
}
function editUnlockSet(tok, expMs){
var s = servant() || {};
try{
localStorage.setItem(K_EDIT, JSON.stringify({
t: tok,
exp: expMs || (Date.now() + EDIT_MS),
code: s.code || '',
cls: MEM.cls || '',
dev: devId()
}));
}catch(e){}
}
function editUnlockClear(silent){
var u = editUnlockGet();
try{ localStorage.removeItem(K_EDIT); }catch(e){}
MEM.edit = null;
paintEditState();
if(!silent && u && u.t) rpc('edit_lock', { p_token:u.t }).catch(function(){});
}
function editExpired(){
editUnlockClear(true);
toast('التصريح انتهى — اكتب الباسورد تاني');
}
function editPurgeOld(){
try{
var old = JSON.parse(localStorage.getItem('ss.edit.v1') || 'null');
if(old && old.p) localStorage.removeItem('ss.edit.v1');
}catch(e){ try{ localStorage.removeItem('ss.edit.v1'); }catch(e2){} }
}
editPurgeOld();
function paintEditState(){
var box = $('#edit-state');
if(box){
box.innerHTML = MEM.edit
? '<span class="chip gold">🔓 الإضافة مفتوحة على الجهاز ده — ' + ar(EDIT_HOURS) + ' ساعات</span>'
: '';
}
var lb = $('#btn-lock');
if(lb) lb.style.display = MEM.edit ? '' : 'none';
}
/* ================= أدوات ================= */
function $(s, r){ return (r||document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function nrm(v){ return String(v==null?'':v).toLowerCase().replace(/[\u0660-\u0669]/g,function(c){return String(c.charCodeAt(0)-0x0660);}).replace(/[\u06F0-\u06F9]/g,function(c){return String(c.charCodeAt(0)-0x06F0);}).replace(/[\u064B-\u0652\u0640\u0670]/g,'').replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647').replace(/\s+/g,' ').trim(); }
function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g, function(c){
return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
function ar(n){ return String(n==null?'':n); }
/* ستايل الخط المحلي — بنقراه من الصفحة نفسها عشان يفضل مصدر واحد،
   والنوافذ اللي بتتفتح (الطباعة والتقارير) تاخد نفس الخط بالظبط. */
function fontFaceCss(){
var n = document.getElementById('fontface');
return n ? n.textContent : '';
}
/* ---------- صورة المخدوم ---------- */
/* صورة المخدوم: لو الصورة مش موجودة أو فشل تحميلها، أول حرف من الاسم بيبان مكانها —
   من غير أي رسالة خطأ ومن غير أي طلب زيادة. */
function avaImg(src, ch){
return '<b class="phch">' + esc(ch || '؟') + '</b>' +
'<img loading="lazy" decoding="async" src="' + esc(src) + '" alt="" onerror="this.remove()">';
}
function avaHTML(st, extra){
var p = st && st.photo;
var pv = st && st.ph;
var ch = String((st && st.name) || '').trim().charAt(0) || '؟';
var cl = 'ava' + (extra ? ' ' + extra : '');
if(p) return '<span class="' + cl + '">' + avaImg(p, ch) + '</span>';
if(pv) return '<span class="' + cl + '"><b class="phch">' + esc(ch) + '</b><img data-ph="' + esc(st.id) + '" data-v="' + esc(pv) + '" data-sec="' + esc(st.section || '') + '" alt="" decoding="async" style="opacity:0"></span>';
return '<span class="' + cl + '">' + esc(ch) + '</span>';
}
/* ---------- صور المخدومين: بتتجاب لوحدها لما تظهر على الشاشة ---------- */
var PH_CTX = { cls: '', list: [] };
var PH_MEM = {}, PH_Q = [], PH_BUSY = 0, PH_MAX = 4;
var PH_STORE = (function(){
var K = 'ss.ph.v1', CAP = 3500000, mem = {};
try{ mem = JSON.parse(localStorage.getItem(K) || '{}') || {}; }catch(e){ mem = {}; }
function trim(){
var ks = Object.keys(mem), tot = 0, i;
for(i = 0; i < ks.length; i++) tot += String(mem[ks[i]] || '').length;
while(tot > CAP && ks.length){ var k = ks.shift(); tot -= String(mem[k] || '').length; delete mem[k]; }
}
return {
get: function(k){ return mem[k] || null; },
set: function(k, v){ mem[k] = v; trim(); try{ localStorage.setItem(K, JSON.stringify(mem)); }catch(e){} },
clear: function(){ mem = {}; try{ localStorage.removeItem(K); }catch(e){} }
};
})();
function phTokAdd(sec, exp, tok){
if(!tok || !exp) return;
PH_CTX.list = (PH_CTX.list || []).filter(function(x){ return x.sec !== (sec || ''); });
PH_CTX.list.push({ sec: sec || '', exp: exp, tok: tok });
}
function phCtxFor(sec){
var L = PH_CTX.list || [], i;
for(i = 0; i < L.length; i++) if(L[i].sec === (sec || '')) return L[i];
return L[0] || null;
}
function phKey(sid, v){ return String(sid) + ':' + String(v || ''); }
function phArgs(sid, sec){
var c = phCtxFor(sec || '');
if(!c || !PH_CTX.cls) return null;
var pt = (window.PH_TOK || {})[String(sid)];
return { p_class: PH_CTX.cls, p_sid: sid, p_exp: c.exp, p_tok: (pt || c.tok), p_section: c.sec };
}
function phPump(){
while(PH_BUSY < PH_MAX && PH_Q.length){
(function(job){
PH_BUSY++;
rpc('photo_get', job.args).then(function(d){
var src = (typeof d === 'string') ? d : ((d && (d.photo || d.p)) || '');
if(src){ PH_MEM[job.k] = src; PH_STORE.set(job.k, src); job.img.src = src; job.img.style.opacity = '1'; }
}).catch(function(){}).then(function(){
job.img.removeAttribute('data-ph');
PH_BUSY--; phPump();
});
})(PH_Q.shift());
}
}
function phScan(root){
var imgs = $$('img[data-ph]', root || document), i;
for(i = 0; i < imgs.length; i++){
var img = imgs[i];
if(img.__ph) continue;
img.__ph = 1;
var sid = img.getAttribute('data-ph'), v = img.getAttribute('data-v') || '';
var k = phKey(sid, v);
var hit = PH_MEM[k] || PH_STORE.get(k);
if(hit){ img.src = hit; img.style.opacity = '1'; img.removeAttribute('data-ph'); continue; }
var a = phArgs(sid, img.getAttribute('data-sec') || '');
if(!a){ img.removeAttribute('data-ph'); continue; }
PH_Q.push({ img: img, k: k, args: a });
}
if(PH_Q.length) phPump();
}
(function(){
function boot(){
if(!window.MutationObserver) return;
var mo = new MutationObserver(function(muts){
for(var i = 0; i < muts.length; i++){
var ns = muts[i].addedNodes;
for(var j = 0; j < ns.length; j++){ if(ns[j].nodeType === 1){ phScan(document); return; } }
}
});
mo.observe(document.body, { childList: true, subtree: true });
phScan(document);
}
if(document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
var IMG_MAX_BYTES = 8 * 1024 * 1024;   /* 8 ميجا قبل التصغير */
function shrinkImage(file, cb){
if(!file || !/^image\//.test(file.type || '')){ cb('type'); return; }
if(file.size && file.size > IMG_MAX_BYTES){ cb('big'); return; }
var url = URL.createObjectURL(file), img = new Image();
img.onload = function(){
try{
var max = 400, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
if(!w || !h){ URL.revokeObjectURL(url); cb(null); return; }
/* السقف على أطول ضلع، مش على العرض بس: صورة طويلة رفيعة (٣٠٠×٢٠٠٠) كانت بتفضل زي ما هي
   وتتحفظ كبيرة أوي على السيرفر. */
var _sc = Math.min(1, max / Math.max(w, h));
if(_sc < 1){ w = Math.max(1, Math.round(w * _sc)); h = Math.max(1, Math.round(h * _sc)); }
var c = document.createElement('canvas');
c.width = w; c.height = h;
var ctx = c.getContext('2d');
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
ctx.drawImage(img, 0, 0, w, h);
URL.revokeObjectURL(url);
cb(c.toDataURL('image/jpeg', 0.7));
}catch(e){ URL.revokeObjectURL(url); cb(null); }
};
img.onerror = function(){ URL.revokeObjectURL(url); cb(null); };
img.src = url;
}
function toast(msg, ok){
var t = $('#toast'); t.textContent = msg;
if(ok){ var tk = document.createElement('i'); tk.className = 'tk'; tk.textContent = '✓'; t.insertBefore(tk, t.firstChild); }
t.classList.add('on');
clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('on'); }, ok ? 2500 : 2600);
}
function modal(html){
$('#modalbox').innerHTML = html; $('#modal').classList.add('on');
try{ if(window.AndroidHost && AndroidHost.setPullEnabled) AndroidHost.setPullEnabled(false); }catch(e){}
$$('#modalbox input, #modalbox select, #modalbox textarea').forEach(function(el){
if(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return;
if(el.id && document.querySelector('label[for="' + el.id + '"]')) return;
var fld = el.closest ? el.closest('.field') : null;
var lb = fld ? fld.querySelector('label') : null;
var txt = lb ? lb.textContent.trim() : (el.getAttribute('placeholder') || '');
if(txt) el.setAttribute('aria-label', txt);
});
var mm = $('#modal');
if(mm && !mm.__wired){
mm.__wired = 1;
mm.addEventListener('click', function(ev){ if(ev.target === mm) closeModal(); });
mm.addEventListener('keydown', function(ev){
if(ev.key === 'Escape'){ closeModal(); return; }
if(ev.key !== 'Tab') return;
var f = mm.querySelectorAll('input,select,textarea,button,a[href]');
if(!f.length) return;
var first = f[0], last = f[f.length-1];
if(ev.shiftKey && document.activeElement === first){ ev.preventDefault(); last.focus(); }
else if(!ev.shiftKey && document.activeElement === last){ ev.preventDefault(); first.focus(); }
});
}
var f0 = $('#modalbox').querySelector('input,select,textarea');
if(f0) setTimeout(function(){ try{ f0.focus(); }catch(e){} }, 40);
else setTimeout(function(){ try{ var mb = $('#modalbox'); mb.setAttribute('tabindex','-1'); mb.focus(); }catch(e){} }, 40);
try{ history.pushState({ mb:1 }, '', ''); window.addEventListener('popstate', function(){ if($('#modal').classList.contains('on')) closeModal(); }, { once:true }); }catch(e){}
}
function closeModal(){ $('#modal').classList.remove('on');
try{ if(window.AndroidHost && AndroidHost.setPullEnabled) AndroidHost.setPullEnabled(true); }catch(e){} }
function todayISO(){ var d=new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); }
/* أول يوم في الموقع — مفيش أي نطاق أو حساب بيبدأ قبله */
var LAUNCH_DATE = '2026-12-05';
function floorDate(x){ var d = String(x || '').slice(0,10); return (!d || d < LAUNCH_DATE) ? LAUNCH_DATE : d; }
function p2(n){ return (n<10?'0':'')+n; }
/* نافذة الافتقاد: عمود الجمعة يفتح للكتابة من السبت اللي قبلها بالظبط،
   ويفضل مفتوح لحد يوم الجمعة نفسه، وبعد كده يقفل. القاعدة دي في العرض والحفظ. */
function folOpenFrom(d){ var x = new Date(String(d).slice(0,10) + 'T00:00:00'); x.setDate(x.getDate() - 6); return x.getFullYear() + '-' + p2(x.getMonth()+1) + '-' + p2(x.getDate()); }
/* الأدمن بس (جلسة الأدمن المفتوحة) يقدر يعدّل جمعات قديمة بعد ما العمود يقفل — الخدام لأ */
function folStage(){ try{ var ci = (MEM.cls ? classInfo(MEM.cls) : null); return (ci && ci.stage === 'prep') ? 'prep' : 'primary'; }catch(e){ return 'primary'; } }
/* الأدمن بيبقى أدمن في قسمه بس: تصريح ابتدائي بيفتح ابتدائي، وتصريح إعدادي بيفتح إعدادي */
function folIsAdmin(){ try{ if(!MEM.cls) return false; return !!ADMIN_TOKS[folStage()]; }catch(e){ return false; } }
/* كود الجوكر لما يتكتب في خانة باسورد الفصل أو باسورد الإضافة:
لو السيرفر قبله كباسورد أدمن، بنحط التصريح ونخلي الأدمن شغال في كل الموقع. */
function admProbe(pass, stg){
if(!pass) return Promise.resolve(false);
var st = stageKnown(stg) ? stg : folStage();
if(ADMIN_TOKS[st]) return Promise.resolve(true);
try{
return adminUnlockCall(st, pass).then(function(res){
if(res && res.ok && res.token){
ADMIN_TOKS[st] = res.token; ADMIN_TOK = res.token; ADMIN_TOK_AT = Date.now();
adminTokStart(); admSave();
try{ render(); }catch(e){}
return true;
}
return false;
}).catch(function(){ return false; });
}catch(e){ return Promise.resolve(false); }
}
/* الباب اللي دخل منه هو اللي يحدد الصلاحية (قرار كيرلس ٢٠/١٢): أول ما فصل يتفتح
   بباسورد الفصل، تصريح الأدمن القديم بيتشال من الجهاز ويتلغي على السيرفر كمان،
   فباسورد الفصل ميفتحش غير جمعة الأسبوع الجاي. ولو الباسورد نفسه باسورد أدمن/جوكر
   بناخد تصريح جديد لنفس المرحلة. */
function classGateAdm(pass, code){
var stg = 'primary';
try{ var ci = classInfo(code); if(ci && stageKnown(ci.stage)) stg = ci.stage; }catch(e){}
var old = ADMIN_TOKS[stg] || null;
if(old){
ADMIN_TOKS[stg] = null;
var other = null; for(var _i=0;_i<STAGES.length;_i++){ if(STAGES[_i].code !== stg && ADMIN_TOKS[STAGES[_i].code]) other = ADMIN_TOKS[STAGES[_i].code]; }
ADMIN_TOK = other;
if(!other){ ADMIN_TOK_AT = 0; adminTokStop(); }
admSave(); admCacheClear(); tokLock(old);
}
return admProbe(pass, stg);
}
function folState(d){ var t = todayISO(), dd = String(d).slice(0,10); if(folIsAdmin()) return 'open'; if(t < folOpenFrom(dd)) return 'soon'; if(t > dd) return 'closed'; return 'open'; }
/* توحيد رقم الموبايل: 01000000001 — ويقبل +20 و0020 كمان.
   الرقم الغلط بيمنع الخادم أو ولي الأمر من الدخول، فبنمنع حفظه لو اتغيّر. */
function normPhone(v){
var d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
if(/^0020[0-9]{10}$/.test(d)) d = '0' + d.slice(4);
else if(/^20[0-9]{10}$/.test(d)) d = '0' + d.slice(2);
return d;
}
function phoneOk(v){ var d = normPhone(v); return !d || /^01[0-9]{9}$/.test(d); }
function fmtDate(v){
if(!v) return '';
/* تاريخ يوم بس (YYYY-MM-DD) بيتقرا UTC في جافاسكريبت — غرب جرينتش بيرجع يوم قبل.
   فبنرجّعه زي ما هو بدل ما نعيد تفسيره. */
var _s = String(v).slice(0,10);
if(/^\d{4}-\d{2}-\d{2}$/.test(_s)) return _s;
var d = new Date(v); if(isNaN(d)) return String(v);
return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
}
function arDate(v){
if(!v) return '';
var _m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
if(_m) return ar(+_m[3]) + ' ' + (MONTH_AR[+_m[2]-1] || '') + ' ' + ar(+_m[1]);
var d = new Date(v); if(isNaN(d)) return String(v);
return ar(d.getDate()) + ' ' + (MONTH_AR[d.getMonth()] || '') + ' ' + ar(d.getFullYear());
}
function fmtDT(v){
if(!v) return '—';
var d = new Date(v); if(isNaN(d)) return String(v);
return arDate(d)+' — '+p2(d.getHours())+':'+p2(d.getMinutes());
}
var CLASS_NAMES = { demo:'أولى وتانية', nurs:'حضانة', g12:'أولى وتانية', g34:'تالتة ورابعة', g56:'خامسة وسادسة', prep:'إعدادي' };
/* ---------- مشاركة الكود: نسخ + واتساب ---------- */
var SITE_URL = 'https://madaraesalahad.github.io/';
function copyTxt(t, msg){
  t = String(t == null ? '' : t);
  /* مفيش حاجة تنسخها: ممنوع نقول «اتنسخ» والفاضي ده اللي اتنسخ */
  if(!t.trim()){ toast('مفيش كود أنسخه — كلم الأدمن'); return; }
  function ok(){ toast(msg || 'اتنسخ ✓'); }
  function fb(){
    try{
      var ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-2000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var done = false; try{ done = document.execCommand('copy'); }catch(e){}
      document.body.removeChild(ta);
      if(done) ok(); else toast('مش قادر أنسخ — اكتبه بإيدك');
    }catch(e){ toast('مش قادر أنسخ — اكتبه بإيدك'); }
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(ok, fb);
  } else fb();
}
function egIntl(p){
  var d = String(p == null ? '' : p).replace(/[^\d+]/g, '');
  if(!d) return '';
  if(d.charAt(0) === '+') d = d.slice(1);
  if(d.slice(0, 2) === '00') d = d.slice(2);
  if(d.slice(0, 2) === '20') return d.length >= 12 ? ('+' + d) : '';
  if(d.charAt(0) === '0') return d.length >= 9 ? ('+20' + d.slice(1)) : '';
  if(d.charAt(0) === '1' && d.length === 10) return '+20' + d;
  return d.length >= 8 ? ('+' + d) : '';
}
/* باسورد الفصل مش بيتحفظ في localStorage ولا sessionStorage — الدخول بيسأل كل مرة.
   الدالتين فضلوا موجودين بالاسم عشان باقي الكود، لكن مفيش أي تخزين. */
function sharePass(code){ return ''; }
/* ملاحظة الأدمن: باسورد الفصل مكتوب عنده عشان يقوله للخدام.
   مخزّن على مفتاح لوحده، ومسار فتح الفصل مش بيقرأ من التخزين خالص — فمستحيل يفتح باب بكلمة محفوظة. */
function notePass(code){ try{ return sessionStorage.getItem('ss.note.' + code) || ''; }catch(e){ return ''; } }
function setNotePass(code, v){ try{ if(v) sessionStorage.setItem('ss.note.' + code, v); else sessionStorage.removeItem('ss.note.' + code); }catch(e){} }
function setSharePass(code, v){ /* مش بنخزن حاجة بتفتح الدخول */ }
function clearSharePasses(){ try{ var ks=[]; for(var i=0;i<sessionStorage.length;i++){ var k=sessionStorage.key(i); if(k && k.indexOf('ss.share.')===0) ks.push(k); } for(var j=0;j<ks.length;j++) sessionStorage.removeItem(ks[j]); }catch(e){} }

function waText(sv){
  var ci = classInfo(sv.class_code || '');
  var pw = notePass(sv.class_code || '');
  var L = ['📩 رسالة جاهزة من موقع مدارس الأحد',
          '',
          'أهلاً ' + (sv.name || '') + ' 👋',
          '',
          'فصلك: ' + ((ci && ci.code) ? ci.name : '—'),
          'كود الدخول: ' + (sv.code || '')];
  if(pw) L.push('باسورد الفصل: ' + pw);
  L.push('');
  L.push('الكود: بيدخلك على الموقع من أي جهاز.');
  if(pw) L.push('باسورد الفصل: بيفتحلك بيانات فصلك.');
  L.push('باسورد الإضافة: مع اللي ماسك الكشكول وبيضيف المخدومين، ومش بيتبعت لأي حد.');
  L.push('');
  L.push('الموقع: ' + SITE_URL);
  return L.join('\n');
}
function waHref(sv){
  var num = egIntl(sv.phone).replace('+', '');
  return 'https://wa.me/' + num + '?text=' + encodeURIComponent(waText(sv));
}
function waAttrs(sv){
  return ' data-wa="1" data-nm="' + esc(sv.name || '') + '" data-code="' + esc(sv.code || '') +
         '" data-c="' + esc(sv.class_code || '') + '" data-ph="' + esc(sv.phone || '') + '"';
}
function waCell(sv){
  var why = [];
  if(!egIntl(sv.phone)) why.push('مفيش رقم');
  if(why.length){
    return '<button class="btn small ghost" disabled title="' + esc(why.join(' — ')) + '" style="opacity:.5;cursor:not-allowed">واتساب</button>' +
           ' <span class="chip wine" style="font-size:10.5px">' + esc(why.join(' · ')) + '</span> ';
  }
  return '<a class="btn small ghost" style="text-decoration:none"' + waAttrs(sv) + ' href="' + waHref(sv) + '" target="_blank" rel="noopener">واتساب</a> ';
}
function refreshWa(){
  $$('#svb a[data-wa]').forEach(function(a){
    a.setAttribute('href', waHref({
      name: a.getAttribute('data-nm'), code: a.getAttribute('data-code'),
      class_code: a.getAttribute('data-c'), phone: a.getAttribute('data-ph')
    }));
  });
}
/* ---------- نهاية مشاركة الكود ---------- */
function classInfo(code){
for(var i=0;i<CFG.classes.length;i++) if(CFG.classes[i].code===code) return CFG.classes[i];
if(code && CLASS_NAMES[code]) return { code:code, name:CLASS_NAMES[code], icon:'📁', split:(code!=='nurs') };
return { code:code||'', name:'بدون فصل', icon:'📁', split:false };
}
function classStage(code){ var c = classInfo(code); return (c && c.stage) ? c.stage : 'primary'; }
function classStart(code){ var c = classInfo(code); return (c && c.start) ? c.start : LAUNCH_DATE; }
function secInfo(code){
for(var i=0;i<SECTIONS.length;i++) if(SECTIONS[i].code===code) return SECTIONS[i];
return { code:code||'', name:'', icon:'' };
}
/* سنوات الدراسة حسب المرحلة — ابتدائي وإعدادي زي ما هم بالحرف */
var YEAR_OPTS = {
  primary: ['حضانة','أولى ابتدائي','تانية ابتدائي','تالتة ابتدائي','رابعة ابتدائي','خامسة ابتدائي','سادسة ابتدائي'],
  prep:    ['أولى إعدادي','تانية إعدادي','تالتة إعدادي'],
  sec:     ['أولى ثانوي','تانية ثانوي','تالتة ثانوي'],
  uni:     ['جامعة','خريجين']
};
function yearOptionsFor(stage){
  var a = YEAR_OPTS[stage];
  if(!a){ a = YEAR_OPTS.primary.concat(YEAR_OPTS.prep); }
  return a;
}
function secLabel(){
var ci = classInfo(MEM.cls);
if(!ci.split || ci.mixReports) return 'الفصل كله';
return secInfo(MEM.section).name || '—';
}
function hdr(){
var s = servant();
var n = $('#nav');
if(gateOn() && !s && !authTok()){
n.innerHTML = '<span class="muted" style="font-size:12.5px;padding:6px 4px">سجّل دخولك عشان تكمل</span>';
n.className = 'nav';
return;
}
n.innerHTML = '<a href="#/" class="'+(route()[0]===''?'on':'')+'">الرئيسية</a>' +
(s ? '<a href="#/me" class="'+(route()[0]==='me'?'on':'')+'">صفحتي</a>' : '') +
'<a href="#/amanah" class="'+(route()[0]==='amanah'?'on':'')+'">أمناء الخدمة</a>' +
(s ? '<a href="#/admin" class="'+(route()[0]==='admin'?'on':'')+'">الأدمن</a>' : '') +
'<button type="button" id="ssbot-launch" aria-label="مساعدة">مساعدة</button>' +
'<a href="#/sa" class="'+(route()[0]==='sa'?'on':'')+'">الإدارة</a>' + '<span id="qbadge" class="chip" style="display:none;background:#8a5a00;color:#fff;white-space:nowrap"></span>';
n.className = 'nav' + (s ? ' many' : '');
var lb = $('#ssbot-launch');
if(lb) lb.onclick = function(){ if(window.ssbotToggle) window.ssbotToggle(); };
qBadge();
var sup = $('#support');
var cn0 = s ? classInfo(s.class_code).name : '';
var who = s ? ('أنا ' + s.name + (cn0 && cn0 !== 'بدون فصل' ? ' — فصل ' + cn0 : '') + '. ') : '';
sup.href = 'https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(who + 'عندي مشكلة في الموقع: ');
}
/* ================= الاتصال بالسيرفر ================= */
/* ===== تسجيل محاولات الباسورد الغلط =====
بعد غلطتين ورا بعض على نفس الجهاز، بيتسجل سطر واحد في سجل النشاط:
الاسم، الصفحة والفصل، إنه غلط مرتين، والنص اللي اتكتب بالظبط.
مفيش حظر ولا قفل — السطر للعلم بس. */
var K_PWFAIL = 'ss.pwfail.v1';
function pwFailKey(page, cls){ return K_PWFAIL + ':' + page + ':' + (cls || ''); }
function pwFailClear(page, cls){ try{ sessionStorage.removeItem(pwFailKey(page, cls)); }catch(e){} }
function pwFail(page, cls, name, typed){
var k = pwFailKey(page, cls), n = 0, tries = [];
try{ n = parseInt(sessionStorage.getItem(k) || '0', 10) || 0; }catch(e){}
n++;
try{ sessionStorage.setItem(k, String(n)); }catch(e){}
if(n !== 2) return;
var nm = String(name || '').trim();
if(!nm){ var s = servant(); nm = (s && s.name) ? s.name : ''; }
/* السيرفر مستني خمس باراميترات (p_typed الخامس). بنبعت فاضي عن قصد — مش عايزين باسورد حد في الطلب ولا في السجل */
rpc('pw_fail', { p_name:nm, p_page:page, p_class:cls || '', p_n:n, p_typed:'' }).catch(function(){});
}
var RPC_TIMEOUT_MS = 12000;   /* لو السيرفر ما ردّش في ١٢ ثانية: بنعتبرها شبكة مقطوعة
                                 عشان الحفظ يروح الطابور ويقول للمستخدم إنه لسه ما اترفعش،
                                 بدل ما الزرار يفضل «بيحفظ…» للأبد من غير أي رسالة */
/* السيرفر بيدخل سكون: أول نداء بعد خمول بياخد ١٠-٢٥ ثانية. أول نداء في الصفحة
   بياخد مهلة أطول (30 ثانية)، وبعد ما السيرفر يرد بنرجع للمهلة العادية. */
var RPC_FIRST_TIMEOUT_MS = 30000;
var RPC_RETRY_TIMEOUT_MS = 18000;
var RPC_BOOTED = false;
function rpcTimeout(lim){
var ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
if(!ac) return { signal:null, stop:function(){} };
var ms = lim || (RPC_BOOTED ? RPC_TIMEOUT_MS : RPC_FIRST_TIMEOUT_MS);
var t = setTimeout(function(){ try{ ac.abort(); }catch(e){} }, ms);
return { signal:ac.signal, stop:function(){ clearTimeout(t); } };
}
/* شريط حالة الشبكة: «السيرفر بيصحى» أثناء إعادة المحاولة، وزرار «جرّب تاني»
   بعد ما كل المحاولات تخلص. شريط واحد لكل الصفحات بدل رسالة في كل صفحة لوحدها. */
function netBar(kind){
try{
var old = document.getElementById('net-bar');
if(kind === 'ok'){ if(old && old.parentNode) old.parentNode.removeChild(old); return; }
if(old) old.parentNode.removeChild(old);
var d = document.createElement('div');
d.id = 'net-bar';
d.setAttribute('role','status');
if(kind === 'wait'){
d.style.cssText = 'position:fixed;z-index:9998;left:8px;right:8px;bottom:8px;background:#1f4f8b;color:#fff;padding:10px 14px;border-radius:12px;font-family:inherit;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.25);text-align:center';
d.textContent = 'السيرفر بيصحى… بنحاول تاني';
} else {
d.style.cssText = 'position:fixed;z-index:9998;left:8px;right:8px;bottom:8px;background:#7a1f1f;color:#fff;padding:10px 12px;border-radius:12px;display:flex;gap:8px;align-items:center;font-family:inherit;box-shadow:0 6px 20px rgba(0,0,0,.25)';
d.innerHTML = '<div style="flex:1;font-size:14px">مش قادر أوصل للسيرفر — يمكن بيدخل سكون.</div>';
var b = document.createElement('button');
b.type='button'; b.id='net-bar-retry';
b.style.cssText = 'background:#fff;color:#7a1f1f;border:0;border-radius:8px;padding:8px 14px;font-weight:700;font-family:inherit;cursor:pointer';
b.textContent = 'جرّب تاني';
b.onclick = function(){ try{ d.parentNode.removeChild(d); }catch(e){} try{ render(); }catch(e){} };
d.appendChild(b);
}
document.body.appendChild(d);
}catch(e){}
}
function rpc(fn, args){
var body = JSON.stringify(args||{});
var RPC_DELAYS = [0, 2000, 4000];   /* 3 محاولات: فورًا، بعد ثانيتين، بعد 4 */
function call(lim){
var T = rpcTimeout(lim);
return fetch(CFG.url + '/rest/v1/rpc/' + fn, {
method:'POST',
headers:{ 'apikey':CFG.key, 'Authorization':'Bearer '+CFG.key, 'Content-Type':'application/json' },
body: body,
signal: T.signal
}).then(function(r){ T.stop(); RPC_BOOTED = true; netBar('ok');
if(!r.ok) return r.text().then(function(t){
var e = new Error(fn + ' ' + r.status + ' ' + t);
e.status = r.status; e.fn = fn; e.detail = t;
throw e;
});
return r.json();
});
}
/* محاولة أولى بمهلة السكون، وبعدها محاولتين إضافيتين. رسالة «مش قادر أوصل»
   متظهرش غير بعد ما التلاتة يخلصوا - قبل كده الشاشة تفضل «بيحمّل». */
function attempt(i){
return call(i === 0 ? RPC_FIRST_TIMEOUT_MS : RPC_RETRY_TIMEOUT_MS).catch(function(err){
if(err && err.status) throw err;
if(i >= RPC_DELAYS.length - 1){ var n = new Error('NETWORK ' + fn); n.network = true; n.fn = fn; netBar('fail'); throw n; }
netBar('wait');
return new Promise(function(res){ setTimeout(res, RPC_DELAYS[i + 1] || 2000); }).then(function(){ return attempt(i + 1); });
});
}
return attempt(0);
}
function secArg(o){ if(o && (o.p_section === null || o.p_section === undefined || o.p_section === '')){ delete o.p_section; } return o; }
/* الباسورد بيتحقق منه على السيرفر وبيرجّع تصريح (توكن)، والتصريح ده بيتبعت
   مع العمليه في p_edit / p_token حسب شكل الوظيفة على السيرفر.
   لو مفيش تصريح العمليه بتتلغي — مفيش أي إعادة محاولة من غير التصريح. */
function rpcWithToken(fn, base, tok){
function withArgs(extra){
var a = {}, k;
for(k in base) a[k] = base[k];
for(k in extra) a[k] = extra[k];
return rpc(fn, a);
}
function noTok(){
var e = new Error('NO_TOKEN ' + fn);
e.fn = fn; e.noToken = true;
return e;
}
if(!tok) return Promise.reject(noTok());
return withArgs({ p_edit:tok, p_token:tok }).catch(function(err){
if(err && err.status === 404){
return withArgs({ p_token:tok }).catch(function(e2){
if(e2 && e2.status === 404) throw noTok();
throw e2;
});
}
throw err;
});
}
/* رسائل السيرفر: بنعرضها بس لو عربي وقصيرة ومفهومة، وغير كده بنعرض البديل العربي */
/* نص السيرفر الخام مش بيتعرض للمستخدم خالص.
   بنصنّف سبب الرفض لمجموعة أسباب معروفة، وكل سبب ليه نص ثابت مكتوب هنا.
   أي سبب مش معروف → الرسالة العامة. */
var REJ_TEXT = {
closed: 'الجمعة دي اتقفلت بعد التسجيل — كلّم أمين الخدمة.',
locked: 'الجمعة دي اتقفلت بعد التسجيل — كلّم أمين الخدمة.',
expired: 'التصريح انتهى — افتح الصفحة تاني واكتب الباسورد.',
auth: 'التصريح انتهى — افتح الصفحة تاني واكتب الباسورد.',
future: 'مش ينفع تسجل حاجة لتاريخ لسه مجاش.',
forbidden: 'مش مسموح بالحفظ ده — كلّم أمين الخدمة.',
duplicate: 'الاسم أو الرقم ده متسجل قبل كده — راجعه.'
};
/* عبارات اتأكدنا إن السيرفر بيبعتها بنصها بالظبط — مطابقة كاملة، مش بحث جوه النص */
var REJ_EXACT = {
'الجمعة دي اتقفلت بعد تسجيلها': 'closed',
'التصريح انتهى': 'expired',
'مينفعش تسجل افتقاد قبل الجمعة': 'future'
};
/* نص السيرفر الخام مش بيتعرض للمستخدم خالص.
   التصنيف بكود معروف من السيرفر أو بمطابقة كاملة لعبارة مؤكدة — مش بكلمة جوه النص
   (كلمة زي «موجود» أو «لسه» ممكن تكون في سبب مالوش علاقة وتطلّع تشخيص غلط).
   أي حاجة مش مؤكدة → الرسالة العامة. */
/* رسالة رفض بوابة الباسورد: العربي المفهوم على الشاشة، والسبب التقني في الكونسول بس */
function gateErr(res, fb){
var raw = (res && typeof res === 'object') ? String(res.error || res.message || '') : '';
var safe = srvErr(res, '');
if(!safe && raw){ try{ console.warn('[gate-reject] ' + raw); }catch(e){} }
return safe || fb;
}
function rejText(fb){
var code = String((Q && Q.rejCode) || '').toLowerCase();
if(code && REJ_TEXT[code]) return REJ_TEXT[code];
var raw = String((Q && Q.rejMsg) || '').replace(/\s+/g, ' ').trim();
if(!raw) return fb;
var k = REJ_EXACT[raw];
if(k && REJ_TEXT[k]) return REJ_TEXT[k];
/* السيرفر أحيانًا بيبعت الكود نفسه في error/message (مثال "duplicate") — نطابقه ككود */
var asCode = raw.toLowerCase();
if(REJ_TEXT[asCode]) return REJ_TEXT[asCode];
/* سبب عربي مفهوم من السيرفر ومش متسجل عندنا: نعرضه بدل الرسالة العامة (بعد نفس تنقية srvErr) */
var safeRaw = srvErr({ error:raw }, '');
if(safeRaw) return safeRaw;
return fb;
}
function srvErr(e, fb){
var s = '';
if(typeof e === 'string') s = e;
else if(e && typeof e === 'object') s = (e.error || e.message || '');
s = String(s || '').trim();
if(!s) return fb;
if(s.length > 120) return fb;
if(!/[\u0600-\u06FF]/.test(s)) return fb;
if(/(PGRST|SQL|JSON|fetch|undefined|null|NaN|HTTP|error|token|rpc|status)/i.test(s)) return fb;
return s;
}
function errMsg(err){
if(!err) return 'ماحصلش — جرّب تاني';
if(err.noToken) return 'السيرفر مأكدش الباسورد — العملية اتلغت وماحصلش أي تغيير. اقفل الصفحة وافتحها واكتب الباسورد تاني، ولو المشكلة فضلت كلم الأدمن';
if(err.network || !err.status) return 'مش قادر أوصل للسيرفر — اتأكد من النت وجرّب تاني';
if(err.status === 401 || err.status === 403) return 'التصريح انتهى أو مش صالح (' + err.status + ') — ادخل بالباسورد اللي كنت شغال بيه تاني (باسورد التعديل بتاع الفصل، أو باسورد الأدمن)';
if(err.status === 404) return 'الوظيفة «' + (err.fn || '') + '» مش موجودة على السيرفر — كلم الأدمن';
if(err.status >= 500) return 'السيرفر فيه مشكلة دلوقتي (' + err.status + ') — جرّب بعد شوية';
return 'السيرفر رفض الطلب (' + err.status + ')';
}
/* ---- طابور الحفظ الآمن: كل حفظ بيتسجل على الجهاز الأول، وبعدين يترفع ---- */
var K_QUEUE = 'ss.queue.v1';
var Q = { timer:null, tries:0, busy:false, rej:0 };
function qRead(){ try{ var v = JSON.parse(localStorage.getItem(K_QUEUE)||'[]'); return Array.isArray(v) ? v : []; }catch(e){ return []; } }
function qWrite(l){ try{ localStorage.setItem(K_QUEUE, JSON.stringify(l||[])); }catch(e){} qBadge(); }
function qOpId(){ return 'op-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,8); }
function qDel(op){ qWrite(qRead().filter(function(x){ return x.op !== op; })); }
function qText(n){
if(n === 1) return 'فيه عملية حفظ واحدة لسه مش مرفوعة على السيرفر';
return 'فيه ' + ar(n) + ' عمليات حفظ لسه مش مرفوعة على السيرفر';
}
var K_QNOTE = 'ss.qnote.v1';
function qNoteGet(){ try{ return JSON.parse(localStorage.getItem(K_QNOTE) || 'null'); }catch(e){ return null; } }
function qNoteSet(msg, sub){ try{ localStorage.setItem(K_QNOTE, JSON.stringify({ m:String(msg||''), s:String(sub||''), at:Date.now() })); }catch(e){} qBadge(); }
function qNoteClear(){ try{ localStorage.removeItem(K_QNOTE); }catch(e){} qBadge(); }
function qBarFlush(){ Q.tries = 0; qFlush().then(function(n){ qRefreshAfterFlush(n); qDoneToast(n); }); }
function qBadge(){
var l = qRead(), n = l.length;
var chip = document.getElementById('qbadge');
if(chip){
if(n > 0){
chip.textContent = '⚠ ' + ar(n);
chip.title = qText(n);
chip.style.display = ''; chip.style.background = '#8a5a00'; chip.style.color = '#fff'; chip.style.whiteSpace = 'nowrap';
chip.className = 'chip qp';
} else {
chip.textContent = ''; chip.style.display = 'none'; chip.className = 'chip';
}
}
var bar = document.getElementById('qbar');
if(bar){
if(n > 0){
bar.classList.add('on');
document.body.classList.add('q-on');
var t = document.getElementById('qb-t'), st = document.getElementById('qb-s'), b = document.getElementById('qb-btn');
if(t) t.textContent = qText(n);
if(st) st.textContent = Q.busy
? 'بيحاول يرفع دلوقتي…'
: (navigator.onLine === false
? 'النت واقف — هيحاول لوحده أول ما يرجع'
: (Q.tries >= 3 ? 'مش قادر يرفع — جرّب تدخل تاني أو اتأكد من النت، وبعدين دوس «ارفع دلوقتي»'
: (Q.tries ? 'آخر محاولة مانجحتش — هيعيد لوحده' : 'هيعيد لوحده — ومتقفلش الصفحة قبل ما يترفع')));
if(b){ b.disabled = !!Q.busy; b.textContent = Q.busy ? 'بيرفع…' : 'ارفع دلوقتي'; b.onclick = qBarFlush; }
if(Q.busy) bar.classList.add('busy'); else bar.classList.remove('busy');
} else {
var _nt = qNoteGet();
if(_nt && _nt.m){
bar.classList.add('on');
document.body.classList.add('q-on');
bar.classList.remove('busy');
var t2 = document.getElementById('qb-t'), s2 = document.getElementById('qb-s'), b2 = document.getElementById('qb-btn');
if(t2) t2.textContent = _nt.m;
if(s2) s2.textContent = _nt.s || '';
if(b2){ b2.disabled = false; b2.textContent = 'تمام'; b2.onclick = function(){ qNoteClear(); }; }
} else {
bar.classList.remove('on');
document.body.classList.remove('q-on');
}
}
}
if(n > 0) qArm(); else qDisarm();
}
function qDoneToast(n){
var rj = Q.rej || 0, cf = Q.conflictN || 0;
if(cf){ toast((n > 0 ? 'اترفع ' + ar(n) + ' حفظ، و' : '') + ar(cf) + ' حفظ قديم مردود لأن حد تاني عدّل نفس الخانة قبلك'); return; }
if(!rj){ if(n > 0) toast('اترفع ' + ar(n) + ' حفظ'); return; }
toast((n > 0 ? 'اترفع ' + ar(n) + ' حفظ، و' : '') + ar(rj) + ' حفظ ماحصلش (السيرفر رفضه) — جرّب تدخله تاني');
}
function qDisarm(){ if(Q.timer){ clearTimeout(Q.timer); Q.timer = null; } Q.tries = 0; }
function qArm(){
if(Q.timer || Q.busy || !qRead().length) return;
var wait = Math.min(60000, 8000 * Math.pow(2, Math.min(Q.tries, 3)));
Q.timer = setTimeout(function(){
Q.timer = null;
/* لو الرفع التلقائي رفض حاجة، لازم نقول — قبل كده كانت بتختفي من الطابور في صمت */
qFlush().then(function(done){ if(Q.rej) qDoneToast(done); });
}, wait);
}
function qSend(e){
var a = {}, k;
for(k in e.args){ if(Object.prototype.hasOwnProperty.call(e.args,k)) a[k] = e.args[k]; }
a.p_op = e.op;
var safe = revSafeName(e.fn), a2 = null, rk = '';
if(safe && !REV_OFF[e.fn]){
a2 = {};
for(k in a){ if(Object.prototype.hasOwnProperty.call(a, k)) a2[k] = a[k]; }
if(e.fn === 'student_save'){
a2.p_sid = (a.p_student && a.p_student.id) ? String(a.p_student.id) : '';
if(a.p_student) a2.p_student = JSON.stringify(a.p_student);
}
rk = revKeyOf(e.fn, a2);
}
if(safe && rk){
/* لو مفيش رقم نسخة حقيقي للخلية، مش بنبعت p_rev خالص: السيرفر بيحفظ
   ويرجّع الرقم. التحقق من التعارض بيشتغل بس لما نكون شايفين رقم من السيرفر. */
var rv = revPrep(rk);
if(REV_KNOWN) a2.p_rev = rv;
return rpc(safe, a2).then(function(res){
var out = revTake(res, rk);
if(out === 'reject'){ Q.rejByOp = Q.rejByOp || {}; Q.rejByOp[e.op] = { code: Q.rejCode || '', msg: Q.rejMsg || '' }; }
if(out === 'conflict'){
/* حد تاني عدّل نفس الخانة بعد ما الخادم سجّل: الحفظ القديم مردود وبيتبلّغ */
Q.conflictN = (Q.conflictN || 0) + 1;
Q.rejByOp = Q.rejByOp || {};
Q.rejByOp[e.op] = { code: 'conflict', msg: 'حد تاني عدّل نفس الخانة قبلك' };
qNoteSet('حفظك القديم مردود — حد تاني عدّل نفس الخانة قبلك',
'الخانة رجعت لقيمة اللي عدّل بعدك. راجع اللي سجلته في الجلسة دي وسجّله تاني لو لسه محتاجه.');
}
qDel(e.op);
return out;
}).catch(function(err){
if(revMissing(err)){
REV_OFF[e.fn] = true;
qNoteSet('التحقق من تعارض الحفظ مش شغال دلوقتي',
'الدوال اللي بتتحقق من التعارض مش متاحة على السيرفر — يعني آخر واحد يحفظ هو اللي هيكسب، ومش بنقدر نقولك إن حد تاني عدّل نفس الخانة.');
return qSend(e);
}
if(err && err.status && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429 && err.status !== 401 && err.status !== 403){ Q.rejByOp = Q.rejByOp || {}; Q.rejByOp[e.op] = { code:'', msg: errMsg(err) }; qDel(e.op); return 'reject'; }
return 'retry';
});
}
return rpc(e.fn, a).then(function(res){
if(res === true || (res && res.ok)){ qDel(e.op); return 'ok'; }
/* السيرفر رفض الحفظ: بنسجّل السبب ونرجّع reject، واللي بينادي بيعرضه.
   قبل كده كان الرفض بيتمسح من الطابور وبيتعرض كإنه «اتحفظ». */
Q.rejMsg = (res && (res.error || res.message)) ? String(res.error || res.message) : '';
qDel(e.op); return 'reject';
}).catch(function(err){
if(err && err.status && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429 && err.status !== 401 && err.status !== 403){
Q.rejMsg = errMsg(err); qDel(e.op); return 'reject';
}
return 'retry';
});
}
/* ---------- حماية من تعارض الحفظ ----------
لو حد تاني عدّل نفس الخلية بعد ما فتحت الصفحة، الحفظ بيترفض برسالة واضحة
بدل ما تعديله يضيع في هدوء. لو الدوال دي لسه مش على السيرفر، الصفحة
بترجع تحفظ بالطريقة القديمة لوحدها من غير أي رسالة. */
var K_REV = 'ss.rev.v1';
var REV = (function(){ try{ return JSON.parse(localStorage.getItem(K_REV) || '{}') || {}; }catch(e){ return {}; } })();
var REV_OFF = {};
function revSave(){ try{ localStorage.setItem(K_REV, JSON.stringify(REV)); }catch(e){} }
function revSafeName(fn){ return fn === 'weekly_set' ? 'weekly_set_safe' : (fn === 'followup_set' ? 'followup_set_safe' : (fn === 'sv_set' ? 'sv_set_safe' : (fn === 'student_save' ? 'student_save_safe' : (fn === 'sv_meet_set' ? 'sv_meet_set_safe' : '')))); }
function revKind(fn){ return fn === 'weekly_set' ? 'weekly' : (fn === 'followup_set' ? 'followup' : (fn === 'sv_set' ? 'servant' : (fn === 'student_save' ? 'student' : (fn === 'sv_meet_set' ? 'meet' : '')))); }
function revKeyOf(fn, a){
var kind = revKind(fn); if(!kind || !a) return '';
var id = (fn === 'weekly_set' || fn === 'followup_set') ? a.p_id : a.p_sid;
if(id === undefined || id === null || id === '') return '';
var day;
if(fn === 'student_save') day = '';
else if(fn === 'sv_meet_set') day = a.p_ym ? (String(a.p_ym).slice(0, 7) + '-01') : '';
else day = (fn === 'followup_set') ? a.p_week : a.p_day;
if(day === undefined || day === null || day === ''){ if(fn !== 'student_save') return ''; }
return kind + ':' + String(id) + ':' + (day === '' ? '' : String(day).slice(0, 10));
}
function revMissing(err){
if(!err || err.status !== 404) return false;
return /PGRST202|schema cache|Could not find the function/i.test(String(err.detail || '') + ' ' + String(err.message || ''));
}
var REV_KNOWN = true;
function revPrep(key){
/* بنسأل: إحنا عارفين رقم النسخة الحقيقي قبل الحفظ ولا لأ؟
   لو مش عارفين (مفيش مزامنة)، رسالة التعارض لازم تبقى أهدى وأصدق. */
REV_KNOWN = !(REV[key] == null || Number(REV[key]) <= 0);
return (REV[key] == null ? 0 : (Number(REV[key]) || 0));
}
function revTake(res, key){
if(res && res.ok === true){ REV[key] = Number(res.rev) || 0; revSave(); return 'ok'; }
if(res && res.conflict === true){ REV[key] = Number(res.rev) || 0; revSave(); return 'conflict'; }
/* رفض من السيرفر: نسجّل السبب عشان يظهر للمستخدم بدل رسالة عامة */
Q.rejMsg = (res && (res.error || res.message)) ? String(res.error || res.message) : '';
Q.rejCode = (res && res.code) ? String(res.code) : '';
return 'reject';
}
function revSync(kinds, ids, from, to){
if(!kinds || !kinds.length || !ids || !ids.length) return Promise.resolve(0);
var sv = servant() || {};
/* بنبعت السبعة بارامترات كل مرة (بالقيمة أو null) عشان النداء يطابق
   توقيع واحد بس على السيرفر. خمسة أو ستة بيرجعوا 404 وبنخسر المزامنة في صمت. */
var args = {
p_code: sv.code || null,
p_class: MEM.cls || null,
p_pass: MEM.entry || null,
p_kinds: kinds, p_ids: ids, p_from: from, p_to: to
};
if(!args.p_code && !(args.p_class && args.p_pass)) return Promise.resolve(0);
return rpc('ss_rev_list', args).then(function(rows){
(rows || []).forEach(function(r){
if(!r || !r.ref || !r.kind) return;
var day = String(r.day || '').slice(0, 10);
REV[r.kind + ':' + String(r.ref) + ':' + day] = Number(r.rev) || 0;
});
revSave();
return (rows || []).length;
}).catch(function(){
/* لو النداء فشل (شبكة أو بوابة) مش بنسكت: بنقول للمستخدم إن الحفظ
   هيتم من غير تحقق من آخر تعديل، مرة واحدة في الجلسة. */
if(!window.REV_WARNED){ window.REV_WARNED = 1;
toast('مش قادر أتأكد من آخر تعديل على السيرفر — الحفظ هيتم من غير تحقق'); }
return 0; });
}
function revYear(){
/* مدى واسع (السنة اللي فاتت واللي جاية كمان) عشان صفوف اجتماعات الخدام
   بتتخزن بأول يوم في الشهر، وأي شهر في أي سنة يبقى جوه المدى. */
var ym = MEM.weekMonth || todayISO().slice(0, 7), y = +ym.slice(0, 4);
return { from: (y - 1) + '-01-01', to: (y + 1) + '-12-31' };
}
function revSyncClass(d){
var yr = revYear(), ids = [];
((d && d.students) || []).forEach(function(x){ if(x && x.id !== undefined && x.id !== null) ids.push(String(x.id)); });
revSync(['weekly', 'followup', 'student'], ids, yr.from, yr.to);
}
function conflictReload(which){
toast(REV_KNOWN ? 'حد تاني عدّل نفس الحاجة — حدّث الصفحة' : 'الصفحة اتحدّثت — دوس تاني');
if(which === 'sv'){
var ap = document.querySelector('#pane');
if(ap) paintAmanah(ap);
return;
}
cvClear();
MEM.folLoaded = null;
loadClass();
}
function svMeetSet(args){
var rk = revKeyOf('sv_meet_set', args);
if(!rk || REV_OFF.sv_meet_set) return rpc('sv_meet_set', args);
var a = {}, k;
for(k in args){ if(Object.prototype.hasOwnProperty.call(args, k)) a[k] = args[k]; }
var rv = revPrep(rk);
if(REV_KNOWN) a.p_rev = rv;
return rpc('sv_meet_set_safe', a).then(function(res){
var out = revTake(res, rk);
if(out === 'ok') return true;
if(out === 'conflict') return 'conflict';
return res;
}).catch(function(err){
if(revMissing(err)){ REV_OFF.sv_meet_set = true; delete a.p_rev; return rpc('sv_meet_set', args); }
throw err;
});
}
function svSet(args){
var rk = revKeyOf('sv_set', args);
if(!rk || REV_OFF.sv_set) return rpc('sv_set', args);
var a = {}, k;
for(k in args){ if(Object.prototype.hasOwnProperty.call(args, k)) a[k] = args[k]; }
var rv = revPrep(rk);
if(REV_KNOWN) a.p_rev = rv;
return rpc('sv_set_safe', a).then(function(res){
var out = revTake(res, rk);
if(out === 'ok') return true;
if(out === 'conflict') return 'conflict';
return res;
}).catch(function(err){
if(revMissing(err)){ REV_OFF.sv_set = true; delete a.p_rev; return rpc('sv_set', args); }
throw err;
});
}
/* كاش بيانات الفصل: نفس النداء بيتكرر (كارت الرئيسية + فتح الفصل) */
var CV_CACHE = {}, CV_TTL = 30000;
function cvKey(a){ var sv = servant() || {}; return [String(a.p_class||''), String(a.p_section||''), String(a.p_code||sv.code||'')].join('|'); }
function cvClear(){ CV_CACHE = {}; }
function cvFetch(args){
var k = cvKey(args), c = CV_CACHE[k];
if(c && (Date.now() - c.at) < CV_TTL) return Promise.resolve(c.data);
return rpc('class_view', args).then(function(d){ if(d) CV_CACHE[k] = { at: Date.now(), data: d }; return d; });
}
/* نسخة الفصل من غير الصور: السيرفر بيرجّع مفتاح صورة لكل طالب بدل الصورة نفسها.
   لو الدالة الجديدة لسه مش موجودة على السيرفر، بنرجع لـclass_view العادية. */
var CV_LITE = null;
function cvClass(args){
var k = cvKey(args), c = CV_CACHE[k];
if(c && (Date.now() - c.at) < CV_TTL) return Promise.resolve(c.data);
function take(d){
if(d){
CV_CACHE[k] = { at: Date.now(), data: d };
if(d.ph_tok){ PH_CTX.cls = String(args.p_class || ''); phTokAdd(d.ph_sec || '', d.ph_exp, d.ph_tok); }
/* توكن صورة خاص بكل طالب (pht): لو السيرفر بعته بنستخدمه هو، ولو مش موجود
   (رد قديم أو سيرفر لسه ما اتحّدثش) الخريطة بتفضل فاضية وبنرجع للتوكن العام. */
try{
var PT = {};
(d.students || []).forEach(function(st){ if(st && st.id && st.pht) PT[String(st.id)] = String(st.pht); });
window.PH_TOK = PT;
}catch(e){ window.PH_TOK = window.PH_TOK || {}; }
}
return d;
}
if(CV_LITE === 0) return rpc('class_view', args).then(take);
return rpc('class_view_lite', args).then(function(d){ CV_LITE = 1; return take(d); }).catch(function(e){
if(e && (e.status === 404 || e.status === 400)){ CV_LITE = 0; return rpc('class_view', args).then(take); }
throw e;
});
}
function qSave(fn, args){
/* المتابعة الأسبوعية: مفيش منع لتواريخ مستقبلية — folState() هي اللي بتقرر (يفتح السبت اللي قبل الجمعة) */
/* الافتقاد: مفيش منع لتواريخ مستقبلية — folState() هي اللي بتقرر (العمود يفتح السبت اللي قبل الجمعة) */
var e = { op:qOpId(), fn:fn, args:args, at:Date.now() };
cvClear();
var l = qRead();
/* لو نفس الخانة لسه في الطابور: بنستبدل العملية القديمة بالجديدة بدل ما نبعت اتنين.
   من غير كده التانية بتتصادم مع الأولى (تعديل نفسك) وبتترفض، فالخادم يشوف «حد تاني عدّل». */
var _kk = '';
try{ _kk = revKeyOf(fn, args) || ''; }catch(_e){ _kk = ''; }
if(_kk){
l = l.filter(function(x){
if(!x || x.fn !== fn) return true;
var k2 = '';
try{ k2 = revKeyOf(x.fn, x.args) || ''; }catch(_e2){ k2 = ''; }
return k2 !== _kk;
});
}
l.push(e); qWrite(l);
return qSend(e).then(function(r){
if(r === 'retry'){ Q.tries++; qBadge(); qRepaintPending(); }
/* نثبّت سبب المحاولة دي (مش سبب أي محاولة تانية) قبل ما المُنادي يقراه */
if(r === 'reject'){ var rec = (Q.rejByOp && Q.rejByOp[e.op]) || { code:'', msg:'' }; Q.rejMsg = rec.msg || ''; Q.rejCode = rec.code || ''; if(Q.rejByOp) delete Q.rejByOp[e.op]; }
return r;
});
}
function qFlush(){
var l = qRead();
if(!l.length){ qBadge(); return Promise.resolve(0); }
if(Q.busy) return Promise.resolve(0);
Q.busy = true; qBadge();
var done = 0, rej = 0, failed = 0;
Q.rej = 0; Q.conflictN = 0;
return l.reduce(function(p, e){
return p.then(function(){ return qSend(e).then(function(r){ if(r === 'ok') done++; else if(r === 'reject' || r === 'conflict') rej++; else failed++; }); });
}, Promise.resolve()).then(function(){
Q.busy = false; Q.rej = rej;
if(failed) Q.tries++; else Q.tries = 0;
qBadge();
qRefreshAfterFlush(done);
return done;
}).catch(function(){ Q.busy = false; Q.rej = rej; Q.tries++; qBadge(); return done; });
}
/* إعادة رسم التاب عشان بانر «لسه ما اترفعش» يظهر/يختفي (من غير ما نلمس البيانات) */
function qRepaintPending(){
try{
var r = route();
if(r[0] !== 'class' || !r[1]) return;
if(!MEM.data) return;
paintTab();
}catch(e){}
}
/* بعد ما الطابور يترفع: البانر اللي بيقول «لسه ما اترفعوش» لازم يختفي،
   وإلا الصفحة تفضل بتقول حاجة غلط. بنعيد تحميل بيانات الفصل لو احنا فيه. */
function qRefreshAfterFlush(n){
try{
if(!n) return;
var r = route();
if(r[0] !== 'class' || !r[1] || !MEM.entry) return;
var mo = document.getElementById('modal');
if(mo && mo.classList.contains('on')) return;   /* مش بنقاطع المستخدم وهو بيكتب */
loadClass();
}catch(e){}
}
window.addEventListener('online', function(){ Q.tries = 0; qFlush().then(function(n){ qRefreshAfterFlush(n); qDoneToast(n); }); });
document.addEventListener('visibilitychange', function(){ if(!document.hidden && qRead().length) qFlush().then(qRefreshAfterFlush); });
window.addEventListener('beforeunload', function(ev){
if(!qRead().length) return;
ev.preventDefault();
ev.returnValue = 'فيه حفظ لسه مش مرفوع على السيرفر — لو قفلت الصفحة دلوقتي ممكن يتوه.';
return ev.returnValue;
});
(function(){
var b = document.getElementById('qb-btn');
if(b) b.onclick = function(){ Q.tries = 0; qFlush().then(function(n){ qRefreshAfterFlush(n); qDoneToast(n); }); };
})();
function servant(){
try{ var v = JSON.parse(localStorage.getItem(K_SERVANT)||'null'); return v; }catch(e){ return null; }
}
function setServant(s){ if(s) localStorage.setItem(K_SERVANT, JSON.stringify(s)); else localStorage.removeItem(K_SERVANT); }
/* ---- جوجل ---- */
var K_AUTH = 'ss.auth.v1';
function authTok(){ try{ return JSON.parse(localStorage.getItem(K_AUTH)||'null'); }catch(e){ return null; } }
function setAuthTok(v){ if(v) localStorage.setItem(K_AUTH, JSON.stringify(v)); else localStorage.removeItem(K_AUTH); }
function rpcAuth(fn, args){
var t = authTok();
var h = { 'apikey':CFG.key, 'Content-Type':'application/json' };
if(t && t.access_token) h['Authorization'] = 'Bearer ' + t.access_token;
var T = rpcTimeout();
return fetch(CFG.url + '/rest/v1/rpc/' + fn, { method:'POST', headers:h, body: JSON.stringify(args||{}), signal: T.signal })
.then(function(r){ T.stop();
if(!r.ok) return r.text().then(function(x){
var e = new Error(fn + ' ' + r.status + ' ' + x);
e.status = r.status; e.fn = fn; e.detail = x;
if(r.status === 401 || r.status === 403){ try{ setAuthTok(null); }catch(_e){} }
throw e;
});
return r.json();
}).catch(function(err){
if(err && !err.status){ var n = new Error('NETWORK ' + fn); n.network = true; n.fn = fn; throw n; }
throw err;
});
}
function googleUrl(){
return CFG.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(location.origin + location.pathname);
}
function grabOAuth(){
var hs = (location.hash||'');
if(hs.indexOf('access_token=') < 0 && hs.indexOf('error=') < 0) return null;
var q = {};
hs.replace(/^#/,'').split('&').forEach(function(kv){ var i=kv.indexOf('='); if(i>0) q[kv.slice(0,i)] = decodeURIComponent(kv.slice(i+1).replace(/\+/g,' ')); });
history.replaceState(null, '', location.pathname + location.search);
if(q.access_token){ setAuthTok({ access_token:q.access_token, refresh_token:q.refresh_token||'', at:Date.now() }); return { ok:true }; }
return { ok:false, error:(q.error_description || q.error || '') };
}
function googleResolve(){
return rpcAuth('servant_google', {}).then(function(res){
if(!res) return;
if(res.ok && res.servant){ setServant(res.servant); MEM.cls=null; afterLoginGo(); return; }
if(res.ok && res.need_profile){ googleProfile(res.email||''); return; }
if(res.blocked){ modal('<h2>حسابك موقوف</h2><p class="lead">الحساب اتحظر. كلم المسؤول.</p><button class="btn primary" onclick="closeModal()">تمام</button>'); return; }
setAuthTok(null); render();
}).catch(function(err){
if(err && (err.status === 401 || err.status === 403)){ try{ setAuthTok(null); }catch(_e){} if(!servant()) render(); }
});
}
function googleProfile(email){
if($('#g-save')) return;
modal('<h2>آخر خطوة</h2><p class="lead">جوجل أكد إنك ' + esc(email) + '. اكتب بياناتك عشان الخدمة تعرفك.</p>' +
'<div class="kv">' +
'<div><span>الاسم</span><input id="g-name" autocomplete="name"></div>' +
'<div><span>رقم الموبايل</span><input id="g-phone" dir="ltr" inputmode="tel" placeholder="01xxxxxxxxx" maxlength="11"></div>' +
'<div><span>الفصل اللي بتخدم فيه</span><select id="g-class"><option value="">اختار…</option>' +
CFG.classes.map(function(c){ return '<option value="'+c.code+'">'+esc(c.name)+'</option>'; }).join('') +
'</select></div>' +
'<div id="g-cpass-w" style="display:none"><span>باسورد الفصل</span><input id="g-cpass" type="password" autocomplete="off" maxlength="64">' +
'<div class="muted" style="margin-top:6px;font-size:11.5px">ده الباسورد اللي أمين الفصل اداهولك — باسورد الفصل اللي بتخدم فيه، مش باسورد حسابك.</div></div>' +
'</div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="g-save">حفظ ودخول</button>' +
'<button class="btn ghost" onclick="setAuthTok(null);closeModal();render()">إلغاء</button></div>');
(function(){
var sel=$('#g-class'), w=$('#g-cpass-w');
function syncG(){ if(!sel||!w) return; var on=!!sel.value; w.style.display = on ? '' : 'none'; if(!on){ var i=$('#g-cpass'); if(i) i.value=''; } }
syncG(); if(sel) sel.onchange = syncG;
})();
$('#g-save').onclick = function(){
var nm=$('#g-name').value.trim(), ph=normPhone($('#g-phone').value), cl=$('#g-class').value;
var cp=(($('#g-cpass')||{}).value||'').trim();
if(nm.length<3 || !cl){ toast('كمّل البيانات'); return; }
if(!cp){ var i2=$('#g-cpass'); if(i2) i2.focus(); toast('اكتب باسورد الفصل'); return; }
if(!ph || !phoneOk(ph)){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
var b=$('#g-save'); b.disabled=true; b.textContent='بيحفظ…';
var gArgs = { p_name:nm, p_phone:ph, p_class:cl };
gArgs[REG_CPASS_FIELD] = cp;
rpcAuth('servant_google', gArgs).then(function(res){
b.disabled=false; b.textContent='حفظ ودخول';
if(res && res.ok && res.servant){ closeModal(); setServant(res.servant); MEM.cls=null; afterLoginGo(); return; }
if(res && res.exists){ toast('في خادم بنفس الاسم والرقم — كلم المسؤول'); return; }
toast(srvErr(res, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ b.disabled=false; b.textContent='حفظ ودخول'; toast(errMsg(err)); });
};
}
/* صفحة الأدمن: الباسورد نفسه مش بيتحفظ على الجهاز خالص.
السيرفر بيدّي تصريح مؤقت، والموقع بيحفظه في localStorage (مفتاح ss.adm2.v1)
عشان يفضل شغال في كل الصفحات وكل التابات على نفس الجهاز ساعتين من الدخول.
بيتمسح لما تدوس قفل، أو لما الساعتين يخلصوا، أو لما باسورد الأدمن يتغير،
والقفل من تاب بيقفل التابات التانية المفتوحة كمان. التصريح للجهاز ده لوحده،
وأي جهاز تاني فاتح صفحة الأدمن بيفضل فاتح لحد ما تصريحه يخلص. */
var ADMIN_TOK = null;
var ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null };
var ADM_STAGE = 'primary';
var AM_STAGE = 'primary';
function anyAdminTok(){ for(var i=0;i<STAGES.length;i++){ if(ADMIN_TOKS[STAGES[i].code]) return true; } return false; }
function admSwitch(st){
if(!stageKnown(st)) st = 'primary';
var any = anyAdminTok();
if(any && !ADMIN_TOKS[st]){
  var have = ''; for(var i=0;i<STAGES.length;i++){ if(ADMIN_TOKS[STAGES[i].code]) have = STAGES[i].name; }
  toast('التصريح اللي معاك بيفتح ' + have + ' بس'); return;
}
ADM_STAGE = st; MEM.admin = null; MEM.mbStage = ADM_STAGE; MEM.mbRows = null; admCacheClear(); renderAdmin();
}
function amSwitch(st){ AM_STAGE = stageKnown(st) ? st : 'primary'; MEM.amPass = null; AM_TOK_AT = 0; render(); }
function meetLbl2(){ return 'اجتماع خدمة ' + stageName(AM_STAGE); }
function admSeg(){
  var any = anyAdminTok();
  var html = '<div class="admseg">';
  for(var i=0;i<STAGES.length;i++){
    var st = STAGES[i].code;
    var on = (ADM_STAGE === st) ? ' primary' : '';
    var dis = (any && !ADMIN_TOKS[st]) ? ' disabled aria-disabled="true" title="التصريح اللي معاك مش بيغطي المرحلة دي"' : '';
    html += '<button class="btn small' + on + '" type="button"' + dis + ' onclick="admSwitch(\'' + st + '\')">' + esc(STAGES[i].name) + '</button>';
  }
  return html + '</div>';
}
var ADMIN_TOK_AT = 0, ADMIN_TTL_MS = 2 * 60 * 60 * 1000, ADMIN_TTL_T = null;
/* تصريح أمناء الخدمة ٨ ساعات (قرار كيرلس ١٧/١٢) — تصريح الأدمن يفضل ساعتين */
var AM_TTL_MS = 8 * 60 * 60 * 1000;
var AM_TOK_AT = 0;
function adminTokStop(){ if(ADMIN_TTL_T){ try{ clearTimeout(ADMIN_TTL_T); }catch(e){} ADMIN_TTL_T = null; } }
/* تصريح الأدمن بيفضل شغال في كل صفحات الموقع وفي كل التابات (localStorage)
لحد ساعتين من الدخول، وبيتمسح لما يدوس قفل أو لما التصريح يخلص. */
var K_ADM2 = 'ss.adm2.v1';
function admSave(){
try{
if(!ADMIN_TOK && !anyAdminTok()){ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); return; }
localStorage.setItem(K_ADM2, JSON.stringify({ t:ADMIN_TOKS, p:ADMIN_TOKS.primary || null, q:ADMIN_TOKS.prep || null, at:ADMIN_TOK_AT || Date.now() }));
}catch(e){}
}
function admLoad(){
try{
var raw = localStorage.getItem(K_ADM2) || sessionStorage.getItem(K_ADM2); if(!raw) return false;
var o = JSON.parse(raw) || {};
if(o.t && typeof o.t === 'object'){
  for(var _si=0;_si<STAGES.length;_si++){ var _sc = STAGES[_si].code; ADMIN_TOKS[_sc] = o.t[_sc] || null; }
} else {
  ADMIN_TOKS.primary = o.p || null; ADMIN_TOKS.prep = o.q || null;
}
if(!anyAdminTok()){ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); return false; }
var age = Date.now() - (+o.at || 0);
if(!(age >= 0) || age >= ADMIN_TTL_MS){ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); return false; }
ADMIN_TOK = ADMIN_TOKS[ADM_STAGE] || ADMIN_TOKS.primary || ADMIN_TOKS.prep || ADMIN_TOKS.sec || ADMIN_TOKS.uni || null;
ADMIN_TOK_AT = +o.at || Date.now();
adminTokStart();
return !!ADMIN_TOK;
}catch(e){ return false; }
}
function adminTokStart(){
adminTokStop();
if(!ADMIN_TOK_AT) ADMIN_TOK_AT = Date.now();
var left = ADMIN_TTL_MS - (Date.now() - ADMIN_TOK_AT);
if(left < 1000) left = 1000;
ADMIN_TTL_T = setTimeout(function(){
ADMIN_TTL_T = null;
if(!ADMIN_TOK) return;
ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null }; ADMIN_TOK = null; ADMIN_TOK_AT = 0; MEM.admin = null; admCacheClear();
try{ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); }catch(e){}
toast('التصريح خلص بعد ساعتين — اكتب باسورد الأدمن تاني');
try{ if((location.hash || '').indexOf('#/admin') === 0) render(); }catch(e){}
}, left);
}
var ADMIN_PAGE = null;
function adminPass(){ return ADMIN_TOKS[ADM_STAGE]; }
/* مرحلة الأدمن الحالية: كل حاجة بتعرض فصول لازم تتقصر على المرحلة دي */
function admStageName(){ return stageName(ADM_STAGE); }
function admStageClasses(){ var st = ADM_STAGE;
  return CFG.classes.filter(function(c){ return (c.stage || 'primary') === st; }); }
function admInStage(code){ var ci = (code ? classInfo(code) : null);
  if(!ci) return false; return (ci.stage || 'primary') === ADM_STAGE; }
/* إلغاء تصريح الأدمن على السيرفر لازم يوصل فعلًا: لو النت قطع أو الطلب فشل،
التوكن بيتخزن في طابور على الجهاز، وبيتعاد عند رجوع الشبكة وعند أول تحميل
للصفحة بعد كده، وبيتشال من الطابور بس لما السيرفر يأكد الإلغاء. */
var K_LOCKQ = 'ss.lockq.v1';
function lockQRead(){ try{ var a = JSON.parse(localStorage.getItem(K_LOCKQ) || '[]'); return Array.isArray(a) ? a.filter(function(x){ return typeof x === 'string' && x; }) : []; }catch(e){ return []; } }
function lockQWrite(a){ try{ if(!a || !a.length){ localStorage.removeItem(K_LOCKQ); return; } localStorage.setItem(K_LOCKQ, JSON.stringify(a)); }catch(e){} }
function lockQAdd(tok){ if(!tok) return; var a = lockQRead(); if(a.indexOf(tok) < 0){ a.push(tok); lockQWrite(a); } }
function lockQDrop(tok){ var a = lockQRead(); var i = a.indexOf(tok); if(i >= 0){ a.splice(i, 1); lockQWrite(a); } }
var LOCKQ_BUSY = false, LOCKQ_T = null;
function lockRetryLater(){
if(LOCKQ_T) return;
LOCKQ_T = setTimeout(function(){ LOCKQ_T = null; try{ lockFlush(); }catch(e){} }, 20000);
}
function lockFlush(){
if(LOCKQ_BUSY) return Promise.resolve(0);
var q = lockQRead();
if(!q.length){ if(LOCKQ_T){ try{ clearTimeout(LOCKQ_T); }catch(e){} LOCKQ_T = null; } return Promise.resolve(0); }
LOCKQ_BUSY = true;
var done = 0;
return q.reduce(function(p, tok){
return p.then(function(){
return fetch(CFG.url + '/rest/v1/rpc/admin_lock', {
method:'POST', keepalive:true,
headers:{ 'apikey':CFG.key, 'Authorization':'Bearer '+CFG.key, 'Content-Type':'application/json' },
body: JSON.stringify({ p_token: tok })
}).then(function(r){
if(!r || !r.ok) throw new Error('lock ' + (r ? r.status : 0));
return r.json().catch(function(){ return true; });
}).then(function(ok){
if(ok === false) throw new Error('lock false');
done++; lockQDrop(tok);
}).catch(function(){});
});
}, Promise.resolve()).then(function(){
LOCKQ_BUSY = false;
if(lockQRead().length) lockRetryLater();
return done;
}).catch(function(){ LOCKQ_BUSY = false; return done; });
}
function tokLock(tok){
if(!tok) return;
lockQAdd(tok);
try{ lockFlush(); }catch(e){}
}
try{ window.addEventListener('online', function(){ try{ lockFlush(); }catch(e){} }); }catch(e){}
setTimeout(function(){ try{ lockFlush(); }catch(e){} }, 900);
function admCacheClear(){ try{ localStorage.removeItem(ADM_CACHE_K + '.primary'); localStorage.removeItem(ADM_CACHE_K + '.prep'); }catch(e){} }
function adminLockNow(){ var t1 = ADMIN_TOKS.primary, t2 = ADMIN_TOKS.prep; adminTokStop(); ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null }; ADMIN_TOK = null; ADMIN_TOK_AT = 0; MEM.admin = null; admCacheClear(); try{ localStorage.removeItem(K_ADM2); sessionStorage.removeItem(K_ADM2); }catch(e){} tokLock(t1); tokLock(t2); }
function amanahLockNow(){ var t = MEM.amPass; MEM.amPass = null; AM_TOK_AT = 0; tokLock(t); }
function amTokExpired(){ return !!(MEM.amPass && AM_TOK_AT && (Date.now() - AM_TOK_AT) > AM_TTL_MS); }
function adminPurgeOld(){
try{ sessionStorage.removeItem(K_ADMIN); localStorage.removeItem(K_ADMIN); }catch(e){}
}
adminPurgeOld();
/* استرجاع تصريح الأدمن لو لسه في نفس الجلسة (تاب مفتوح) — بعد أي reload */
admLoad();
/* ================= التوجيه ================= */
function route(){
var h = (location.hash||'#/').replace(/^#\/?/,'').split('?')[0].toLowerCase();
return h.split('/');
}
function goHome(){
try{ history.replaceState(null, '', location.pathname + location.search + '#/'); }catch(e){ try{ location.hash = '#/'; }catch(_e){} }
renderHome();
}
/* داخل من لينك فصل قبل تسجيل الدخول: بنحفظ اللينك ونرجّعه له بعد ما يدخل.
   المفتاح ss.after.v1 — وبيتمسح أول ما نستخدمه أو أول ما يعمل خروج. */
function afterLoginSet(h){ try{ if(h) localStorage.setItem('ss.after.v1', h); else localStorage.removeItem('ss.after.v1'); }catch(e){} }
function afterLoginGet(){ try{ var t = localStorage.getItem('ss.after.v1') || ''; return /^#\/class\/[a-z0-9]+$/i.test(t) ? t : ''; }catch(e){ return ''; } }
function afterLoginGo(){ var t = afterLoginGet(); afterLoginSet(''); if(t && t !== (location.hash||'')) location.hash = t; render(); }
/* عنوان التبويب بيتغيّر مع الصفحة — عشان التابات واللينكات تبان باسمها */
function setPageTitle(pg, arg){
  var B = 'مدارس الأحد', t;
  if(pg === ''){ t = 'مدارس الأحد — كنيسة العذراء مريم برك الخيام'; }
  else if(pg === 'readings'){ try{ if(arg && frValidISO(arg) && !isFridayISO(arg)){ t = frDateLabel(arg) + ' (مش جمعة) — ' + B; } else { t = (arg ? 'قراءات الجمعة ' + frDateLabel(arg) + ' — ' : 'قراءات الجمعة — ') + B; } }catch(e){ t = 'قراءات الجمعة — ' + B; } }
  else if(pg === 'guide'){ t = 'دليل الاستخدام — ' + B; }
  else if(pg === 'privacy'){ t = 'الخصوصية — ' + B; }
  else if(pg === 'me'){ t = 'صفحتي — ' + B; }
  else if(pg === 'amanah'){ t = 'أمناء الخدمة — ' + B; }
  else if(pg === 'admin'){ t = 'الأدمن — ' + B; }
  else if(pg === 'sa'){ t = 'الإدارة — ' + B; }
  else if(pg === 'class' && arg){ try{ t = classInfo(arg).name + ' — ' + B; }catch(e){ t = B; } }
  else { t = B; }
  try{ if(document.title !== t) document.title = t; }catch(e){}
}
/* صفحة «الإدارة» بقت في ملف منفصل sa.v1.js — مش بيتحمّل غير لما حد يفتح #/sa */
try{
window.__ss = {
  rpc: rpc, esc: esc, toast: toast, ar: ar, stageName: stageName, classInfo: classInfo,
  STAGES: STAGES, CFG: CFG, fmtDT: fmtDT, errMsg: errMsg, okTrue: okTrue, modal: modal,
  askConfirm: askConfirm, $$: $$, setPageTitle: setPageTitle,
  authTok: authTok, setAuthTok: setAuthTok, rpcAuth: rpcAuth, googleUrl: googleUrl, servant: servant, gateOn: gateOn,
  render: function(){ return render(); }
};
}catch(e){}
function renderSA(sub, arg){
  var app = document.getElementById('app');
  if(window.__saRender){ return window.__saRender(sub, arg); }
  if(!app) return;
  app.innerHTML = '<div class="sa-wrap"><div class="muted" style="padding:30px 12px;text-align:center">بتحمّل صفحة الإدارة…</div></div>';
  if(window.__saLoading) return;
  window.__saLoading = true;
  var sc = document.createElement('script');
  sc.src = 'sa.v1.js?v=60';
  sc.onload = function(){ window.__saLoading = false; if(window.__saRender) window.__saRender(sub, arg); };
  sc.onerror = function(){ window.__saLoading = false; app.innerHTML = '<div class="sa-wrap"><div class="muted" style="padding:30px 12px;text-align:center">مش قادر أحمّل الصفحة — جرّب تاني بعد شوية.</div></div>'; };
  document.head.appendChild(sc);
}
/* قفل الموقع كله ورا التسجيل — مقفول دلوقتي، بيتفتح بـ ?gate=1 أو ss.gate.v1 */
function gateOn(){
try{ return (localStorage.getItem('ss.gate.v1') === '1') || /[?&]gate=1/.test(location.search || ''); }catch(e){ return false; }
}
function render(){
/* أي رد سيرفر متأخر كان بيكتب فوق الصفحة اللي المستخدم فتحها بعد كده.
   بنستبدل عنصر #app بنسخة جديدة كل رسمة: الردود القديمة بتكتب في عنصر مقطوع
   من الصفحة، فمش بتظهر، والصفحة الحالية مابتتلمسش. */
try{ var _old = document.getElementById('app'); if(_old && _old.parentNode){ _old.parentNode.replaceChild(_old.cloneNode(false), _old); } }catch(e){}
window.__RT = (window.__RT || 0) + 1;
hdr();
var r = route();
/* البوابة: أي صفحة غير الرئيسية والزائر مش مسجل → شاشة الدخول */
if(gateOn() && !servant() && !authTok() && r[0] !== ''){ try{ location.hash = '#/'; }catch(e){} }
var _pg = r[0] || '';
setPageTitle(_pg, r[1]);
/* شريط الآية والتاريخ القبطي في الرئيسية بس (قرار كيرلس ٢٤/١٢) */
try{
  var _vb = document.querySelector('header.site .vbar');
  if(_vb){ _vb.style.display = (r[0] === '') ? '' : 'none'; }
}catch(e){}
/* توقيع الفوتر بيظهر في الصفحات العامة بس — مش في الأدمن ولا اللي وراء الدخول */
try{
  var _mb = document.getElementById('made-by');
  if(_mb){ var _pubOnly = {'admin':1,'amanah':1,'class':1,'me':1}; _mb.style.display = _pubOnly[r[0]] ? 'none' : ''; }
}catch(e){}
if(ADMIN_PAGE === 'amanah' && _pg !== 'amanah') amanahLockNow();
ADMIN_PAGE = _pg;
/* الباسورد وتصريح الإضافة في الذاكرة بس، وبيتمسحوا أول ما نسيب شاشة الفصل */
if(!(r[0]==='class' && r[1] && MEM.cls === r[1])){ MEM.entry = null; }
closeModal();
if(r[0]==='class' && r[1]){
  if(classInfo(r[1]).name === 'بدون فصل'){ goHome(); return; }
  return renderClass(r[1]);
}
if(r[0]==='readings') return renderReadingsPage();
if(r[0]==='admin') return renderAdmin(r[1] || '');
if(r[0]==='sa') return renderSA(r[1] || '', r[2] || '');
if(r[0]==='me') return renderMePage();
if(r[0]==='amanah') return renderAmanahPage();
if(r[0]==='guide') return renderGuide();
if(r[0]==='privacy') return renderPrivacy();
if(r[0] !== ''){ return renderNotFound(); }
return renderHome();
}
window.addEventListener('hashchange', function(){ try{ var _sp=document.getElementById('ssbot'); if(_sp && _sp.classList.contains('open')){ _sp.classList.remove('open'); document.body.classList.remove('ss-chat-open'); _sp.style.bottom=''; _sp.style.maxHeight=''; } }catch(e){} MEM.cls=null; MEM.entry=null; MEM.section=null; MEM.data=null; MEM.tab='students'; render(); if(authTok() && !servant()) setTimeout(googleResolve, 150); });
/* الخروج من الموقع أو إغلاق التاب يقفل الأدمن وأمناء الخدمة فورًا، وعلى السيرفر كمان */
window.addEventListener('pagehide', function(){ amanahLockNow(); });
window.addEventListener('beforeunload', function(){ amanahLockNow(); });
window.addEventListener('pageshow', function(e){ if(e && e.persisted){ admLoad(); MEM.amPass = null; render(); } });
/* القفل من تاب واحد لازم يقفل التابات التانية المفتوحة على نفس الجهاز */
window.addEventListener('storage', function(e){
if(!e || e.key !== K_ADM2) return;
if(!e.newValue){
adminTokStop(); ADMIN_TOKS = { primary:null, prep:null, sec:null, uni:null }; ADMIN_TOK = null; ADMIN_TOK_AT = 0; MEM.admin = null; admCacheClear();
try{ render(); }catch(_e){}
return;
}
try{ admLoad(); render(); }catch(_e){}
});
/* ================= تاريخ ميلاد الخادم =================
   ME.birth: undefined = لسه بنسأل السيرفر، null = مفيش تاريخ، 'YYYY-MM-DD' = متسجل.
   التنبيه بيظهر لأي خادم لسه مسجلش تاريخ ميلاده، وبيتقفل بزرار، وبيختفي
   أول ما التاريخ يتحفظ. */
var BIRTH_Q = [], BIRTH_BUSY = false;
var K_BIRTH_SKIP = 'ss.birthskip.v1';
function birthISO(){ return (typeof ME.birth === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(ME.birth)) ? ME.birth : ''; }
function birthSet(v){ ME.birth = (v && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)) ? v : null; }
function birthLoad(cb){
var s = servant();
if(!s || !s.code){ if(ME.birth === undefined) ME.birth = null; if(cb) cb(); return; }
rpc('servant_birth', { p_code: s.code }).then(function(r){
if(r && r.ok) birthSet(r.birth); else if(ME.birth === undefined) ME.birth = null;
if(cb) cb();
}).catch(function(){ if(ME.birth === undefined) ME.birth = null; if(cb) cb(); });
}
function birthEnsure(cb){
if(ME.birth !== undefined){ if(cb) cb(); return; }
if(cb) BIRTH_Q.push(cb);
if(BIRTH_BUSY) return;
BIRTH_BUSY = true;
birthLoad(function(){
BIRTH_BUSY = false;
var q = BIRTH_Q; BIRTH_Q = [];
for(var i = 0; i < q.length; i++){ try{ q[i](); }catch(e){} }
birthNudge();
});
}
function birthSkip(){ try{ sessionStorage.setItem(K_BIRTH_SKIP, '1'); }catch(e){} }
function birthSkipped(){ try{ return sessionStorage.getItem(K_BIRTH_SKIP) === '1'; }catch(e){ return false; } }
function birthNudge(){
var host = document.getElementById('app');
var old = document.getElementById('birth-nudge');
if(old && old.parentNode) old.parentNode.removeChild(old);
if(!host) return;
if(!servant()) return;
if(ME.birth !== null) return;
if(birthSkipped()) return;
if(route()[0] === 'me') return;
var d = document.createElement('div');
d.id = 'birth-nudge';
d.className = 'banner blue';
d.setAttribute('role', 'status');
d.style.cssText = 'margin:0 0 14px;align-items:center';
d.innerHTML = '<span aria-hidden="true">🎂</span>' +
'<div style="flex:1;min-width:0"><b>من فضلك ادخل تاريخ ميلادك</b>' +
'<div style="margin-top:2px;font-size:12.5px">من صفحة «صفحتي» — بيظهر في قايمة أعياد ميلاد الخدام عند أمناء الخدمة.</div></div>' +
'<button class="btn small primary" type="button" id="birth-go">صفحتي</button>' +
'<button class="btn small ghost" type="button" id="birth-x" aria-label="إغلاق التنبيه" style="padding:6px 10px">✕</button>';
host.insertBefore(d, host.firstChild);
var go = document.getElementById('birth-go');
if(go) go.onclick = function(){ location.hash = '#/me'; };
var x = document.getElementById('birth-x');
if(x) x.onclick = function(){ birthSkip(); birthNudge(); };
}
/* بنلف render عشان التنبيه يظهر على أي صفحة بعد كل رسمة */
(function(){
var _render = render;
render = function(){
var v = _render.apply(this, arguments);
try{ birthEnsure(); birthNudge(); }catch(e){}
return v;
};
})();
/* ================= الرئيسية ================= */
function bdayHTML(l){
if(!l || !l.length) return '';
return '<h2 class="sec">مواليد الشهر 🎂</h2><div class="grid g3">' + l.map(function(x){
var d = x.in_days;
var dw = function(n){ n = Math.abs(n); return n === 1 ? 'يوم' : (n === 2 ? 'يومين' : (n <= 10 ? ar(n) + ' أيام' : ar(n) + ' يوم')); };
var when = d === 0 ? 'النهارده' : (d > 0 ? 'بعد ' + dw(d) : 'عدّى ' + dw(d));
var sec = x.section === 'boys' ? 'أولاد' : (x.section === 'girls' ? 'بنات' : '');
return '<div class="card" style="padding:14px 16px"><b>' + esc(x.name) + '</b>' + (sec ? ' <span class="chip">' + esc(sec) + '</span>' : '') +
'<div class="muted" style="margin-top:5px">' + esc(when) + ' — ' + esc(String(x.birth).slice(8,10) + '/' + String(x.birth).slice(5,7)) + '</div></div>';
}).join('') + '</div>';
}
/* ================= الرئيسية الذكية (الخادم) ================= */
function isoAdd(iso, n){
var d = new Date(String(iso) + 'T12:00:00');
if(isNaN(d)) return String(iso);
d.setDate(d.getDate() + n);
return d.getFullYear() + '-' + p2(d.getMonth()+1) + '-' + p2(d.getDate());
}
function isFridayISO(x){ return new Date(String(x) + 'T12:00:00').getDay() === 5; }
function nextFridayISO(){
var t = todayISO();
if(t < LAUNCH_DATE) t = LAUNCH_DATE;
for(var i = 0; i < 10; i++){
var d = isoAdd(t, i);
if(isFridayISO(d) && !isSkippedDay(d)) return d;
}
return '';
}
function bdInWeek(birth, from, to){
var b = String(birth || '').slice(0, 10);
if(b.length < 10) return '';
var md = b.slice(5);
for(var i = 0; i <= 7; i++){
var d = isoAdd(from, i);
if(d > to) break;
if(d.slice(5) === md) return d;
/* مولود ٢٩ فبراير: السنة اللي مش كبيسة كان عيده بيختفي خالص — بنحتفل بيه ٢٨ فبراير */
if(md === '02-29' && d.slice(5) === '02-28'){
var y = +d.slice(0,4);
if(!(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) return d;
}
}
return '';
}
function stPhone(st){
return String((st && (st.phone || st.phone_father || st.phone_mother)) || '').replace(/[^\d+]/g, '');
}
function callBtn(st){
var ph = stPhone(st);
if(!ph) return '<span class="muted" style="font-size:11px">مفيش رقم</span>';
return '<a class="btn small" href="tel:' + ph + '" style="text-decoration:none;padding:6px 12px;font-size:12px;white-space:nowrap">📞 اتصل</a>';
}
function smartCardHTML(d, ci, code){
var list = (d && d.students) || [], weekly = (d && d.weekly) || [];
var mm = {};
var seenW = mbLastWeekly(weekly);
Object.keys(seenW).forEach(function(k){
var w = seenW[k];
mm[w.sid] = mm[w.sid] || {};
mm[w.sid][String(w.day || '').slice(0,10)] = w;
});
var nf = nextFridayISO();
var seen = {};
weekly.forEach(function(w){
var day = String((w || {}).day || '').slice(0, 10);
if(day && (w.s || w.m || w.t)) seen[day] = 1;
});
var tdy = todayISO();
var past = Object.keys(seen).filter(function(x){
return isFridayISO(x) && !isSkippedDay(x) && x <= tdy;
}).sort();
var last = past.length ? past[past.length-1] : '';
var present = 0, absent = [];
if(last){
/* اللي اتسجل بعد الجمعة دي ما ينفعش يتحسب غايب ولا يدخل في المقام */
var eligible = list.filter(function(st){ return String(st.created_at || '').slice(0, 10) <= last; });
eligible.forEach(function(st){
var w = (mm[st.id] || {})[last] || {};
if(w.s) present++; else absent.push(st);
});
}
var t0 = todayISO(), t1 = isoAdd(t0, 6), bds = [];
list.forEach(function(st){
var dd = bdInWeek(st.birth, t0, t1);
if(dd) bds.push({ st:st, day:dd });
});
bds.sort(function(a, b){ return a.day < b.day ? -1 : (a.day > b.day ? 1 : 0); });

var h = '<div class="card smartc">';
h += '<div class="sc-h"><div>' +
'<div class="sc-n">' + ci.icon + ' ' + esc(ci.name) + ' <span class="chip gold">فصلك</span></div>' +
'<div class="muted" style="margin-top:5px">' + kidN(list.length) + ' في الفصل كله (القسمين)</div>' +
'</div>' +
'<a class="btn small ghost" href="#/class/' + esc(code) + '" style="text-decoration:none">افتح الفصل</a></div>';

h += '<div class="fri">' +
'<div class="fri-h">' + (nf ? (nf === todayISO() ? 'النهاردة ' + esc(friLabel(nf)) : 'الجمعة الجاية ' + esc(friLabel(nf).replace('الجمعة ', ''))) : 'الجمعة الجاية —') + '</div>' +
(last
? '<div class="fri-b"><b>' + ar(present) + '</b> من <b>' + ar(eligible.length) + '</b> حضروا</div>' +
'<div class="fri-s">آخر جمعة اتسجلت: ' + esc(friLabel(last)) + '</div>'
: '<div class="fri-s">لسه مفيش حضور مسجّل للفصل' + (nf ? ' — أول جمعة هتتحسب ' + esc(friLabel(nf)) : '') + '.</div>') +
'</div>';

h += '<div class="smartsec"><div class="smartsec-h">☎️ محتاج افتقاد</div>';
if(!list.length){
h += '<div class="muted">الفصل لسه مفيش فيه مخدومين.</div>';
} else if(!last){
h += '<div class="muted">مفيش جمعة مسجّلة عشان نحسب منها مين غاب. علّم حضور جمعة الأول.</div>';
} else if(!absent.length){
h += '<div class="okmsg">كل الفصل حضر ' + esc(friLabel(last)) + ' ✓</div>';
} else {
h += '<div class="muted" style="margin-bottom:7px">اللي غاب ' + esc(friLabel(last)) + ' — ' + kidN(absent.length) + '</div>' +
'<div class="misslist">' + absent.map(function(st){
return '<div class="missrow"><span class="mn">' + esc(st.name) + '</span>' + callBtn(st) + '</div>';
}).join('') + '</div>';
}
h += '</div>';

if(bds.length){
h += '<div class="smartsec"><div class="smartsec-h">🎂 أعياد ميلاد الأسبوع</div>' +
'<div class="misslist">' + bds.map(function(x){
return '<div class="missrow"><span class="mn">' + esc(x.st.name) +
'<span class="bd">' + esc(String(x.day).slice(8, 10) + '/' + String(x.day).slice(5, 7)) + '</span></span>' + callBtn(x.st) + '</div>';
}).join('') + '</div></div>';
}
h += '</div>';
return h;
}
function paintSmart(s, ci){
var box = document.querySelector('#smart');
if(!box) return;
box.innerHTML = '<div class="card empty"><div class="i">⏳</div>بنجيب أرقام فصلك…</div>';
function show(d, why){
if(!document.querySelector('#smart')) return;
if(!d){
box.innerHTML = '<div class="card smartc"><div class="sc-h"><div>' +
'<div class="sc-n">' + ci.icon + ' ' + esc(ci.name) + ' <span class="chip gold">فصلك</span></div>' +
'<div class="muted" style="margin-top:5px">' +
(why === 'locked' ? 'افتح فصلك مرة واحدة عشان تشوف حضر الجمعة والافتقاد وأعياد الميلاد.' : 'مش قادر أجيب أرقام فصلك دلوقتي — اتأكد من النت وجرّب تاني.') +
'</div></div></div>' +
'<div class="row" style="margin-top:12px;gap:8px">' +
'<a class="btn primary" href="#/class/' + esc(s.class_code) + '" style="text-decoration:none">افتح فصلي</a>' +
(why === 'locked' ? '' : '<button class="btn ghost" type="button" id="sm-retry">جرّب تاني</button>') +
'</div></div>';
var rb = document.querySelector('#sm-retry');
if(rb) rb.onclick = function(){ paintSmart(s, ci); };
return;
}
box.innerHTML = smartCardHTML(d, ci, s.class_code);
}
var p = (MEM.cls === s.class_code && MEM.entry) ? MEM.entry : sharePass(s.class_code);
if(!p){ show(null, 'locked'); return; }
function mergeCV(parts){
var out = {}, any = false;
(parts || []).forEach(function(d){
if(!d) return;
any = true;
Object.keys(d).forEach(function(k){
if(Object.prototype.toString.call(d[k]) === '[object Array]') out[k] = (out[k] || []).concat(d[k]);
else if(out[k] === undefined) out[k] = d[k];
});
});
return any ? out : null;
}
if(classInfo(s.class_code).split){
Promise.all(SECTIONS.map(function(sec){
return cvClass({ p_code:s.code, p_class:s.class_code, p_pass:p, p_section:sec.code }).catch(function(){ return null; });
})).then(function(parts){
/* لو قسم منهم ما وصلش، ما ينفعش نعرض أرقام قسم واحد كإنها أرقام الفصل كله */
var missing = (parts || []).some(function(x){ return !x; });
if(missing){ show(null, 'err'); return; }
var d = mergeCV(parts); if(d) show(d, ''); else show(null, 'err');
})
.catch(function(){ show(null, 'err'); });
}else{
cvClass({ p_code:s.code, p_class:s.class_code, p_pass:p }).then(function(d){
if(d) show(d, ''); else show(null, 'locked');
}).catch(function(){ show(null, 'err'); });
}
}
/* ---------- وضع الجمعة: كارت بيظهر يوم الجمعة بس فوق الرئيسية ---------- */
function wantTab(){
  try{ var t = sessionStorage.getItem('ss.wanttab'); sessionStorage.removeItem('ss.wanttab'); return t || 'students'; }catch(e){ return 'students'; }
}
function fridayModeHTML(s){
  try{
    if(new Date().getDay() !== 5) return '';
    var ci = classInfo(s.class_code);
    if(!ci || ci.name === 'بدون فصل') return '';
    if(!window.__friHook){
      window.__friHook = 1;
      document.addEventListener('click', function(e){
        var a = (e.target && e.target.closest) ? e.target.closest('[data-fri-go]') : null;
        if(!a) return;
        try{ sessionStorage.setItem('ss.wanttab', a.getAttribute('data-fri-go')); }catch(err){}
      }, true);
    }
    var code = esc(s.class_code);
    return '<div class="card" id="fri-mode" style="margin-top:16px;border:2px solid #e9c86a;background:linear-gradient(180deg,#fffdf5,#fff)">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<span style="font-size:22px">\ud83d\udcc5</span>' +
      '<b style="font-size:17px">\u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647 \u0627\u0644\u062c\u0645\u0639\u0629 \u2014 ' + esc(ci.name) + '</b>' +
      '<span class="chip gold">' + esc(s.name) + '</span>' +
      '</div>' +
      '<div class="muted" style="margin:8px 0 12px">\u0633\u062c\u0651\u0644 \u062d\u0636\u0648\u0631 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647\u060c \u0648\u0628\u0639\u062f\u0647\u0627 \u0634\u0648\u0641 \u0645\u064a\u0646 \u0645\u062d\u062a\u0627\u062c \u0627\u0641\u062a\u0642\u0627\u062f.</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<a class="btn primary" data-fri-go="weekly" href="#/class/' + code + '" style="text-decoration:none">\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062d\u0636\u0648\u0631</a>' +
      '<a class="btn ghost" data-fri-go="follow" href="#/class/' + code + '" style="text-decoration:none">\u0627\u0644\u0627\u0641\u062a\u0642\u0627\u062f</a>' +
      '</div></div>';
  }catch(e){ return ''; }
}
function renderHomeServant(s){
var app = $('#app');
var ci = classInfo(s.class_code);
var hasCls = !!(ci && ci.name !== 'بدون فصل');
var h = '<section class="hero">' +
'<div><h1 style="margin:0 0 4px">أهلًا ' + esc(s.name) + ' 👋</h1>' +
'<p class="lead" style="margin:0">' + (hasCls ? 'دي صفحتك — فصلك وأرقامه أول حاجة.' : 'اختار فصلك، وهيتطلب منك باسورد الفصل.') + '</p>' +
'<div class="codechip">كودك: <code>' + esc(s.code) + '</code></div>' +
(hasCls ? '<span class="chip gold" style="margin-inline-start:8px">فصلك: ' + esc(ci.name) + '</span>' : '') + '</div>' +
'</section>';
h += '<div id="svbd"></div>';
h += fridayModeHTML(s);
h += frHomeCardHTML();
if(hasCls) h += '<div id="smart" style="margin-top:16px"></div>';
if(hasCls){
var others = CFG.classes.filter(function(c){ return c.code !== s.class_code; });
h += '<h2 class="sec">باقي الفصول</h2><div class="acc">' + others.map(function(c){
return '<div>' +
'<button type="button" class="acch" data-acc="' + c.code + '"><span>' + c.icon + '</span><b>' + esc(c.name) + '</b><i>›</i></button>' +
'<div class="accb" id="acc-' + c.code + '" style="display:none">' +
'<div class="muted" style="padding-top:10px">' + esc(c.hint || 'باسورد الفصل مطلوب عشان تفتحه.') + '</div>' +
'<button class="btn small primary" type="button" data-open="' + c.code + '" style="margin-top:10px">افتح ' + esc(c.name) + '</button>' +
'</div></div>';
}).join('') + '</div>';
} else {
h += '<h2 class="sec">الفصول</h2><div class="grid g4" id="classes"></div>';
}
h += '<div id="bday">' + bdayHTML(window.__bd) + '</div>' +
'<div class="banner blue" style="margin-top:16px"><span>ℹ️</span><div>باسوردات الفصول بيحطها الأدمن. لو الفصل لسه مقفول، كلم المسؤول.</div></div>';
app.innerHTML = h;

if(!hasCls){
var box = $('#classes');
box.innerHTML = CFG.classes.map(function(c){
return '<button type="button" class="classcard" data-c="' + c.code + '">' +
'<div class="ico">' + c.icon + '</div><b>' + esc(c.name) + '</b>' +
'<small>' + esc(c.hint) + '</small></button>';
}).join('');
$$('.classcard', box).forEach(function(el){
el.onclick = function(){ location.hash = '#/class/' + el.getAttribute('data-c'); };
});
} else {
$$('.acch').forEach(function(b){
b.onclick = function(){
var code = b.getAttribute('data-acc');
var panel = document.getElementById('acc-' + code);
if(!panel) return;
var open = panel.style.display !== 'none';
panel.style.display = open ? 'none' : '';
b.classList.toggle('on', !open);
};
});
$$('button[data-open]').forEach(function(b){
b.onclick = function(){ location.hash = '#/class/' + b.getAttribute('data-open'); };
});
paintSmart(s, ci);
}

if(MEM.bd && MEM.bdFor === s.code){
var bx0 = $('#bday'); if(bx0) bx0.innerHTML = bdayHTML(MEM.bd);
} else if(MEM.bdBusy === s.code){
var bx1 = $('#bday'); if(bx1) bx1.innerHTML = '<div class="card empty"><div class="i">🎂</div>بيحمّل…</div>';
} else {
MEM.bdBusy = s.code;
rpc('birthdays_month', { p_code: s.code }).then(function(res){
MEM.bdBusy = null;
if(!res || !res.ok){ var bxe = $('#bday'); if(bxe) bxe.innerHTML = '<div class="card empty"><div class="i">🎂</div>مش قادر أجيب أعياد الشهر دلوقتي — جرّب تحديث الصفحة.</div>'; return; }
MEM.bd = res.list || [];
MEM.bdFor = s.code;
window.__bd = MEM.bd;
var bx = $('#bday'); if(bx) bx.innerHTML = bdayHTML(MEM.bd);
}).catch(function(){ MEM.bdBusy = null; var bxf = $('#bday'); if(bxf) bxf.innerHTML = '<div class="card empty"><div class="i">🎂</div>مش قادر أجيب أعياد الشهر دلوقتي — جرّب تحديث الصفحة.</div>'; });
}
try{ paintServantWeek(s); }catch(e){}
}
/* اسم الحقل اللي بيتبعت فيه باسورد الفصل وقت التسجيل — مكان واحد بس، يتغير من هنا */
var REG_CPASS_FIELD = 'p_class_pass';
/* اسم الحقل اللي بيتبعت فيه تصريح باسورد الفصل في حذف حساب الخادم — مكان واحد بس */
var ADM_DEL_TOKEN_FIELD = 'p_edit';
function renderHome(){
var s = servant();
var app = $('#app');
if(s){ renderHomeServant(s); return; }
/* مش داخل: تسجيل أو دخول بكود */
var GOOGLE_ON = true;
var pendCls = afterLoginGet();
var pendName = pendCls ? classInfo(pendCls.split('/')[2]).name : '';
app.innerHTML =
(pendCls ? '<div class="card" style="border:1px solid #e0c98a;background:#fdf6e3;margin-bottom:12px">' +
'<b>لازم تسجّل دخول الأول</b>' +
'<div class="muted" style="margin-top:6px">انت فتحت لينك فصل' + (pendName && pendName !== 'بدون فصل' ? ' (' + esc(pendName) + ')' : '') +
' — سجّل دخولك أو اكتب كودك، وهنرجّعك لنفس الفصل على طول. وباسورد الفصل هيتسأل زي كل مرة.</div></div>' : '') +
(gateOn() ? '' : ('<section class="hero">' +
'<div><h1 style="margin:0 0 6px">مدارس الأحد</h1>' +
'<p class="lead" style="margin:0">سجّل مرة واحدة، وخد كود من 6 حروف وأرقام، وتدخل بيه من أي جهاز.</p></div>' +
'</section>' +
frHomeCardHTML())) +
'<div id="gbox" style="margin-top:16px"></div>' +
'<div class="grid g2" style="margin-top:14px">' +
'<div class="card">' +
'<h2>أول مرة معانا</h2>' +
'<p class="lead">اكتب بياناتك وهتاخد كودك على طول.</p>' +
'<form id="f-reg" novalidate>' +
'<div class="field" id="f-name"><label for="r-name">الاسم</label><input id="r-name" autocomplete="name" maxlength="60" aria-describedby="r-name-count"><div class="muted" id="r-name-count" style="font-size:12px;margin-top:4px">0 / 60</div><div class="errmsg">اكتب اسمك</div></div>' +
'<div class="field" id="f-phone"><label for="r-phone">رقم الموبايل</label><input id="r-phone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" maxlength="11"><div class="errmsg">رقم الموبايل مش صح</div></div>' +
'<div class="field" id="f-class"><label for="r-class">الفصل اللي بتخدم فيه</label><select id="r-class">' +
'<option value="">اختار…</option>' + CFG.classes.map(function(c){ return '<option value="'+c.code+'">'+esc(c.name)+'</option>'; }).join('') +
'</select><div class="errmsg">اختار الفصل</div></div>' +
'<div class="field" id="f-cpass" style="display:none"><label for="r-cpass">باسورد الفصل</label><input id="r-cpass" type="password" autocomplete="off" maxlength="64"><div class="errmsg">اكتب باسورد الفصل</div>' +
'<div class="muted" style="margin-top:6px;font-size:11.5px">ده الباسورد اللي أمين الفصل اداهولك — باسورد الفصل اللي بتخدم فيه، مش باسورد حسابك.</div></div>' +
'<div class="ph"><span class="ava lg" id="r-ava"></span><div class="ph-b"><label class="btn small ghost" for="r-photo">📷 صورة الخادم</label><input type="file" id="r-photo" aria-label="صورة الخادم" accept="image/*" class="filehide"><button class="btn small ghost" type="button" id="r-photo-del">شيل الصورة</button></div></div>' +
'<div class="muted" id="r-photo-note" style="margin:6px 0 10px">اختياري — لو مفيش صورة هيظهر أول حرف من اسمك.</div>' +
'<button class="btn primary" type="submit" style="width:100%">سجّل وخد الكود</button>' +
'</form>' +
'</div>' +
'<div class="card">' +
'<h2>عندك كود؟</h2>' +
'<p class="lead">لو سجلت قبل كده، ادخل بكودك.</p>' +
'<form id="f-login" novalidate>' +
'<div class="field" id="f-code"><label for="l-code">كود الدخول</label><input id="l-code" maxlength="6" dir="ltr" placeholder="ABC123" style="text-align:center;letter-spacing:5px;font-weight:800;font-size:20px"><div class="errmsg">الكود غلط</div></div>' +
'<button class="btn" type="submit" style="width:100%">دخول</button>' +
'</form>' +
'<div class="muted" style="margin-top:10px">ضاع الكود؟ كلم أمين الخدمة أو الأدمن — كودك بيبان في صفحة الأدمن، ويقدر يبعتهولك على واتساب.</div>' +
'</div>' +
'</div>' +
(gateOn() ? '' : ('<h2 class="sec">الموقع فيه إيه؟</h2>' +
'<div class="grid g3">' +
'<div class="tip"><div class="n">☎</div><b>افتقاد ومتابعة</b><div class="muted">ملاحظات أسبوعية لكل مخدوم.</div></div>' +
'<div class="tip"><div class="n">★</div><b>لوحة شرف</b><div class="muted">ترتيب بالنقاط ونسب القداس وتونية / إيشارب.</div></div>' +
'<div class="tip"><div class="n">⇅</div><b>استيراد من إكسل</b><div class="muted">ترفع شيت الأسماء مرة واحدة.</div></div>' +
'</div>'));
var regPhoto = '';
(function(){
var sel = $('#r-class'), cw = $('#f-cpass');
function syncCpass(){
  if(!sel || !cw) return;
  var on = !!sel.value;
  cw.style.display = on ? '' : 'none';
  if(!on){ var i0 = $('#r-cpass'); if(i0) i0.value = ''; cw.classList.remove('err'); }
}
syncCpass();
if(sel) sel.onchange = syncCpass;
})();
(function(){
var inp = $('#r-photo'); if(!inp) return;
function paint(){ var a=$('#r-ava'); if(a) a.innerHTML = regPhoto ? '<img loading="lazy" decoding="async" src="'+esc(regPhoto)+'" alt="">' : '؟'; var d=$('#r-photo-del'); if(d) d.style.display = regPhoto ? '' : 'none'; var n=$('#r-photo-note'); if(n) n.textContent = regPhoto ? 'الصورة جاهزة وهتتحفظ مع حسابك.' : 'اختياري — لو مفيش صورة هيظهر أول حرف من اسمك.'; }
paint();
inp.onchange = function(e){ var f=e.target.files && e.target.files[0]; if(!f) return; var n=$('#r-photo-note'); if(n) n.textContent='بيصغّر الصورة…'; shrinkImage(f, function(d){ if(d==='big'){ inp.value=''; toast('الصورة كبيرة أوي — اختار صورة أقل من 8 ميجا'); paint(); return; } if(d==='type'){ inp.value=''; toast('الملف ده مش صورة — اختار صورة'); paint(); return; } if(!d){ toast('الصورة مش مقروة — جرّب صورة تانية'); return; } regPhoto=d; paint(); }); };
var del = $('#r-photo-del'); if(del) del.onclick = function(){ regPhoto=''; inp.value=''; paint(); };
})();
var _rnEl = $('#r-name'), _rcEl = $('#r-name-count');
if(_rnEl && _rcEl){ var _rnUpd = function(){ _rcEl.textContent = String(_rnEl.value.length) + ' / 60'; }; _rnEl.addEventListener('input', _rnUpd); _rnUpd(); }
$('#f-reg').onsubmit = function(e){
e.preventDefault();
var name = $('#r-name').value.trim(), phone = normPhone($('#r-phone').value), cls = $('#r-class').value;
var cpass = (($('#r-cpass') || {}).value || '').trim();
if(!/^01[0-9]{9}$/.test(phone)){ $('#f-phone').classList.add('err'); toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
var bad = false;
if(name.length < 3){ $('#f-name').classList.add('err'); bad = true; } else $('#f-name').classList.remove('err');
$('#f-phone').classList.remove('err');
if(!cls){ $('#f-class').classList.add('err'); bad = true; } else $('#f-class').classList.remove('err');
if(cls && !cpass){ $('#f-cpass').classList.add('err'); bad = true; } else $('#f-cpass').classList.remove('err');
if(bad) return;
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيتم التسجيل…';
var regArgs = { p_name:name, p_phone:phone, p_class:cls, p_photo:regPhoto };
regArgs[REG_CPASS_FIELD] = cpass;
function doReg(force){
if(force) regArgs.p_force = true;
btn.disabled = true; btn.textContent = 'بيتم التسجيل…';
rpc('servant_register', regArgs).then(function(res){
btn.disabled = false; btn.textContent = 'سجّل وخد الكود';
if(!res || !res.ok){
if(res && res.exists){
modal('<h2>الرقم ده متسجل قبل كده</h2><p class="lead">لو الرقم ده بتاعك، ادخل بكودك.</p>' +
'<div id="ex-a"><button class="btn primary" id="ex-old" style="width:100%">ده أنا — ادخل بكودي</button>' +
'<button class="btn" id="ex-new" style="width:100%;margin-top:8px">لا، هعمل حساب جديد</button></div>' +
'<div id="ex-b" style="display:none"><div class="field"><label>كودك (6 حروف وأرقام)</label><input id="ex-code" maxlength="6" dir="ltr" style="text-transform:uppercase" autocomplete="off"></div>' +
'<button class="btn primary" id="ex-go" style="width:100%">دخول</button>' +
'<div class="muted" style="margin-top:8px">ضاع الكود؟ كلم أمين الخدمة أو الأدمن — كودك بيبان في صفحة الأدمن، ويقدر يبعتهولك على واتساب.</div></div>' +
'<div id="ex-c" style="display:none"><p class="lead">هيتعمل حساب تاني جديد بنفس الرقم، والحساب القديم يفضل زي ما هو. متأكد؟</p>' +
'<button class="btn primary" id="ex-yes" style="width:100%">أيوه، اعمل حساب جديد</button>' +
'<button class="btn" id="ex-back" style="width:100%;margin-top:8px">رجوع</button></div>');
$('#ex-old').onclick = function(){ $('#ex-a').style.display='none'; $('#ex-b').style.display=''; setTimeout(function(){ $('#ex-code').focus(); },50); };
$('#ex-new').onclick = function(){ $('#ex-a').style.display='none'; $('#ex-c').style.display=''; };
$('#ex-back').onclick = function(){ $('#ex-c').style.display='none'; $('#ex-a').style.display=''; };
$('#ex-yes').onclick = function(){ closeModal(); doReg(true); };
$('#ex-go').onclick = function(){
var c = $('#ex-code').value.trim().toUpperCase();
if(!c){ toast('اكتب الكود'); return; }
if(c.length !== 6){ toast('الكود لازم 6 حروف أو أرقام'); return; }
rpc('servant_login', { p_code:c }).then(function(r2){
if(!r2 || !r2.ok){ toast(r2 && r2.blocked ? 'الحساب موقوف. كلم المسؤول.' : (srvErr(r2, 'الكود غلط'))); return; }
closeModal(); setServant(r2.servant); afterLoginGo();
}).catch(function(err){ toast(errMsg(err)); });
};
return;
}
toast(srvErr(res, 'التسجيل ماحصلش — جرّب تاني'));
return;
}
modal('<h2>كودك جاهز 🎉</h2>' +
'<p class="lead">احفظ الكود ده — هو مفتاحك على الموقع من أي جهاز.</p>' +
'<div class="card" style="text-align:center;margin-bottom:10px">' +
'<div class="muted">كودك</div>' +
'<div style="font-size:34px;font-weight:800;letter-spacing:8px;direction:ltr;margin:10px 0 12px;color:#1f4f8b">' + esc(res.code) + '</div>' +
'<button class="btn small primary" id="m-copy-code">انسخ الكود</button>' +
'</div>' +
'<div class="card" style="margin-bottom:10px">' +
'<div class="muted">فصلك</div>' +
'<div style="font-weight:800;margin:6px 0 12px">' + esc(classInfo(cls).icon + ' ' + classInfo(cls).name) + '</div>' +
'<div class="muted">رابط الموقع</div>' +
'<div dir="ltr" style="margin:6px 0 10px;font-size:13px;color:#1f4f8b;overflow-wrap:anywhere">' + SITE_URL + '</div>' +
'<button class="btn small ghost" id="m-copy-link">انسخ الرابط</button>' +
'</div>' +
'<div class="muted" style="margin-bottom:12px">الكود اللي فوق بيفتح صفحتك انت بس. ومحتاج باسورد فصلك؟ كلّم أمين الخدمة أو الأدمن.</div>' +
'<button class="btn primary" id="m-go" style="width:100%">تمام، دخلني</button>');
$('#m-copy-code').onclick = function(){ copyTxt(res.code, 'اتنسخ الكود ✓'); };
$('#m-copy-link').onclick = function(){ copyTxt(SITE_URL, 'اتنسخ الرابط ✓'); };
$('#m-go').onclick = function(){
setServant({ code:res.code, name:name, phone:phone, class_code:cls });
closeModal(); afterLoginGo();
};
}).catch(function(err){ btn.disabled = false; btn.textContent = 'سجّل وخد الكود'; toast(errMsg(err)); });
}
doReg(false);
};
$('#f-login').onsubmit = function(e){
e.preventDefault();
var code = $('#l-code').value.trim().toUpperCase();
if(!code){ $('#f-code').classList.add('err'); toast('اكتب الكود'); return; }
if(code.length !== 6){ $('#f-code').classList.add('err'); toast('الكود لازم 6 حروف أو أرقام'); return; }
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيدخل…';
rpc('servant_login', { p_code:code }).then(function(res){
btn.disabled = false; btn.textContent = 'دخول';
if(!res || !res.ok){
if(res && res.blocked){ modal('<h2>حسابك موقوف</h2><p class="lead">الحساب اتحظر. كلم المسؤول.</p><button class="btn primary" onclick="closeModal()">تمام</button>'); return; }
$('#f-code').classList.add('err');
if(res && res.error){ var em = $('#f-code .errmsg'); if(em) em.textContent = res.error; }
return;
}
setServant(res.servant); afterLoginGo();
}).catch(function(err){ btn.disabled = false; btn.textContent = 'دخول'; toast(errMsg(err)); });
};
var gb = $('#gbox');
if(gb){
if(GOOGLE_ON && !window.AndroidHost){
gb.innerHTML = '<a class="btn primary" id="g-btn" style="width:100%;display:block;text-align:center;text-decoration:none" href="' + googleUrl() + '">الدخول بحساب جوجل</a>' +
'<div class="muted" style="text-align:center;margin-top:8px">أو سجّل بالاسم والرقم تحت</div>';
} else { gb.innerHTML = ''; }
}
}
/* ================= صفحة الفصل ================= */
function renderSectionPick(code, ci){
var app = $('#app');
app.innerHTML =
'<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<p class="lead">اختار القسم اللي هتشتغل فيه. المخدومين والحضور والافتقاد ولوحة الشرف بيتفصلوا حسب القسم.</p>' +
'<div class="grid g2" id="secbox"></div>' +
'<div class="muted" style="margin-top:12px">باسورد الفصل واحد للقسمين، وتقدر تبدّل القسم في أي وقت من غير باسورد.</div>';
var box = $('#secbox');
box.innerHTML = SECTIONS.map(function(x){
return '<button type="button" class="classcard" data-s="' + x.code + '">' +
'<div class="ico">' + x.icon + '</div><b>' + esc(x.name) + '</b><small>' + esc(x.hint) + '</small></button>';
}).join('');
$$('.classcard', box).forEach(function(el){
el.onclick = function(){
MEM.section = el.getAttribute('data-s'); MEM.data = null; MEM.tab = 'students';
renderClass(code);
};
});
}
function renderClass(code){
var s = servant();
var app = $('#app');
if(!s){
/* مش مسجّل دخول: نحفظ لينك الفصل ونوديه صفحة الدخول برسالة واضحة،
   وبعد ما يدخل يرجع لنفس الفصل (وباسورد الفصل هيتسأل زي كل مرة). */
afterLoginSet('#/class/' + code);
location.hash = '#/';
return;
}
var ci = classInfo(code);
var sp = (MEM.cls === code && MEM.entry) ? MEM.entry : sharePass(code);
if(sp && (MEM.cls !== code || !MEM.entry) && MEM.opening !== code){
MEM.opening = code;
app.innerHTML = '<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<div class="card empty"><div class="i">🔓</div>بيفتح الفصل…</div>';
rpc('class_open', { p_code:s.code, p_class:code, p_pass:sp }).then(function(ok){
MEM.opening = null;
if(ok === true){
classGateAdm(sp, code);
MEM.cls = code; MEM.entry = sp; MEM.edit = null; MEM.tab = wantTab(); MEM.data = null; MEM.section = null;
var u1 = editUnlockGet();
if(u1 && u1.cls === code) MEM.edit = u1.t;
renderClass(code);
} else { setSharePass(code, ''); renderClass(code); }
}).catch(function(){
/* لو الشبكة قطعت: ما نعملش إعادة محاولة تلقائية — كل فشل كان بيرجّع يعيد النداء
   على طول ويفضل يلف. بنوقف وندّي زرار «جرّب تاني». */
MEM.opening = null;
app.innerHTML = '<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<div class="card empty"><div class="i">⚠️</div><div style="margin-top:8px">مش قادر أفتح الفصل دلوقتي — اتأكد من النت وجرّب تاني.</div>' +
'<button class="btn primary" id="cl-try" style="margin-top:12px">جرّب تاني</button></div>';
var tb = $('#cl-try');
if(tb) tb.onclick = function(){ tb.disabled = true; tb.textContent = 'بيحاول…'; renderClass(code); };
});
return;
}
if(MEM.cls !== code || !MEM.entry){
app.innerHTML =
'<h1>' + ci.icon + ' ' + esc(ci.name) + '</h1>' +
'<p class="lead">اكتب باسورد الفصل عشان تفتحه.</p>' +
'<div class="card" style="max-width:420px">' +
'<form id="f-cls" novalidate>' +
'<div class="field" id="f-pass"><label for="c-pass">باسورد الفصل</label><input id="c-pass" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" type="submit" style="width:100%">افتح الفصل</button>' +
'</form>' +
'<div class="muted" style="margin-top:10px">مش عارف الباسورد؟ كلم أمين الفصل أو الأدمن.</div>' +
'</div>';
$('#f-cls').onsubmit = function(e){
e.preventDefault();
var p = ($('#c-pass').value || '').trim();   /* المسافة الزايدة من كيبورد الموبايل كانت بتخلي الباسورد الصح يترفض */
var em = $('#f-pass').querySelector('.errmsg');
if(!p){ if(em) em.textContent = 'اكتب الباسورد'; $('#f-pass').classList.add('err'); return; }
if(em) em.textContent = 'الباسورد غلط';
$('#f-pass').classList.remove('err');
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيفتح… استنى شوية';
/* لو السيرفر اتأخر: بعد ١٠ ثواني نقول للخدام إننا بنحاول تاني — من غير أي تغيير في منطق المحاولات */
var slowT = setTimeout(function(){ try{ if(btn && btn.disabled) btn.textContent = 'السيرفر بطيء، بنحاول تاني…'; }catch(e){} }, 10000);
rpc('class_open', { p_code:s.code, p_class:code, p_pass:p }).then(function(ok){
clearTimeout(slowT);
btn.disabled = false; btn.textContent = 'افتح الفصل';
if(ok !== true){ pwFail('باسورد الفصل', code, (servant() || {}).name, p); $('#f-pass').classList.add('err'); return; }
pwFailClear('باسورد الفصل', code);
classGateAdm(p, code);
MEM.cls = code; MEM.entry = p; MEM.edit = null; MEM.tab = wantTab(); MEM.data = null; MEM.section = null;
try{ setSharePass(code, p); }catch(e){}
var u0 = editUnlockGet();
if(u0 && u0.cls === code) MEM.edit = u0.t;
renderClass(code);
if(u0 && u0.cls === code){
rpc('edit_session', { p_token:u0.t, p_code:s.code, p_class:code, p_device:devId() }).then(function(r){
if(!(r && r.ok === true)) editUnlockClear(true);
}).catch(function(){
/* النت قطع وقت التحقق: بنسيب وضع التعديل مفتوح، بس بنقول للخادم */
try{ toast('مش متأكد من جلسة التعديل — لو رفض يحفظ، اقفل الصفحة وافتحها واكتب باسورد التعديل'); }catch(e){}
});
}
}).catch(function(err){ clearTimeout(slowT); btn.disabled = false; btn.textContent = 'افتح الفصل'; toast(errMsg(err)); });
};
return;
}
if(ci.split && !MEM.section){ renderSectionPick(code, ci); return; }
app.innerHTML =
'<div class="row between" style="margin-top:14px">' +
'<div><h1 style="margin:0">' + ci.icon + ' ' + esc(ci.name) +
(ci.split ? ' <span class="chip green">' + esc(secInfo(MEM.section).icon + ' ' + secInfo(MEM.section).name) + '</span>' : '') +
'</h1>' +
'<div class="chips" id="cls-sub">بيحمّل…</div>' +
'<div class="chips" id="edit-state"></div></div>' +
'<div class="row">' +
(ci.split ? '<button class="btn small ghost" id="btn-sec">تغيير القسم</button>' : '') +
'<button class="btn small ghost" id="btn-lock" style="display:none">🔒 اقفل الإضافة</button>' +
'<button class="btn small ghost" id="btn-add">+ ضيف مخدوم</button>' +
'</div>' +
'</div>' +
'<div class="tabs" id="tabs">' +
'<button data-t="students"><span class="ti">👥</span> المخدومين</button>' +
'<button data-t="follow"><span class="ti">☎️</span> الافتقاد</button>' +
'<button data-t="weekly"><span class="ti">📅</span> المتابعة الأسبوعية</button>' +
'<button data-t="honor"><span class="ti">🏆</span> لوحة الشرف</button>' +
'<button data-t="io"><span class="ti">⇅</span> استيراد وتصدير</button>' +
'</div>' +
'<div class="muted" id="cls-hint" style="margin:-6px 0 10px;display:none">لو الجدول أعرض من الشاشة، اسحبه جانبيًا عشان تشوف باقي الأعمدة.</div>' +
'<div id="pane"></div>';
$('#btn-add').onclick = function(){ withEdit(function(){ studentForm(null); }); };
var lbtn = $('#btn-lock');
if(lbtn) lbtn.onclick = function(){
askConfirm('قفل الإضافة', 'هيتطلب باسورد الإضافة تاني على الجهاز ده لما تحب تضيف أو تعدّل مخدوم.', 'اقفل', function(){
editUnlockClear(); toast('اتقفل — هيتطلب الباسورد تاني');
});
};
paintEditState();
var bsec = $('#btn-sec');
if(bsec) bsec.onclick = function(){ MEM.section = null; MEM.data = null; MEM.tab = 'students'; renderClass(code); };
$$('#tabs button').forEach(function(b){
b.onclick = function(){ MEM.tab = b.getAttribute('data-t'); paintTab(); };
});
if(!MEM.data) loadClass(); else paintTab();
}
function renderClassSub(){
var sub = $('#cls-sub');
if(!sub || !MEM.data) return;
var ym = MEM.weekMonth || todayISO().slice(0,7);
var days = {};
(MEM.data.weekly||[]).forEach(function(w){ if(w && (w.m || w.t || w.s)) days[String(w.day).slice(0,10)] = 1; });
var dl = Object.keys(days).filter(function(x){ return new Date(x + 'T12:00:00').getDay() === 5 && !isSkippedDay(x); }).sort();
var lastD = dl.length ? arDate(dl[dl.length-1]) : '—';
var fr = monthFridays(ym);
var __cst = classStart(MEM.cls);
if(__cst) fr = fr.filter(function(x){ return x >= __cst; });
var done = dl.filter(function(x){ return x.slice(0,7) === ym && fr.indexOf(x) >= 0; }).length;
sub.innerHTML =
'<span class="chip green">المخدومين: ' + ar((MEM.data.students||[]).length) + '</span>' +
'<span class="chip blue">جمعات ' + (MONTH_AR[+ym.slice(5,7) - 1] || '') + ' المسجّلة (متابعة): ' + ar(done) + ' من ' + ar(fr.length) + '</span>' +
'<span class="chip gold">آخر جمعة: ' + esc(lastD) + '</span>';
}
/* تمييز «رد فيه بيانات فصل» من «رد خطأ» — من غير ما نعتمد على شكل واحد بالظبط.
   الفصل الفاضي ممكن ييجي students: [] أو students: null، والاتنين لازم يفتحوا. */
function classPayloadOk(d){
if(!d || typeof d !== 'object' || Object.prototype.toString.call(d) === '[object Array]') return false;
if(d.ok === false) return false;
var keys = ['students','weekly','followups','attendance'], has = false;
for(var i = 0; i < keys.length; i++){ if(Object.prototype.hasOwnProperty.call(d, keys[i])) has = true; }
if(has) return true;
if(d.error || d.message) return false;
return false;
}
function classPayloadNorm(d){
['students','weekly','followups','attendance'].forEach(function(k){
d[k] = (Object.prototype.toString.call(d[k]) === '[object Array]') ? d[k] : [];
});
return d;
}
function loadClass(){
var s = servant();
$('#pane').innerHTML = '<div class="card empty"><div class="i">⏳</div>بيحمّل بيانات الفصل…' +
'<div class="skl" aria-hidden="true"><i></i><i></i><i></i></div></div>';
cvClass(secArg({ p_code:s.code, p_class:MEM.cls, p_pass:MEM.entry, p_section:MEM.section })).then(function(d){
/* رد الخطأ مايتعرضش كإنه فصل فاضي — لكن الفصل الفاضي الحقيقي (students: null أو []) لازم يفتح */
if(!classPayloadOk(d)){ toast('مش قادر أفتح الفصل — جرّب تدخل تاني'); MEM.entry = null; renderClass(MEM.cls); return; }
classPayloadNorm(d);
MEM.data = d;
MEM.wkQ = ''; MEM.folQ = '';   /* بحث الفصل القديم مايتسرّبش على فصل/قسم تاني */
revSyncClass(d);
if(s && s.code && !s.class_code){
/* الباسورد اللي الخادم كتبه أصلاً لفتح الفصل هو نفسه اللي بيتبعت هنا */
rpc('servant_set_class', { p_code:s.code, p_class:MEM.cls, p_class_pass:MEM.entry }).then(function(r){
if(r && r.ok){ s.class_code = MEM.cls; setServant(s); }
else toast('اتفتح الفصل بس فصلك ماتسجّلش على السيرفر — جرّب تقفل الصفحة وتفتحها');
}).catch(function(){ toast('اتفتح الفصل بس فصلك ماتسجّلش على السيرفر — جرّب تقفل الصفحة وتفتحها'); });
}
renderClassSub();
paintTab();
try{ if(window.ssIntegrityBanner) ssIntegrityBanner(); }catch(e){}
}).catch(function(err){
$('#pane').innerHTML = '<div class="card empty"><div class="i">⚠️</div><div style="margin-top:8px">' + esc(errMsg(err)) + '</div>' +
'<div class="row" style="margin-top:12px"><button class="btn primary" id="cl-retry">جرّب تاني</button><button class="btn ghost" id="cl-back">رجوع</button></div></div>';
var rb = $('#cl-retry'); if(rb) rb.onclick = function(){ loadClass(); };
var bb = $('#cl-back'); if(bb) bb.onclick = function(){ MEM.entry = null; renderClass(MEM.cls); };
});
}
function hintSync(){
var h = document.querySelector('#cls-hint'); if(!h) return;
var pane = document.querySelector('#pane'); if(!pane) return;
var wide = false;
var els = pane.querySelectorAll('div, table');
for(var i = 0; i < els.length; i++){
var e = els[i];
if(getComputedStyle(e).overflowX !== 'auto') continue;
if(e.scrollWidth > e.clientWidth + 4){ wide = true; break; }
}
h.style.display = wide ? '' : 'none';
}
function paintTab(){
$$('#tabs button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-t') === MEM.tab); });
var p = $('#pane');
if(!MEM.data){ loadClass(); return; }
if(MEM.tab === 'students') paintStudents(p);
else if(MEM.tab === 'follow') paintFollow(p);
else if(MEM.tab === 'weekly') paintWeekly(p);
else if(MEM.tab === 'honor') paintHonor(p);
else if(MEM.tab === 'me') paintMe(p);
else paintIO(p);
/* البانر في كل التابات: أي حاجة لسه في الطابور لازم تبان في الشاشة اللي اتعملت منها */
try{
if(MEM.tab !== 'me' && MEM.tab !== 'io' && p && !p.querySelector('.qpending')){
var qh = qPendingHtml();
if(qh) p.insertAdjacentHTML('afterbegin', qh.replace('class="banner blue"', 'class="banner blue qpending"'));
}
}catch(e){}
hintSync(); setTimeout(hintSync, 150); setTimeout(hintSync, 700);
}
/* ---------- صفحتي ---------- */
var ME = {};
function renderMePage(){
var app = $('#app');
if(!servant()){ app.innerHTML = '<div class="card empty">سجّل دخول الأول.</div>'; return; }
ME.prof = null;
app.innerHTML = '<h1>صفحتي</h1><div id="pane" style="margin-top:12px"></div>';
paintMe(document.querySelector('#pane'));
}
function profilePayloadOk(d){
if(!d || typeof d !== 'object' || Object.prototype.toString.call(d) === '[object Array]') return false;
if(d.ok === false) return false;
var keys = ['code','name','email','phone','class_code','id','photo'], has = false;
for(var i = 0; i < keys.length; i++){ if(Object.prototype.hasOwnProperty.call(d, keys[i])) has = true; }
return has;
}
function paintMe(p){
var s = servant();
if(!s){ p.innerHTML = '<div class="card empty">سجّل دخول الأول.</div>'; return; }
if(ME.prof && ME.prof.id){ meCard(p); return; }
p.innerHTML = '<div class="card empty"><div class="i">⏳</div>بيحمّل صفحتك…</div>';
rpc('servant_profile', { p_code:s.code }).then(function(d){
/* أي كائن بيرجع (حتى كائن خطأ) كان بيتعرض كإنه بيانات — والفورم بيطلع فاضي،
   ولو المستخدم حفظ بعدها كان الإيميل بيتمسح. بنرفض رد الخطأ بس، والبروفايل اللي
   فيه حقول (حتى لو فاضية) بيفتح عادي. */
if(!profilePayloadOk(d)){ p.innerHTML = '<div class="card empty">مش قادر أحمّل بياناتك — جرّب تحديث الصفحة.</div>'; return; }
ME.prof = d; birthEnsure(function(){ if(document.querySelector('#pane') === p) meCard(p); });
}).catch(function(err){ p.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>'; });
}
function meCard(p){
var d = ME.prof || {}, s = servant() || {};
var nm = d.name || s.name || '';
var ph = d.photo || '';
var kv = 'width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff';
var ro = kv + ';background:#f6f3ea;color:#6b7684';
p.innerHTML =
'<div class="card">' +
'<div style="display:flex;align-items:center;gap:14px">' +
'<span class="ava lg" id="me-ava">' + (ph ? avaImg(ph, String(nm).trim().charAt(0)) : esc(String(nm).trim().charAt(0) || '؟')) + '</span>' +
'<div class="ph-b">' +
'<label class="btn small ghost" for="me-photo">📷 غيّر الصورة</label>' +
'<input type="file" id="me-photo" aria-label="صورتي" accept="image/*" class="filehide">' +
(ph ? '<button class="btn small ghost" type="button" id="me-photo-del">شيل الصورة</button>' : '') +
'</div>' +
'</div>' +
'<div class="muted" id="me-note" style="margin:8px 0 14px">' + (ph ? 'صورتك محفوظة.' : 'الصورة اختيارية — لو مفيش صورة بيظهر أول حرف من اسمك.') + '</div>' +
'<div class="card" style="margin-bottom:12px;padding:14px">' +
'<div class="row between" style="align-items:center;gap:10px">' +
'<div><div class="muted">كودك</div>' +
'<div dir="ltr" style="font-size:24px;font-weight:800;letter-spacing:5px;color:#1f4f8b;margin-top:2px">' + esc(d.code || s.code || '') + '</div></div>' +
'<button class="btn small primary" id="me-copy-code">انسخ الكود</button>' +
'</div>' +
'<div class="muted" style="margin-top:12px">رابط الموقع</div>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap;margin-top:6px">' +
'<input dir="ltr" readonly value="' + SITE_URL + '" style="' + ro + ';flex:1;min-width:0">' +
'<button class="btn small ghost" id="me-copy-link">انسخ</button>' +
'</div>' +
'<div class="muted" style="margin-top:10px">محتاج باسورد فصلك (' + esc(classInfo(d.class_code || s.class_code).name) + ')؟ كلّم أمين الخدمة أو الأدمن.</div>' +
'</div>' +
'<div class="kv">' +
'<div><span>الاسم</span><input id="me-name" style="' + kv + '" value="' + esc(nm) + '"></div>' +
'<div><span>الإيميل</span><input id="me-email" dir="ltr" style="' + kv + '" value="' + esc(d.email || '') + '"></div>' +
'<div><span>تاريخ الميلاد</span><input id="me-birth" type="date" dir="ltr" style="' + kv + '" value="' + esc(birthISO()) + '"></div>' +
'<div><span>رقم الموبايل</span><input dir="ltr" style="' + ro + '" value="' + esc(d.phone || '—') + '" disabled></div>' +
'<div><span>الفصل</span><input style="' + ro + '" value="' + esc(classInfo(d.class_code).name) + '" disabled></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">الرقم والكود للعرض بس. لو محتاج تغيير رقمك كلّم الأدمن، والكود نفسه ثابت — لو ضاع، الأدمن يبعتك هو من صفحة الخدام.</div>' +
'<div class="muted" style="margin-top:6px">تاريخ الميلاد اختياري، وبيظهر في قايمة «أعياد ميلاد الخدام بالشهور» في صفحة أمناء الخدمة.</div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="me-save">حفظ البيانات</button><button class="btn ghost" id="me-out">تسجيل خروج</button></div>' +
'</div>';
var inp = document.querySelector('#me-photo');
if(inp) inp.onchange = function(e){
var f = e.target.files && e.target.files[0]; if(!f) return;
var note = document.querySelector('#me-note'); if(note) note.textContent = 'بيصغّر الصورة…';
shrinkImage(f, function(data){ if(data==='big'){ toast('الصورة كبيرة أوي — اختار صورة أقل من 8 ميجا'); return; } if(data==='type'){ toast('الملف ده مش صورة — اختار صورة'); return; }
if(!data){ if(note) note.textContent = 'الصورة مش مقروة — جرّب صورة تانية'; return; }
rpc('servant_set_photo', { p_code:s.code, p_photo:data }).then(function(r){
if(r && r.ok){ ME.prof.photo = data; toast('اتحفظت الصورة'); paintMe(document.querySelector('#pane')); }
else if(note) note.textContent = (r && r.error) ? r.error : 'ماحصلش الحفظ';
}).catch(function(){ if(note) note.textContent = 'مش قادر أوصل للسيرفر'; });
});
};
var del = document.querySelector('#me-photo-del');
if(del) del.onclick = function(){
askConfirm('مسح الصورة', 'هتمسح صورتك وبيظهر أول حرف من اسمك.', 'امسح الصورة', function(){
rpc('servant_set_photo', { p_code:s.code, p_photo:'' }).then(function(r){
if(r && r.ok){ ME.prof.photo = ''; toast('اتمسحت'); paintMe(document.querySelector('#pane')); } else toast(srvErr(r, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
var mout = document.querySelector('#me-out');
if(mout) mout.onclick = function(){ askLogout(function(){ localStorage.removeItem(K_SERVANT); setAuthTok(null); MEM.cls=null; afterLoginSet(''); location.hash='#/'; render(); }); };
var cc = document.querySelector('#me-copy-code');
if(cc) cc.onclick = function(){ copyTxt(d.code || s.code || '', 'اتنسخ الكود ✓'); };
var clk = document.querySelector('#me-copy-link');
if(clk) clk.onclick = function(){ copyTxt(SITE_URL, 'اتنسخ الرابط ✓'); };
var sv = document.querySelector('#me-save');
if(sv) sv.onclick = function(){
var n2 = ((document.querySelector('#me-name') || {}).value || '').trim();
var e2 = ((document.querySelector('#me-email') || {}).value || '').trim();
var b2 = ((document.querySelector('#me-birth') || {}).value || '').trim();
if(n2.length < 3){ toast('اكتب اسمك (3 حروف على الأقل)'); return; }
if(b2 && !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(b2)){ toast('تاريخ الميلاد مش صح'); return; }
if(b2 && b2 > todayISO()){ toast('تاريخ الميلاد مش صح'); return; }
function done(txt){ sv.disabled = false; sv.textContent = 'حفظ البيانات'; toast(txt); }
sv.disabled = true; sv.textContent = 'بيحفظ…';
rpc('servant_update', { p_code:s.code, p_name:n2, p_email:e2 }).then(function(r){
if(!(r && r.ok)){ done((r && r.error) ? r.error : 'ماحصلش'); return; }
ME.prof.name = n2; ME.prof.email = e2;
var cur = servant() || {}; cur.name = n2; setServant(cur);
if(b2 === birthISO()){ done('اتحفظت بياناتك'); hdr(); birthNudge(); return; }
rpc('servant_set_birth', { p_code:s.code, p_birth:b2 }).then(function(r2){
if(r2 && r2.ok){ birthSet(r2.birth); SVBD_CACHE = null; done('اتحفظت بياناتك'); hdr(); birthNudge(); }
else done((r2 && r2.error) ? r2.error : 'تاريخ الميلاد ما اتحفظش');
}).catch(function(err){ done(errMsg(err)); });
}).catch(function(err){ done(errMsg(err)); });
};
}
/* ---------- باسورد التعديل ---------- */
function withEdit(fn){
if(MEM.edit){
var uu = editUnlockGet();
if(uu && uu.t === MEM.edit) return fn();
MEM.edit = null; paintEditState();
}
var u = editUnlockGet();
if(u && u.cls === MEM.cls){ MEM.edit = u.t; paintEditState(); return fn(); }
modal('<h2>باسورد التعديل</h2><p class="lead">باسورد التعديل بتاع الفصل. هيتكتب مرة واحدة على الجهاز ده، وبعد كده مش هيسألك تاني لمدة ' + ar(EDIT_HOURS) + ' ساعات — ولو الجهاز مش بتاعك اقفليه من زرار «اقفل الإضافة». الباسورد نفسه مش بيتحفظ على الموبايل.</p>' +
'<div class="field" id="m-f"><label for="m-p">الباسورد</label><input id="m-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="m-ok" style="width:100%">تمام</button>');
setTimeout(function(){ var el=$('#m-p'); if(el) el.focus(); }, 60);
$('#m-ok').onclick = function(){
var v = ($('#m-p').value || '').trim();
var em1 = $('#m-f').querySelector('.errmsg');
if(!v){ if(em1) em1.textContent = 'اكتب الباسورد'; $('#m-f').classList.add('err'); return; }
if(em1) em1.textContent = 'الباسورد غلط';
var btn = $('#m-ok'); btn.disabled = true; btn.textContent = 'بيتأكد…';
rpc('edit_unlock', { p_code:servant().code, p_class:MEM.cls, p_pass:v, p_device:devId() }).then(function(res){
btn.disabled = false; btn.textContent = 'تمام';
if(!res || res.ok !== true){ $('#m-f').classList.add('err'); return; }
admProbe(v);
MEM.edit = res.token;
editUnlockSet(res.token, res.expires_at ? new Date(res.expires_at).getTime() : 0);
paintEditState(); closeModal(); fn();
}).catch(function(err){ btn.disabled = false; btn.textContent = 'تمام'; toast(errMsg(err)); });
};
}
/* ---------- باسورد الإضافة والتعديل: كل مرة (للحذف) ----------
الحذف مش بيعتمد على التصريح المحفوظ على الجهاز. بيسأل كل مرة،
والسيرفر هو اللي بيتحقق من الباسورد ويرجّع تصريح للحذف ده بس. */
function withEditFresh(fn){
modal('<h2>باسورد الإضافة والتعديل</h2><p class="lead">الحذف بيطلب باسورد الإضافة والتعديل بتاع الفصل ده كل مرة — الباسورد بيتحقق منه على السيرفر ومش بيتحفظ على الجهاز.</p>' +
'<div class="field" id="mf-f"><label for="mf-p">الباسورد</label><input id="mf-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="mf-ok" style="width:100%">تمام</button>');
setTimeout(function(){ var el=$('#mf-p'); if(el) el.focus(); }, 60);
$('#mf-ok').onclick = function(){
var v = ($('#mf-p').value || '').trim();
var em1 = $('#mf-f').querySelector('.errmsg');
if(!v){ if(em1) em1.textContent = 'اكتب الباسورد'; $('#mf-f').classList.add('err'); return; }
var btn = $('#mf-ok'); btn.disabled = true; btn.textContent = 'بيتأكد…';
rpc('edit_unlock', { p_code:servant().code, p_class:MEM.cls, p_pass:v, p_device:devId() }).then(function(res){
btn.disabled = false; btn.textContent = 'تمام';
if(!res || res.ok !== true){ $('#mf-f').classList.add('err'); return; }
admProbe(v);
MEM.edit = res.token;
editUnlockSet(res.token, res.expires_at ? new Date(res.expires_at).getTime() : 0);
paintEditState(); closeModal(); fn(res.token);
}).catch(function(err){ btn.disabled = false; btn.textContent = 'تمام'; toast(errMsg(err)); });
};
}
/* ---------- المخدومين ---------- */
/* حاجات لسه ما اترفعتش (النت كان مقطوع): لازم تبان، وإلا الخادم يفتكرها ما اتحفظتش
   ويعيدها — وساعتها ممكن يتعمل مخدومين بنفس الاسم، أو تتحسب علامات مرتين. */
function qPendingForClass(){
var out = { students:[], marks:0, follows:0 };
try{
qRead().forEach(function(e){
if(!e || !e.fn) return;
var a = e.args || {};
if(String(a.p_class || '') !== String(MEM.cls || '')) return;
var sec = String(a.p_section || '');
if(sec && sec !== 'all' && MEM.section && sec !== String(MEM.section)) return;
if(e.fn === 'student_save'){
var st = a.p_student;
if(st && !st.id) out.students.push(st);
} else if(e.fn === 'weekly_set' || e.fn === 'weekly_set_safe'){
out.marks++;
} else if(e.fn === 'followup_set'){
out.follows++;
}
});
}catch(err){}
return out;
}
function qPendingHtml(){
var p = qPendingForClass();
var bits = [];
if(p.students.length) bits.push(ar(p.students.length) + (p.students.length === 1 ? ' مخدوم جديد' : ' مخدومين جداد') + ' (' + p.students.map(function(x){ return x.name || 'بدون اسم'; }).join('، ') + ')');
if(p.marks) bits.push(ar(p.marks) + (p.marks === 1 ? ' علامة حضور' : ' علامات حضور'));
if(p.follows) bits.push(ar(p.follows) + (p.follows === 1 ? ' افتقاد' : ' افتقاد'));
if(!bits.length) return '';
return '<div class="banner blue qpending" style="margin-bottom:10px"><span>⏳</span><div><b>لسه ما اترفعش للسيرفر</b> (النت كان مقطوع): ' +
esc(bits.join(' · ')) +
'<div class="muted" style="margin-top:6px">متكررهاش — هتتحفظ لوحدها أول ما النت يرجع، والشاشة هتتحدّث بعدها.</div></div></div>';
}
function paintStudents(p){
var list = MEM.data.students || [];
var ciP = classInfo(MEM.cls) || {};
if(!ciP.split){ var gord = { boys:0, girls:1 }; list = list.slice().sort(function(a, b){ var x = gord[a.section] == null ? 2 : gord[a.section], y = gord[b.section] == null ? 2 : gord[b.section]; return x - y; }); }
if(!list.length){
p.innerHTML = '<div class="card empty"><div class="i">🧒</div><b>لسه مفيش مخدومين</b><div>ضيف أول مخدوم من زرار «+ ضيف مخدوم».</div></div>';
return;
}
p.innerHTML = '<div class="field" style="margin-bottom:8px"><input id="q" maxlength="40" placeholder="دوّر بالاسم أو الموبايل…"></div>' +
'<div class="tw sw"><table class="t stu"><thead><tr><th scope="col">الاسم</th><th scope="col">السنة</th><th scope="col">الميلاد</th><th scope="col">موبايل</th><th scope="col"></th></tr></thead><tbody id="tb"></tbody></table></div>';
function paint(q){
q = (q||'').trim();
var rows = (window.stFilter ? stFilter(list, q) : list.filter(function(st){
if(!q) return true;
var hay = nrm((st.name||'')+' '+(st.phone||'')+' '+(st.phone_father||'')+' '+(st.phone_mother||''));
return hay.indexOf(nrm(q)) !== -1;
}));
$('#tb').innerHTML = rows.map(function(st){
return '<tr data-id="' + st.id + '"><td><div class="nmrow">' + avaHTML(st) + '<div class="nmtx"><b>' + esc(st.name) + '</b>' +
(st.notes ? '<div class="muted">' + esc(String(st.notes).slice(0,40)) + '</div>' : '') + '</div></div></td>' +
'<td>' + esc(st.school_year||'—') + '</td>' +
'<td style="text-align:right">' + esc(arDate(st.birth)||'—') + '</td>' +
'<td dir="ltr" style="text-align:right">' + esc(st.phone || st.phone_father || st.phone_mother || '—') + '</td>' +
'<td><button class="btn small ghost" data-open="' + st.id + '">البطاقة</button></td></tr>';
}).join('') || '<tr><td colspan="5" class="muted">مفيش نتايج</td></tr>';
$$('#tb tr[data-id]').forEach(function(tr){
tr.onclick = function(){ studentCard(tr.getAttribute('data-id')); };
});
}
paint('');
$('#q').oninput = function(e){ paint(e.target.value); };
/* «افتح» من البحث الشامل: الفصل بيتفتح وبحث القايمة بيتحط فيه اسم المخدوم على طول */
try{
  var _focusN = sessionStorage.getItem('ss.focusName');
  if(_focusN){
    sessionStorage.removeItem('ss.focusName');
    var _qi = document.querySelector('#q');
    if(_qi){ _qi.value = _focusN; paint(_focusN); }
  }
}catch(e){}
}
function studentCard(id){
var st = (MEM.data.students||[]).filter(function(x){ return x.id===id; })[0];
if(!st) return;
var f = [
['تاريخ الميلاد', fmtDate(st.birth)],
['السنة الدراسية', st.school_year],
['العنوان', st.address],
['موبايل الولد', st.phone],
['موبايل الأب', st.phone_father],
['موبايل الأم', st.phone_mother],
['وظيفة الأب', st.job_father],
['وظيفة الأم', st.job_mother],
['الأخوات', st.siblings],
['تواريخ ميلاد الأخوات', st.siblings_births],
['أب اعتراف الولد', st.confessor],
['أب اعتراف الأب', st.confessor_father],
['أب اعتراف الأم', st.confessor_mother],
['ملاحظات', st.notes]
];
modal('<div class="row between"><div class="row">' + avaHTML(st, 'lg') + '<h2 style="margin:0">' + esc(st.name) + '</h2></div>' +
'<button class="btn small ghost" onclick="closeModal()">قفل</button></div>' +
'<div class="kv" style="margin-top:12px">' + f.map(function(x){
return '<div><span>' + x[0] + '</span>' + (x[1] ? esc(x[1]) : '<span class="muted">—</span>') + '</div>';
}).join('') + '</div>' +
'<div class="row" style="margin-top:14px">' +
'<button class="btn small" id="c-edit">تعديل البيانات</button>' +
'<button class="btn small ghost" id="c-arch" style="color:#a13a3a;border-color:#f0c2c2">حذف المخدوم</button>' +
'</div>');
$('#c-edit').onclick = function(){ withEdit(function(){ studentForm(st); }); };
$('#c-arch').onclick = function(){
askConfirm('حذف مخدوم', 'هيتشال ' + st.name + ' من القايمة، ومعاه الافتقاد والمتابعة والنقاط بتاعته. هيروح الأرشيف 30 يوم، وتقدر ترجّعه من صفحة الأدمن.', 'احذف', function(){
withEdit(function(tok){
rpcWithToken('student_delete', { p_code:servant().code, p_class:MEM.cls, p_device:devId(), p_id:st.id }, tok || MEM.edit)
.then(function(ok){ if(ok===true){ cvClear(); toast('اتحذف — في الأرشيف 30 يوم'); closeModal(); MEM.data=null; loadClass(); }
else { /* السيرفر بيرجّع سبب الرفض — بنمرّره على rejText بدل رسالة «ماحصلش» العامة */
Q.rejCode = (ok && ok.code) ? String(ok.code) : '';
Q.rejMsg  = (ok && (ok.error || ok.message)) ? String(ok.error || ok.message) : '';
toast(rejText('ماحصلش الحذف — جرّب تاني')); } })
.catch(function(err){ toast(errMsg(err)); });
});
});
};
}
function studentForm(st){
st = st || {};
var fields = [
['name','الاسم', true],
['birth','تاريخ الميلاد (سنة-شهر-يوم)', false, 'date'],
['school_year','السنة الدراسية', false],
['address','العنوان', false],
['phone','موبايل الولد', false, 'tel'],
['phone_father','موبايل الأب', false, 'tel'],
['phone_mother','موبايل الأم', false, 'tel'],
['job_father','وظيفة الأب', false],
['job_mother','وظيفة الأم', false],
['siblings','الأخوات', false],
['siblings_births','تواريخ ميلاد الأخوات', false],
['confessor','أب اعتراف الولد', false],
['confessor_father','أب اعتراف الأب', false],
['confessor_mother','أب اعتراف الأم', false],
['notes','ملاحظات', false]
];
var photoVal = st.photo || '';
var photoLoaded = !!photoVal, photoRemoved = false;
var dupOK = false;   /* المستخدم شاف تنبيه الاسم المتكرر وقال «كمّل» */
function photoGet(cb){
if(photoVal){ cb(); return; }
var a = phArgs(st.id, st.section || '');
if(!a){ cb(); return; }
rpc('photo_get', a).then(function(d){
var src = (typeof d === 'string') ? d : ((d && (d.photo || d.p)) || '');
if(src){ photoVal = src; photoLoaded = true; paintAva(); }
cb();
}).catch(function(){ cb(); });
}
modal('<h2>' + (st.id ? 'تعديل بيانات' : 'مخدوم جديد') + '</h2>' +
'<div class="ph">' +
'<span class="ava lg" id="s-ava"></span>' +
'<div class="ph-b">' +
'<label class="btn small ghost" for="s-photo">📷 صورة المخدوم</label>' +
'<input type="file" id="s-photo" aria-label="صورة المخدوم" accept="image/*" class="filehide">' +
'<button class="btn small ghost" type="button" id="s-photo-del">شيل الصورة</button>' +
'</div>' +
'</div>' +
'<div class="muted" id="s-photo-note" style="margin:8px 0 0"></div>' +
'<div class="kv" style="margin-top:10px">' + '' + fields.map(function(f){
var v = f[0]==='birth' ? fmtDate(st[f[0]]) : (st[f[0]]||'');
if(f[0]==='school_year'){
var YEARS = yearOptionsFor(classStage(MEM.cls || (st && st.class_code) || 'nurs'));
var cur = String(v||'').trim();
var oo = '<option value="">—</option>' + YEARS.map(function(y){ return '<option value="' + y + '"' + (y === cur ? ' selected' : '') + '>' + y + '</option>'; }).join('');
if(cur && YEARS.indexOf(cur) < 0) oo += '<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>';
return '<div><span>' + f[1] + '</span><select data-k="school_year" style="width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff">' + oo + '</select></div>';
}
return '<div><span>' + f[1] + '</span><input data-k="' + f[0] + '" type="' + (f[3]||'text') + '" value="' + esc(v) + '"' +
/* سقف طول الاسم زي سقف الاستيراد بالظبط (60) — كان الاستيراد بيرفض الأطول
   والإضافة اليدوية بتقبل أي طول، فالأسماء الطويلة كانت بتكسر عرض الجدول والتقرير */
(f[0]==='name' ? ' maxlength="' + NAME_MAX + '"' : '') + '></div>';
}).join('') + '</div>' +
'<div class="muted" id="s-msg" style="color:#a11;margin-top:8px"></div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="s-save">حفظ</button>' +
'<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
function paintAva(){
var el = $('#s-ava'); if(!el) return;
var nmEl = $('#modalbox input[data-k="name"]');
var nm = (nmEl ? nmEl.value : '') || st.name || '';
el.innerHTML = photoVal ? avaImg(photoVal, String(nm).trim().charAt(0)) : esc(String(nm).trim().charAt(0) || '؟');
var note = $('#s-photo-note');
if(note) note.textContent = photoVal ? 'الصورة جاهزة وهتتحفظ مع البيانات.' : 'اختياري — لو مفيش صورة هيظهر أول حرف من الاسم.';
var del = $('#s-photo-del');
if(del) del.style.display = photoVal ? '' : 'none';
}
paintAva();
var nmInput = $('#modalbox input[data-k="name"]');
if(nmInput) nmInput.oninput = function(){ if(!photoVal) paintAva(); };
var phIn = $('#s-photo'); if(phIn) phIn.onchange = function(e){
var f = e.target.files && e.target.files[0];
if(!f) return;
var note = $('#s-photo-note'); if(note) note.textContent = 'بيصغّر الصورة…';
shrinkImage(f, function(data){ if(data==='big'){ toast('الصورة كبيرة أوي — اختار صورة أقل من 8 ميجا'); return; } if(data==='type'){ toast('الملف ده مش صورة — اختار صورة'); return; }
if(!data){ toast('الصورة مش مقروة — جرّب صورة تانية'); paintAva(); return; }
photoVal = data; photoLoaded = true; photoRemoved = false; paintAva();
});
};
var phDel = $('#s-photo-del'); if(phDel) phDel.onclick = function(){
photoVal = ''; photoLoaded = false; photoRemoved = true; var inp = $('#s-photo'); if(inp) inp.value = ''; paintAva();
};
if(!st.photo && st.ph) photoGet(function(){});
$('#s-save').onclick = function(){
var obj = { id: st.id || '' };
$$('#modalbox input[data-k], #modalbox select[data-k]').forEach(function(el){ obj[el.getAttribute('data-k')] = el.value.trim(); });
if(st.id && st.ph && !photoLoaded && !photoRemoved && !photoVal){ photoGet(function(){ if(photoLoaded){ var b2 = $('#s-save'); if(b2 && !b2.disabled) b2.click(); } else toast('الصورة مش وصلت — استنى لحظة وجرّب تاني'); }); return; }
obj.photo = photoVal;
if(!isSplitCls()) obj.section = 'all';
if(!obj.name || obj.name.length < 2){ toast('اكتب الاسم'); return; }
var badPh = '';
['phone','phone_father','phone_mother'].forEach(function(k){
var orig = normPhone(st[k]);
var now2 = normPhone(obj[k]);
obj[k] = now2;
if(now2 && now2 !== orig && !/^01[0-9]{9}$/.test(now2)) badPh = k;
});
if(badPh){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
/* تنبيه بس — مش منع: لو فيه مخدوم بنفس الاسم في نفس الفصل (نفس اللي الاستيراد بيعمله).
   المستخدم يقدر يكمّل أو يرجع يعدّل، والبيانات اللي كتبها بتفضل زي ما هي. */
if(!st.id && !dupOK){
var dn = nrm(obj.name);
var hit = null;
(MEM.data && MEM.data.students || []).forEach(function(s2){
if(!hit && nrm(s2.name) === dn) hit = s2;
});
if(hit){
if(!document.querySelector('#s-dup')){
var dd = document.createElement('div');
dd.id = 's-dup';
dd.style.cssText = 'margin-top:10px;padding:10px 12px;border:1px solid #e0c98a;background:#fdf6e3;border-radius:10px;font-size:13px;line-height:1.8';
dd.innerHTML = '<b>فيه مخدوم بنفس الاسم في الفصل</b> — متأكد إنه مش مكرر؟' +
'<div class="row" style="margin-top:8px;gap:8px">' +
'<button type="button" class="btn small primary" id="s-dup-go">كمّل الحفظ</button>' +
'<button type="button" class="btn small ghost" id="s-dup-back">رجوع</button></div>';
var msgEl = document.querySelector('#s-msg');
if(msgEl && msgEl.parentNode) msgEl.parentNode.insertBefore(dd, msgEl.nextSibling);
else document.querySelector('#modalbox').appendChild(dd);
try{ dd.scrollIntoView({block:'nearest'}); }catch(e){ try{ dd.scrollIntoView(false); }catch(_e){} }
document.querySelector('#s-dup-go').onclick = function(){ dupOK = true; $('#s-save').click(); };
document.querySelector('#s-dup-back').onclick = function(){ var x = document.querySelector('#s-dup'); if(x && x.parentNode) x.parentNode.removeChild(x); };
}
return;
}
}
var btn = $('#s-save'); btn.disabled = true; btn.textContent = 'بيحفظ…';
qSave('student_save', secArg({ p_code:servant().code, p_class:MEM.cls, p_edit:'', p_token:MEM.edit, p_device:devId(), p_student:obj, p_section:(isSplitCls() ? MEM.section : 'all') })).then(function(r){
btn.disabled = false; btn.textContent = 'حفظ';
if(r === 'conflict'){ closeModal(); conflictReload(); return; }
if(r === 'reject'){ var msg=rejText('ماحصلش الحفظ', r); toast(msg); var nmEl=document.querySelector('#s-msg'); if(nmEl) nmEl.textContent=msg; return; }
if(r === 'retry') toast('اتحفظ على جهازك — هيترفع لما النت يرجع');
else if(r === 'reject') toast(rejText('ماحصلش الحفظ — جرّب تاني', r));
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ');
closeModal(); MEM.data = null; loadClass();
});
};
}
/* ---------- الافتقاد ---------- */
function folMap(){
var m = {};
(MEM.fol || []).forEach(function(f){
m[f.sid] = m[f.sid] || {};
m[f.sid][String(f.day).slice(0,10)] = f;
});
return m;
}
var FOL_SKIP = 0;
function folLoad(ym, cb){
FOL_SKIP = 0;
MEM.folErr = 0;
var y2 = +ym.slice(0,4), m2 = +ym.slice(5,7), lastD = new Date(y2, m2, 0).getDate();
rpc('followup_month', { p_code:servant().code, p_class:MEM.cls, p_entry:MEM.entry, p_from:(ym + '-01'), p_to:(ym + '-' + p2(lastD)) })
.then(function(res){
var okArr = Array.isArray(res);
MEM.fol = okArr ? res : []; MEM.folLoaded = ym; MEM.folErr = okArr ? 0 : 1;
if(!okArr && !window.FOL_WARNED){ window.FOL_WARNED = 1; toast('مش قادر أجيب متابعة الشهر — جرّب تاني'); }
if(cb) cb();
if(!okArr && !document.querySelector('#fol-err')){ FOL_SKIP = 1; var fp3 = document.querySelector('#pane'); if(fp3) paintFollow(fp3); else FOL_SKIP = 0; }
})
.catch(function(){ MEM.fol = []; MEM.folLoaded = ym; MEM.folErr = 1;
if(!window.FOL_WARNED){ window.FOL_WARNED = 1; toast('مش قادر أجيب متابعة الشهر — جرّب تاني'); }
if(cb) cb();
/* نعيد رسم التاب عشان التحذير الثابت يظهر فوق الجدول، من غير ما نعيد النداء */
if(!document.querySelector('#fol-err')){
var fp2 = document.querySelector('#pane');
/* بنسلّح التخطي بس لو فعلاً هيعيد الرسم، عشان الفلاج ما يفضلش ١ ويلغي التحميل الجاي */
if(fp2){ FOL_SKIP = 1; paintFollow(fp2); }
}
});
}
/* الاسم + سطر السنة الدراسية تحته لو متسجلة (زي تقرير الشهر) */
function friCountPast(days){
/* الجمعة الاستثنائية بتفضل في الجدول بعلامة، بس مش بتتحسب في عدد الجمعات */
var real = days.filter(function(d){ return !isExceptional(d); });
if(classStage(MEM.cls) !== 'prep') return real.length;
var t = todayISO();
return real.filter(function(d){ return d <= t; }).length;
}
/* عدد الجمعات في الشهر بصياغة واضحة: لإعدادي بنقول «عدّت في الشهر» لأن الجمعة اللي لسه مجتش مش محسوبة */
function friMonthTxt(days){
return friCountTxt(friCountPast(days)) + (classStage(MEM.cls) === 'prep' ? ' عدّت في الشهر' : ' في الشهر');
}
/* ١ جمعة / ٢ جمعات — صيغة صحيحة للعدد */
function friCountTxt(n){ n = +n || 0; if(n === 1) return ar(n) + ' جمعة'; if(n === 2) return 'جمعتين'; return ar(n) + ' جمعات'; }
function nameCellHtml(st, style){
var yr = String((st && st.school_year) || '').trim();
return '<td style="' + style + '">' + esc(st.name) + (yr ? '<div style="font-size:9.5px;color:#6b6353;font-weight:600;margin-top:1px;line-height:1.15">' + esc(yr) + '</div>' : '') + '</td>';
}
/* ---------- الافتقاد: النوع + النتيجة + تنبيهات الأسبوع ----------
   الترتيب: نوع الافتقاد (تليفوني/منزلي) الأول، وبعده النتيجة، وتحتهم
   تنبيهات الأسبوع اللي الأدمن ضافها. مفيش خانة ملاحظات خلاص — الملاحظات
   القديمة لسه في قاعدة البيانات ومش بتتعرض ولا بتتكتب تاني. */
var FOL_OUT = [
{ k:'unavail',  t:'غير متاح',    c:'#a33a3a' },
{ k:'noanswer', t:'مبيردش',      c:'#a86a00' },
{ k:'done',     t:'تم الافتقاد', c:'#1f6b3b' }
];
/* أيقونات SVG بدل الإيموجي — مضمونة على كل الأجهزة */
var FOL_IC = {
phone: '<svg class="folp-ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 3.5h2.2l1.5 3.6-1.9 1.3a12 12 0 0 0 5.2 5.2l1.3-1.9 3.6 1.5v2.2a2.4 2.4 0 0 1-2.6 2.4A15.6 15.6 0 0 1 4.2 6.1a2.4 2.4 0 0 1 2.4-2.6z"/></svg>',
home: '<svg class="folp-ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.6 12 4l8 6.6V19a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19z"/><path d="M9.6 20.4v-5.8h4.8v5.8"/></svg>'
};
function folOutLabel(k){
for(var i = 0; i < FOL_OUT.length; i++){ if(FOL_OUT[i].k === k) return FOL_OUT[i].t; }
return '';
}
function folOutColor(k){
for(var i = 0; i < FOL_OUT.length; i++){ if(FOL_OUT[i].k === k) return FOL_OUT[i].c; }
return '';
}
function folPanel(sid, day, name){
var cur = (folMap()[sid] || {})[day] || {};
var kind = cur.kind || '';
var outk = cur.outcome || '';
var picked = {};
(cur.alerts || []).forEach(function(a){ if(a && a.id) picked[String(a.id)] = 1; });
var alerts;   /* undefined = لسه بيحمّل، [] = مفيش، null = فشل */
modal('<div class="folp">' +
'<h2>' + esc(name) + '</h2>' +
'<p class="lead" style="margin-top:4px">' + friLabel(day) + '</p>' +
'<div class="folp-lbl">1. نوع الافتقاد</div>' +
'<div class="folp-kind">' +
'<button type="button" class="folp-k" data-k="phone">' + FOL_IC.phone + 'تليفوني</button>' +
'<button type="button" class="folp-k" data-k="home">' + FOL_IC.home + 'منزلي</button>' +
'</div>' +
'<div id="fp-phone" hidden>' +
'<div class="folp-lbl">2. النتيجة <span class="folp-hint">اختار واحدة</span></div>' +
'<div class="folp-out" id="fp-out">' + FOL_OUT.map(function(o){
return '<button type="button" class="folp-o" data-o="' + o.k + '">' + o.t + '</button>';
}).join('') + '</div>' +
'<div id="fp-alerts"></div>' +
'</div>' +
'<div id="fp-home" hidden>' +
'<div class="folp-lbl">ملاحظات <span class="folp-hint">اختياري</span></div>' +
'<textarea id="fp-note" maxlength="500" placeholder="اكتب ملاحظة عن الافتقاد المنزلي…" ' +
'style="width:100%;min-height:96px;padding:10px 12px;border:1.5px solid var(--line,#e2e8f0);border-radius:12px;font-family:inherit;font-size:14px;line-height:1.8;resize:vertical"></textarea>' +
'</div>' +
'<div class="row" style="margin-top:16px;gap:8px">' +
'<button class="btn primary" id="fp-save">حفظ</button>' +
'<button class="btn ghost" id="fp-cancel">إلغاء</button>' +
'</div></div>');
var kbs = document.querySelectorAll('#modalbox .folp-k');
var obs = document.querySelectorAll('#modalbox .folp-o');
var ta = document.querySelector('#fp-note');
if(ta) ta.value = cur.note || '';
function paintKinds(){
for(var i = 0; i < kbs.length; i++){ kbs[i].classList.toggle('on', kbs[i].getAttribute('data-k') === kind); }
var ph = document.querySelector('#fp-phone'), hm = document.querySelector('#fp-home');
if(ph) ph.hidden = (kind !== 'phone');
if(hm) hm.hidden = (kind !== 'home');
var off = (kind !== 'phone');
for(var j = 0; j < obs.length; j++){
obs[j].disabled = off;
obs[j].classList.toggle('dim', off);
obs[j].classList.toggle('on', !off && obs[j].getAttribute('data-o') === outk);
}
paintAlerts();
}
function paintAlerts(){
var box = document.querySelector('#fp-alerts');
if(!box) return;
/* التنبيهات في التليفوني بس، وبتظهر لما يختار «تم الافتقاد» */
if(kind !== 'phone' || outk !== 'done'){ box.innerHTML = ''; return; }
if(alerts === undefined){ box.innerHTML = ''; return; }
if(alerts === null){
box.innerHTML = '<div class="folp-lbl">تنبيهات الأسبوع</div>' +
'<div class="folp-err">مش قادر أجيب تنبيهات الأسبوع — الحفظ شغال عادي.</div>';
return;
}
if(!alerts.length){ box.innerHTML = ''; return; }
box.innerHTML = '<div class="folp-lbl">تنبيهات الأسبوع <span class="folp-hint">علّم على اللي نبّه عليه</span></div>' +
alerts.map(function(a){
return '<label class="folp-a"><input type="checkbox" value="' + esc(a.id) + '"' +
(picked[String(a.id)] ? ' checked' : '') + '><span>' + esc(a.t) + '</span></label>';
}).join('');
}
paintKinds();
function loadAlerts(){
if(alerts !== undefined) return;
alerts = undefined;
rpc('alert_week', { p_code:(servant() || {}).code, p_class:MEM.cls, p_entry:MEM.entry, p_week:day })
.then(function(d){ alerts = Array.isArray(d) ? d : []; paintAlerts(); })
.catch(function(){ alerts = null; paintAlerts(); });
}
if(kind === 'phone') loadAlerts();
for(var i = 0; i < kbs.length; i++){
kbs[i].onclick = function(){
var k = this.getAttribute('data-k');
kind = (kind === k) ? '' : k;
if(kind === 'phone') loadAlerts();
paintKinds();
};
}
for(var j = 0; j < obs.length; j++){
obs[j].onclick = function(){
if(kind !== 'phone') return;
var o = this.getAttribute('data-o');
outk = (outk === o) ? '' : o;
paintKinds();
};
}
var cs = document.querySelector('#fp-cancel');
if(cs) cs.onclick = function(){ closeModal(); };
var sv = document.querySelector('#fp-save');
if(sv) sv.onclick = function(){
var fst3 = folState(day);
if(fst3 !== 'open'){ toast(fst3 === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة'); return; }
var ids = [];
var cbs = document.querySelectorAll('#fp-alerts input[type=checkbox]');
for(var i2 = 0; i2 < cbs.length; i2++){ if(cbs[i2].checked) ids.push(cbs[i2].value); }
var noteTxt = (ta && kind === 'home') ? String(ta.value || '').trim() : '';
var args = { p_code:servant().code, p_class:MEM.cls, p_entry:MEM.entry, p_id:sid, p_week:day,
p_kind:kind, p_note:'', p_outcome:'', p_alerts:[], p_admin:(ADMIN_TOKS[folStage()] || null) };
if(kind === 'home'){ args.p_note = noteTxt; }
else { args.p_outcome = outk; args.p_alerts = ids; }
sv.disabled = true;
qSave('followup_set', args)
.then(function(r){
if(r === 'reject'){ sv.disabled = false; toast(rejText('ماحصلش الحفظ — جرّب تاني', r)); return; }
if(r === 'conflict'){ closeModal(); conflictReload(); return; }
if(r === 'retry') toast('بيحاول يحفظ… هيكمّل لوحده لما النت يرجع');
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ', true);
closeModal(); MEM.folLoaded = null; paintFollow(document.querySelector('#pane'));
});
};
}
function paintFollow(p){
/* الحفظ ممكن يرجع بعد ما المستخدم يسيب الفصل: مفيش بيانات = مفيش رسم،
   بدل ما الصفحة ترمي استثناء في الفاضي (كان بيطلع Uncaught in promise) */
if(!MEM.data) return;
var list = MEM.data.students || [];
if(!list.length){ p.innerHTML = '<div class="card empty"><div class="i">🧒</div>مفيش مخدومين</div>'; return; }
/* fx6: الغايبين اللي لسه محتاجين افتقاد بيطلعوا فوق أوتوماتيك */
if(typeof folSortList === 'function') list = folSortList(list);
var ym = MEM.folMonth || ((typeof folTargetDay === 'function' && folTargetDay()) || todayISO()).slice(0,7);   /* fx5: بنفتح على شهر الجمعة اللي بتتكتب دلوقتي بدل شهر النهاردة */
MEM.folMonth = ym;
var days = monthFridays(ym, true);
var __cst2 = classStart(MEM.cls);
if(__cst2) days = days.filter(function(x){ return x >= __cst2; });
var N = days.length;
var nmS = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:6px 4px;font-weight:800;font-size:11.5px;line-height:1.25;white-space:normal;word-break:break-word';
var hdS = 'background:#f8f4e9;padding:6px 2px;font-size:10.5px;font-weight:800;color:#5f5748;text-align:center;white-space:normal;line-height:1.2';
var sbS = 'background:#f8f4e9;padding:5px 2px;font-size:9.5px;font-weight:700;color:#6b6252;text-align:center';
var grid =
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:32%">' + days.map(function(){ return '<col style="width:' + (68 / days.length) + '%">'; }).join('') + '</colgroup>' +
'<thead><tr>' +
'<th scope="col" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' +
days.map(function(d){ return '<th scope="col" style="' + hdS + '">' + '<span dir="ltr">' + d.slice(8,10) + '/' + d.slice(5,7) + '</span>' + '</th>'; }).join('') +
'</tr></thead><tbody id="folb"></tbody></table></div>';
p.innerHTML =
(MEM.folErr ? '<div class="banner wine" id="fol-err"><span>⚠️</span><div><b>مش قادر أجيب متابعة الشهر من السيرفر.</b> الجدول والتقرير اللي تحت ناقصين — متعتمدهمش. جرّب تحديث الصفحة أو شوف النت.</div></div>' : '') +
'<div class="banner blue"><span>☎️</span><div>علّم الافتقاد لكل جمعة: اختار تليفوني أو منزلي، وبعدها النتيجة — وتنبيهات الأسبوع تحت لو فيه.</div></div>' +
'<div id="fol-need"></div>' +
'<div class="row" style="margin-bottom:10px;align-items:center;gap:8px">' +
'<label class="muted">الشهر</label>' +
'<button class="btn small ghost" id="fol-prev">›</button>' +
'<select id="fol-m" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
MONTH_AR.map(function(nm2, i2){ return '<option value="' + p2(i2+1) + '"' + (+ym.slice(5,7) === i2+1 ? ' selected' : '') + '>' + nm2 + '</option>'; }).join('') +
'</select>' +
'<label class="muted">السنة</label>' +
'<select id="fol-y" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
wkYearOpts(ym) +
'</select>' +
'<button class="btn small ghost" id="fol-next">‹</button>' +
'<span class="muted" id="fol-sum"></span>' +
'</div>' +
(N ? ('<div class="row" style="margin:0 0 8px;gap:8px;align-items:center">' +
 '<div class="field" style="flex:1;margin:0"><input id="fol-q" type="search" maxlength="60" value="' + esc(MEM.folQ||'') + '" placeholder="دوّر على مخدوم بالاسم أو الموبايل…" autocomplete="off"></div>' +
 '<button class="btn small ghost" id="fol-go" type="button" title="ينط على أول مخدوم لسه من غير افتقاد">كمّل من هنا</button></div>' +
 '<div class="muted" id="fol-left" style="font-size:12px;margin:-4px 0 8px"></div>') : '') +
(N ? grid : '<div class="card empty"><div class="i">📅</div>مفيش جمعات في الشهر ده</div>') +
'<div id="fol-rep" style="margin-top:16px"></div>';
function cell(sid, d){
var f = (folMap()[sid] || {})[d] || {};
var k = f.kind || '';
var fst = folState(d);
var lbl = k === 'phone' ? 'تليفوني' : (k === 'home' ? 'منزلي' : '—');
var _nt = String(f.note || '').trim();
var dot = folOutColor(f.outcome) || (_nt ? '#8a6a1e' : '');   /* الملاحظة القديمة للتليفوني بتفضل ظاهرة */
return '<td style="padding:2px 1px;text-align:center;border-top:1px solid var(--line2)">' +
'<button data-sid="' + sid + '" data-d="' + d + '" ' + ((fst !== 'open') ? ('disabled aria-disabled="true" title="' + (fst === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة') + '" ') : '') +
'style="position:relative;width:100%;height:36px;padding:0 2px;border-radius:9px;border:1px solid ' + (k ? '#bfe3ca' : (fst === 'open' ? 'var(--gold)' : '#e6dfd0')) + ';background:' + (k ? '#e8f5ec' : (fst === 'open' ? '#fff' : '#f4f1ea')) + ';color:' + (k ? '#1f6b3b' : (fst === 'open' ? '#8a7f6a' : '#d8d2c4')) + ';font-size:9.5px;font-weight:800;font-family:inherit;cursor:' + ((fst !== 'open' && !k) ? 'not-allowed' : 'pointer') + ';white-space:nowrap">' +
lbl +
(dot ? '<span title="' + esc([folOutLabel(f.outcome), _nt].filter(Boolean).join(' — ')) + '" style="position:absolute;top:-3px;inset-inline-start:-3px;width:8px;height:8px;border-radius:50%;background:' + dot + '"></span>' : '') +
'</button></td>';
}
function rows(){
var b = document.querySelector('#folb');
if(!b) return;
var shownF = (window.stFilter ? stFilter(list, MEM.folQ) : list);
b.innerHTML = shownF.map(function(st){
var row = '<tr data-fsid="' + esc(st.id) + '">' + nameCellHtml(st, nmS);
days.forEach(function(d){ row += cell(st.id, d); });
return row + '</tr>';
}).join('');
var btns = b.querySelectorAll('button[data-sid]');
for(var i = 0; i < btns.length; i++){
btns[i].onclick = function(){
var sid = this.getAttribute('data-sid'), d = this.getAttribute('data-d');
var st = list.filter(function(x){ return x.id === sid; })[0];
var fst2 = folState(d);
if(fst2 !== 'open'){ toast(fst2 === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة'); return; }
folPanel(sid, d, st ? st.name : '');
};
}
try{
  var flc = document.querySelector('#fol-left');
  if(flc){
    var openD1 = null;
    days.forEach(function(d){ if(folState(d) === 'open') openD1 = d; });
    var mmF = folMap(), leftF = 0;
    if(openD1) list.forEach(function(st){ if(!(mmF[st.id] || {})[openD1]) leftF++; });
    var bF = [];
    if(MEM.folQ) bF.push('معروض ' + ar(shownF.length) + ' من ' + ar(list.length));
    if(openD1) bF.push('فاضل ' + ar(leftF) + ' على ' + openD1.slice(8,10) + '/' + openD1.slice(5,7));
    else bF.push('مفيش جمعة مفتوحة للتسجيل دلوقتي');
    flc.textContent = bF.join(' · ');
  }
}catch(e){}
}
function report(){
var box = document.querySelector('#fol-rep');
if(!box) return;
if(!N){ box.innerHTML = ''; return; }
var mm = folMap();
var tp = 0, th = 0;
var nmR = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 8px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
var shownR = (window.stFilter ? stFilter(list, MEM.folQ) : list);
var rowsHtml = shownR.map(function(st){
var c = { p:0, h:0 };
days.forEach(function(d){ var f = (mm[st.id] || {})[d]; if(f){ if(f.kind === 'phone') c.p++; else if(f.kind === 'home') c.h++; } });
tp += c.p; th += c.h;
function one(v){ return '<td style="text-align:center;padding:8px 2px;border-top:1px solid var(--line2)"><b style="font-size:12.5px">' + ar(v) + '</b></td>'; }
return '<tr><td style="' + nmR + '">' + esc(st.name) + '</td>' + one(c.p) + one(c.h) + '</tr>';
}).join('');
box.innerHTML =
'<div class="row between" style="align-items:center;margin-bottom:8px">' +
'<h2 style="margin:0;font-size:15px">تقرير افتقاد ' + MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4) + '</h2>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:160px"><col style="width:64px"><col style="width:64px"></colgroup>' +
'<thead><tr>' +
'<th scope="col" style="' + nmR + 'background:#f8f4e9;z-index:5">الاسم</th>' +
'<th scope="col" style="' + sbS + '">تليفوني</th><th scope="col" style="' + sbS + '">منزلي</th>' +
'</tr></thead><tbody>' + rowsHtml +
'<tr style="background:#fdfbf5"><td style="' + nmR + 'background:#fdfbf5">' + (MEM.folQ ? ('إجمالي المعروض (' + ar(shownR.length) + ')') : 'إجمالي الفصل') + '</td>' +
'<td style="text-align:center;padding:9px 2px"><b>' + ar(tp) + '</b></td>' +
'<td style="text-align:center;padding:9px 2px"><b>' + ar(th) + '</b></td></tr>' +
'</tbody></table></div>';
}
function render(){ rows(); report(); try{ if(window.folNeedPanel) folNeedPanel(); }catch(e){} }
render();
var _fq = document.querySelector('#fol-q'), _fg = document.querySelector('#fol-go');
if(_fq){ _fq.oninput = function(){ MEM.folQ = this.value; rows(); report(); }; }
if(_fg){ _fg.onclick = function(){ if(window.folJumpUnmarked) folJumpUnmarked(); }; }
if(FOL_SKIP){ FOL_SKIP = 0; } else folLoad(ym, render);
var ms = document.querySelector('#fol-m'), ys = document.querySelector('#fol-y');
function setYM(){ var m3 = ms ? ms.value : ym.slice(5,7), y3 = ys ? ys.value : ym.slice(0,4); MEM.folMonth = y3 + '-' + m3; MEM.folLoaded = null; paintFollow(p); }
if(ms) ms.onchange = setYM;
if(ys) ys.onchange = setYM;
var fsum = document.querySelector('#fol-sum'); if(fsum) fsum.textContent = friMonthTxt(days) + skipNote(ym, true);
var fp = document.querySelector('#fol-prev'), fn2 = document.querySelector('#fol-next');
if(fp) fp.onclick = function(){ MEM.folMonth = shiftMonth(ym, -1); MEM.folLoaded = null; paintFollow(p); };
if(fn2) fn2.onclick = function(){ MEM.folMonth = shiftMonth(ym, 1); MEM.folLoaded = null; paintFollow(p); };
}
/* ---------- المتابعة الأسبوعية ---------- */
function weeklyMap(){
var m = {};
(MEM.data.weekly||[]).forEach(function(w){
m[w.sid] = m[w.sid] || {};
m[w.sid][String(w.day).slice(0,10)] = w;
});
return m;
}
function askConfirm(title, text, okLabel, fn){
modal('<h2>' + esc(title) + '</h2>' +
'<p class="lead" style="margin-top:8px">' + esc(text) + '</p>' +
'<div class="row" style="margin-top:16px;gap:9px">' +
'<button class="btn ghost" id="ac-no">إلغاء</button>' +
'<button class="btn" id="ac-yes" style="background:#a13a3a;border-color:#a13a3a;color:#fff">' + esc(okLabel) + '</button>' +
'</div>');
var n = document.querySelector('#ac-no'), y = document.querySelector('#ac-yes');
/* الزرار بيتقفل بعد أول ضغطة: قبل كده الضغط السريع المتكرر كان بينفّذ العملية
   أكتر من مرة (مثال: ضغط «احذف» ٣ مرات كان بيبعت ٣ طلبات حذف) */
if(n) n.onclick = function(){ if(n.disabled) return; n.disabled = true; closeModal(); };
if(y) y.onclick = function(){ if(y.disabled) return; y.disabled = true; closeModal(); fn(); };
}
function askLogout(doIt){
modal('<h2>تسجيل الخروج</h2>' +
'<p class="lead" style="margin-top:8px">هل أنت متأكد من تسجيل الخروج؟</p>' +
'<div class="row" style="margin-top:16px;gap:9px">' +
'<button class="btn ghost" id="lo-cancel">إلغاء</button>' +
'<button class="btn" id="lo-ok">موافق</button>' +
'</div>');
var c = document.querySelector('#lo-cancel'), o = document.querySelector('#lo-ok');
if(c) c.onclick = function(){ closeModal(); };
if(o) o.onclick = function(){ closeModal(); clearSharePasses(); try{ PH_STORE.clear(); PH_MEM = {}; admCacheClear(); }catch(e){} doIt(); };
}
var MONTH_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var SKIP_DAYS = {'2026-12-04': 1};
/* 11/12: كيرلس طلب شيلها من الافتقاد بس (17/12) - المتابعة الأسبوعية بتعدّها عادي،
   فبقت في قائمة لوحدها. 4/12 لسه متشالة من كل حاجة. */
var FOL_SKIP_DAYS = {'2026-12-11': 1};
/* ---------- جمعة استثنائية: رحلة/عيد/إلغاء — بيخرج من النسب ومن الغياب المتكرر ----------
   التخزين على السيرفر (app_settings.exceptional_fridays) عن طريق دالة ss_setting،
   عشان كل الأجهزة تشوف نفس العلامات. القراءة عامة، والكتابة محمية بباسورد الأدمن. */
var EXC_KEY_NAME = 'exceptional_fridays';
var EXC_MEM = null;
function excParse(v){
  try{ var a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; }
}
function excLoad(cb){
  try{
    rpc('ss_setting', { p_key: EXC_KEY_NAME }).then(function(v){
      EXC_MEM = excParse(v);
      if(cb) cb(true);
    }).catch(function(){ if(EXC_MEM === null) EXC_MEM = []; if(cb) cb(false); });
  }catch(e){ if(EXC_MEM === null) EXC_MEM = []; if(cb) cb(false); }
}
function excList(){ return EXC_MEM || []; }
function excMap(){
  var m = {};
  excList().forEach(function(x){ if(x && x.d) m[String(x.d).slice(0,10)] = x; });
  return m;
}
function isExceptional(x){ return !!excMap()[String(x).slice(0,10)]; }
function excReason(x){ var e = excMap()[String(x).slice(0,10)]; return e ? String(e.r || '') : ''; }
function excInMonth(ym){
  var out = [], y = +ym.slice(0,4), mo = +ym.slice(5,7), last = new Date(y, mo, 0).getDate();
  for(var dd = 1; dd <= last; dd++){
    var d = new Date(y, mo - 1, dd);
    if(d.getDay() !== 5) continue;
    var k = y + '-' + p2(mo) + '-' + p2(dd);
    if(excMap()[k]) out.push(k);
  }
  return out;
}
/* كتابة: بترجع Promise بنتيجة 'ok' | 'denied' | 'invalid' */
function excSet(d, reason){
  var k = String(d).slice(0, 10);
  var list = excList().filter(function(x){ return x && String(x.d).slice(0,10) !== k; });
  if(reason) list.push({ d: k, r: String(reason), at: new Date().toISOString() });
  var payload = JSON.stringify(list);
  return rpc('ss_setting', { p_key: EXC_KEY_NAME, p_val: payload, p_admin: adminPass() }).then(function(res){
    if(res === 'ok'){ EXC_MEM = list; return 'ok'; }
    return (res === 'invalid') ? 'invalid' : 'denied';
  }).catch(function(){ return 'denied'; });
}
/* تحميل الأيام الاستثنائية مرة واحدة عند فتح الموقع، وبعدها نعيد رسم اللي مفتوح */
try{
  setTimeout(function(){
    excLoad(function(ok){
      if(!ok) return;
      try{ excRepaint(); }catch(e){}
      try{ if(typeof renderClassSub === 'function' && MEM.cls) renderClassSub(); }catch(e){}
    });
  }, 250);
}catch(e){}
function isSkippedDay(x){ var k = String(x).slice(0,10); return !!SKIP_DAYS[k] || !!excMap()[k]; }
function isFolSkippedDay(x){ return isSkippedDay(x) || !!FOL_SKIP_DAYS[String(x).slice(0,10)]; }
/* الجمعات المتشالة من الشهر (SKIP_DAYS): لازم تبان للمستخدم — قبل كده العمود كان
   بيختفي والعدد بيقل من غير أي تفسير، وأي علامة عليها كانت بتختفي من النسب في صمت */
function skippedInMonth(ym, fol){
var out = [], y = +ym.slice(0,4), mo = +ym.slice(5,7), last = new Date(y, mo, 0).getDate();
for(var dd = 1; dd <= last; dd++){
if(new Date(y, mo-1, dd).getDay() === 5){ var k = y + '-' + p2(mo) + '-' + p2(dd); if(fol ? isFolSkippedDay(k) : isSkippedDay(k)) out.push(k); }
}
return out;
}
function skipNote(ym, fol){
var sk = skippedInMonth(ym, fol); if(!sk.length) return '';
return ' · ' + sk.map(function(d){ return 'جمعة ' + ar(+d.slice(8,10)) + '/' + ar(+d.slice(5,7)) + ' مش محسوبة'; }).join(' · ');
}
function monthFridays(ym, fol){
var y = +ym.slice(0,4), mo = +ym.slice(5,7), out = [], last = new Date(y, mo, 0).getDate();
for(var dd = 1; dd <= last; dd++){
if(new Date(y, mo-1, dd).getDay() === 5){
var key = y + '-' + p2(mo) + '-' + p2(dd);
if(!(fol ? isFolSkippedDay(key) : isSkippedDay(key))) out.push(key);
}
}
return out;
}
function friLabel(d){
return 'الجمعة ' + ar(+d.slice(8,10)) + ' ' + MONTH_AR[+d.slice(5,7)-1];
}
function shiftMonth(ym, n){
var y = +ym.slice(0,4), mo = +ym.slice(5,7) + n;
while(mo < 1){ mo += 12; y--; }
while(mo > 12){ mo -= 12; y++; }
if(y < 2026){ y = 2026; mo = 1; }
if(y > 2030){ y = 2030; mo = 12; }
return y + '-' + p2(mo);
}
function wkYearOpts(ym){
var sel = +ym.slice(0,4), ys = [];
for(var y2 = 2026; y2 <= 2030; y2++) ys.push(y2);
if(ys.indexOf(sel) < 0) sel = 2026;
return ys.map(function(y2){ return '<option value="' + y2 + '"' + (sel === y2 ? ' selected' : '') + '>' + y2 + '</option>'; }).join('');
}
/* ---------- حفظ علامة أسبوعية (مساعد مشترك: الضغط + «الكل حاضر» + التراجع) ---------- */
function wkSave(id, d, f, val){
  return qSave('weekly_set', { p_code:servant().code, p_class:MEM.cls, p_entry:MEM.entry, p_id:id, p_day:d, p_field:f, p_val:val, p_admin:(ADMIN_TOKS[folStage()] || null) });
}
function wkLocal(id, d, f, val){
  var old = (weeklyMap()[id] || {})[d] || {};
  MEM.data.weekly = (MEM.data.weekly || []).filter(function(w){ return !(w.sid === id && String(w.day).slice(0,10) === d); });
  MEM.data.weekly.push({ sid:id, day:d, m: f === 'm' ? !!val : !!old.m, t: f === 't' ? !!val : !!old.t, s: f === 's' ? !!val : !!old.s });
}
function paintWeekly(p){
if(!MEM.data) return;
var list = MEM.data.students || [];
if(!list.length){ p.innerHTML = '<div class="card empty"><div class="i">🧒</div>مفيش مخدومين</div>'; return; }
var ym = MEM.weekMonth || todayISO().slice(0,7);
MEM.weekMonth = ym;
/* المرحلة اللي لسه بادئة (إعدادي) مالهاش جمعات قبل تاريخ بدايتها — نفس قاعدة الافتقاد */
var days = monthFridays(ym);
var __cstW = classStart(MEM.cls);
if(__cstW) days = days.filter(function(x){ return x >= __cstW; });
/* الجمعة الاستثنائية بتتشال من monthFridays (عشان متتحسبش)، بس لازم تفضل ظاهرة في الجدول */
excInMonth(ym).forEach(function(d){
  if(__cstW && d < __cstW) return;
  if(days.indexOf(d) < 0) days.push(d);
});
days.sort();
var N = days.length;
var nmS = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:6px 4px;font-weight:800;font-size:11.5px;line-height:1.25;white-space:normal;word-break:break-word';
var hdS = 'background:#f8f4e9;padding:6px 2px;font-size:10.5px;font-weight:800;color:#5f5748;text-align:center;white-space:normal;line-height:1.2';
var sbS = 'background:#f8f4e9;padding:4px 2px;font-size:9.5px;font-weight:700;color:#6b6252;text-align:center;white-space:normal;line-height:1.15;word-break:break-word';
var grid =
'<div id="wk-grid" style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:' + (60 + days.length * 99) + 'px;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:60px">' + days.map(function(){ return '<col style="width:33px"><col style="width:33px"><col style="width:33px">'; }).join('') + '</colgroup>' +
'<thead><tr>' +
'<th scope="col" rowspan="2" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' +
days.map(function(d){
var ex = isExceptional(d);
return '<th scope="col" colspan="3" style="' + hdS + (ex ? ';background:#fdf1e3;color:#8a5a1c' : '') + '"><span dir="ltr">' + d.slice(8,10) + '/' + d.slice(5,7) + '</span>' +
(ex ? '<div style="font-size:8.5px;font-weight:800;line-height:1.1;margin-top:1px">استثنائي<div style="font-weight:600">مش محسوبة</div></div>' : '') + '</th>'; }).join('') +
'</tr><tr>' +
days.map(function(){
return '<th scope="col" style="' + sbS + '">قداس</th><th scope="col" style="' + sbS + 'font-size:8.5px;line-height:1.05">تونية / إيشارب</th><th scope="col" style="' + sbS + '">خدمة</th>';
}).join('') +
'</tr></thead><tbody id="wkb"></tbody></table></div>';
p.innerHTML =
'<div class="row" style="margin-bottom:10px;align-items:center;gap:8px">' +
'<label class="muted">الشهر</label>' +
'<button class="btn small ghost" id="wk-prev">›</button>' +
'<select id="wk-m" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
MONTH_AR.map(function(nm2, i2){ return '<option value="' + p2(i2+1) + '"' + (+ym.slice(5,7) === i2+1 ? ' selected' : '') + '>' + nm2 + '</option>'; }).join('') +
'</select>' +
'<select id="wk-y" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
wkYearOpts(ym) +
'</select>' +
'<button class="btn small ghost" id="wk-next">‹</button>' +
'<span class="muted" id="wk-sum"></span>' +
'</div>' +
(N ? ('<div class="row" style="margin:0 0 8px;gap:8px;align-items:center">' +
 '<div class="field" style="flex:1;margin:0"><input id="wk-q" type="search" maxlength="60" value="' + esc(MEM.wkQ||'') + '" placeholder="دوّر على مخدوم بالاسم أو الموبايل…" autocomplete="off"></div>' +
 '<button class="btn small ghost" id="wk-go" type="button" title="ينط على أول مخدوم لسه معلّمش عليه">كمّل من هنا</button>' +
 '<button class="btn small primary" id="wk-all" type="button" title="يعلّم القداس لكل مخدومين الفصل على الجمعة المفتوحة، وبعدين تشيل الغياب">الكل حاضر</button></div>' +
 '<div class="muted" id="wk-left" style="font-size:12px;margin:-4px 0 8px"></div>') : '') +
(N ? grid : '<div class="card empty"><div class="i">📅</div>مفيش جمعات في الشهر ده</div>') +
'<div id="wk-miss" style="margin-top:14px"></div>' +
'<div id="wk-rep" style="margin-top:16px"></div>';
function cellHTML(id, d, f, on){
if(isExceptional(d)){
  return '<td style="padding:2px 1px;text-align:center;border-top:1px solid var(--line2);background:#fdf7ee">' +
    '<span title="جمعة استثنائية — مش محسوبة في النسب" style="display:block;color:#b98a4a;font-weight:800">—</span></td>';
}
var wst = folState(d), fut = (wst !== 'open');
var wt = wst === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : (wst === 'closed' ? 'الجمعة دي اتقفلت — كلّم أمين الخدمة' : '');
return '<td style="padding:2px 1px;text-align:center;border-top:1px solid var(--line2)">' +
'<button class="pill' + (on ? ' p' : '') + '" data-f="' + f + '" data-id="' + id + '" data-d="' + d + '" ' + (fut ? 'disabled aria-disabled="true" title="' + wt + '" ' : '') +
'style="display:flex;align-items:center;justify-content:center;margin:0 auto;box-sizing:border-box;width:100%;max-width:33px;aspect-ratio:1/1;height:auto;min-height:0;padding:0;border-radius:50%;font-size:13px;font-weight:900;line-height:1;' +
(on ? 'background:#e8f5ec;border-color:#bfe3ca;color:#1f6b3b;' : (fut ? 'background:#f4f1ea;border-color:#e6dfd0;color:#d8d2c4;cursor:not-allowed;' : 'background:#fff;border-color:var(--gold);color:#8a7f6a;')) +
'" aria-label="' + (f==='m'?'قداس':f==='t'?'تونية / إيشارب':'خدمة') + '">' + (on ? '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" style="display:block"><path d="M12 3.2v17.6M7.2 8.6h9.6" stroke="#111" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>' : '') + '</button></td>';
}
function paintMiss(){
var box = document.querySelector('#wk-miss');
if(!box) return;
var openD = null;
days.forEach(function(d){ if(folState(d) === 'open') openD = d; });
if(!openD){ box.innerHTML = ''; return; }
var mm0 = weeklyMap();
var miss = list.filter(function(st){ var w0 = (mm0[st.id] || {})[openD] || {}; return !(w0.m || w0.t || w0.s); });
var dd = openD.slice(8,10) + '/' + openD.slice(5,7);
if(!miss.length){
box.innerHTML = '<div class="card" style="padding:12px 14px;border:1px solid #bfe3ca;background:#f4fbf6"><b style="font-size:13.5px">كل المخدومين متسجلين على ' + dd + '</b><div class="muted" style="font-size:11.5px;margin-top:2px">مفيش حد محتاج افتقاد.</div></div>';
return;
}
box.innerHTML = '<div class="card" style="padding:14px 16px">' +
'<div style="display:flex;align-items:center;gap:8px;margin:0 0 4px;flex-wrap:wrap"><span aria-hidden="true">\ud83d\udcde</span><b style="font-size:14px">\u0645\u062d\u062a\u0627\u062c \u0627\u0641\u062a\u0642\u0627\u062f</b><span class="chip gold">' + ar(miss.length) + '</span></div>' +
'<div class="muted" style="font-size:11.5px;margin:0 0 8px">\u0644\u0633\u0647 \u0645\u0646 \u063a\u064a\u0631 \u0639\u0644\u0627\u0645\u0629 \u0639\u0644\u0649 ' + dd + ' \u2014 \u0643\u0644\u0651\u0645\u0647\u0645 \u0623\u0648 \u0627\u0628\u0639\u062a\u0644\u0647\u0645 \u0648\u0627\u062a\u0633\u0627\u0628.</div>' +
'<div style="border:1px solid var(--line2);border-radius:12px;background:#fff;overflow:hidden">' + miss.map(function(st){
var ph = egIntl(st.phone || '').replace('+', '');
var acts;
if(ph){
acts = '<a class="btn small ghost" href="tel:+' + ph + '" style="text-decoration:none;padding:6px 10px;font-size:12px;white-space:nowrap">\u0627\u062a\u0635\u0627\u0644</a>' +
'<a class="btn small" href="https://wa.me/' + ph + '?text=' + encodeURIComponent('\u0625\u0632\u064a\u0643 ' + String(st.name || '') + '\u060c \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647 \u0645\u062c\u062a\u0634 \u0627\u0644\u0643\u0646\u064a\u0633\u0629 \u2014 \u0639\u0627\u064a\u0632\u064a\u0646 \u0646\u0637\u0645\u0646 \u0639\u0644\u064a\u0643') + '" target="_blank" rel="noopener" style="text-decoration:none;padding:6px 10px;font-size:12px;white-space:nowrap">\u0648\u0627\u062a\u0633\u0627\u0628</a>';
} else {
acts = '<span class="muted" style="font-size:11px">\u0645\u0641\u064a\u0634 \u0631\u0642\u0645</span>';
}
return '<div class="missrow"><span class="mn">' + esc(st.name) + '</span><span style="display:flex;gap:6px;align-items:center">' + acts + '</span></div>';
}).join('') + '</div></div>';
}
function rows(){
paintMiss();
var mm = weeklyMap();
var shown = (window.stFilter ? stFilter(list, MEM.wkQ) : list);
var html = shown.map(function(st){
var row = '<tr data-wid="' + esc(st.id) + '">' + nameCellHtml(st, nmS);
days.forEach(function(d){
var w = (mm[st.id] || {})[d] || {};
['m','t','s'].forEach(function(f){ row += cellHTML(st.id, d, f, !!w[f]); });
});
return row + '</tr>';
}).join('');
var b = document.querySelector('#wkb');
if(b) b.innerHTML = html;
/* عدّاد «فاضل كام» على الجمعة المفتوحة + عدد المعروض لو فيه بحث */
try{
  var lc = document.querySelector('#wk-left');
  if(lc){
    var openD0 = null;
    days.forEach(function(d){ if(folState(d) === 'open') openD0 = d; });
    var leftN = 0;
    /* «فاضل» رقم شغل ثابت للفصل كله — مش بيتأثر بالبحث (زي الافتقاد) */
    if(openD0) list.forEach(function(st){ var w0 = (mm[st.id] || {})[openD0] || {}; if(!(w0.m || w0.t || w0.s)) leftN++; });
    var bits = [];
    if(MEM.wkQ) bits.push('معروض ' + ar(shown.length) + ' من ' + ar(list.length));
    if(openD0) bits.push('فاضل ' + ar(leftN) + ' على ' + openD0.slice(8,10) + '/' + openD0.slice(5,7));
    else bits.push('مفيش جمعة مفتوحة للتسجيل دلوقتي');
    lc.textContent = bits.join(' · ');
  }
}catch(e){}
var sum = document.querySelector('#wk-sum');
if(sum){
var recN0 = recordedFridays(days.filter(function(d){ return !isExceptional(d); }), weeklyMap(), list).length;
var _skM = MEM.weekMonth || todayISO().slice(0,7), _skD = skippedInMonth(_skM), _skN = 0;
_skD.forEach(function(d){ list.forEach(function(st){ var w0 = (weeklyMap()[st.id] || {})[d]; if(w0 && (w0.m || w0.t || w0.s)) _skN++; }); });
sum.textContent = friMonthTxt(days) + ' — منها ' + ar(recN0) + ' مسجّلة' + skipNote(_skM) +
  (_skN ? (' · فيه ' + ar(_skN) + ' علامة على جمعات مش محسوبة') : '');
}
var btns = document.querySelectorAll('#wkb button[data-f]');
for(var i = 0; i < btns.length; i++){
btns[i].onclick = function(){
var btn = this;
var id = btn.getAttribute('data-id'), f = btn.getAttribute('data-f'), d = btn.getAttribute('data-d');
var old = (weeklyMap()[id] || {})[d] || {};
var cur = !!old[f];
var wst = folState(d);
if(wst !== 'open'){ toast(wst === 'soon' ? 'العمود يفتح السبت اللي قبل الجمعة' : 'الجمعة دي اتقفلت — كلّم أمين الخدمة'); return; }
wkSave(id, d, f, !cur)
.then(function(r){
if(r === 'reject'){ toast(rejText('ماحصلش الحفظ — جرّب تاني', r)); return; }
if(r === 'conflict'){ conflictReload(); return; }
if(r === 'retry') toast('اتحفظ على جهازك — هيترفع لما النت يرجع');
else if(r === 'reject') toast(rejText('ماحصلش الحفظ — جرّب تاني', r));
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ');
wkLocal(id, d, f, !cur);
renderClassSub(); rows(); report();
});
};
}
}
/* «الكل حاضر» + شريط تراجع — بيعلّم القداس لكل مخدومين الفصل على الجمعة المفتوحة */
function wkUndoBar(day, ids){
  var prev = document.getElementById('wk-undo');
  if(prev && prev.parentNode) prev.parentNode.removeChild(prev);
  var bar = document.createElement('div');
  bar.id = 'wk-undo';
  bar.setAttribute('role','status');
  bar.style.cssText = 'position:fixed;inset-inline:12px;bottom:16px;z-index:9999;background:#1f2a24;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:14px';
  var txt = document.createElement('span');
  txt.textContent = 'اتعلّم ' + ar(ids.length) + ' حاضرين';
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn small';
  b.style.cssText = 'background:#fff;color:#1f2a24;border-color:#fff;font-weight:800';
  b.textContent = 'تراجع';
  var timer = setTimeout(function(){ if(bar.parentNode) bar.parentNode.removeChild(bar); }, 12000);
  b.onclick = function(){
    clearTimeout(timer);
    b.disabled = true;
    b.textContent = 'بيرجع…';
    var queue = ids.slice();
    (function step(){
      if(!queue.length){ if(bar.parentNode) bar.parentNode.removeChild(bar); renderClassSub(); toast('رجعت العلامات'); return; }
      var id = queue.shift();
      wkSave(id, day, 'm', false).then(function(rr){
        if(rr === 'reject' || rr === 'conflict'){ toast('التراجع وقف — جرّب تاني'); return; }
        wkLocal(id, day, 'm', false); step();
      }).catch(function(){ toast('التراجع وقف — جرّب تاني'); });
    })();
  };
  bar.appendChild(txt); bar.appendChild(b);
  document.body.appendChild(bar);
}
function wkAllPresent(day){
  var list = MEM.data.students || [];
  var mm = weeklyMap();
  var need = list.filter(function(st){ var w0 = (mm[st.id] || {})[day] || {}; return !w0.m; }).map(function(st){ return st.id; });
  if(!need.length){ toast('كل المخدومين معلّمين حاضرين خلاص'); return; }
  var btn = document.querySelector('#wk-all');
  if(btn){ btn.disabled = true; btn.textContent = 'بيعلّم…'; }
  function stop(msg){
    if(btn){ btn.disabled = false; btn.textContent = 'الكل حاضر'; }
    toast(msg);
  }
  var done = [];
  (function step(){
    if(!need.length){
      if(btn){ btn.disabled = false; btn.textContent = 'الكل حاضر'; }
      renderClassSub();
      wkUndoBar(day, done);
      toast('اتعلّم ' + ar(done.length) + ' حاضرين');
      return;
    }
    var id = need.shift();
    wkSave(id, day, 'm', true).then(function(rr){
      if(rr === 'reject' || rr === 'conflict'){
        if(done.length){ renderClassSub(); wkUndoBar(day, done); }
        stop('التحضير وقف — جرّب تاني');
        return;
      }
      wkLocal(id, day, 'm', true); done.push(id); step();
    }).catch(function(){ stop('التحضير وقف — جرّب تاني'); });
  })();
}
var allBtn = document.querySelector('#wk-all');
if(allBtn) allBtn.onclick = function(){
  var openD = null;
  days.forEach(function(d){ if(folState(d) === 'open') openD = d; });
  if(!openD){ toast('مفيش جمعة مفتوحة للتسجيل دلوقتي'); return; }
  wkAllPresent(openD);
};
function report(){
var box = document.querySelector('#wk-rep');
if(!box) return;
if(!N){ box.innerHTML = ''; return; }
var mm = weeklyMap();
/* النسب على الجمعات اللي اتسجلت فعلًا (زي التقرير المطبوع) — مش على كل جمعات الشهر */
var repDays = days.filter(function(d){ return !isExceptional(d); });
var recD = recordedFridays(repDays, mm, list), Nr = recD.length;
if(!Nr){ box.innerHTML = '<div class="muted" style="margin-top:10px">لسه مفيش جمعات متسجلة في الشهر ده — النسب هتبدأ تظهر أول ما تتعلّم أول جمعة.</div>'; return; }
var tot = { m:0, t:0, s:0 };
var nmR = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 8px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
var sumN = 0;
var shownW = (window.stFilter ? stFilter(list, MEM.wkQ) : list);
var rowsHtml = shownW.map(function(st){
/* نفس قاعدة لوحة الشرف: المقام من تاريخ تسجيل المخدوم */
var since = String(st.created_at || '').slice(0, 10);
var recS = since ? recD.filter(function(d){ return d >= since; }) : recD;
var nS = recS.length; sumN += nS;
var c = { m:0, t:0, s:0 };
recS.forEach(function(d){ var w = (mm[st.id] || {})[d]; if(w){ if(w.m) c.m++; if(w.t) c.t++; if(w.s) c.s++; } });
tot.m += c.m; tot.t += c.t; tot.s += c.s;
function one(v){
if(!nS) return '<td style="text-align:center;padding:8px 2px;border-top:1px solid var(--line2);white-space:normal"><b style="font-size:12.5px">—</b><div style="font-size:10.5px;color:#6b6252">مفيش جمعات من تسجيله</div></td>';
return '<td style="text-align:center;padding:8px 2px;border-top:1px solid var(--line2);white-space:normal">' +
'<b style="font-size:12.5px">' + ar(v) + ' من ' + ar(nS) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252">' + ar(Math.round(v * 100 / nS)) + '%</div></td>';
}
return '<tr><td style="' + nmR + '">' + esc(st.name) + '</td>' + one(c.m) + one(c.t) + one(c.s) + '</tr>';
}).join('');
var allN = sumN;
function oneT(v){
if(!allN) return '<td style="text-align:center;padding:9px 2px;white-space:normal"><b>—</b></td>';
return '<td style="text-align:center;padding:9px 2px;white-space:normal"><b>' + ar(v) + ' من ' + ar(allN) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252">' + ar(Math.round(v * 100 / allN)) + '%</div></td>';
}
box.innerHTML =
'<div class="row between" style="align-items:center;margin-bottom:8px">' +
'<h2 style="margin:0;font-size:15px">تقرير ' + MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4) + '</h2>' +
'<span class="muted" style="font-size:11.5px">' + (Nr ? ('على ' + friWord(Nr) + ' متسجلة') : 'لسه مفيش جمع متسجلة') + '</span>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:96px"><col style="width:64px"><col style="width:64px"><col style="width:64px"></colgroup>' +
'<thead><tr>' +
'<th scope="col" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' +
'<th scope="col" style="' + sbS + '">قداس</th><th scope="col" style="' + sbS + '">تونية / إيشارب</th><th scope="col" style="' + sbS + '">خدمة</th>' +
'</tr></thead><tbody>' + rowsHtml +
'<tr style="background:#fdfbf5"><td style="' + nmR + 'background:#fdfbf5">' + (MEM.wkQ ? ('إجمالي المعروض (' + ar(shownW.length) + ')') : 'إجمالي الفصل') + '</td>' + oneT(tot.m) + oneT(tot.t) + oneT(tot.s) + '</tr>' +
'</tbody></table></div>';
}
rows(); report();
var _wq = document.querySelector('#wk-q'), _wg = document.querySelector('#wk-go');
if(_wq){ _wq.oninput = function(){ MEM.wkQ = this.value; rows(); report(); }; }
if(_wg){ _wg.onclick = function(){ if(window.wkJumpUnmarked) wkJumpUnmarked(); }; }
var ms = document.querySelector('#wk-m'), ys = document.querySelector('#wk-y');
function setYM(){ var m3 = ms ? ms.value : ym.slice(5,7), y3 = ys ? ys.value : ym.slice(0,4); MEM.weekMonth = y3 + '-' + m3; paintWeekly(p); renderClassSub(); }
if(ms) ms.onchange = setYM;
if(ys) ys.onchange = setYM;
var pv = document.querySelector('#wk-prev'), nx = document.querySelector('#wk-next');
if(pv) pv.onclick = function(){ MEM.weekMonth = shiftMonth(ym, -1); paintWeekly(p); renderClassSub(); };
if(nx) nx.onclick = function(){ MEM.weekMonth = shiftMonth(ym, 1); paintWeekly(p); renderClassSub(); };
}
/* ---------- أمناء الخدمة ---------- */
function renderAmanahPage(){
var app = $('#app');
if(!servant()){ app.innerHTML = '<div class="card empty">سجّل دخول الأول.</div>'; return; }
app.innerHTML = '<h1>أمناء الخدمة</h1><div id="am-pane" style="margin-top:12px"></div>';
var p = document.querySelector('#am-pane');
if(!MEM.amPass) return amGate(p);
paintAmanah(p);
}
function amGate(p){
p.innerHTML =
'<div class="row" style="gap:8px;margin:10px 0;flex-wrap:wrap">' + STAGES.map(function(x){ return '<button class="btn small' + (AM_STAGE === x.code ? ' primary' : '') + '" type="button" onclick="amSwitch(\'' + x.code + '\')">' + esc(x.name) + '</button>'; }).join('') + '<button class="btn small' + (AM_STAGE === 'prep' ? ' primary' : '') + '" type="button" onclick="amSwitch(\'prep\')">إعدادي</button></div>' +
'<div class="banner blue"><span>🔐</span><div>' + (AM_STAGE === 'primary' ? 'الصفحة دي بتتفتح بالجوكر (باسورد أمناء الخدمة).' : ('الصفحة دي بتتفتح بباسورد ' + stageInfo(AM_STAGE).amanah + '.')) + '</div></div>' +
'<div class="card" style="max-width:420px">' +
'<div class="field" id="am-f"><label for="am-p">' + (AM_STAGE === 'primary' ? 'باسورد الجوكر' : ('باسورد ' + stageInfo(AM_STAGE).amanah)) + '</label><input id="am-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="am-ok" style="width:100%">فتح</button>' +
'</div>';
var b = document.querySelector('#am-ok'), inp = document.querySelector('#am-p');
function go(){
var v = (inp.value || '').trim();
var emj = document.querySelector('#am-f .errmsg');
if(!v){ if(emj) emj.textContent = 'اكتب الباسورد'; document.querySelector('#am-f').classList.add('err'); return; }
if(emj) emj.textContent = 'الباسورد غلط';
b.disabled = true; b.textContent = 'بيتأكد…';
adminUnlockCall(AM_STAGE, v, 8).then(function(res){
b.disabled = false; b.textContent = 'فتح';
if(!res || !res.ok || !res.token){ pwFail('أمناء الخدمة / الجوكر', '', (servant() || {}).name, v); var emAm = document.querySelector('#am-f .errmsg'); if(emAm) emAm.textContent = gateErr(res, 'الباسورد غلط'); document.querySelector('#am-f').classList.add('err'); return; }
pwFailClear('أمناء الخدمة / الجوكر', '');
MEM.amPass = res.token; AM_TOK_AT = Date.now();
paintAmanah(p);
}).catch(function(err){ b.disabled = false; b.textContent = 'فتح'; toast(errMsg(err)); });
}
b.onclick = go;
inp.onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); go(); } };
}
/* ---------- ملخص الخدام ---------- */
/* ---------- اجتماعات الشهر: بندين منفصلين لكل خادم ---------- */
var MEET_BOXES = 2;   /* عدد المربعات لكل بند في الشهر */
var MEET_ITEMS = [
  { k:'gen', label:'اجتماع الخدمة العام' },
  { k:'pri', label:'اجتماع خدمة ابتدائي' }
];
var MEET_KEY = 'ss.svmeet.v1';
var MEET_NOTE = 'البنود دي محفوظة على الجهاز اللي بتعلّم منه بس لحد ما تتضاف في السيرفر — بعد كده هتتشارك وتطلع في التقرير من أي جهاز.';
function meetAll(){
  try{ return JSON.parse(localStorage.getItem(MEET_KEY) || '{}') || {}; }catch(e){ return {}; }
}
function meetMonth(ym){ var a = meetAll(); return a[ym] || {}; }
/* MEET_SERVER: null = لسه مش عارف، 0 = الدوال مش موجودة (محلي)، 1 = سيرفر */
var MEET_SERVER = null, MEET_MEM = {}, MEET_TOK = {}, MEET_ERR = 0;
function meetLoad(ym, code, pass, cb){
  if(MEET_SERVER === 0){ cb(); return; }
  MEET_ERR = 0;
  rpc('sv_meet_get', { p_code: code, p_pass: pass, p_ym: ym }).then(function(r){
    if(r && r.ok && r.tok){
      MEET_SERVER = 1;
      var m = {};
      (r.rows || []).forEach(function(x){ m[x.sid] = m[x.sid] || {}; m[x.sid][x.item + x.box] = 1; });
      MEET_MEM[ym] = m;
      MEET_TOK[ym] = { exp: r.exp, tok: r.tok };
    } else if(MEET_SERVER !== 0){ MEET_ERR = 1; }
    cb();
  }).catch(function(e){
    if(e && (e.status === 404 || e.status === 400)) MEET_SERVER = 0;
    else MEET_ERR = 1;
    cb();
  });
}
/* لو العلامة اتحفظت على الجهاز بس (السيرفر مش راضي يستقبل)، الخادم لازم يشوف ده
   بوضوح بدل ما يفتكر إنه سجّل. شريط + زرار محاولة رفع تاني. */
function meetWarnHide(){ try{ var o = document.getElementById('meet-warn'); if(o && o.parentNode) o.parentNode.removeChild(o); }catch(e){} }
function meetWarnShow(ym){
try{
meetWarnHide();
var d = document.createElement('div');
d.id = 'meet-warn';
d.setAttribute('role','alert');
d.style.cssText = 'position:fixed;z-index:9997;left:8px;right:8px;bottom:8px;background:#8a5a00;color:#fff;padding:10px 12px;border-radius:12px;display:flex;gap:8px;align-items:center;font-family:inherit;box-shadow:0 6px 20px rgba(0,0,0,.25)';
var tx = document.createElement('div');
tx.style.cssText = 'flex:1;font-size:14px';
tx.textContent = 'العلامة اتحفظت على الجهاز ده بس — مش متزامنة مع السيرفر.';
var b = document.createElement('button');
b.type = 'button'; b.id = 'meet-warn-retry';
b.style.cssText = 'background:#fff;color:#8a5a00;border:0;border-radius:8px;padding:8px 12px;font-weight:700;font-family:inherit;cursor:pointer';
b.textContent = 'حاول ترفعها للسيرفر تاني';
b.onclick = function(){ meetRetry(ym); };
d.appendChild(tx); d.appendChild(b);
document.body.appendChild(d);
}catch(e){}
}
function meetRetry(ym){
var b = document.getElementById('meet-warn-retry');
if(b){ b.disabled = true; b.textContent = 'بيحاول…'; }
MEET_SERVER = null; MEET_ERR = 0;
meetLoad(ym, (servant() || {}).code, MEM.amPass, function(){
if(MEET_SERVER !== 1 || !MEET_TOK[ym]){ if(b){ b.disabled = false; b.textContent = 'لسه مش قادر — جرّب تاني'; } return; }
var m = meetAll()[ym] || {}, jobs = [];
Object.keys(m).forEach(function(sid){ Object.keys(m[sid] || {}).forEach(function(key){ if(m[sid][key]) jobs.push({ sid:sid, key:key }); }); });
if(!jobs.length){ meetWarnHide(); return; }
var i = 0, bad = 0;
function next(){
if(i >= jobs.length){
if(!bad){
meetWarnHide();
try{ var a = meetAll(); delete a[ym]; localStorage.setItem(MEET_KEY, JSON.stringify(a)); }catch(e){}
toast('اترفعت للسيرفر');
} else if(b){ b.disabled = false; b.textContent = 'حاول ترفعها للسيرفر تاني'; }
return;
}
var j = jobs[i++];
var item = String(j.key).replace(/[0-9]+$/, '');
var box = +String(j.key).replace(/[^0-9]/g, '');
svMeetSet({ p_code:(servant() || {}).code, p_ym:ym, p_sid:j.sid, p_item:item, p_box:box, p_val:true, p_exp:MEET_TOK[ym].exp, p_tok:MEET_TOK[ym].tok })
.then(function(ok){ if(ok !== true) bad++; next(); })
.catch(function(){ bad++; next(); });
}
next();
});
}
function meetGet(ym, sid, key){
  if(MEET_SERVER === 1){ var mm = MEET_MEM[ym] || {}; return !!((mm[sid] || {})[key]); }
  var m = meetMonth(ym); return !!((m[sid] || {})[key]);
}
function meetSet(ym, sid, key, val, done){
  function fin(){ if(done) done(); }
  if(MEET_SERVER === 1 && MEET_TOK[ym]){
    var item = String(key).replace(/[0-9]+$/, '');
    var box = +String(key).replace(/[^0-9]/g, '');
    svMeetSet({ p_code:(servant() || {}).code, p_ym:ym, p_sid:sid, p_item:item, p_box:box,
      p_val:!!val, p_exp:MEET_TOK[ym].exp, p_tok:MEET_TOK[ym].tok }).then(function(ok){
      if(ok === 'conflict'){ conflictReload('sv'); fin(); return; }
      if(ok !== true){ toast(rejText('ماحصلش الحفظ — جرّب تاني')); fin(); return; }
      var m = MEET_MEM[ym] || (MEET_MEM[ym] = {});
      m[sid] = m[sid] || {};
      if(val) m[sid][key] = 1; else delete m[sid][key];
      fin();
    }).catch(function(err){ toast(errMsg(err)); fin(); });
    return;
  }
  var a = meetAll(); a[ym] = a[ym] || {}; a[ym][sid] = a[ym][sid] || {};
  if(val) a[ym][sid][key] = 1; else delete a[ym][sid][key];
  try{ localStorage.setItem(MEET_KEY, JSON.stringify(a)); }catch(e){}
  meetWarnShow(ym);
  fin();
}
function meetCount(ym, sid, k){
  var n = 0;
  for(var i = 1; i <= MEET_BOXES; i++){ if(meetGet(ym, sid, k + i)) n++; }
  return n;
}
function meetTotals(list, ym){
  var out = { total:{ got:0, max:0 } };
  MEET_ITEMS.forEach(function(it){
    var got = 0, pctSum = 0, cnt = 0;
    (list || []).forEach(function(sv){
      var n = meetCount(ym, sv.id, it.k);
      got += n; pctSum += Math.round(n * 100 / MEET_BOXES); cnt++;
    });
    out[it.k] = { label: it.label, got: got, max: (list || []).length * MEET_BOXES,
      avg: cnt ? Math.round(pctSum / cnt) : 0 };
    out.total.got += got; out.total.max += (list || []).length * MEET_BOXES;
  });
  out.total.avg = out.total.max ? Math.round(out.total.got * 100 / out.total.max) : 0;
  return out;
}
function svSummary(d, ym){
var days = monthFridays(ym);
var __cstS = classStart(AM_STAGE); if(__cstS && __cstS !== LAUNCH_DATE){ days = days.filter(function(x){ return x >= __cstS; }); }
var N = days.length;
var map = {};
(d.rows || []).forEach(function(r){ var dd = String(r.day).slice(0,10); if(days.indexOf(dd) < 0) return; map[r.sid] = map[r.sid] || {}; map[r.sid][dd] = r; });
var recDays = days.filter(function(dd){ return (d.rows || []).some(function(r){ var x = String(r.day).slice(0,10); return x === dd && (r.mass || r.service || r.prep); }); });
var Nr = recDays.length;
function pct(v){ return Nr ? Math.round(v * 100 / Nr) : 0; }
var list = (d.servants || []).map(function(sv){
var m = 0, sv2 = 0, pr = 0;
days.forEach(function(dd){ var r = (map[sv.id] || {})[dd]; if(!r) return; if(r.mass) m++; if(r.service) sv2++; if(r.prep) pr++; });
return { id: sv.id, name: sv.name, cls: sv.class_code || '',
m: m, s: sv2, p: pr, mPct: pct(m), sPct: pct(sv2), pPct: pct(pr) };
});
list.sort(function(a,b){ return (b.mPct - a.mPct) || (b.sPct - a.sPct) || (b.pPct - a.pPct) || String(a.name).localeCompare(String(b.name), 'ar'); });
list.forEach(function(x){ x.mg = meetCount(ym, x.id, 'gen'); x.mp = meetCount(ym, x.id, 'pri'); });
var tM = 0, tS = 0, tP = 0;
list.forEach(function(x){ tM += x.m; tS += x.s; tP += x.p; });
var marks = 0;
(d.rows || []).forEach(function(r){ var dd2 = String(r.day).slice(0,10); if(days.indexOf(dd2) < 0) return; if(r.mass || r.service || r.prep) marks++; });
var denom = Nr * list.length;
return { days: days, recDays: recDays, N: N, Nr: Nr, list: list, totM: tM, totS: tS, totP: tP, marks: marks, firstDay: days[0] || '',
avgM: denom ? Math.round(tM * 100 / denom) : 0,
avgS: denom ? Math.round(tS * 100 / denom) : 0,
avgP: denom ? Math.round(tP * 100 / denom) : 0,
meet: meetTotals(list, ym) };
}
function svNotice(sm, ym){
if(sm.marks) return '';
var mn2 = MONTH_AR[+ym.slice(5,7) - 1] || '';
var d1 = sm.firstDay ? String(+sm.firstDay.slice(8,10)) : '';
return 'لسه مفيش جمعات متسجلة في ' + mn2 + ' — الأرقام هتبدأ من أول جمعة تتسجل فعلًا (مش من ' + (d1 ? ar(d1) + ' ' + mn2 : 'أول جمعة في الشهر') + ').';
}
function meetSummaryHtml(sm, ym){
if(!sm || !sm.meet) return '';
var mt = sm.meet;
var nmM2 = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
function one(v){
return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap">' +
'<b style="font-size:13px">' + ar(v) + ' من ' + ar(MEET_BOXES) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252;margin-top:2px">' + ar(Math.round(v * 100 / MEET_BOXES)) + '%</div></td>';
}
var body = sm.list.map(function(x){
return '<tr><td style="' + nmM2 + '">' + esc(x.name) + '</td>' + one(x.mg || 0) + one(x.mp || 0) + '</tr>';
}).join('');
return '<h2 style="margin:24px 0 9px;font-size:15px">اجتماعات الشهر</h2>' +
'<div class="row" style="gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[0].label) + ': ' + ar(mt.gen.avg) + '%</span>' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[1].label) + ': ' + ar(mt.pri.avg) + '%</span>' +
'<span class="chip">المربعات المتعلّمة: ' + ar(mt.total.got) + ' من ' + ar(mt.total.max) + '</span>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:40%"><col style="width:30%"><col style="width:30%"></colgroup>' +
'<thead><tr><th scope="col" style="background:#f8f4e9;text-align:right;padding:9px;font-size:11.5px">اسم الخادم</th>' +
MEET_ITEMS.map(function(it){ return '<th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">' + esc(it.label) + '</th>'; }).join('') +
'</tr></thead><tbody>' + body + '</tbody></table></div>' +
'<div class="muted" style="margin-top:8px;font-size:11.5px;line-height:1.8">كل بند منفصل: ' + esc(MEET_ITEMS[0].label) + ' و' + esc(MEET_ITEMS[1].label) + ' — ' + ar(MEET_BOXES) + ' مربعات لكل بند في الشهر، والنسبة من ' + ar(MEET_BOXES) + '.</div>';
}
function svSummaryHTML(sm, ym){
var mn = MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4);
var nmS2 = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
function cellHtml(v, p){
return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap"><b style="font-size:13px">' + ar(v) + ' من ' + ar(sm.Nr) + '</b><div style="font-size:10.5px;color:#6b6252;margin-top:2px">' + ar(p) + '%</div></td>';
}
var body = sm.list.map(function(x){
var cn = classInfo(x.cls) ? classInfo(x.cls).name : '';
return '<tr><td style="' + nmS2 + '">' + esc(x.name) + (cn && cn !== 'بدون فصل' ? '<div style="font-size:10px;color:#6b6252;font-weight:700;margin-top:1px">' + esc(cn) + '</div>' : '') + '</td>' +
cellHtml(x.m, x.mPct) + cellHtml(x.s, x.sPct) + cellHtml(x.p, x.pPct) + '</tr>';
}).join('');
var nt = svNotice(sm, ym);
return '<h2 style="margin:24px 0 9px;font-size:15px">ملخص الخدام — ' + esc(mn) + '</h2>' +
(nt ? '<div class="banner blue" style="margin-bottom:10px"><span>ℹ️</span><div>' + esc(nt) + '</div></div>' : '') +
'<div class="row" style="gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
'<span class="chip">الخدام: ' + ar(sm.list.length) + '</span>' +
'<span class="chip">الجمعات: ' + ar(sm.N) + ' · مسجّلة: ' + ar(sm.Nr) + '</span>' +
'<span class="chip green">متوسط القداس: ' + ar(sm.avgM) + '%</span>' +
'<span class="chip green">متوسط الخدمة: ' + ar(sm.avgS) + '%</span>' +
'<span class="chip green">متوسط التحضير: ' + ar(sm.avgP) + '%</span>' +
'<button class="btn small primary" id="am-sum-print">طباعة الملخص / PDF</button>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:37%"><col style="width:21%"><col style="width:21%"><col style="width:21%"></colgroup>' +
'<thead><tr><th scope="col" style="background:#f8f4e9;text-align:right;padding:9px;font-size:11.5px">اسم الخادم</th><th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">القداس</th><th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">الخدمة</th><th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">تحضير الدرس</th></tr></thead>' +
'<tbody>' + body + '</tbody></table></div>' +
'<div class="muted" style="margin-top:8px;font-size:11.5px;line-height:1.8">كل بند بيتحسب لوحده: القداس = اتعلم له «قداس»، الخدمة = اتعلم له «خدمة»، التحضير = اتعلم له «تحضير». النسب من الجمعات المسجّلة في الشهر (' + ar(sm.Nr) + ' من ' + ar(sm.N) + ')، والجمعات اللي مش في التقويم مش محسوبة.</div>';
}
function svPrintHtml(sm, ym){
var mn = MONTH_AR[+ym.slice(5,7) - 1] + ' ' + ym.slice(0,4);
var by = (servant() || {}).name || '';
var stamp = arDate(new Date()) + ' — ' + p2(new Date().getHours()) + ':' + p2(new Date().getMinutes());
var rows = sm.list.map(function(x, i){
var cn = classInfo(x.cls) ? classInfo(x.cls).name : '';
return '<tr><td class="r">' + (i+1) + '</td><td class="nm">' + esc(x.name) + '</td><td class="c sm">' + esc(cn && cn !== 'بدون فصل' ? cn : '—') + '</td>' +
'<td class="c"><b>' + ar(x.m) + '</b><span class="of"> / ' + ar(sm.Nr) + '</span></td><td class="c"><b>' + ar(x.mPct) + '%</b></td>' +
'<td class="c"><b>' + ar(x.s) + '</b><span class="of"> / ' + ar(sm.Nr) + '</span></td><td class="c"><b>' + ar(x.sPct) + '%</b></td>' +
'<td class="c"><b>' + ar(x.p) + '</b><span class="of"> / ' + ar(sm.Nr) + '</span></td><td class="c"><b>' + ar(x.pPct) + '%</b></td>' +
'<td class="c"><b>' + ar(x.mg || 0) + '</b><span class="of"> / ' + ar(MEET_BOXES) + '</span></td><td class="c"><b>' + ar(Math.round((x.mg || 0) * 100 / MEET_BOXES)) + '%</b></td>' +
'<td class="c"><b>' + ar(x.mp || 0) + '</b><span class="of"> / ' + ar(MEET_BOXES) + '</span></td><td class="c"><b>' + ar(Math.round((x.mp || 0) * 100 / MEET_BOXES)) + '%</b></td></tr>';
}).join('');
return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ملخص الخدام — ' + esc(mn) + '</title>' +
'<style>' + fontFaceCss() + '</style>' +
'<style>' +
'@page{size:A4;margin:14mm 12mm}' +
'*{box-sizing:border-box}' +
'body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;color:#22303f;margin:0;padding:18px 20px 26px;background:#fff}' +
'.bar{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}' +
'.bar button{font-family:inherit;font-size:13px;font-weight:800;padding:9px 16px;border-radius:10px;border:1px solid #1f4f8b;background:#1f4f8b;color:#fff;cursor:pointer}' +
'.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #e6dfd0;padding-bottom:12px;margin-bottom:14px}' +
'.hd h1{margin:0;font-size:19px;font-weight:800;letter-spacing:-.2px}' +
'.hd .sub{margin:4px 0 0;font-size:11.5px;color:#5f5748;font-weight:600}' +
'.hd .rt{text-align:left;font-size:10.5px;color:#6b6252;line-height:1.7;font-weight:600}' +
'.kpis{display:flex;gap:8px;margin:0 0 14px}' +
'.kpi{flex:1;border:1px solid #e6dfd0;border-radius:12px;padding:9px 10px;background:#fbf8f0}' +
'.kpi b{display:block;font-size:17px;font-weight:800;color:#1f4f8b}' +
'.kpi span{display:block;font-size:10px;color:#5f5748;font-weight:700;margin-top:2px}' +
'table{width:100%;border-collapse:collapse;font-size:11.5px}' +
'thead th{background:#f4efe2;color:#5f5748;font-size:10.5px;font-weight:800;padding:7px 4px;border-bottom:1px solid #e6dfd0;text-align:center}' +
'thead th.nm-h{text-align:right;padding-inline-start:8px}' +
'tbody td{border-bottom:1px solid #f0ebdf;padding:6px 4px}' +
'tbody tr:nth-child(even) td{background:#fcfaf4}' +
'td.nm{font-weight:700;text-align:right;padding-inline-start:8px}' +
'td.r{text-align:center;font-size:10px;color:#6f6657}' +
'td.c{text-align:center;font-weight:700}' +
'td.sm{font-size:10px;color:#6f6657;font-weight:600}' +
'.of{color:#6f6657;font-weight:600;font-size:10px}' +
'.ntc{border:1px solid #cfdff5;background:#eef4fd;color:#1f4f8b;border-radius:10px;padding:8px 11px;font-size:11px;font-weight:700;margin:0 0 12px}' +
'.note{margin-top:12px;font-size:10px;color:#6f6657;line-height:1.9;border-top:1px solid #e6dfd0;padding-top:9px}' +
'.ft{margin-top:14px;display:flex;justify-content:space-between;font-size:10px;color:#6b6252;font-weight:600}' +
'@media print{.bar{display:none}body{padding:0}}' +
'</style></head><body>' +
'<div class="bar"><button onclick="window.print()">طباعة / حفظ PDF</button></div>' +
'<div class="hd"><div><h1>كنيسة العذراء مريم برك الخيام</h1><p class="sub">مدارس الأحد · ملخص الخدام — ' + esc(mn) + '</p></div>' +
'<div class="rt">الجمعات: ' + ar(sm.N) + ' (مسجّلة ' + ar(sm.Nr) + ')<br>الخدام: ' + ar(sm.list.length) + '<br>madaraesalahad.github.io</div></div>' +
(svNotice(sm, ym) ? '<div class="ntc">' + esc(svNotice(sm, ym)) + '</div>' : '') +
'<div class="kpis">' +
'<div class="kpi"><b>' + ar(sm.N) + '</b><span>' + (sm.N === 1 ? 'جمعة الشهر' : 'جمعات الشهر') + '</span></div>' +
'<div class="kpi"><b>' + ar(sm.list.length) + '</b><span>خدام مسجّلين</span></div>' +
'<div class="kpi"><b>' + ar(sm.avgM) + '%</b><span>متوسط القداس</span></div>' +
'<div class="kpi"><b>' + ar(sm.avgS) + '%</b><span>متوسط الخدمة</span></div>' +
'<div class="kpi"><b>' + ar(sm.avgP) + '%</b><span>متوسط التحضير</span></div>' +
(sm.meet ? '<div class="kpi"><b>' + ar(sm.meet.gen.avg) + '%</b><span>متوسط ' + esc(MEET_ITEMS[0].label) + '</span></div>' +
'<div class="kpi"><b>' + ar(sm.meet.pri.avg) + '%</b><span>متوسط ' + esc(MEET_ITEMS[1].label) + '</span></div>' : '') +
'</div>' +
'<table><thead><tr><th scope="col" style="width:24px">#</th><th scope="col" class="nm-h">اسم الخادم</th><th scope="col">الفصل</th><th scope="col">قداس</th><th scope="col">نسبة القداس</th><th scope="col">خدمة</th><th scope="col">نسبة الخدمة</th><th scope="col">تحضير</th><th scope="col">نسبة التحضير</th>' +
(sm.meet ? '<th scope="col">' + esc(MEET_ITEMS[0].label) + '</th><th scope="col">نسبته</th><th scope="col">' + esc(MEET_ITEMS[1].label) + '</th><th scope="col">نسبته</th>' : '') +
'</tr></thead><tbody>' + rows + '</tbody></table>' +
(sm.meet ? '<div class="note" style="border-top:0;padding-top:0">اجتماعات الشهر: ' + esc(MEET_ITEMS[0].label) + ' و' + esc(MEET_ITEMS[1].label) + ' — ' + ar(MEET_BOXES) + ' مربعات لكل بند، والنسبة من ' + ar(MEET_BOXES) + ' مش من جمعات الشهر.</div>' : '') +
'<div class="note">كل بند محسوب لوحده: القداس = اتعلم له «قداس» في الجمعة. الخدمة = اتعلم له «خدمة» في الجمعة. التحضير = اتعلم له «تحضير» في الجمعة. النسب محسوبة على الجمعات المسجّلة في تقويم الموقع (' + ar(sm.Nr) + ' من ' + ar(sm.N) + ')، والجمعات اللي مش في التقويم مش داخلة في الحساب.</div>' +
'<div class="ft"><span>اتولّد آليًا من موقع مدارس الأحد — ' + esc(stamp) + '</span><span>بواسطة: ' + esc(by) + '</span></div>' +
'</body></html>';
}
function svPrint(sm, ym){
var w = null;
try{ w = window.open('', '_blank'); }catch(e){ w = null; }
if(!w){ toast('المتصفح منع فتح النافذة'); return; }
var html = svPrintHtml(sm, ym);
w.document.open(); w.document.write(html); w.document.close();
}

/* ---------- ترتيب عرض أمناء الخدمة ----------
   عرض بس: مفيش أي تغيير في البيانات ولا في الحفظ.
   الافتراضي ترتيب الفصول (حضانة، أولى وتانية، تالتة ورابعة، خامسة وسادسة)
   وجوّه كل فصل بالاسم A → Z. الاختيار بيتحفظ في localStorage على الجهاز. */
var AM_SORT_KEY = 'ss.amsort.v1';
var AM_CLASS_ORDER = ['nurs', 'g12', 'g34', 'g56'];
function amClassOrder(){ try{ if(CFG && CFG.classes && CFG.classes.length) return CFG.classes.map(function(c){ return c.code; }); }catch(e){} return AM_CLASS_ORDER; }
var AM_SORTS = [['cls', 'الفصل'], ['az', 'الاسم A → Z'], ['za', 'الاسم Z → A'], ['ar', 'الاسم أ → ي'], ['ra', 'الاسم ي → أ']];
function amSortGet(){
try{ var v = localStorage.getItem(AM_SORT_KEY); for(var i = 0; i < AM_SORTS.length; i++){ if(AM_SORTS[i][0] === v) return v; } }catch(e){}
return 'cls';
}
function amSortSet(v){ try{ localStorage.setItem(AM_SORT_KEY, v); }catch(e){} }
function amColl(){ try{ return new Intl.Collator('ar', { numeric:true, sensitivity:'base' }); }catch(e){ return null; } }
function amLatin(x){ return /^[A-Za-z]/.test(String(x == null ? '' : x).replace(/^[\s"'«»\-_.]+/, '')); }
function amSorted(src, mode){
mode = mode || amSortGet();
var out = (src || []).slice();
var col = amColl();
var cmpN = function(a, b){ return col ? col.compare(a, b) : (a < b ? -1 : (a > b ? 1 : 0)); };
if(mode === 'cls'){
out.sort(function(x, y){
var _ord = amClassOrder();
var ix = _ord.indexOf(String(x.class_code || '')), iy = _ord.indexOf(String(y.class_code || ''));
ix = ix < 0 ? 99 : ix; iy = iy < 0 ? 99 : iy;
if(ix !== iy) return ix - iy;
return cmpN(String(x.name || ''), String(y.name || ''));
});
return out;
}
var arabicFirst = (mode === 'ar' || mode === 'ra');
out.sort(function(x, y){
var a = String(x.name || ''), b = String(y.name || '');
var la = amLatin(a), lb = amLatin(b);
if(la !== lb){ var first = arabicFirst ? !la : la; return first ? -1 : 1; }
return cmpN(a, b);
});
if(mode === 'za' || mode === 'ra') out.reverse();
return out;
}
function paintAmanah(p){
MEET_ITEMS[1].label = meetLbl2();
if(!p) return;
var ym = MEM.amMonth || todayISO().slice(0,7);
MEM.amMonth = ym;
p.innerHTML = '<div class="card empty"><div class="i">⏳</div>بيحمّل…</div>';
var wasExp = amTokExpired();
function amUse(d){
if(!d || !d.ok){ MEM.amPass = null; AM_TOK_AT = 0; if(wasExp) toast('التصريح خلص بعد ٨ ساعات — اكتب باسورد الجوكر تاني'); amGate(p); return false; }
var svIds = [];
(d.servants || []).forEach(function(x){ if(x && x.id !== undefined && x.id !== null) svIds.push(String(x.id)); });
var svYr = revYear();
revSync(['servant', 'meet'], svIds, svYr.from, svYr.to);
return true;
}
function amMeet(g){
if(!g || !g.ok || !g.tok) return false;
MEET_SERVER = 1;
var m = {};
(g.rows || []).forEach(function(x){ m[x.sid] = m[x.sid] || {}; m[x.sid][x.item + x.box] = 1; });
MEET_MEM[ym] = m;
MEET_TOK[ym] = { exp:g.exp, tok:g.tok };
return true;
}
/* نداء واحد بيرجّع الشهر + اجتماعات الشهر مع بعض. لو الدالة مش موجودة أو فشلت
   بنرجع للطريق القديم (نداءين) — مفيش طريق مسدود. */
rpc('sv_month_all', { p_code:servant().code, p_pass:MEM.amPass, p_ym:ym }).then(function(r){
if(!r || !r.ok || !r.month) throw { status:404 };
if(!amUse(r.month)) return;
var hadMeet = amMeet(r.meet);
drawAmanah(p, ym, r.month);
if(!hadMeet){
meetLoad(ym, servant().code, MEM.amPass, function(){
if(document.getElementById('am-pane') === p) drawAmanah(p, ym, r.month);
});
}
}).catch(function(){
rpc('sv_month', { p_code:servant().code, p_pass:MEM.amPass, p_ym:ym }).then(function(d){
if(!amUse(d)) return;
drawAmanah(p, ym, d);
meetLoad(ym, servant().code, MEM.amPass, function(){
if(document.getElementById('am-pane') === p) drawAmanah(p, ym, d);
});
}).catch(function(err){ p.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>'; });
});
}
function amAddServant(after){
var opts = '<option value="">بدون فصل</option>' + CFG.classes.map(function(cl){ return '<option value="' + esc(cl.code) + '">' + esc(cl.name) + '</option>'; }).join('');
modal('<h2>ضيف خادم</h2>' +
'<div class="kv" style="margin-top:10px">' +
'<div><span>الاسم</span><input id="am-n" placeholder="اسم الخادم"></div>' +
'<div><span>الموبايل</span><input id="am-ph" dir="ltr" placeholder="01xxxxxxxxx"></div>' +
'<div><span>الفصل</span><select id="am-c" style="width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff">' + opts + '</select></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">هيتولد له كود دخول تلقائي.</div>' +
'<div class="row" style="margin-top:14px;gap:9px"><button class="btn primary" id="am-save">ضيف</button><button class="btn ghost" id="am-cancel">إلغاء</button></div>');
document.querySelector('#am-cancel').onclick = closeModal;
document.querySelector('#am-save').onclick = function(){
var nm = (document.querySelector('#am-n').value || '').trim();
var ph = normPhone(document.querySelector('#am-ph').value || '');
var cc = (document.querySelector('#am-c').value || '');
if(nm.length < 2){ toast('اكتب الاسم'); return; }
if(!phoneOk(ph)){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
var b = document.querySelector('#am-save'); b.disabled = true; b.textContent = 'بيضيف…';
rpc('sv_add', { p_code:servant().code, p_pass:MEM.amPass, p_name:nm, p_phone:ph, p_class:cc }).then(function(r){
b.disabled = false; b.textContent = 'ضيف';
if(!r || !r.ok){ toast(srvErr(r, 'ماحصلش')); return; }
closeModal(); toast('اتضاف — كوده ' + r.code);
if(after) after();
}).catch(function(err){ b.disabled = false; b.textContent = 'ضيف'; toast(errMsg(err)); });
};
}
/* ---------- أعياد ميلاد الخدام بالشهور ----------
   قايمة صغيرة في آخر صفحة أمناء الخدمة: الشهور اللي فيها أعياد ميلاد بس،
   والخدام اللي مسجلين تاريخ ميلاد بس — اللي مالهوش تاريخ مبيظهرش ومش بنخمنه. */
var BD_CACHE = null, BD_KEY = '';
function paintBirthdays(code, pass, stage){
var box = document.querySelector('#am-bd');
if(!box) return;
var k = String(code) + '|' + String(stage);
if(BD_CACHE && BD_KEY === k){ bdRender(box, BD_CACHE); return; }
rpc('sv_birthdays', { p_code: code, p_pass: pass }).then(function(r){
if(!r || !r.ok) return;
BD_CACHE = r.servants || []; BD_KEY = k;
if(document.querySelector('#am-bd') === box) bdRender(box, BD_CACHE);
}).catch(function(){
/* قبل كده الكارت كان بيفضل فاضي من غير أي كلمة لو النداء فشل */
var b2 = document.querySelector('#am-bd');
if(b2) b2.innerHTML = '<div class="muted" style="font-size:12px">مش قادر أجيب أعياد الميلاد دلوقتي — جرّب تحديث الصفحة.</div>';
});
}
/* تاريخ الميلاد لازم يكون تاريخ حقيقي مش شكل تاريخ بس:
   الشهر من ١ لـ ١٢، واليوم موجود في الشهر ده فعلًا (وفبراير ٢٩ في السنة الكبيسة بس).
   أي صف قديم شكله صح ومحتواه مستحيل (زي ١٩٩٠-١٣-٤٠) بيتجاهل بهدوء ومبيظهرش في القايمة. */
function bdValidISO(v){
var b = String(v == null ? '' : v);
if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(b)) return false;
var y = +b.slice(0, 4), m = +b.slice(5, 7), dd = +b.slice(8, 10);
if(y < 1900 || y > 2100) return false;
if(m < 1 || m > 12) return false;
if(dd < 1) return false;
var leap = (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0));
var dim = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
return dd <= dim;
}
function bdRender(box, list){
var by = {};
(list || []).forEach(function(x){
var b = String(x.birth || '');
if(!bdValidISO(b)) return;
var m = +b.slice(5, 7), dd = +b.slice(8, 10);
(by[m] = by[m] || []).push({ name: x.name, day: dd, cls: x.class_code || '' });
});
var months = Object.keys(by).map(Number).sort(function(a, b){ return a - b; });
var head = '<h2 style="margin:0 0 4px;font-size:14px">أعياد ميلاد الخدام بالشهور</h2>';
if(!months.length){
box.innerHTML = head + '<div class="muted" style="font-size:12px">لسه مفيش خادم مسجل تاريخ ميلاده — بيتسجل من صفحة «صفحتي».</div>';
return;
}
var rows = months.map(function(m){
var items = by[m].sort(function(a, b){ return a.day - b.day; }).map(function(x){
var cn = classInfo(x.cls) ? classInfo(x.cls).name : '';
return '<span style="display:inline-block;margin:0 0 2px 10px;font-size:12.5px">' + ar(x.day) + ' — ' + esc(x.name) +
(cn && cn !== 'بدون فصل' ? ' <span class="muted" style="font-size:11px">(' + esc(cn) + ')</span>' : '') + '</span>';
}).join('');
return '<div style="display:flex;gap:8px;align-items:baseline;padding:5px 0;border-top:1px solid var(--line2)">' +
'<span class="chip" style="min-width:58px;text-align:center">' + esc(MONTH_AR[m - 1]) + '</span>' +
'<div style="flex:1;min-width:0;line-height:1.9">' + items + '</div></div>';
}).join('');
box.innerHTML = head + '<div style="font-size:11.5px;color:#6b6252;margin-bottom:2px">الشهور اللي فيها أعياد ميلاد بس — اليوم والاسم والفصل.</div>' + rows;
}
/* ---------- أعياد ميلاد الخدام الأسبوع ده ----------
   كارت في الرئيسية لأي خادم داخل: خدام نفس المرحلة بس اللي عيد ميلادهم
   من السبت للجمعة — بالاسم والفصل ويوم عيد الميلاد، وجنب كل واحد زرار
   واتساب برسالة «كل سنه وانت طيب». مفيش أعياد في الأسبوع = مفيش كارت خالص.
   فلترة المرحلة بتحصل على السيرفر (sv_birthdays_week) مش هنا. */
var SVBD_CACHE = null, SVBD_KEY = '';
var SVBD_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
function svbdWhen(day, inDays){
var d = String(day || '').slice(0, 10);
if(!bdValidISO(d)) return '';
var i = (inDays === null || inDays === undefined || inDays === '') ? -1 : +inDays;
if(i === 0) return 'النهاردة';
if(i === 1) return 'بكرة';
var wd = SVBD_DAYS[new Date(d + 'T12:00:00').getDay()] || '';
return (wd ? wd + ' ' : '') + d.slice(8, 10) + '/' + d.slice(5, 7);
}
function svbdHomeCardHTML(d, s){
var list = ((d && d.list) || []).filter(function(x){
return x && x.name && bdValidISO(String(x.day || ''));
});
if(!list.length) return '';
var mine = null;
list.forEach(function(x){ if(x.is_me === true) mine = x; });
var h = '<div class="card" style="margin-top:16px;padding:14px 16px">';
if(mine){
h += '<div class="banner blue" style="margin:0 0 12px"><span aria-hidden="true">🎉</span><div>' +
'<b>كل سنه وانت طيب</b><div style="margin-top:2px;font-size:13px">' + esc(mine.name) + '</div></div></div>';
}
h += '<div style="display:flex;align-items:center;gap:8px;margin:0 0 4px"><span aria-hidden="true">🎂</span>' +
'<b style="font-size:14px">أعياد ميلاد الخدام الأسبوع ده</b></div>' +
'<div class="muted" style="font-size:11.5px;margin:0 0 8px">من السبت للجمعة — ابعتله «كل سنه وانت طيب» على واتساب.</div>' +
'<div style="border:1px solid var(--line2);border-radius:12px;background:#fff;overflow:hidden">' + list.map(function(x){
var nm = String(x.name || '');
var cn = classInfo(x.class_code) ? classInfo(x.class_code).name : '';
var ph = egIntl(x.phone).replace('+', '');
var act = ph
? '<a class="btn small" href="https://wa.me/' + ph + '?text=' + encodeURIComponent('كل سنه وانت طيب') + '" target="_blank" rel="noopener" style="text-decoration:none;padding:6px 12px;font-size:12px;white-space:nowrap">واتساب</a>'
: '<span class="muted" style="font-size:11px">مفيش رقم</span>';
return '<div class="missrow"><span class="mn">' + esc(nm) +
(cn && cn !== 'بدون فصل' ? ' <span class="muted" style="font-size:11px">(' + esc(cn) + ')</span>' : '') +
'<span class="bd">' + esc(svbdWhen(x.day, x.in_days)) + '</span></span>' + act + '</div>';
}).join('') + '</div></div>';
return h;
}
function paintServantWeek(s){
var box = document.querySelector('#svbd');
if(!box) return;
box.innerHTML = '';
if(!s || !s.code) return;
if(SVBD_CACHE && SVBD_KEY === s.code){ box.innerHTML = svbdHomeCardHTML(SVBD_CACHE, s); return; }
rpc('sv_birthdays_week', { p_code: s.code }).then(function(r){
if(!r || !r.ok) return;
SVBD_CACHE = r; SVBD_KEY = s.code;
var b = document.querySelector('#svbd');
if(b) b.innerHTML = svbdHomeCardHTML(r, s);
}).catch(function(){
var b2 = document.querySelector('#svbd');
if(b2) b2.innerHTML = '<div class="muted" style="font-size:12px">مش قادر أجيب أعياد الميلاد — جرّب تحديث الصفحة.</div>';
});
}
function drawAmanah(p, ym, d){
var dRef = d;
var isDemo = (servant() && servant().class_code === 'demo');
var isDm = function(s){ return s && (s.class_code === 'demo' || String(s.code || '').toUpperCase() === 'DEMO01'); };
var list = (d.servants || []).filter(function(s){ return isDemo || !isDm(s); });
var all = monthFridays(ym);
var F = [['mass','قداس'],['service','خدمة'],['prep','تحضير']];
var days = all;
var N = all.length;
var CW = 44, NW = 120, RCW = 78;
var map = {};
(d.rows || []).forEach(function(r){
var day = String(r.day).slice(0, 10);
map[r.sid] = map[r.sid] || {};
map[r.sid][day] = r;
});
var nmS = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:800;font-size:12.5px;line-height:1.3;white-space:normal;word-break:break-word';
var hdS = 'background:#f8f4e9;padding:7px 2px;font-size:11px;font-weight:800;color:#6f6657;text-align:center;white-space:normal;line-height:1.2;border-inline-start:1px solid var(--line2)';
var sbS = 'background:#fbf8f0;padding:6px 1px;font-size:9.5px;font-weight:700;color:#6b6252;text-align:center;white-space:normal;line-height:1.15;word-break:break-word';
function cell(sid, day, f, on){
/* صفحة أمناء الخدمة مفتوحة لأي جمعة في الشهر — اللي عدّت واللي لسه مجتش (قرار كيرلس ١٧/١٢). مسار المخدومين مش متأثر. */
return '<td style="padding:6px 0;text-align:center;border-top:1px solid var(--line2)">' +
'<button class="pill" data-sid="' + sid + '" data-f="' + f + '" data-d="' + day + '" aria-label="' + (f==='mass'?'قداس':f==='service'?'خدمة':'تحضير') + '" ' +
'style="display:flex;align-items:center;justify-content:center;margin:0 auto;box-sizing:border-box;width:30px;height:30px;padding:0;border-radius:50%;font-size:14px;font-weight:900;line-height:1;' +
(on ? 'background:#e8f5ec;border-color:#bfe3ca;color:#1f6b3b;' : 'background:#fff;color:#c9c1b2;') +
'">' + (on ? '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" style="display:block"><path d="M12 3.2v17.6M7.2 8.6h9.6" stroke="#111" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>' : '') + '</button></td>';
}
var grid =
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:' + (NW + days.length * F.length * CW) + 'px;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:' + NW + 'px">' + days.map(function(){ var s = ''; for(var q = 0; q < F.length; q++){ s += '<col style="width:' + CW + 'px">'; } return s; }).join('') + '</colgroup>' +
'<thead><tr>' +
'<th scope="col" rowspan="2" style="' + nmS + 'background:#f8f4e9;z-index:5">اسم الخادم</th>' +
days.map(function(dd){ return '<th scope="col" colspan="' + F.length + '" style="' + hdS + '">' + friLabel(dd) + '</th>'; }).join('') +
'</tr><tr>' +
days.map(function(){ return F.map(function(x){ return '<th scope="col" style="' + sbS + '">' + x[1] + '</th>'; }).join(''); }).join('') +
'</tr></thead><tbody id="amb"></tbody></table></div>';
p.innerHTML =
'<div class="banner blue"><span>🙋</span><div>علّم لكل خادم في كل جمعة تلات حاجات منفصلة: قداس، خدمة، تحضير الدرس — وكل واحدة بتتحسب لوحدها في الملخص اللي تحت.</div></div>' +
'<div class="row" style="margin-bottom:10px;align-items:center;gap:8px;flex-wrap:wrap">' +
'<select id="am-m" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
MONTH_AR.map(function(nm2, i2){ return '<option value="' + p2(i2 + 1) + '"' + (+ym.slice(5, 7) === i2 + 1 ? ' selected' : '') + '>' + nm2 + '</option>'; }).join('') +
'</select>' +
'<select id="am-y" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' + wkYearOpts(ym) + '</select>' +
'<select id="am-sort" aria-label="ترتيب الأسماء" title="ترتيب الأسماء" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;background:#fff">' +
AM_SORTS.map(function(s2){ return '<option value="' + s2[0] + '"' + (amSortGet() === s2[0] ? ' selected' : '') + '>' + esc(s2[1]) + '</option>'; }).join('') +
'</select>' +
'<span class="muted">' + friCountTxt(N) + ' في الشهر</span>' +
'</div>' +
(days.length ? grid : '<div class="card empty"><div class="i">📅</div>مفيش جمعات في الشهر ده</div>') +
'<div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap">' +
'<button class="btn small primary" id="am-add">+ ضيف خادم</button>' +
'<button class="btn small ghost" id="am-ex">تصدير الشهر (CSV)</button>' +
'<label class="btn small ghost" for="am-file" style="cursor:pointer;margin:0">استيراد خدام (إكسل)</label>' +
'<input type="file" id="am-file" aria-label="ملف استيراد الخدام" accept=".xlsx,.xls,.csv" class="filehide">' +
'</div>' +
'<div id="am-meet" style="margin-top:18px"></div>' +
'<div id="am-rep" style="margin-top:18px"></div>' +
'<div id="am-bd" style="margin-top:18px"></div>';
function rows(){
var tb = document.querySelector('#amb');
if(!tb) return;
if(!list.length){ tb.innerHTML = '<tr><td colspan="' + (1 + days.length * F.length) + '" class="muted" style="padding:14px">مفيش خدام مسجلين</td></tr>'; return; }
tb.innerHTML = amSorted(list).map(function(sv){
var cn = classInfo(sv.class_code).name;
var row = '<tr><td style="' + nmS + '">' + esc(sv.name) + (cn && cn !== 'بدون فصل' ? '<div style="font-size:10px;color:#6b6252;font-weight:700;margin-top:1px">' + esc(cn) + '</div>' : '') + '</td>';
days.forEach(function(dd){
var r = (map[sv.id] || {})[dd] || {};
F.forEach(function(x){ row += cell(sv.id, dd, x[0], !!r[x[0]]); });
});
return row + '</tr>';
}).join('');
var btns = document.querySelectorAll('#amb button[data-f]');
for(var i = 0; i < btns.length; i++){
btns[i].onclick = function(){
var btn = this;
var sid = btn.getAttribute('data-sid'), f = btn.getAttribute('data-f'), dd = btn.getAttribute('data-d');
var cur = !!(((map[sid] || {})[dd] || {})[f]);
svSet({ p_code:servant().code, p_pass:MEM.amPass, p_sid:sid, p_day:dd, p_field:f, p_val:!cur }).then(function(ok){
if(ok === 'conflict'){ conflictReload('sv'); return; }
if(ok !== true){ toast(rejText('ماحصلش الحفظ — جرّب تاني')); return; }
map[sid] = map[sid] || {};
map[sid][dd] = map[sid][dd] || { sid:sid, day:dd };
map[sid][dd][f] = !cur;
rows(); report();
}).catch(function(err){ toast(errMsg(err)); });
};
}
}
function paintMeet(){
var box = document.querySelector('#am-meet');
if(!box) return;
if(!list.length){ box.innerHTML = ''; return; }
var nmM = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
function sq(sid, key, on){
return '<button class="pill" data-msid="' + sid + '" data-mkey="' + key + '" type="button" style="display:inline-flex;align-items:center;justify-content:center;margin:0 2px;box-sizing:border-box;width:30px;height:30px;padding:0;border-radius:8px;font-size:13px;font-weight:900;line-height:1;' +
(on ? 'background:#e8f5ec;border-color:#bfe3ca;color:#1f6b3b;' : 'background:#fff;color:#c9c1b2;') + '">' + (on ? '✔' : '') + '</button>';
}
var body = amSorted(list).map(function(sv){
return '<tr><td style="' + nmM + '">' + esc(sv.name) + '</td>' + MEET_ITEMS.map(function(it){
var cells = '', n = 0;
for(var i = 1; i <= MEET_BOXES; i++){ var on = meetGet(ym, sv.id, it.k + i); if(on) n++; cells += sq(sv.id, it.k + i, on); }
return '<td style="text-align:center;padding:8px 4px;border-top:1px solid var(--line2);white-space:nowrap">' + cells +
'<div style="font-size:10.5px;color:#6b6252;margin-top:3px">' + ar(n) + ' من ' + ar(MEET_BOXES) + ' · ' + ar(Math.round(n * 100 / MEET_BOXES)) + '%</div></td>';
}).join('') + '</tr>';
}).join('');
var mt = meetTotals(list, ym);
box.innerHTML =
'<h2 style="margin:0 0 4px;font-size:15px">اجتماعات الشهر — ' + MONTH_AR[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4) + '</h2>' +
'<div class="muted" style="margin:0 0 9px;font-size:11.5px">بندين منفصلين، وكل بند ليه ' + ar(MEET_BOXES) + ' مربعات في الشهر — دوس على المربع لما الخادم يحضر.</div>' +
'<div class="row" style="gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[0].label) + ': ' + ar(mt.gen.avg) + '%</span>' +
'<span class="chip green">متوسط ' + esc(MEET_ITEMS[1].label) + ': ' + ar(mt.pri.avg) + '%</span>' +
'<span class="chip">المربعات المتعلّمة: ' + ar(mt.total.got) + ' من ' + ar(mt.total.max) + '</span>' +
'</div>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:40%"><col style="width:30%"><col style="width:30%"></colgroup>' +
'<thead><tr><th scope="col" style="' + nmM + 'background:#f8f4e9;z-index:5">اسم الخادم</th>' +
MEET_ITEMS.map(function(it){ return '<th scope="col" style="background:#f8f4e9;padding:9px 2px;font-size:11.5px">' + esc(it.label) + '</th>'; }).join('') +
'</tr></thead><tbody>' + body + '</tbody></table></div>' +
'<div class="' + (MEET_ERR ? 'banner wine' : 'muted') + '" style="margin-top:8px;font-size:11.5px;line-height:1.8">' +
esc(MEET_ERR ? 'مش قادر أجيب مربعات الاجتماعات من السيرفر دلوقتي — اللي تحت ممكن يكون ناقص، وعلامتك ممكن متظهرش. جرّب تحديث الصفحة.'
: (MEET_SERVER === 1 ? 'البنود دي بتتحفظ على السيرفر، وبتظهر لأي حد بيدخل الصفحة من أي جهاز.' : MEET_NOTE)) + '</div>';
var bs = box.querySelectorAll('button[data-mkey]');
for(var i = 0; i < bs.length; i++){
bs[i].onclick = function(){
var sid = this.getAttribute('data-msid'), key = this.getAttribute('data-mkey');
var v = !meetGet(ym, sid, key);
this.disabled = true;
meetSet(ym, sid, key, v, function(){ report(); });
};
}
}
function report(){
var box = document.querySelector('#am-rep');
if(!box) return;
if(!N || !list.length){ box.innerHTML = ''; return; }
var nmR = 'position:sticky;inset-inline-start:0;background:#fff;z-index:3;text-align:right;padding:9px 9px;font-weight:700;font-size:12px;white-space:normal;word-break:break-word';
/* المقام = الجمعات اللي فيها تسجيل فعلًا (نفس قاعدة ملخص الخدام) — الجمعات الجاية
   بتفضل أعمدة فاضية ومش بتدخل في المقام */
var recDays = all.filter(function(dd){
for(var i = 0; i < list.length; i++){
var r0 = (map[list[i].id] || {})[dd];
if(r0 && (r0.mass || r0.service || r0.prep)) return true;
}
return false;
});
var Nr2 = recDays.length;
var body = amSorted(list).map(function(sv){
var c = { mass:0, service:0, prep:0 };
recDays.forEach(function(dd){ var r = (map[sv.id] || {})[dd]; if(r){ F.forEach(function(x){ if(r[x[0]]) c[x[0]]++; }); } });
function one(v){
if(!Nr2) return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap"><b style="font-size:13px">—</b><div style="font-size:10.5px;color:#6b6252;margin-top:2px">مفيش جمعات مسجلة</div></td>';
return '<td style="text-align:center;padding:10px 4px;border-top:1px solid var(--line2);white-space:nowrap">' +
'<b style="font-size:13px">' + ar(v) + ' من ' + ar(Nr2) + '</b>' +
'<div style="font-size:10.5px;color:#6b6252;margin-top:2px">' + ar(Math.round(v * 100 / Nr2)) + '%</div></td>';
}
return '<tr><td style="' + nmR + '">' + esc(sv.name) + '</td>' + F.map(function(x){ return one(c[x[0]]); }).join('') + '</tr>';
}).join('');
box.innerHTML =
'<h2 style="margin:0 0 9px;font-size:15px">تقرير ' + MONTH_AR[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4) + '</h2>' +
'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:14px;background:#fff">' +
'<table class="t" style="table-layout:fixed;width:100%;min-width:0;border-collapse:separate;border-spacing:0">' +
'<colgroup><col style="width:' + NW + 'px">' + F.map(function(){ return '<col style="width:' + RCW + 'px">'; }).join('') + '</colgroup>' +
'<thead><tr><th scope="col" style="' + nmS + 'background:#f8f4e9;z-index:5">الاسم</th>' + F.map(function(x){ return '<th scope="col" style="' + sbS + 'background:#f8f4e9;font-size:10.5px;padding:8px 2px">' + x[1] + '</th>'; }).join('') + '</tr></thead>' +
'<tbody>' + body + '</tbody></table></div>';
var sm = svSummary(dRef, ym);
box.innerHTML += svSummaryHTML(sm, ym);
paintMeet();
var pb = document.querySelector('#am-sum-print');
if(pb) pb.onclick = function(){ svPrint(sm, ym); };
}
rows(); report();
try{ paintBirthdays(servant().code, MEM.amPass, AM_STAGE); }catch(e){}
var ms = document.querySelector('#am-m'), ys = document.querySelector('#am-y');
function setYM(){ var m3 = ms ? ms.value : ym.slice(5, 7), y3 = ys ? ys.value : ym.slice(0, 4); MEM.amMonth = y3 + '-' + m3; MEM.amPage = 0; paintAmanah(p); }
if(ms) ms.onchange = setYM;
if(ys) ys.onchange = setYM;
var srt = document.querySelector('#am-sort');
if(srt) srt.onchange = function(){ amSortSet(srt.value); rows(); paintMeet(); };
document.querySelector('#am-add').onclick = function(){ amAddServant(function(){ paintAmanah(p); }); };
document.querySelector('#am-ex').onclick = function(){
var head = ['الاسم', 'الكود', 'الموبايل'];
all.forEach(function(dd){ F.forEach(function(x){ head.push(friLabel(dd) + ' - ' + x[1]); }); });
for(var mi = 1; mi <= MEET_BOXES; mi++) head.push(MEET_ITEMS[0].label + ' ' + mi);
for(var mj = 1; mj <= MEET_BOXES; mj++) head.push(MEET_ITEMS[1].label + ' ' + mj);
var out = [head];
list.forEach(function(sv){
var r = [sv.name, sv.code || '', sv.phone || ''];
all.forEach(function(dd){
var rr = (map[sv.id] || {})[dd] || {};
F.forEach(function(x){ r.push(rr[x[0]] ? '✔' : ''); });
});
for(var mi = 1; mi <= MEET_BOXES; mi++) r.push(meetGet(ym, sv.id, MEET_ITEMS[0].k + mi) ? '✔' : '');
for(var mj = 1; mj <= MEET_BOXES; mj++) r.push(meetGet(ym, sv.id, MEET_ITEMS[1].k + mj) ? '✔' : '');
out.push(r);
});
download('أمناء-الخدمة-' + ym + '.csv', '\ufeff' + out.map(function(r){ return r.map(csvEsc).join(','); }).join('\r\n'));
toast('اتنزّل');
};
document.querySelector('#am-file').onchange = function(e){
var f = e.target.files && e.target.files[0];
if(!f) return;
if(typeof XLSX === 'undefined'){ ensureXLSX(function(ok){ if(ok){ e.target.dispatchEvent(new Event('change')); } else toast('مفيش نت لتحميل مكتبة الإكسل — جرّب بعد ما النت يرجع'); }); return; }
var rd = new FileReader();
rd.onload = function(ev){
var recs = [];
try{
var wb = XLSX.read(new Uint8Array(ev.target.result), { type:'array' });
wb.SheetNames.forEach(function(sn){
var rs = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header:1, raw:true, defval:'' });
if(!rs.length) return;
var head = rs[0].map(function(h){ return String(h || '').replace(/^\ufeff/, '').trim(); });
var iN = -1, iP = -1, iC = -1;
head.forEach(function(h, i){
if(/اسم|name/i.test(h)) iN = i;
else if(/موبايل|تليفون|هاتف|phone|mobile/i.test(h)) iP = i;
else if(/فصل|class/i.test(h)) iC = i;
});
if(iN < 0) return;
for(var r = 1; r < rs.length; r++){
var nm = String(rs[r][iN] || '').trim();
if(!nm) continue;
var ph = iP >= 0 ? String(rs[r][iP] || '').replace(/[^0-9]/g, '') : '';
var cn = iC >= 0 ? String(rs[r][iC] || '').trim() : '';
var cc = '', cn2 = nrm(cn);
CFG.classes.forEach(function(cl){ if(cn2 && (cn2 === nrm(cl.name) || cn2.indexOf(nrm(cl.name)) >= 0)) cc = cl.code; });
if(!cc && cn2){
if(/حضان/.test(cn2)) cc = 'nurs';
else if(/اولي|اول/.test(cn2)) cc = 'g12';
else if(/تالت|ثالث/.test(cn2)) cc = 'g34';
else if(/خامس|سادس/.test(cn2)) cc = 'g56';
}
recs.push({ name:nm, phone:ph, cls:cc });
}
});
}catch(err){ toast('الملف مش مقروء'); return; }
if(!recs.length){ toast('مفيش أسماء في الملف'); return; }
askConfirm('استيراد خدام', 'هيتم إضافة ' + ar(recs.length) + ' خادم من الملف. اللي موجود بنفس الاسم والرقم هيتساب.', 'استورد', function(){
var i = 0, added = 0, skipped = 0, failed = 0;
(function next(){
if(i >= recs.length){
var msg = 'اتضاف ' + ar(added);
if(skipped) msg += '، واتخطّى ' + ar(skipped);
if(failed) msg += '، وفشل ' + ar(failed) + ' (مشكلة اتصال)';
toast(msg); paintAmanah(p); return; }
var r0 = recs[i++];
rpc('sv_add', { p_code:servant().code, p_pass:MEM.amPass, p_name:r0.name, p_phone:r0.phone, p_class:r0.cls }).then(function(r){
if(r && r.ok) added++; else skipped++;
next();
}).catch(function(){ failed++; next(); });
})();
});
};
rd.readAsArrayBuffer(f);
e.target.value = '';
};
}
/* النقاط = أوتوماتيك (متوسط نسب القداس والتونية والخدمة) + اليدوي اللي الخادم كتبه.
   اليدوي إضافة مش بديل: طفل عنده نسبة كاملة + نقطة يدوية يبقى فوق اللي معندوش نقط يدوية.
   الصفر اليدوي بيتخزن «0.0» عشان يتفرّق عن «مفيش نقاط متسجلة» — والاتنين بيضيفوا صفر. */
function autoPoints(st, hs){
var h = (hs && hs[st && st.id]) || { m:0, t:0, s:0, n:0 };
return Math.round(((h.m || 0) + (h.t || 0) + (h.s || 0)) / 3);
}
function manualPoints(st){
var raw = (st && st.points);
var txt = (raw === null || raw === undefined) ? '' : String(raw).trim();
if(txt === '0.0') return 0;
if(txt !== '' && isFinite(Number(txt))) return Number(txt);
return 0;
}
function effPoints(st, hs){ return autoPoints(st, hs) + manualPoints(st); }
function friWord(n){ n = +n || 0; if(n === 0) return 'مفيش جمع'; if(n === 1) return 'جمعة واحدة'; if(n === 2) return 'جمعتين'; if(n >= 3 && n <= 10) return ar(n) + ' جمعات'; return ar(n) + ' جمعة'; }
function kidN(n, fmt){ n = +n || 0; return n === 2 ? 'مخدومين' : (fmt ? fmt(n) : ar(n)) + ' مخدوم'; }
function kidWord(n){ n = +n || 0; if(n === 0) return 'مفيش مخدومين'; if(n === 1) return 'مخدوم واحد'; if(n === 2) return 'مخدومين'; if(n >= 3 && n <= 10) return ar(n) + ' مخدومين'; return ar(n) + ' مخدوم'; }
function recordedFridays(days, mm, list){
return (days || []).filter(function(d){
for(var i = 0; i < (list || []).length; i++){
var w = (mm[list[i].id] || {})[d];
if(w && (w.m || w.t || w.s)) return true;
}
return false;
});
}
function honorStats(){
var ym = MEM.weekMonth || todayISO().slice(0,7);
var days = monthFridays(ym), mm = weeklyMap(), out = {};
var __cstH = classStart(MEM.cls);
if(__cstH) days = days.filter(function(x){ return x >= __cstH; });
var list = MEM.data.students || [];
/* النسبة بتتحسب على الجمعات اللي اتسجلت فعلًا — زي التقرير المطبوع بالظبط.
   الجمعات اللي لسه مجتش أو مفيهاش تسجيل خالص مش بتتحسب صفر. */
var rec = recordedFridays(days, mm, list);
list.forEach(function(st){
/* مقام كل مخدوم بيبدأ من تاريخ تسجيله: الطفل اللي اتضاف بعد آخر جمعة مسجلة
   ما ينفعش تتحسب عليه جمعات كان لسه مش موجود فيها (كان بيطلع 0٪). */
var since = String(st.created_at || '').slice(0, 10);
var recS = since ? rec.filter(function(d){ return d >= since; }) : rec;
var n = recS.length;
var c = { m:0, t:0, s:0 };
recS.forEach(function(d){ var w = (mm[st.id] || {})[d]; if(w){ if(w.m) c.m++; if(w.t) c.t++; if(w.s) c.s++; } });
/* n = 0 معناها مفيش جمعات تتحسب عليه → null (تتعرض «—») مش صفر */
out[st.id] = { m: n ? Math.round(c.m*100/n) : null, t: n ? Math.round(c.t*100/n) : null, s: n ? Math.round(c.s*100/n) : null, n: n };
});
return out;
}
/* ---------- لوحة الشرف ---------- */
function pctTxt(v){ return (v === null || v === undefined) ? '—' : (ar(v) + '%'); }
function paintHonor(p){
if(!MEM.data) return;
var list = (MEM.data.students||[]).slice();
var hs = honorStats();
list.sort(function(a,b){
return (effPoints(b,hs) - effPoints(a,hs)) ||
((hs[b.id]?hs[b.id].m:0) - (hs[a.id]?hs[a.id].m:0)) ||
((hs[b.id]?hs[b.id].t:0) - (hs[a.id]?hs[a.id].t:0));
});
if(!list.length){ p.innerHTML = '<div class="card empty"><div class="i">🧒</div>مفيش مخدومين</div>'; return; }
p.innerHTML = '<div class="banner blue"><span>🏆</span><div>الترتيب بالنقاط، وبعدها نسبة القداس وتونية / إيشارب والخدمة. النسب بتتحسب أوتوماتيك من «المتابعة الأسبوعية».</div></div>' +
'<div class="podium">' + list.map(function(st, i){
return '<div class="rankrow">' +
'<div class="n' + (i===0?' g1':'') + '">' + ar(i+1) + '</div>' +
'<div class="nm">' + esc(st.name) +
'<div class="sub">قداس ' + pctTxt(hs[st.id] ? hs[st.id].m : null) + ' · تونية / إيشارب ' + pctTxt(hs[st.id] ? hs[st.id].t : null) + ' · خدمة ' + pctTxt(hs[st.id] ? hs[st.id].s : null) + ' · ' + ((hs[st.id]&&hs[st.id].n) ? ('من ' + friWord(hs[st.id].n)) : 'لسه مفيش جمعات من تسجيله') + '</div></div>' +
'<div class="sc">' + ar(effPoints(st,hs)) + ' نقطة</div>' +
'<button class="btn small ghost" data-p="' + st.id + '">تعديل النقاط</button></div>';
}).join('') + '</div>';
$$('#pane button[data-p]').forEach(function(b){
b.onclick = function(){
var st = list.filter(function(x){ return x.id === b.getAttribute('data-p'); })[0];
withEdit(function(){ pointsForm(st); });
};
});
}
function pointsForm(st){
modal('<h2>نقاط ' + esc(st.name) + '</h2>' +
'<div class="kv" style="margin-top:10px">' +
'<div><span>النقاط</span><input id="p-points" type="number" step="0.5" value="' + esc(st.points === '0.0' ? 0 : (st.points || 0)) + '"></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">النسب (قداس / تونية / خدمة) بتتحسب لوحدها من المتابعة الأسبوعية. لو كتبت 0، النقاط هتتصفّر فعلًا.</div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="p-save">حفظ</button>' +
'<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
$('#p-save').onclick = function(){
var pv = parseFloat($('#p-points').value);
if(!isFinite(pv) || pv < 0 || pv > 100){ toast('النقاط لازم رقم من 0 لـ 100'); return; }
var btn = $('#p-save'); btn.disabled = true; btn.textContent = 'بيحفظ…';
/* student_save بتدمج: الحقل الغايب بيفضل زي ما هو، والحقل المبعوت فاضي بيتمسح.
   فبنبعت id + points بس، والاسم كمان لو موجود فعلًا (حقل فاضي مش بنبعته خالص). */
var obj = { id: st.id, points: (pv === 0 ? '0.0' : String(pv)) };
if(st.name && String(st.name).trim()) obj.name = String(st.name).trim();
qSave('student_save', secArg({ p_code:servant().code, p_class:MEM.cls, p_edit:'', p_token:MEM.edit, p_device:devId(), p_student:obj, p_section:(isSplitCls() ? MEM.section : 'all') })).then(function(r){
btn.disabled = false; btn.textContent = 'حفظ';
if(r === 'conflict'){ closeModal(); conflictReload(); return; }
if(r === 'retry') toast('اتحفظ على جهازك — هيترفع لما النت يرجع');
else if(r === 'reject') toast(rejText('ماحصلش الحفظ — جرّب تاني', r));
else if(r === 'future'){ /* الرسالة اتقالت خلاص */ }
else toast('اتحفظ');
closeModal(); MEM.data = null; loadClass();
});
};
}
/* ---------- استيراد وتصدير ---------- */
function csvEsc(v){ var s=String(v==null?'':v); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; }
function download(name, text, mime){
/* جوه الأبلكيشن: نروح للبريدج مباشرة بدل الشيم — Blob/`download` مش مضمونين هناك */
if(window.AndroidHost){ try{ var m = mime || (text && text.type) || '';
if(text && typeof text.arrayBuffer === 'function'){ text.arrayBuffer().then(function(ab){ var b=new Uint8Array(ab), s='', CH=0x8000, i;
for(i=0;i<b.length;i+=CH){ s+=String.fromCharCode.apply(null,b.subarray(i,i+CH)); }
try{ AndroidHost.saveBase64(name,m,btoa(s)); }catch(e){ toast('مش قادر أحفظ الملف على الجهاز — جرّب تاني'); } }); }
else { try{ AndroidHost.saveText(name,m,String(text==null?'':text)); }catch(e){ toast('مش قادر أحفظ الملف على الجهاز — جرّب تاني'); } }
return; }catch(e){ toast('مش قادر أحفظ الملف على الجهاز — جرّب تاني'); } }
var blob = new Blob([text], { type: mime || 'text/csv;charset=utf-8;' });
var url = URL.createObjectURL(blob);
var a = document.createElement('a');
a.href = url; a.download = name; a.style.display='none';
document.body.appendChild(a); a.click();
setTimeout(function(){ URL.revokeObjectURL(url); if(a.parentNode) a.parentNode.removeChild(a); }, 2000);
}
function exportStudents(){
var cols = [['name','الاسم'],['section','القسم'],['birth','تاريخ الميلاد'],['school_year','السنة الدراسية'],['address','العنوان'],
['phone','موبايل الولد'],['phone_father','موبايل الأب'],['phone_mother','موبايل الأم'],
['job_father','وظيفة الأب'],['job_mother','وظيفة الأم'],['siblings','الأخوات'],['siblings_births','تواريخ ميلاد الأخوات'],
['confessor','أب اعتراف الولد'],['confessor_father','أب اعتراف الأب'],['confessor_mother','أب اعتراف الأم'],
['notes','ملاحظات'],['points','النقاط']];
var rows = [cols.map(function(c){ return c[1]; })];
var hs = honorStats();
(MEM.data.students||[]).forEach(function(st){
rows.push(cols.map(function(c){
if(c[0]==='birth') return fmtDate(st.birth);
if(c[0]==='section') return st.section ? (secInfo(st.section).name || '') : '';
/* '0.0' علامة داخلية معناها «الخادم كتب صفر بنفسه» — في الملف بتظهر ٠ عادي */
if(c[0]==='points') return String(st.points) === '0.0' ? 0 : (st.points==null ? '' : st.points);
return st[c[0]]==null?'':st[c[0]];
}));
});
download('مخدومين-' + classInfo(MEM.cls).name + '-' + (MEM.weekMonth || todayISO().slice(0,7)) + '.csv', '\ufeff' + rows.map(function(r){ return r.map(csvEsc).join(','); }).join('\r\n'));
}
function normDate(v){
if(v == null || v === '') return '';
function ok(y, m, d){
if(!(y >= 1900 && y <= 2200)) return '';
if(!(m >= 1 && m <= 12)) return '';
if(!(d >= 1 && d <= 31)) return '';
var dt = new Date(y, m-1, d);
if(dt.getFullYear() !== y || dt.getMonth() !== m-1 || dt.getDate() !== d) return '';
return y + '-' + p2(m) + '-' + p2(d);
}
function yy(n){ if(n >= 100) return n; return n < 70 ? 2000 + n : 1900 + n; }
if(Object.prototype.toString.call(v) === '[object Date]'){
if(isNaN(v.getTime())) return '';
return ok(v.getFullYear(), v.getMonth()+1, v.getDate());
}
if(typeof v === 'number'){
var d0 = new Date(Math.round((v - 25569) * 86400 * 1000));
if(isNaN(d0)) return '';
return ok(d0.getUTCFullYear(), d0.getUTCMonth()+1, d0.getUTCDate());
}
var s = String(v).trim();
if(/[\u0660-\u0669\u06F0-\u06F9]/.test(s)){
s = s.replace(/[\u0660-\u0669]/g, function(ch){ return String(ch.charCodeAt(0) - 0x0660); })
.replace(/[\u06F0-\u06F9]/g, function(ch){ return String(ch.charCodeAt(0) - 0x06F0); });
}
var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
if(m) return ok(+m[1], +m[2], +m[3]);
/* سنة الأول بفاصل / أو . (نفس اللي إكسل بيصدّره كنص) */
m = s.match(/^(\d{4})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})$/);
if(m) return ok(+m[1], +m[2], +m[3]);
m = s.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/);
if(m) return ok(+m[3], +m[2], +m[1]);
m = s.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2})$/);
if(m) return ok(yy(+m[3]), +m[2], +m[1]);
var MON = {jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
m = s.match(/^(\d{1,2})[\s\-\/.,]+([A-Za-z]{3,9})[\s\-\/.,]+(\d{2,4})$/);
if(m && MON[m[2].toLowerCase()]) return ok(yy(+m[3]), MON[m[2].toLowerCase()], +m[1]);
m = s.match(/^([A-Za-z]{3,9})[\s\-\/.,]+(\d{1,2})[\s\-\/.,]+(\d{2,4})$/);
if(m && MON[m[1].toLowerCase()]) return ok(yy(+m[3]), MON[m[1].toLowerCase()], +m[2]);
return '';
}
var NAME_MAX = 60; /* أطول اسم مسموح في الاستيراد */
var IMP_SEC = ''; /* القسم اللي المستخدم اختاره في شاشة الاستيراد — مفيش قسم افتراضي */
function secFromText(v){
var s = nrm(v);
if(!s) return '';
/* الملفات الحقيقية بيكتبوا «قسم الأولاد» أو «الأولاد» أو «ذكور» — بنشيل «قسم/فصل» و«ال» قبل المطابقة */
s = s.replace(/^(قسم|فصل)\s+/, '').replace(/^(قسم|فصل)/, '').replace(/^ال/, '').trim();
if(!s) return '';
/* القسمين مع بعض في نفس الخانة («أولاد وبنات» / «الأولاد والبنات» / «اولاد/بنات»)
   مش قسم — لازم ترجع فاضي عشان التحذير يظهر والقسم اللي الخادم اختاره هو اللي يتطبق.
   (قبل كده كانت بتتقرا «أولاد» وتتغلّب على اختيار الخادم في صمت.) */
var _b = (s === 'boys' || s === 'boy' || s === 'm' || s === 'male' || s.indexOf('ذكر') >= 0 || s.indexOf('اولاد') >= 0 || s.indexOf('ولد') >= 0 || s.indexOf('بنين') >= 0);
var _g = (s === 'girls' || s === 'girl' || s === 'f' || s === 'female' || s.indexOf('اناث') >= 0 || s.indexOf('انثي') >= 0 || s.indexOf('بنات') >= 0 || s.indexOf('بنت') >= 0);
if(_b && _g) return '';
if(s === 'boys' || s === 'boy' || s === 'm' || s === 'male' || s === 'ذكر' || s === 'ذكور' || s.indexOf('اولاد') === 0 || s.indexOf('ولد') === 0 || s.indexOf('بنين') === 0) return 'boys';
if(s === 'girls' || s === 'girl' || s === 'f' || s === 'female' || s === 'انثي' || s === 'اناث' || s === 'انثى' || s.indexOf('بنات') === 0 || s.indexOf('بنت') === 0) return 'girls';
return '';
}
var IMPORT_HEAD = {
'الاسم رباعي':'name','الاسم':'name','القسم':'section','قسم':'section','تاريخ الميلاد':'birth','السنة الدراسية':'school_year','العنوان':'address',
'موبايل الولد':'phone','موبايل الأب':'phone_father','موبايل الأم':'phone_mother',
'الموبايل':'phone','موبايل':'phone','رقم الموبايل':'phone','موبايل الطالب':'phone','تليفون الولد':'phone',
'تليفون':'phone','التليفون':'phone','رقم التليفون':'phone','هاتف':'phone','الهاتف':'phone','رقم الهاتف':'phone',
'وظيفة الأب':'job_father','وظيفة الأم':'job_mother','الأخوات':'siblings',
'تواريخ ميلاد الأخوات':'siblings_births','ميلاد الأخوات':'siblings_births',
'أب اعتراف الولد':'confessor','أب اعتراف الأب':'confessor_father','أب اعتراف الأم':'confessor_mother','ملاحظات':'notes',
'المركز':'rank','النقاط':'points','القداس %':'mass_pct','تونية / إيشارب %':'tonia_pct','التونية %':'tonia_pct','الخدمة %':'service_pct'
};
var IMPORT_HEAD_N = null;
/* فهرس مطبّع لأعمدة الاستيراد: بيقبل مسافات زيادة، وحروف عربي مكتوبة بأشكال مختلفة */
function impHeadN(h){
if(!IMPORT_HEAD_N){ IMPORT_HEAD_N = {}; Object.keys(IMPORT_HEAD).forEach(function(k){ var nk = nrm(k); if(!Object.prototype.hasOwnProperty.call(IMPORT_HEAD_N, nk)) IMPORT_HEAD_N[nk] = IMPORT_HEAD[k]; }); }
var k = nrm(h);
return Object.prototype.hasOwnProperty.call(IMPORT_HEAD_N, k) ? IMPORT_HEAD_N[k] : '';
}
function ensureXLSX(cb){
  if(window.XLSX){ cb(true); return; }
  if(window.__xlsxLoading){ window.__xlsxQ.push(cb); return; }
  window.__xlsxQ = [cb]; window.__xlsxLoading = true;
  function done(ok){ window.__xlsxLoading = false; var q = window.__xlsxQ || []; window.__xlsxQ = []; q.forEach(function(f){ try{ f(!!ok); }catch(e){} }); }
  function add(src, integ, next){
    var sc = document.createElement('script'); sc.src = src;
    if(integ){ sc.integrity = integ; sc.crossOrigin = 'anonymous'; }
    sc.onload = function(){ done(!!window.XLSX); };
    sc.onerror = function(){ next ? next() : done(false); };
    document.head.appendChild(sc);
  }
  add('xlsx.full.min.js', 0, 0);
}
function xlsxCols(){
return [['name','الاسم'],['section','القسم'],['birth','تاريخ الميلاد'],['school_year','السنة الدراسية'],['address','العنوان'],
['phone','موبايل الولد'],['phone_father','موبايل الأب'],['phone_mother','موبايل الأم'],
['job_father','وظيفة الأب'],['job_mother','وظيفة الأم'],['siblings','الأخوات'],['siblings_births','تواريخ ميلاد الأخوات'],
['confessor','أب اعتراف الولد'],['confessor_father','أب اعتراف الأب'],['confessor_mother','أب اعتراف الأم'],
['notes','ملاحظات'],['points','النقاط']];
}
function exportStudentsXLSX(){
toast('بيتجهّز…');
ensureXLSX(function(ok){
if(!ok){ toast('مكتبة الإكسل مش جاهزة — استخدم «تصدير المخدومين (<bdi dir="ltr">CSV</bdi>)» أو افتح الصفحة مرة والنت شغال'); return; }
var cols = xlsxCols(), aoa = [cols.map(function(c){ return c[1]; })];
var hs = honorStats();
(MEM.data.students||[]).forEach(function(st){
aoa.push(cols.map(function(c){
if(c[0]==='birth') return fmtDate(st.birth);
if(c[0]==='section') return st.section ? (secInfo(st.section).name || '') : '';
/* '0.0' علامة داخلية معناها «الخادم كتب صفر بنفسه» — في الملف بتظهر ٠ عادي */
if(c[0]==='points') return String(st.points) === '0.0' ? 0 : (st.points==null ? '' : st.points);
return st[c[0]]==null?'':st[c[0]];
}));
});
var ws = XLSX.utils.aoa_to_sheet(aoa), wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'المخدومين');
var out = XLSX.write(wb, { bookType:'xlsx', type:'array' });
download('مخدومين-' + classInfo(MEM.cls).name + '-' + (MEM.weekMonth || todayISO().slice(0,7)) + '.xlsx', new Blob([out], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
toast('اتنزّل');
});
}
function downloadTemplate(){
toast('بيتجهّز…');
ensureXLSX(function(ok){
if(!ok){ toast('مكتبة الإكسل مش جاهزة — استخدم «تصدير المخدومين (<bdi dir="ltr">CSV</bdi>)» أو افتح الصفحة مرة والنت شغال'); return; }
var head = ['الاسم رباعي','تاريخ الميلاد','السنة الدراسية','العنوان','موبايل الولد','موبايل الأب','موبايل الأم','وظيفة الأب','وظيفة الأم','الأخوات','تواريخ ميلاد الأخوات','أب اعتراف الولد','أب اعتراف الأب','أب اعتراف الأم','ملاحظات','النقاط'];
var ex = ['مثال: مينا سمير فؤاد','2016-05-12','أولى ابتدائي','العنوان','01000000000','01000000000','01000000000','موظف','ربة منزل','أخ وأخت','2019-01-01','أب اعتراف الولد','أب اعتراف الأب','أب اعتراف الأم','ملاحظات','20'];
var ws = XLSX.utils.aoa_to_sheet([head, ex]), wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'المخدومين');
var out = XLSX.write(wb, { bookType:'xlsx', type:'array' });
download('قالب-استيراد-مخدومين.xlsx', new Blob([out], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
toast('القالب اتنزّل');
});
}
function paintIO(p){
var impSplit = !!classInfo(MEM.cls).split;
IMP_SEC = '';
p.innerHTML =
'<div class="grid g2">' +
'<div class="card"><h2>استيراد من إكسل</h2>' +
'<div class="banner blue"><span>📥</span><div>أول خطوة: <b>اختار القسم</b>. الصفوف اللي في الملف عمود «القسم» بتاعها فيه قسم واضح بتروح قسمها زي ما هو مكتوب، والصفوف اللي من غير قسم بتروح القسم اللي هتختاره هنا. مفيش قسم افتراضي ومفيش تخمين.</div></div>' +
(impSplit ?
'<div class="field" id="imp-sec-f" style="margin-bottom:10px"><label for="imp-sec">القسم <span style="color:#a13a3a">*</span></label>' +
'<select id="imp-sec"><option value="">— اختار القسم —</option>' +
SECTIONS.map(function(s){ return '<option value="' + s.code + '">' + s.icon + ' ' + s.name + '</option>'; }).join('') +
'</select>' +
'<div class="muted" id="imp-gate">مش هينفع ترفع الملف غير لما تختار القسم.</div></div>' :
'<div class="banner green"><span>✓</span><div>الفصل ده مش مقسّم أقسام، فالاستيراد بيدخل على الفصل كله.</div></div>') +
'<p class="lead">ارفع ملف .xlsx أو .csv. البيانات بتتعرض قبل الحفظ، ومش بيتحفظ حاجة غير لما توافق.</p>' +
'<label class="filebox' + (impSplit ? ' off' : '') + '" id="imp-box" for="imp-file"><span class="fb-ic">📄</span>' +
'<span id="imp-name">اختار ملف من جهازك <span dir="ltr">(.xlsx / .csv)</span></span></label>' +
'<input type="file" id="imp-file" aria-label="ملف المخدومين" accept=".xlsx,.xls,.csv" class="filehide"' + (impSplit ? ' disabled' : '') + '>' +
'<div id="imp-prev" style="margin-top:12px"></div></div>' +
'<div class="card"><h2>تصدير</h2>' +
'<p class="lead">بيتفتح في إكسل على الموبايل أو الكمبيوتر.</p>' +
'<div class="row" style="flex-wrap:wrap"><button class="btn primary" id="ex-students">تصدير المخدومين (CSV)</button>' +
'<button class="btn" id="ex-xlsx">تصدير إكسل (xlsx)</button></div>' +
'<div class="muted" style="margin-top:8px">تصدير CSV شغال من غير إنترنت. تصدير إكسل محتاج نت أول مرة بس.</div>' +
'<div class="row" style="margin-top:8px"><button class="btn small ghost" id="ex-tpl">نزّل قالب استيراد</button></div>' +
'<div class="muted" style="margin-top:10px">التصدير بيشمل كل بيانات المخدومين والنقاط. النسب بتتحسب على شهر «المتابعة الأسبوعية» المختار، والشهر مكتوب في اسم الملف.</div></div>' +
'</div>';
$('#ex-students').onclick = exportStudents;
$('#ex-xlsx').onclick = exportStudentsXLSX;
$('#ex-tpl').onclick = downloadTemplate;
$('#imp-file').onchange = handleImport;
var secSel = $('#imp-sec');
if(secSel){
secSel.onchange = function(){
IMP_SEC = secSel.value || '';
var fin = $('#imp-file'), bx = $('#imp-box'), gate = $('#imp-gate'), pv = $('#imp-prev');
if(fin) fin.disabled = !IMP_SEC;
if(bx){ if(IMP_SEC) bx.classList.remove('off'); else bx.classList.add('off'); }
if(gate) gate.textContent = IMP_SEC ? ('هتستورد في قسم ' + secInfo(IMP_SEC).name + '. أي صف في الملف ليه قسم تاني هيروح قسمه زي ما هو مكتوب.') : 'مش هينفع ترفع الملف غير لما تختار القسم.';
if(pv && !IMP_SEC) pv.innerHTML = '';
};
}
}
function handleImport(e){
var f = e.target.files && e.target.files[0];
if(!f) return;
if(classInfo(MEM.cls).split && !IMP_SEC){
var b0 = $('#imp-prev');
if(b0) b0.innerHTML = '<div class="banner wine"><span>⚠️</span><div>اختار القسم الأول من فوق، وبعد كده ارفع الملف. مش هستورد من غير ما أعرف الصفوف دي بتاعة قسم إيه.</div></div>';
try{ e.target.value = ''; }catch(err0){}
var nm0 = document.getElementById('imp-name');
if(nm0) nm0.innerHTML = 'اختار ملف من جهازك <span dir="ltr">(.xlsx / .csv)</span>';
return;
}
if(typeof XLSX === 'undefined'){
var pb0 = $('#imp-prev'); if(pb0) pb0.innerHTML = '<div class="muted">بيحمّل مكتبة الإكسل…</div>';
ensureXLSX(function(ok){ if(ok){ handleImport(e); } else { var q0 = $('#imp-prev'); if(q0) q0.innerHTML = '<div class="banner wine">مفيش نت لتحميل مكتبة الإكسل. حوّل الملف لـ <bdi dir="ltr">CSV</bdi> وارفعه، أو جرّب تاني بعد ما النت يرجع.</div>'; } });
return;
}
var nm = document.getElementById('imp-name');
if(nm) nm.textContent = f.name;
var fb = document.querySelector('.filebox'); if(fb) fb.classList.add('has');
var box = $('#imp-prev');
box.innerHTML = '<div class="muted">بيقرا الملف…</div>';
var rd = new FileReader();
var isCsv = /\.csv$/i.test(f.name || '') || /csv/i.test(f.type || '');
rd.onerror = function(){ box.innerHTML = '<div class="banner wine">مش قادر أقرا الملف من الجهاز. جرّب تختاره تاني.</div>'; };
rd.onload = function(ev){
try{
if(isCsv && /\ufffd/.test(String(ev.target.result))){ box.innerHTML = '<div class="banner wine">ترميز الملف مش UTF-8. احفظه من إكسل بصيغة CSV UTF-8 أو xlsx وجرّب تاني.</div>'; return; }
var wb = isCsv ? XLSX.read(String(ev.target.result).replace(/^\ufeff/,''), { type:'string', cellDates:true }) : XLSX.read(new Uint8Array(ev.target.result), { type:'array', cellDates:true });
var students = [], points = {}, warns = [], anyNameCol = false, firstHead = [];
wb.SheetNames.forEach(function(sn){
var rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header:1, raw:true, cellDates:true, defval:'' });
if(!rows.length) return;
var head = rows[0].map(function(h){ return String(h||'').replace(/^\ufeff/,'').replace(/[\u200e\u200f]/g,'').trim(); });
var map = {};
var unknownCols = [];
head.forEach(function(h, i){
var k = IMPORT_HEAD[h] || impHeadN(h);
if(k){ map[k] = i; } else if(h){ unknownCols.push(h); }
});
if(!firstHead.length) firstHead = head.filter(function(x){ return !!x; });
if(map.name === undefined) return;
anyNameCol = true;
if(unknownCols.length){ warns.push('عمود مش معروف في الشيت «' + sn + '» واتجاهل: ' + unknownCols.join('، ') + ' — لو فيه بيانات مهمة غيّر اسم العمود في الملف.'); }
for(var r=1; r<rows.length; r++){
var row = rows[r];
var obj = {};
Object.keys(map).forEach(function(k){ obj[k] = row[map[k]]; });
var name = String(obj.name||'').trim();
if(!name) continue;
if(obj.rank !== undefined || obj.points !== undefined){
var key = name.replace(/\s+/g,' ');
points[key] = { rank: obj.rank, points: obj.points, mass_pct: obj.mass_pct, tonia_pct: obj.tonia_pct, service_pct: obj.service_pct };
}
if(String(name).length > NAME_MAX){ warns.push('اسم أطول من ' + ar(NAME_MAX) + ' حرف واتشال: ' + String(name).slice(0, 30) + '…'); continue; }
var rec = { name:name };
var secRaw = secFromText(obj.section);
if(obj.section != null && String(obj.section).trim() !== '' && !secRaw){ warns.push('قسم مش معروف: ' + name + ' — «' + String(obj.section).slice(0, 20) + '»'); }
if(secRaw) rec.section = secRaw;
['school_year','address','phone','phone_father','phone_mother','job_father','job_mother',
'siblings','siblings_births','confessor','confessor_father','confessor_mother','notes'].forEach(function(k){
var v = obj[k]; if(v != null && String(v).trim() !== '-' && String(v).trim() !== '') rec[k] = String(v).trim();
});
['phone','phone_father','phone_mother'].forEach(function(k){
var pv = rec[k]; if(pv && /^1\d{9}$/.test(pv)) rec[k] = '0' + pv;
});
['phone','phone_father','phone_mother'].forEach(function(k){
var pv = rec[k];
if(pv && !/^0?1\d{9}$/.test(String(pv).replace(/[\s\-]/g,''))){ warns.push('رقم مش صحيح في ' + (k === 'phone' ? 'موبايل الولد' : k === 'phone_father' ? 'موبايل الأب' : 'موبايل الأم') + ': ' + name + ' — «' + String(pv).slice(0, 20) + '» (اتحفظ زي ما هو، راجعه)'); }
});
var bRaw = obj.birth;
if(typeof bRaw === 'string' && /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}$/.test(bRaw.trim())){
var pp = bRaw.trim().split(/[\/\-.]/);
if(+pp[0] <= 12 && +pp[1] <= 12) warns.push('تاريخ ممكن يتقلب (يوم/شهر): ' + name + ' — ' + bRaw.trim());
}
var b = normDate(obj.birth);
if(b){
var yr = +b.slice(0,4);
var nowY = new Date().getFullYear();
if(yr < 1990 || yr > nowY - 2){ warns.push('تاريخ ميلاد مش منطقي: ' + name + ' — ' + b + ' (هيتساب فاضي)'); }
else rec.birth = b;
} else if(String(obj.birth||'').trim() && String(obj.birth).trim() !== '-'){
warns.push('تاريخ ميلاد مش مقروء: ' + name + ' — ' + String(obj.birth).slice(0,20));
}
students.push(rec);
}
});
var nameCount = {}, dupWarned = {};
students.forEach(function(st){ var k0 = st.name.replace(/\s+/g,' '); nameCount[k0] = (nameCount[k0] || 0) + 1; });
students.forEach(function(st){
var k = st.name.replace(/\s+/g,' ');
/* الاسم المتكرر في نفس الملف: مستحيل نعرف النقاط بتاعة مين — ما نطبّقهاش ونقول */
if(points[k] && nameCount[k] > 1){
if(!dupWarned[k]){ dupWarned[k] = 1; warns.push('الاسم «' + k + '» متكرر ' + ar(nameCount[k]) + ' مرات في الملف — النقاط/المركز ما اتحفظوش له تلقائيًا، ظبطهم من «تعديل النقاط».'); }
return;
}
if(points[k]){
var p = points[k];
if(p.rank !== '' && p.rank != null) st.rank = String(p.rank);
if(p.points !== '' && p.points != null) st.points = String(p.points);
if(p.mass_pct !== '' && p.mass_pct != null) st.mass_pct = String(p.mass_pct);
if(p.tonia_pct !== '' && p.tonia_pct != null) st.tonia_pct = String(p.tonia_pct);
if(p.service_pct !== '' && p.service_pct != null) st.service_pct = String(p.service_pct);
}
});
if(!students.length){
var why;
if(typeof XLSX === 'undefined') why = 'مكتبة قراءة الإكسل مش محمّلة — اتأكد من النت وجرّب تاني.';
else if(!anyNameCol && firstHead.length) why = 'الملف اتقري، بس مفيش فيه عمود اسمه «الاسم». الأعمدة اللي لقيتها: ' + esc(firstHead.slice(0,8).join(' · ')) + '. غيّر اسم عمود الأسماء لـ«الاسم» وجرّب تاني.';
else why = 'الملف مش مقروء أو مفيهوش صفوف فيها أسماء. احفظه من إكسل بصيغة xlsx أو CSV UTF-8.';
box.innerHTML = '<div class="banner wine">' + why + '</div>'; return; }
window.__imp = students;
var secCount = {}, noSec = 0, otherSec = 0;
students.forEach(function(st){
var k = st.section || IMP_SEC || '';
if(st.section && classInfo(MEM.cls).split && IMP_SEC && st.section !== IMP_SEC) otherSec++;
if(k) secCount[k] = (secCount[k] || 0) + 1; else noSec++;
});
var secLine = Object.keys(secCount).map(function(k){ return (secInfo(k).name || k) + ': ' + ar(secCount[k]); }).join(' — ');
box.innerHTML =
'<div class="banner green"><span>✓</span><div>اتقري <b>' + ar(students.length) + '</b> مخدوم.' + (secLine ? ' التوزيع: <b>' + esc(secLine) + '</b>.' : '') + ' راجعهم قبل الحفظ.</div></div>' +
(otherSec ? '<div class="banner blue"><span>📥</span><div>فيه <b>' + ar(otherSec) + '</b> صف قسمهم في الملف مختلف عن القسم اللي اخترته (' + esc(secInfo(IMP_SEC).name) + ') — دول هيتحفظوا في القسم اللي مكتوب في الملف، مش في قسمك. شوف عمود «القسم» تحت.</div></div>' : '') +
(noSec ? '<div class="banner wine"><span>⚠️</span><div>فيه <b>' + ar(noSec) + '</b> صف من غير قسم خالص، ومش هيتحفظوا. ضيف عمود «القسم» في الملف أو راجع الصفوف دي.</div></div>' : '') +
(warns.length ? '<div class="banner wine"><span>⚠️</span><div>' + warns.map(esc).join('<br>') + '</div></div>' : '') +
'<div style="max-height:260px;overflow:auto"><table class="t"><thead><tr><th scope="col">الاسم</th><th scope="col">القسم</th><th scope="col">الموبايل</th><th scope="col">الميلاد</th><th scope="col">السنة</th><th scope="col">نقاط</th></tr></thead><tbody>' +
students.map(function(st){
var effSec = isSplitCls() ? (st.section || IMP_SEC || '') : 'all';
var secTxt = effSec ? (secInfo(effSec).name || effSec) : 'مش محدد';
var secSrc = st.section ? ' <span class="chip green">من الملف</span>' : (IMP_SEC ? ' <span class="chip">اللي اخترته</span>' : '');
return '<tr><td>' + esc(st.name) + '</td><td>' + esc(secTxt) + secSrc + '</td><td dir="ltr" style="text-align:right">' + esc(st.phone||'—') + '</td><td dir="ltr" style="text-align:right">' + esc(st.birth||'—') + '</td>' +
'<td>' + esc(st.school_year||'—') + '</td><td>' + esc(st.points||'—') + '</td></tr>';
}).join('') + '</tbody></table></div>' +
'<div class="muted" style="margin-top:8px;font-size:11.5px;line-height:1.8">الجدول ده بيعرض الأساسي بس. باقي أعمدة الملف (العنوان، موبايل الأب والأم، الوظايف، الأخوات، أب الاعتراف) بتتبعت مع الصفوف — راجعها من بطاقة المخدوم بعد الحفظ.</div>' +
'<button class="btn primary" id="imp-go" style="margin-top:12px;width:100%">حفظ في الفصل</button>';
$('#imp-go').onclick = function(){ withEdit(function(){
var rowsIn = window.__imp || [];
var impSplit2 = !!classInfo(MEM.cls).split;
if(impSplit2 && !IMP_SEC){ toast('اختار القسم الأول — مفيش استيراد من غير قسم'); return; }
var groups = {}, bad = 0;
rowsIn.forEach(function(st){
if(!impSplit2){ st.section = 'all'; }
var s = impSplit2 ? (st.section || IMP_SEC || '') : 'all';
if(impSplit2 && !s){ bad++; return; }
(groups[s] = groups[s] || []).push(st);
});
if(bad){ toast('مش هينفع أحفظ — فيه ' + ar(bad) + ' صف من غير قسم. اختار القسم من فوق أو ضيف عمود «القسم» في الملف'); return; }
var keys = Object.keys(groups);
if(!keys.length){ toast('مفيش صفوف تتحفظ'); return; }
var btn = $('#imp-go'); btn.disabled = true; btn.textContent = 'بيحفظ…';
var added = 0, updated = 0, doneN = 0, failed = '', dupN = 0;
/* الملفات الكبيرة بتتبعت على دفعات — دفعة واحدة ضخمة بتترفض أو بتقع على الشبكة الضعيفة */
var CHUNK = 200, jobs = [];
keys.forEach(function(sec){
var arr = groups[sec];
for(var i = 0; i < arr.length; i += CHUNK) jobs.push({ sec: sec, rows: arr.slice(i, i + CHUNK) });
});
(function next(){
if(doneN >= jobs.length){
btn.disabled = false; btn.textContent = 'حفظ في الفصل';
/* فشل في نص الاستيراد: لازم نقول اللي اتحفظ فعلًا قبل الفشل،
   وإلا الخادم يفتكر إن مفيش حاجة اتحفظت ويعيد الاستيراد كله ويتعمل تكرار. */
if(failed){
if(added + updated + dupN > 0){
toast('الاستيراد وقف في النص: ' + failed + ' — اللي اتحفظ قبل الوقفة: جديد ' + ar(added) + ' · متحدّث ' + ar(updated) + (dupN ? (' · ' + ar(dupN) + ' اسم مكرر') : '') + '. متعيدش الملف كله — راجع القايمة وكمّل الباقي.');
} else {
toast('الاستيراد ما اتحفظش: ' + failed + ' — مفيش ولا صف اتضاف، تقدر تجرب تاني.');
}
MEM.data = null; loadClass();
return;
}
/* السيرفر ممكن يرد «تم» من غير أي عدّاد: لازم ما نقولش «تم» وإحنا بعتنا صفوف وملقيناش ولا صف اتضاف */
var sentN = 0; keys.forEach(function(k2){ sentN += groups[k2].length; });
if(sentN > 0 && (added + updated + dupN) === 0){
toast('السيرفر قال تم، بس مفيش ولا صف اتضاف (' + ar(sentN) + ' صف اتبعتوا) — راجع قايمة المخدومين قبل ما تعيد الاستيراد');
MEM.data = null; loadClass();
return;
}
toast('تم: جديد ' + ar(added) + ' — متحدّث ' + ar(updated) + (dupN ? (' — ' + ar(dupN) + ' اسم مكرر اتراجع يدوي') : ''));
MEM.data = null; loadClass();
return;
}
var job = jobs[doneN++];
btn.textContent = 'بيحفظ ' + ar(doneN) + '/' + ar(jobs.length) + '…';
rpc('import_students', secArg({ p_code:servant().code, p_class:MEM.cls, p_edit:'', p_token:MEM.edit, p_device:devId(), p_rows:job.rows, p_section:(impSplit2 ? job.sec : 'all') }))
.then(function(res){
if(!res || !res.ok){ failed = srvErr(res, 'ماحصلش الحفظ'); next(); return; }
cvClear(); added += Number(res.added) || 0; updated += Number(res.updated) || 0; dupN += Number(res.dup) || 0; next();
}).catch(function(err){ failed = errMsg(err); next(); });
})();
}); };
}catch(err){
box.innerHTML = '<div class="banner wine">' + (typeof XLSX === 'undefined' ? 'مكتبة قراءة الإكسل مش محمّلة — اتأكد من النت وجرّب تاني، أو حوّل الملف لـ CSV.' : 'الملف مش مقروء. احفظه من إكسل بصيغة xlsx أو CSV UTF-8 وجرّب تاني.') + '</div>';
}
};
if(isCsv){ rd.readAsText(f, 'utf-8'); } else { rd.readAsArrayBuffer(f); }
}
/* ================= الخصوصية ================= */
function renderPrivacy(){
var app = $('#app');
app.innerHTML =
'<div class="fr-crumb"><a href="#/">الرئيسية</a> › الخصوصية</div>' +
'<h1>سياسة الخصوصية</h1>' +
'<div class="card"><div class="muted" style="line-height:2">' +
'<p><b>مين إحنا:</b> موقع «مدارس الأحد» تابع لكنيسة العذراء مريم برك الخيام، وبيدير خدمة مدارس الأحد.</p>' +
'<p><b>إيه اللي بنجمعه:</b> لما تدخل بحساب جوجل بناخد اسمك وإيميلك، وبنسألك عن رقم موبايلك والفصل اللي بتخدم فيه. الخدام بيدخلوا بيانات المخدومين: الاسم، تاريخ الميلاد، بيانات التواصل، أسماء آباء الاعتراف، الحضور، الافتقاد، المتابعة الأسبوعية والنقاط.</p>' +
'<p><b>الصور:</b> الموقع بيخزّن صور المخدومين وصور الخدام اللي بتترفع اختياري، وبتظهر لأمين الفصل والأدمن بس.</p>' +
'<p><b>ليه:</b> البيانات دي بتستخدم لإدارة الخدمة فقط: حضور وغياب، افتقاد، متابعة أسبوعية، ولوحة شرف.</p>' +
'<p><b>مين بيشوفها:</b> خدام الفصل المسؤول والأدمن فقط. مفيش إعلانات ولا تتبع، ومفيش بيع أو مشاركة للبيانات مع أي جهة. وخطوط الموقع محفوظة جوه الموقع نفسه — مفيش أي اتصال بجوجل عشان الخط. أما مكتبة قراءة إكسل فبتتحمّل من نفس الموقع مش من سيرفر خارجي.</p>' +
'<p><b>مساعد الموقع (الشات):</b> لما تكتب سؤال في شات الموقع، السؤال بيتبعت لخدمة ذكاء اصطناعي خارجية عشان تجهّز الرد، ومعاه جزء من نص دليل الموقع وآخر رسايل المحادثة. الشات مبياخدش منك اسم ولا رقم ولا كود، ومبيتبعتش مع السؤال أي بيانات مخدومين ولا أي حاجة من صفحات الفصول. لو مش عايز سؤالك يخرج لخدمة خارجية، استخدم «كلّم كيرلس» على واتساب.</p>' +
'<p><b>التخزين:</b> البيانات محفوظة على قاعدة بيانات مؤمّنة على سيرفر مستضيف. الباسوردات مش بنخزنها زي ما هي: بنخزن «بصمة» منها بس، يعني حتى إحنا مش نقدر نقراها ولا نرجّعها. ولو حد نسي باسورده بنعمله واحد جديد.</p>' +
'<p><b>حذف البيانات:</b> لو عايز بياناتك أو بيانات مخدوم تتشال، كلّم أمين الخدمة في كنيستك وهو هيوصّلك للمسؤول.</p>' +
'<p><b>التواصل:</b> أي سؤال عن الخصوصية كلّم أمين الخدمة في كنيستك.</p>' +
'</div>' +
'<div class="row" style="margin-top:14px;gap:8px"><a class="btn ghost" href="#/">رجوع للموقع</a></div>' +
'</div>';
}
/* ================= الأدمن ================= */
var ADM_CACHE_K = 'ss.adm.cache.v2';
function admCacheGet(){ try{ var v = JSON.parse(localStorage.getItem(ADM_CACHE_K + '.' + ADM_STAGE) || 'null'); if(v && v.d && (Date.now() - v.t) < 86400000) return v; }catch(e){} return null; }
/* كم من الوقت عدّى على الأرقام المحفوظة — بتتعرض جنب تحذير «أرقام قديمة» */
function admAgo(t){ try{ var m = Math.round((Date.now() - t) / 60000); if(!(m >= 0)) return ''; if(m < 1) return ' (من أقل من دقيقة)'; if(m < 60) return ' (من ' + ar(m) + ' دقيقة)'; var h = Math.round(m / 60); if(h < 24) return ' (من ' + ar(h) + ' ساعة)'; return ' (من ' + ar(Math.round(h / 24)) + ' يوم)'; }catch(e){ return ''; } }
function admCacheSet(d){ try{ localStorage.setItem(ADM_CACHE_K + '.' + ADM_STAGE, JSON.stringify({ t: Date.now(), d: d })); }catch(e){} }
/* ---------- حدّ محاولات بوابة الأدمن ----------
   البوابة بقت باسورد بس على لينك عام، فمحتاجة حدّ: ٥ محاولات غلط من نفس الجهاز
   → قفل مؤقت ١٥ دقيقة. القفل محفوظ على الجهاز، بينتهي لوحده بالوقت (مش دائم)،
   وبيتصفّر أول ما الدخول ينجح — يعني الأدمن الحقيقي مبيتقفلش بره للأبد. */
var K_ADMLOCK = 'ss.admlock.v1';
var ADM_LOCK_N = 5, ADM_LOCK_MIN = 15;
function admLockRaw(){ try{ return JSON.parse(localStorage.getItem(K_ADMLOCK) || 'null'); }catch(e){ return null; } }
function admLockActive(){ var v = admLockRaw(); return (v && v.until && v.until > Date.now()) ? v : null; }
function admLockBump(){
var v = admLockRaw() || {}, n = (v.n || 0) + 1, until = v.until || 0;
if(n >= ADM_LOCK_N) until = Date.now() + ADM_LOCK_MIN * 60000;
try{ localStorage.setItem(K_ADMLOCK, JSON.stringify({ n:n, until:until, at:Date.now() })); }catch(e){}
return { n:n, until:until, locked: until > Date.now() };
}
function admLockClear(){ try{ localStorage.removeItem(K_ADMLOCK); }catch(e){} }
function admLockTime(ts){ try{ var d = new Date(ts); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }catch(e){ return ''; } }
function admLockHtml(v){
return '<h1>صفحة الأدمن</h1>' +
'<div class="card" style="max-width:560px">' +
'<div class="banner wine"><span>🔒</span><div><b>البوابة مقفولة مؤقتًا.</b> دخلت باسورد غلط ' + ar(ADM_LOCK_N) + ' مرات من الجهاز ده، فقفلنا المحاولة ' + ar(ADM_LOCK_MIN) + ' دقيقة.' +
(v && v.until ? '<div style="margin-top:6px">هترجع تفتح لوحدها الساعة <b>' + esc(admLockTime(v.until)) + '</b>.</div>' : '') +
'<div style="margin-top:6px">مفيش أي حاجة اتغيرت في بيانات الموقع، والباسورد الصح هيفتح عادي بعد ما القفل يخلص.</div>' +
'</div></div>' +
'<a class="btn primary" href="#/">رجوع للرئيسية</a></div>';
}
function renderAdmin(sub){
/* بوابة الأدمن بقت باسورد بس: لو فيه باسورد أدمن متعيّن (admin_ready === true)، خانة الباسورد
   بتظهر لأي حد — لأن الأدمن ممكن يبقى على جهاز مش مسجّل عليه كخادم. الرسالة المقفولة بتفضل
   للحالة الوحيدة اللي مينفعش فيها: أول مرة ولسه مفيش باسورد (محدش يبقى «أول أدمن» بالصدفة).
   ومفيش أي بيانات بتظهر قبل توكن سليم — الرسم بالبيانات لسه مربوط بـadminPass(). */
if(sub === 'month'){ if(!adminPass()){ renderAdminInner(); return; } return renderMonthPage(); }
renderAdminInner();
}
/* ---------- كارت النسخة الاحتياطية: آخر نسخة اتعملت من الجهاز ده ---------- */
/* ---------- كارت «جمعة استثنائية» في الأدمن ---------- */
var EXC_REASONS = ['رحلة', 'عيد', 'إلغاء', 'أخرى'];
function excFridays(){
  var now = new Date(), out = [];
  [0, 1].forEach(function(k){
    var y = now.getFullYear(), m = now.getMonth() + k;
    var last = new Date(y, m + 1, 0).getDate();
    for(var i = 1; i <= last; i++){
      var dd = new Date(y, m, i);
      if(dd.getDay() === 5) out.push(dd.getFullYear() + '-' + p2(dd.getMonth() + 1) + '-' + p2(dd.getDate()));
    }
  });
  return out;
}
function excAdminCardHTML(){
  var fs = excFridays();
  var n = fs.filter(isExceptional).length;
  var rows = fs.map(function(d){
    var ex = isExceptional(d);
    var sel = '<select data-excr="' + d + '" style="padding:6px 8px;border:1px solid var(--line);border-radius:9px;font-family:inherit;font-size:12px;background:#fff"' + (ex ? ' disabled' : '') + '>' +
      EXC_REASONS.map(function(r){ return '<option value="' + r + '"' + (ex && excReason(d) === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>';
    return '<div class="missrow" style="gap:8px">' +
      '<span class="mn"><span dir="ltr">' + d.slice(8,10) + '/' + d.slice(5,7) + '</span>' +
      (ex ? (' <span class="chip gold">معلّمة: ' + esc(excReason(d) || 'استثنائي') + '</span>') : ' <span class="muted" style="font-size:11px">مش معلّمة — يوم خدمة عادي</span>') + '</span>' +
      '<span style="display:flex;gap:6px;align-items:center">' + sel +
      '<button class="btn small ' + (ex ? 'ghost' : 'primary') + '" type="button" data-exc="' + d + '" style="white-space:nowrap">' + (ex ? 'شيل العلامة' : 'علّمها استثنائي') + '</button>' +
      '</span></div>';
  }).join('');
  return '<div class="card" style="margin-top:12px;padding:14px 16px;border:1px solid ' + (n ? '#e9c86a' : 'var(--line)') + '">' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">📌</span><b style="font-size:14px">جمعة استثنائية</b>' +
    (n ? ('<span class="chip gold">' + ar(n) + ' معلّمة</span>') : '') + '</div>' +
    '<div class="muted" style="font-size:11.5px;margin:6px 0 10px">الجمعة المعلّمة استثنائي (رحلة/عيد/إلغاء) بتخرج من حساب النسب ومن «الغياب المتكرر»، وبتفضل ظاهرة في الجدول بعلامة. العلامة قابلة للشيل والنسب بترجع زي ما كانت.</div>' +
    '<div style="border:1px solid var(--line2);border-radius:12px;background:#fff;overflow:hidden">' + rows + '</div></div>';
}
function excRepaint(){
  var box = document.querySelector('#adm-exc');
  if(box) box.innerHTML = excAdminCardHTML();
}
function bkLast(){
  try{ var r = JSON.parse(localStorage.getItem('ss.lastBackup') || 'null'); return (r && r.at) ? r : null; }catch(e){ return null; }
}
function bkAgo(iso){
  try{
    var ms = Date.now() - new Date(iso).getTime();
    var d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000);
    if(d > 0) return 'من ' + ar(d) + ' يوم';
    if(h > 0) return 'من ' + ar(h) + ' ساعة';
    if(m > 0) return 'من ' + ar(m) + ' دقيقة';
    return 'من شوية';
  }catch(e){ return ''; }
}
function bkCardHTML(){
  var r = bkLast();
  var stale = true, line;
  if(r){
    var days = (Date.now() - new Date(r.at).getTime()) / 86400000;
    stale = days > 7;
    line = 'آخر نسخة على الجهاز ده: ' + bkAgo(r.at) + ' — ' + ar(r.classes || 0) + ' قسم، ' + ar(r.students || 0) + ' مخدوم' + ((r.notIncluded ? ar(r.notIncluded) : 0) ? (' · ' + ar(r.notIncluded) + ' جزء مش جوه النسخة') : '');
  } else {
    line = 'معملتش نسخة من على الجهاز ده قبل كده.';
  }
  return '<div class="card" style="margin-top:12px;padding:14px 16px;border:1px solid ' + (stale ? '#e6c9c9' : '#bfe3ca') + ';background:' + (stale ? '#fdf6f6' : '#f4fbf6') + '">' +
  '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">\ud83d\uddc4\ufe0f</span><b style="font-size:14px">\u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629</b>' +
  '<span class="chip gold">' + (stale ? '\u0645\u062d\u062a\u0627\u062c\u0629 \u0646\u0633\u062e\u0629' : '\u0622\u062e\u0631 \u0646\u0633\u062e\u0629 \u0642\u0631\u064a\u0628\u0629') + '</span></div>' +
  '<div class="muted" style="font-size:12px;margin:6px 0 10px">' + esc(line) + '</div>' +
  '<button class="btn small primary" type="button" id="adm-backup2">\u0646\u0632\u0651\u0644 \u0646\u0633\u062e\u0629 \u062f\u0644\u0648\u0642\u062a\u064a</button></div>';
}
function renderAdminInner(){
var app = $('#app');
var pass = adminPass();
if(!pass){
var _admRt = window.__RT || 0;
rpc(adminReadyRpc(ADM_STAGE)).then(function(ready){
/* لو المستخدم ساب صفحة الأدمن قبل ما الرد يوصل: نرمي الرد بدل ما نرسم فوق صفحته */
if((window.__RT || 0) !== _admRt) return;
if(!ready && !servant()){
/* أول مرة ولسه مفيش باسورد أدمن: مفيش حد يبقى «أول أدمن» من غير ما يكون داخل بحسابه */
app.innerHTML = '<h1>صفحة الأدمن</h1>' +
'<div class="card" style="max-width:560px">' +
'<div class="banner wine"><span>🔒</span><div><b>الصفحة مش متاحة لسه.</b> مفيش باسورد أدمن متعيّن لحد دلوقتي، وأول باسورد بيتحط من حساب خادم داخل. سجّل دخولك الأول وبعدها افتح صفحة الأدمن.</div></div>' +
'<a class="btn primary" href="#/">رجوع للرئيسية</a></div>';
return;
}
var _lk = admLockActive();
if(_lk){ app.innerHTML = admLockHtml(_lk); return; }
app.innerHTML = '<h1>صفحة الأدمن</h1>' +
(window.__ADM_EXPIRED ? '<div class="banner wine" style="margin:10px 0"><span>🔒</span><div><b>التصريح بتاعك انتهى أو اتلغى.</b> اكتب باسورد الأدمن تاني عشان تدخل.</div></div>' : '') +
admSeg() +
(ready ? '<p class="lead">اكتب باسورد الأدمن.</p>' : '<div class="banner blue"><span>🔑</span><div><b>أول مرة:</b> اختار باسورد الأدمن. خليه 6 حروف على الأقل، ومتقولهوش لحد.</div></div>') +
'<div class="card" style="max-width:420px">' +
'<form id="f-adm" novalidate>' +
(ready ? '' : '<div class="field" id="a-old"><label>باسورد قديم (سيبها فاضية أول مرة)</label><input id="ad-old" type="password"></div>') +
'<div class="field" id="a-pass"><label for="ad-pass">' + (ready ? (ADM_STAGE === 'primary' ? 'باسورد الأدمن' : ('باسورد ' + stageAdmLabel(ADM_STAGE))) : 'الباسورد الجديد') + '</label><input id="ad-pass" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" type="submit" style="width:100%">' + (ready ? 'دخول' : 'تعيين وحفظ') + '</button>' +
'</form></div>';
$('#f-adm').onsubmit = function(e){
e.preventDefault();
var _lk2 = admLockActive();
if(_lk2){ toast('البوابة مقفولة مؤقتًا لحد الساعة ' + admLockTime(_lk2.until)); renderAdmin(); return; }
var v = ($('#ad-pass').value || '').trim();
/* نفس اللي بوابة الفصل وأمناء الخدمة بيعملوه: مفيش طلب فاضي للسيرفر */
if(!String(v||'').trim()){
var em0 = document.querySelector('#a-pass .errmsg'); if(em0) em0.textContent = 'اكتب الباسورد';
document.querySelector('#a-pass').classList.add('err');
var pi0 = $('#ad-pass'); if(pi0) pi0.focus();
return;
}
var btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'بيتأكد…';
var call = ready
? Promise.resolve(true)
: adminSetPassCall(ADM_STAGE, '', v);
call.then(function(ok){
if(ok !== true) return null;
return adminUnlockCall(ADM_STAGE, v);
}).then(function(res){
btn.disabled = false; btn.textContent = ready ? 'دخول' : 'تعيين وحفظ';
if(!res || !res.ok || !res.token){
pwFail('صفحة الأدمن', '', (servant() || {}).name, v);
var _bk = admLockBump();
if(_bk.locked){ renderAdmin(); toast('محاولات كتير غلط — البوابة مقفولة ' + ar(ADM_LOCK_MIN) + ' دقيقة، وترجع الساعة ' + admLockTime(_bk.until)); return; }
var _left = ADM_LOCK_N - _bk.n;
/* رسالة واحدة ثابتة مهما كان سبب الرفض من السيرفر: مفيش تفريق بين «باسورد غلط»
   و«مفيش باسورد» و«الباسورد قديم» — والسبب الخام بيتسجل في الكونسول بس. */
try{ if(res && (res.error || res.message)) console.warn('[adm-gate-reject] ' + String(res.error || res.message)); }catch(e){}
var emAd = document.querySelector('#a-pass .errmsg');
if(emAd) emAd.textContent = 'الباسورد غلط' + (_left > 0 && _left <= 2 ? ' — فاضل ' + ar(_left) + ' محاولة' : '');
$('#a-pass').classList.add('err');
return;
}
pwFailClear('صفحة الأدمن', '');
admLockClear();
/* عدّاد الساعتين بيبدأ من هنا. قبل كده لو التصريح القديم كان خلص، ADMIN_TOK_AT بيفضل
   بالقيمة القديمة، فالحساب يطلع «الوقت خلص من زمان» ويحوّله لثانية واحدة — ويتقفل تاني. */
ADMIN_TOK_AT = Date.now();
ADMIN_TOKS[ADM_STAGE] = res.token; ADMIN_TOK = res.token; adminTokStart(); admSave(); render();
}).catch(function(err){ btn.disabled = false; btn.textContent = 'دخول'; toast(errMsg(err)); });
};
}).catch(function(err){ app.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>'; });
return;
}
var __c = admCacheGet();
var _admRt2 = window.__RT || 0;
if(__c){ MEM.admin = __c.d; paintAdmin(__c.d, __c.t || 1); }
else app.innerHTML = '<h1>صفحة الأدمن</h1><div class="muted">بيحمّل…</div>';
rpc('admin_data', { p_admin:pass }).then(function(d){
/* لو المستخدم ساب صفحة الأدمن قبل ما الرد يوصل: نرمي الرد بدل ما نرسم فوق صفحته */
var _pgNow = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || '';
if((window.__RT || 0) !== _admRt2 || _pgNow !== 'admin') return;
if(!d || d.ok === false){
/* التوكن بقى مرفوض على السيرفر: بنمسحه من الجهاز ومن الذاكرة، وبنمسح أرقام الكاش
   (مينفعش حد يقرا أرقام قديمة على إنها حالية)، وبنطلب الباسورد برسالة واضحة
   بدل ما الصفحة تفضل على «بيحمّل» أو على بانر «بيانات محفوظة» للأبد. */
ADMIN_TOKS[ADM_STAGE] = null;
if(ADMIN_TOK === pass) ADMIN_TOK = null;
if(!ADMIN_TOKS.primary && !ADMIN_TOKS.prep){ ADMIN_TOK_AT = 0; adminTokStop(); }
admSave(); admCacheClear(); MEM.admin = null;
window.__ADM_EXPIRED = 1;
renderAdmin();
return;
}
window.__ADM_EXPIRED = 0;
MEM.admin = d;
admCacheSet(d);
paintAdmin(d);
}).catch(function(err){
var _pgNow2 = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || '';
if((window.__RT || 0) !== _admRt2 || _pgNow2 !== 'admin') return;
app.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>';
});
}
/* تاريخ بصيغة مقروءة بتوقيت الجهاز (مش UTC) */
function fmDay(x){
try{
if(window.fmDate) return window.fmDate(x);
var _s2 = String(x == null ? '' : x).slice(0, 10);
if(/^\d{4}-\d{2}-\d{2}$/.test(_s2) && String(x).length <= 10){ var _q = _s2.split('-'); return (+_q[2]) + '/' + (+_q[1]) + '/' + _q[0]; }
var d = new Date(x); if(isNaN(d.getTime())) return '';
return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
}catch(e){ return ''; }
}
/* ---------- رسالة أبونا: قسم الأدمن ---------- */
function fmAdminLoad(){
var ta = document.getElementById('fm-body');
if(!ta) return;
rpc('father_msg_get', {}).then(function(d){
var ta2 = document.getElementById('fm-body');
if(!ta2) return;
if(d && d.body && !String(ta2.value || '').trim()) ta2.value = String(d.body);
var l = document.getElementById('fm-last');
if(l) l.textContent = (d && d.body) ? ('آخر رسالة محفوظة: ' + fmDay(d.at)) : 'مفيش رسالة محفوظة لحد دلوقتي';
}).catch(function(){
var l = document.getElementById('fm-last');
if(l) l.textContent = 'مش قادر أقرا الرسالة دلوقتي — جرّب تحديث الصفحة';
});
}
/* ---------- fx8: نجاح أي عملية كتابة = أي رد truthy ----------
   السيرفر بيرجّع أحيانًا true وأحيانًا قيمة تانية (أو نص)، والمقارنة الصارمة
   ok === true كانت بتطلّع رسالة فشل كاذبة بعد ما العملية تنجح فعلاً. */
function okTrue(v){ return v === true || v === 'true' || v === 1 || v === '1' || (v && v.ok === true); }
/* ---------- تنبيهات الافتقاد: قسم الأدمن ---------- */
function faAdminLoad(){
var box = document.getElementById('fa-list');
if(!box) return;
rpc('alert_admin_list', { p_admin:adminPass() }).then(function(d){
var box2 = document.getElementById('fa-list');
if(!box2) return;
var wk = document.getElementById('fa-week');
if(wk && d && d.week) wk.textContent = arDate(String(d.week).slice(0, 10));
if(!d || !Array.isArray(d.rows)){ box2.innerHTML = '<li class="muted">مش قادر أجيب التنبيهات — جرّب تحديث الصفحة</li>'; return; }
if(!d.rows.length){ box2.innerHTML = '<li class="muted">مفيش تنبيهات الأسبوع ده</li>'; return; }
box2.innerHTML = d.rows.map(function(r, i){
return '<li class="fa-item"><span class="fa-n">' + ar(i + 1) + '</span><span class="fa-t">' + esc(r.t) +
'<span class="fa-m">' + esc(r.by || 'أدمن') + ' — ' + esc(fmDay(r.at)) + '</span></span>' +
'<button class="btn small ghost fa-del" type="button" data-id="' + esc(r.id) + '">امسح</button></li>';
}).join('');
var ds = box2.querySelectorAll('.fa-del');
for(var i = 0; i < ds.length; i++){
ds[i].onclick = function(){
var id = String(this.getAttribute('data-id') || '');
if(!id) return;
var self = this;
askConfirm('مسح تنبيه', 'هيتشال من نافذة الافتقاد. سجلات الافتقاد اللي الخدام علموا عليها هتفضل محفوظة زي ما هي.', 'امسح', function(){
self.disabled = true;
/* fx8: مش بنحكم من رد الحذف لوحده — بنسأل السيرفر عن القايمة الجديدة،
   فمفيش رسالة فشل كاذبة، والقايمة بتترسم من الرد الجديد مش من القديم. */
function afterDel(){
rpc('alert_admin_list', { p_admin:adminPass() }).then(function(d){
var rows = (d && Array.isArray(d.rows)) ? d.rows : [];
var still = rows.some(function(r){ return String(r.id) === id; });
if(!still){ toast('اتمسح التنبيه', true); }
else { toast('مش قادر أمسح التنبيه — جرّب تاني'); }
faAdminLoad();
}).catch(function(){
toast('مش قادر أمسح التنبيه — جرّب تاني');
faAdminLoad();
});
}
rpc('alert_del', { p_admin:adminPass(), p_id:id }).then(function(ok){
if(okTrue(ok)){ toast('اتمسح التنبيه', true); faAdminLoad(); return; }
afterDel();
}).catch(function(){ afterDel(); });
});
};
}
}).catch(function(){
var b2 = document.getElementById('fa-list');
if(b2) b2.innerHTML = '<li class="muted">مش قادر أجيب التنبيهات — جرّب تحديث الصفحة</li>';
});
}
/* عدّاد الافتقاد لازم يعدّ الصفوف زي مجموع اللي جوه الفصول (قرار ٢٣/١٢).
   الرقم الجاي من السيرفر بيعدّ حاجة تانية، فبنحسبه من صفوف الفصول بعد الرسم.
   تصحيح العدّ بس — مفيش أي حذف أو تعديل لصف. */
function recountFollowups(){
var el = document.getElementById('st-fu');
if(!el) return;
setTimeout(function(){ var e3 = document.getElementById('st-fu');
if(e3 && String(e3.textContent).trim() === '…'){ e3.textContent = '—'; e3.title = 'مش قادر أحسب العدد دلوقتي'; } }, 25000);
try{
allClassData(function(rows){
rows = rows || [];
var failed = 0, okN = 0;
rows.forEach(function(r){ if(!r) return; if(r.failed) failed++; else okN++; });
var e2 = document.getElementById('st-fu');
if(failed || !okN){
/* لو أي فصل ما اتقراش، الرقم بيبقى ناقص — بنكتب شرطة بدل رقم غلط */
if(e2){ e2.textContent = '—'; e2.title = 'مش قادر أقرا كل الفصول دلوقتي'; }
return;
}
var n = 0;
rows.forEach(function(r){ n += ((r.data && r.data.followups) || []).length; });
/* لو مجموع الصفوف صفر وفي مخدومين مسجّلين، ده مش «صفر افتقاد» — ده قراءة فاضية.
   بنكتب شرطة بدل ما نعرض رقم غلط يخلي الأدمن يفتكر السجلات اتمسحت. */
if(n === 0){
var stuEl = document.getElementById('st-stu');
var stuN = stuEl ? (parseInt(stuEl.getAttribute('data-n') || '0', 10) || 0) : 0;
if(stuN > 0){
if(e2){ e2.textContent = '—'; e2.title = 'في ' + ar(stuN) + ' مخدوم مسجّل، بس الفصول رجعت من غير صفوف افتقاد — جرّب تحديث الصفحة'; }
return;
}
}
if(e2){ e2.textContent = ar(n); e2.title = 'عدد صفوف الافتقاد المسجّلة'; }
}, ADM_STAGE);
}catch(e){}
}
function paintAdmin(d, stale){
d = d || {};
var _staleAt = (typeof stale === 'number' && stale > 0) ? stale : (stale ? Date.now() : 0);
var isDemoSv = function(s){ return s && (s.class_code === 'demo' || String(s.code || '').toUpperCase() === 'DEMO01'); };
var dm = {}, realNm = {};
(d.servants||[]).forEach(function(s){ if(!s) return; if(isDemoSv(s)) dm[s.name] = 1; else realNm[s.name] = 1; });
/* فصل كل خادم قبل الفلترة — بنستخدمه لتصفية سجل النشاط كمان */
var __actCls = {};
(d.servants||[]).forEach(function(s){ if(s && s.name) __actCls[s.name] = s.class_code || ''; });
/* الخدام: مرحلة الأدمن بس. اللي مالوش فصل خالص بيفضل ظاهر (مش تابع لمرحلة، ولازم يتحلّ له فصل) */
if(d.servants) d.servants = d.servants.filter(function(s){ return s && !isDemoSv(s) && (!s.class_code || admInStage(s.class_code)); });
if(d.activity) d.activity = d.activity.filter(function(x){
  if(!x) return false;
  if(dm[x.actor] && !realNm[x.actor]) return false;
  if(String(x.detail || '').toLowerCase().indexOf('demo') >= 0) return false;
  var ac = __actCls[x.actor];
  if(ac && !admInStage(ac)) return false;
  return true;
});
var app = $('#app');
var c = d.counts || {};
if(c.servants != null) c.servants = Math.max(0, (Number(c.servants)||0) - Object.keys(dm).length);
/* العدّاد لازم يطابق اللي في الجدول: بعد ما فلترنا الخدام على مرحلة الأدمن،
   رقم «خادم مسجّل» لازم يبقى عدد الخدام اللي هو شايفهم فعلًا. */
if(Array.isArray(d.servants)) c.servants = d.servants.length;
app.innerHTML =
'<div class="row between"><h1 style="margin:0">صفحة الأدمن</h1>' +
'<button class="btn small ghost" id="adm-out">خروج من الأدمن</button></div>' +
(_staleAt ? '<div class="banner wine" style="margin-top:10px"><span>⏳</span><div><b>أرقام قديمة</b> — دي بيانات محفوظة من آخر زيارة لصفحة الأدمن' + admAgo(_staleAt) + '، ولسه بتتحدّث. متعتمدش على الأرقام اللي تحت لحد ما الرسالة دي تختفي.</div></div>' : '') +
admSeg() +
'<div class="grid stats" style="margin-top:12px">' +
'<div class="stat"><b>' + ar(c.servants||0) + '</b><span>خادم مسجّل</span></div>' +
'<div class="stat"><b id="st-stu" data-n="' + (c.students||0) + '">' + ar(c.students||0) + '</b><span>مخدوم</span></div>' +
'<div class="stat"><b>' + ar(c.service_month||0) + '</b><span>خدمة الشهر</span></div>' +
'<div class="stat"><b id="st-fu" title="بيتحسب من صفوف الفصول">…</b><span>افتقاد (من التأسيس)</span></div>' +
'</div>' +
'<div class="muted" id="adm-health" style="margin-top:10px;font-size:12px;line-height:1.9">' + (window.healthLine ? healthLine() : '') + '</div>' +
'<h2 style="margin:20px 0 8px">دوّر على مخدوم في كل الفصول</h2>' +
'<div class="card" style="max-width:680px">' +
'<div class="field" style="margin:0"><input id="adm-q" type="search" maxlength="60" placeholder="اسم المخدوم أو موبايله…" autocomplete="off"></div>' +
'<div class="muted" id="adm-qhint" style="font-size:12px;margin-top:6px">بيدوّر في فصول المرحلتين مرة واحدة، وبيقولك الفصل والقسم والمرحلة — وفيه زرار «افتح» بيوصلك للمخدوم على طول.</div>' +
'<div id="adm-qres" style="margin-top:10px"></div></div>' +

'<h2 style="margin:20px 0 8px">أدوات</h2>' +
'<div class="row adm-tools"><button class="btn primary" id="adm-month">ملخص الشهر</button>' +
'<button class="btn" id="adm-report">تقرير الشهر للطباعة</button></div>' +
'<h2 style="margin:20px 0 8px">جمعة استثنائية</h2>' +
'<div id="adm-exc">' + excAdminCardHTML() + '</div>' +
'<h2 style="margin:20px 0 8px">الخدام</h2>' +
'<div class="tw sw sc svw"><table class="t sv"><thead><tr><th scope="col">الاسم</th><th scope="col">الكود</th><th scope="col">الفصل</th><th scope="col">الموبايل</th><th scope="col">آخر دخول</th><th scope="col"></th></tr></thead><tbody id="svb"></tbody></table></div>' +
'<h2 style="margin:20px 0 8px">باسوردات الفصول</h2>' +
'<div class="grid g2" id="pwb"></div>' +
'<h2 style="margin:20px 0 8px">رسالة أبونا</h2>' +
'<div class="card" style="max-width:640px">' +
'<div class="muted" style="margin-bottom:10px">الرسالة دي بتظهر لأي زائر في الموقع من زرار «رسالة أبونا» اللي تحت على الشمال، من غير تسجيل دخول. اللي بيظهر آخر رسالة محفوظة.</div>' +
'<div class="field"><label for="fm-body">نص الرسالة</label><textarea id="fm-body" rows="5" maxlength="2000" style="width:100%;min-height:112px;padding:10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;resize:vertical"></textarea></div>' +
'<div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><button class="btn primary" id="fm-save">حفظ الرسالة</button><span class="muted" id="fm-last"></span></div>' +
'</div>' +
'<h2 style="margin:20px 0 8px">تنبيهات الافتقاد</h2>' +
'<div class="card" style="max-width:640px">' +
'<div class="muted" style="margin-bottom:10px">بتظهر للخدام جوه نافذة الافتقاد بتاعة أسبوع <b id="fa-week">—</b>، وبيعلّم على اللي نبّه عليه بس. مسح التنبيه مش بيمسح سجلات الافتقاد اللي اتعلمت.</div>' +
'<div class="row" style="gap:8px;align-items:stretch;flex-wrap:nowrap">' +
'<input id="fa-body" maxlength="300" placeholder="تنبيه جديد…" style="flex:1;min-width:0;padding:10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px">' +
'<button class="btn primary" id="fa-add" style="flex:0 0 auto">أضف</button>' +
'</div>' +
'<ol id="fa-list" class="fa-list"><li class="muted">بيحمّل…</li></ol>' +
'</div>' +
'<h2 style="margin:20px 0 8px">الأرشيف — سلة المهملات (30 يوم)</h2>' +
'<div class="card">' +
'<div class="banner wine" style="margin-bottom:10px"><span>🗑️</span><div><b>الأرشيف ده سلة المهملات.</b> أي حذف — مخدوم، خادم، أو علامة متابعة — بيروح هنا لمدة 30 يوم. <b>«رجّعه» بيرجّعه زي ما كان.</b> وبعد الـ30 يوم بيتشال نهائي لوحده ومش بيرجع.</div></div>' +
'<div id="arch-box"><div class="muted">بيحمّل…</div></div>' +
'</div>' +
(ADM_STAGE === 'prep' ? '' :
'<h2 style="margin:20px 0 8px">باسورد الأدمن</h2>' +
'<div class="card" style="max-width:520px">' +
'<div class="field"><label>الباسورد الحالي</label><input id="ap-old" type="password" autocomplete="current-password"></div>' +
'<div class="field"><label>الباسورد الجديد</label><input id="ap-new" type="password" autocomplete="new-password"></div>' +
'<div class="field"><label>تأكيد الباسورد الجديد</label><input id="ap-new2" type="password" autocomplete="new-password"></div>' +
'<button class="btn primary" id="ap-save">غيّر باسورد الأدمن</button>' +
'<div class="muted" style="margin-top:8px">الباسورد بيتحفظ مشفّر ومش بيتعرض. لازم تكتب الحالي عشان تغيّره.</div>' +
'</div>') +
'<div class="card" id="arch-purge-card" style="display:none;margin-top:20px;border:2px solid #9b1c1c;background:#fff6f6">' +
'<h2 style="margin:0 0 8px;color:#9b1c1c">تفريغ الأرشيف نهائيًا</h2>' +
'<div id="arch-purge-info" class="muted">بيحسب الأعداد…</div>' +
'<div class="muted" style="margin:8px 0 0">ده بيمسح كل حاجة في الأرشيف خلاص — مش بترجع تاني، ومفيش تراجع.</div>' +
'<button class="btn" id="arch-purge-btn" style="margin-top:12px;background:#9b1c1c;border-color:#9b1c1c;color:#fff">فضّي الأرشيف نهائيًا</button>' +
'</div>' +
'<h2 style="margin:20px 0 8px">باسورد الجوكر</h2>' +
'<div class="card" style="max-width:520px">' +
'<div class="muted" style="margin-bottom:10px">باسورد واحد بيفتح أي فصل (دخول وإضافة) وبيفتح صفحة الأدمن كمان، وكل فصل بباسورده زي ما هو.</div>' +
'<div class="field" data-pw="joker" data-saved="' + (d.master ? '1' : '0') + '"><label>باسورد الجوكر</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="password" id="jk-pass" autocomplete="new-password" placeholder="' + (d.master ? '••••••' : '4 حروف على الأقل') + '" style="flex:1;min-width:0">' +
(d.master ? '<span class="chip green">محفوظ ✓</span>' : '') +
'<button class="btn small ' + (d.master ? 'ghost' : 'primary') + '" id="jk-btn">' + (d.master ? 'تغيير' : 'حفظ') + '</button>' +
'</div></div>' +
(d.master ? '<button class="btn small ghost" id="jk-clear" style="margin-top:8px">امسح باسورد الجوكر</button>' : '') +
'</div>' +
'<div class="row between" style="margin:20px 0 8px"><h2 style="margin:0">سجل النشاط</h2>' +
'<button class="btn small ghost" id="adm-clear-log">مسح السجل</button></div>' +
'<div class="row" style="margin-bottom:10px">' +
'<select id="act-who" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit"><option value="">كل الخدام</option>' +
Array.from(new Set((d.activity||[]).map(function(a){ return a.actor; }).filter(Boolean))).map(function(a){ return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('') +
'</select>' +
'<input id="act-q" placeholder="دور على كلمة…" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit">' +
'<input type="date" id="act-from" min="' + LAUNCH_DATE + '" value="' + LAUNCH_DATE + '" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit">' +
'<span class="muted" id="act-n"></span></div>' +
'<div style="max-height:360px;overflow:auto"><table class="t"><thead><tr><th scope="col">الوقت</th><th scope="col">مين</th><th scope="col">عمل إيه</th><th scope="col">تفاصيل</th></tr></thead><tbody id="actb"></tbody></table></div>';
function paintAct(){
var who = ($('#act-who')||{}).value || '';
var q = (($('#act-q')||{}).value || '').trim();
var from = ($('#act-from')||{}).value || '';
var rows = (d.activity||[]).filter(function(a){
if(who && a.actor !== who) return false;
if(from && String(a.at).slice(0,10) < from) return false;
if(q && nrm((a.actor||'')+' '+(a.action||'')+' '+(a.detail||'')).indexOf(nrm(q)) < 0) return false;
return true;
});
var tb = $('#actb'); if(!tb) return;
tb.innerHTML = rows.length ? rows.map(function(a){
return '<tr><td dir="ltr" style="text-align:right;white-space:nowrap">' + esc(fmtDT(a.at)) + '</td><td>' + esc(a.actor) + '</td>' +
'<td>' + esc(a.action) + '</td><td class="muted">' + esc(a.detail||'') + '</td></tr>';
}).join('') : '<tr><td colspan="4" class="muted">مفيش نتايج</td></tr>';
var nn = $('#act-n'); if(nn) nn.textContent = 'بيبان ' + ar(rows.length) + ' من ' + ar((d.activity||[]).length);
}
['#act-who','#act-q','#act-from'].forEach(function(sel){ var el = $(sel); if(el){ el.oninput = paintAct; el.onchange = paintAct; } });
paintAct();
if(ADM_STAGE === 'prep'){
  var jp0 = document.getElementById('jk-pass');
  if(jp0){
    var card0 = jp0.closest('.card');
    var h0 = card0 && card0.previousElementSibling;
    if(h0 && h0.tagName === 'H2') h0.textContent = 'باسورد أدمن إعدادي';
    if(card0){
      card0.innerHTML = '<div class="muted" style="margin-bottom:10px">الباسورد ده بيفتح قسم إعدادي وشبكة أمناء إعدادي مع بعض. غيّره من هنا.</div>' +
        '<div class="field"><label>الباسورد الحالي</label><input id="pp-old" type="password" autocomplete="current-password"></div>' +
        '<div class="field"><label>الباسورد الجديد</label><input id="pp-new" type="password" autocomplete="new-password"></div>' +
        '<button class="btn primary" id="pp-save">غيّر باسورد إعدادي</button>';
      var ppb = document.getElementById('pp-save');
      if(ppb) ppb.onclick = function(){
        var o = ((document.getElementById('pp-old')||{}).value||''), n2 = ((document.getElementById('pp-new')||{}).value||'');
        if(!o || n2.length < 6){ toast('الباسورد الجديد 6 حروف على الأقل'); return; }
        ppb.disabled = true; ppb.textContent = 'بيحفظ…';
        rpc('admin_set_prep_password', { p_old:o, p_new:n2 }).then(function(ok){
          ppb.disabled = false; ppb.textContent = 'غيّر باسورد إعدادي';
          if(okTrue(ok)){ toast('اتغيّر — ادخل بالباسورد الجديد'); ADMIN_TOKS.prep = null; ADMIN_TOK = null; admSave(); renderAdmin(); }
          else toast('الباسورد الحالي غلط');
        }).catch(function(e){ ppb.disabled = false; ppb.textContent = 'غيّر باسورد إعدادي'; toast(errMsg(e)); });
      };
    }
  }
}
$('#adm-out').onclick = function(){
modal('<h2>تسجيل الخروج</h2><p class="lead" style="margin-top:8px">هتقفل صفحة الأدمن على الجهاز ده. أي جهاز تاني فاتح صفحة الأدمن هيفضل فاتح لحد ما تصريحه يخلص لوحده (ساعتين على الأقصى).</p>' +
'<div class="row" style="margin-top:16px;gap:9px"><button class="btn ghost" id="lo-cancel">إلغاء</button><button class="btn" id="lo-ok">موافق</button></div>');
var c0 = document.querySelector('#lo-cancel'), o0 = document.querySelector('#lo-ok');
if(c0) c0.onclick = function(){ closeModal(); };
if(o0) o0.onclick = function(){ closeModal(); clearSharePasses(); try{ PH_STORE.clear(); PH_MEM = {}; admCacheClear(); }catch(e){} adminLockNow(); renderAdmin(); };
};
$('#adm-clear-log').onclick = function(){
askConfirm('مسح سجل النشاط', 'هيمسح كل سجل النشاط نهائي، ومش هيرجع تاني. متأكد؟', 'امسح السجل', function(){
var b = $('#adm-clear-log'); b.disabled = true; b.textContent = 'بيمسح…';
rpc('admin_clear_activity', { p_admin:adminPass() }).then(function(n){
b.disabled = false; b.textContent = 'مسح السجل';
if(typeof n === 'number' && n >= 0){
toast(n > 0 ? 'اتمسح السجل: ' + ar(n) + ' سطر' : 'السجل فاضي أصلاً');
renderAdmin();
} else toast(srvErr(n, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ b.disabled = false; b.textContent = 'مسح السجل'; toast(errMsg(err)); });
});
};
var __svRows = (d.servants||[]).map(function(s){
return '<tr><td>' + avaHTML({name:s.name, photo:s.photo}) + ' <b>' + esc(s.name) + '</b>' + (s.blocked ? ' <span class="chip wine">محظور</span>' : '') +
'<div class="sv-sub">' + esc(s.email || '—') + ' · آخر دخول <span dir="ltr">' + esc(fmtDT(s.last_login)) + '</span></div></td>' +
'<td><code>' + esc(s.code) + '</code></td><td>' + esc(classInfo(s.class_code).name) + '</td>' +
'<td dir="ltr" style="text-align:right">' + esc(s.phone||'—') + '</td>' +
'<td dir="ltr" style="text-align:right;white-space:nowrap">' + esc(fmtDT(s.last_login)) + '</td>' +
'<td style="white-space:normal">' +
waCell(s) +
'<button class="btn small ' + (s.blocked?'wine':'ghost') + '" data-b="' + s.id + '" data-v="' + (s.blocked?0:1) + '">' +
(s.blocked ? 'فك الحظر' : 'حظر') + '</button>' +
' <button class="btn small ghost" data-ed="' + s.id + '" data-n="' + esc(s.name) + '" data-p="' + esc(s.phone || '') + '" data-c="' + esc(s.class_code || '') + '">تعديل</button>' +
(s.photo ? ' <button class="btn small ghost" data-ph="' + s.id + '" data-n="' + esc(s.name) + '">مسح الصورة</button>' : '') +
' <button class="btn small ghost" data-del="' + s.id + '" data-n="' + esc(s.name) + '" data-code="' + esc(s.code || '') + '" data-c="' + esc(s.class_code || '') + '" style="color:#a13a3a;border-color:#f0c2c2">حذف الحساب</button>' +
'</td></tr>';
});
var __svBind = function(){
$$('#svb button[data-b]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-b'), block = b.getAttribute('data-v') === '1';
function goBlock(){
if(b.disabled) return;   /* ضغطتين بسرعة = طلبين حظر */
b.disabled = true;
rpc('admin_block', { p_admin:adminPass(), p_id:id, p_blocked:block }).then(function(ok){
b.disabled = false;
if(okTrue(ok)){ toast(block?'اتحظر':'اتفك الحظر'); renderAdmin(); } else toast(srvErr(ok, 'ماحصلش الحظر — جرّب تاني'));
}).catch(function(err){ b.disabled = false; toast(errMsg(err)); });
}
if(block){ askConfirm('حظر خادم', 'تحظر الخادم؟ مش هيقدر يدخل الموقع.', 'احظره', goBlock); return; }
goBlock();
};
});
$$('#svb button[data-ph]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-ph'), nm = b.getAttribute('data-n');
askConfirm('مسح صورة الخادم', 'هتمسح صورة ' + nm + '، وبيظهر أول حرف من اسمه.', 'امسح الصورة', function(){
rpc('admin_servant_photo_clear', { p_admin:adminPass(), p_id:id }).then(function(ok){
if(okTrue(ok)){ toast('اتمسحت الصورة'); renderAdmin(); } else toast(srvErr(ok, 'ماحصلش مسح الصورة — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
});
$$('#svb button[data-ed]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-ed'), nm0 = b.getAttribute('data-n'), ph0 = b.getAttribute('data-p'), cl0 = b.getAttribute('data-c') || '';
modal('<h2>تعديل بيانات خادم</h2>' +
'<div class="kv" style="margin-top:10px">' +
'<div><span>الاسم</span><input id="as-name" value="' + esc(nm0) + '"></div>' +
'<div><span>رقم الموبايل</span><input id="as-phone" dir="ltr" value="' + esc(ph0) + '"></div>' +
'<div><span>الفصل</span><select id="as-class" style="width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:#fff">' +
'<option value=""' + (cl0 ? '' : ' selected') + '>بدون فصل</option>' +
admStageClasses().map(function(cl){ return '<option value="' + esc(cl.code) + '"' + (cl.code === cl0 ? ' selected' : '') + '>' + esc(cl.name) + '</option>'; }).join('') +
'</select></div>' +
'</div>' +
'<div class="muted" style="margin-top:8px">لو غيّرت الفصل هنا، بيتغيّر فعلًا على السيرفر. الكود مش بيتغير من هنا.</div>' +
'<div class="row" style="margin-top:14px;gap:9px"><button class="btn" id="as-save">حفظ</button><button class="btn ghost" id="as-cancel">إلغاء</button></div>');
document.querySelector('#as-cancel').onclick = function(){ closeModal(); };
document.querySelector('#as-save').onclick = function(){
var n2 = ((document.querySelector('#as-name') || {}).value || '').trim();
var p2 = normPhone((document.querySelector('#as-phone') || {}).value || '');
var c2 = ((document.querySelector('#as-class') || {}).value || '');
if(n2.length < 2){ toast('اكتب الاسم'); return; }
if(p2 !== normPhone(ph0) && !phoneOk(p2)){ toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01'); return; }
askConfirm('تأكيد التعديل', 'هتحفظ بيانات ' + n2 + '؟', 'حفظ', function(){
rpc('admin_servant_update', { p_admin:adminPass(), p_id:id, p_name:n2, p_phone:p2, p_class:c2 }).then(function(r){
if(okTrue(r)){ toast('اتحفظ'); renderAdmin(); } else toast(srvErr(r, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
};
});
function adminStagePass(cls, code, cb){
if(!cls){ cb(''); return; }
modal('<h2>باسورد الإضافة والتعديل</h2><p class="lead">الحذف بيطلب باسورد الإضافة والتعديل بتاع مرحلة «' + esc(classInfo(cls).name) + '» كل مرة، والتحقق بيحصل على السيرفر.</p>' +
'<div class="field" id="ap-f"><label for="ap-p">الباسورد</label><input id="ap-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<button class="btn primary" id="ap-ok" style="width:100%">تمام</button>');
setTimeout(function(){ var el=$('#ap-p'); if(el) el.focus(); }, 60);
$('#ap-ok').onclick = function(){
var v = ($('#ap-p').value || '').trim();
var em1 = $('#ap-f').querySelector('.errmsg');
if(!v){ if(em1) em1.textContent = 'اكتب الباسورد'; $('#ap-f').classList.add('err'); return; }
var btn = $('#ap-ok'); btn.disabled = true; btn.textContent = 'بيتأكد…';
rpc('edit_unlock', { p_code:code, p_class:cls, p_pass:v, p_device:devId() }).then(function(res){
btn.disabled = false; btn.textContent = 'تمام';
if(!res || res.ok !== true){
var em = document.querySelector('#ap-f .errmsg');
if(em) em.textContent = (res && res.error) ? String(res.error) : 'الباسورد غلط';
document.querySelector('#ap-f').classList.add('err');
pwFail('باسورد المرحلة', cls || '', (servant() || {}).name, v);
return;
}
closeModal(); cb(res.token || '');
}).catch(function(err){ btn.disabled = false; btn.textContent = 'تمام'; toast(errMsg(err)); });
};
}
$$('#svb button[data-del]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-del'), nm = b.getAttribute('data-n');
var code = b.getAttribute('data-code') || '', cls = b.getAttribute('data-c') || '';
askConfirm('حذف حساب خادم', 'هيتشال حساب ' + nm + ' ومش هيعرف يدخل الموقع. الحساب هيروح الأرشيف 30 يوم، وتقدر ترجّعه من نفس الصفحة.', 'احذف الحساب', function(){
adminStagePass(cls, code, function(tok){
/* التحقق من باسورد المرحلة اتعمل على السيرفر في adminStagePass (edit_unlock)،
وموصلناش هنا غير لما رجع تصريح صحيح. الحذف نفسه بنفس المسار القديم.
لو الدالة اتقفلت على السيرفر بعدين، هنا المكان اللي بيتبعت فيه p_class/p_token. */
var delArgs = { p_admin:adminPass(), p_id:id };
delArgs[ADM_DEL_TOKEN_FIELD] = tok || '';
rpc('admin_servant_delete', delArgs).then(function(ok){
if(okTrue(ok)){ toast('اتشال — في الأرشيف 30 يوم'); renderAdmin(); }
else { toast('الحذف اترفض من السيرفر — جرّب تاني، ولو اتكرر كلّم المسؤول'); renderAdmin(); }
}).catch(function(err){ toast(errMsg(err)); });
});
});
};
});
};
(function drawSv(i){ var el=document.getElementById('svb'); if(!el) return; el.insertAdjacentHTML('beforeend', __svRows.slice(i, i+50).join('')); if(i+50 < __svRows.length){ setTimeout(function(){ drawSv(i+50); }, 0); } else { __svBind(); } })(0);
$('#pwb').innerHTML = admStageClasses().map(function(cl){
var row = (d.classes||[]).filter(function(x){ return x.code === cl.code; })[0] || {};
function pwRow(kind, label, saved){
return '<div class="field" style="margin-top:10px" data-pw="' + cl.code + '-' + kind + '" data-saved="' + (saved ? '1' : '0') + '">' +
'<label>' + label + '</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="password" data-c="' + cl.code + '" data-k="' + kind + '" autocomplete="new-password" placeholder="' + (saved ? '••••••' : '4 حروف على الأقل') + '" style="flex:1;min-width:0">' +
(saved ? '<span class="chip green">محفوظ ✓</span>' : '') +
'<button class="btn small ' + (saved ? 'ghost' : 'primary') + '" data-chg="' + cl.code + '-' + kind + '">' + (saved ? 'تغيير' : 'حفظ') + '</button>' +
'</div></div>';
}
/* خانة الملاحظة: الأدمن بيكتب فيها باسورد الفصل عشان يفتكره ويقوله للخدام.
   بتتخزن على مفتاح `ss.note.<class>` — مسار فتح الفصل مابيقراش منها ولا من أي تخزين. */
function shareRow(){
return '<div class="field" style="margin-top:10px">' +
'<label>باسورد الدخول للفصل (ملاحظة ليك — اللي بتقوله للخدام)</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="text" data-note="' + cl.code + '" value="' + esc(notePass(cl.code)) + '" placeholder="اكتب باسورد الفصل هنا" autocomplete="off" style="flex:1;min-width:0">' +
'<button class="btn small ghost" data-note-save="' + cl.code + '">حفظ</button>' +
'</div>' +
'<div class="muted" style="margin-top:6px">ملاحظة على جهازك بس (في التاب ده)، مش بتروح للسيرفر ومش بتغيّر باسورد الفصل. ومش هي اللي بتفتح الفصل — الفصل بيسأل الباسورد كل مرة.</div>' +
'</div>';
}
return '<div class="card"><b>' + cl.icon + ' ' + esc(cl.name) + '</b>' +
(row.ready ? ' <span class="chip green">جاهز</span>' : ' <span class="chip wine">لسه مقفول</span>') +
pwRow('entry', 'باسورد الدخول', !!row.ready) +
pwRow('edit', 'باسورد الإضافة والتعديل', !!row.ready_edit) +
shareRow() +
'</div>';
}).join('');
$$('#pwb button[data-note-save]').forEach(function(b){
b.onclick = function(){
var code = b.getAttribute('data-note-save');
var inp = b.parentNode.querySelector('input[data-note]');
var v = ((inp && inp.value) || '').trim();
setNotePass(code, v);
toast(v ? 'اتحفظت الملاحظة على جهازك ✓' : 'الملاحظة اتمسحت');
renderAdmin();
};
});
$$('#pwb button[data-chg]').forEach(function(b){
b.onclick = function(){
var wrap = b.parentNode.parentNode;
var inp = wrap.querySelector('input');
var v = (inp.value || '').trim();
if(!v){
inp.placeholder = 'الباسورد الجديد';
inp.focus();
b.textContent = 'حفظ';
b.className = 'btn small primary';
return;
}
if(v.length < 4){ toast('الباسورد 4 حروف على الأقل'); return; }
var lbl = b.textContent;
b.disabled = true; b.textContent = 'بيحفظ…';
rpc('class_set_one', { p_admin:adminPass(), p_class:inp.getAttribute('data-c'), p_kind:inp.getAttribute('data-k'), p_pass:v }).then(function(ok){
b.disabled = false;
if(ok === true){ toast('اتحفظ'); renderAdmin(); }
else { b.textContent = lbl; toast(srvErr(ok, 'ماحصلش — جرّب تاني')); }
}).catch(function(err){ b.disabled = false; b.textContent = lbl; toast(errMsg(err)); });
};
});
var __jkb = $('#jk-btn');
if(__jkb) __jkb.onclick = function(){
var b = $('#jk-btn'), inp = $('#jk-pass');
var v = (inp.value || '').trim();
if(!v){ inp.placeholder = 'باسورد الجوكر الجديد'; inp.focus(); b.textContent = 'حفظ'; b.className = 'btn small primary'; return; }
if(v.length < 4){ toast('الباسورد 4 حروف على الأقل'); return; }
b.disabled = true; b.textContent = 'بيحفظ…';
rpc('admin_set_master', { p_admin:adminPass(), p_pass:v }).then(function(ok){
b.disabled = false;
if(okTrue(ok)){ inp.value = ''; toast('اتحفظ باسورد الجوكر'); renderAdmin(); }
else { b.textContent = 'حفظ'; toast(srvErr(ok, 'ماحصلش — جرّب تاني')); }
}).catch(function(err){ b.disabled = false; b.textContent = 'حفظ'; toast(errMsg(err)); });
};
var jkc = $('#jk-clear');
if(jkc) jkc.onclick = function(){
askConfirm('مسح باسورد الجوكر', 'هيتوقف عن فتح الفصول وصفحة الأدمن. باقي الباسوردات زي ما هي.', 'امسح', function(){
rpc('admin_set_master', { p_admin:adminPass(), p_pass:'' }).then(function(ok){
if(okTrue(ok)){ toast('اتمسح'); renderAdmin(); } else toast(srvErr(ok, 'ماحصلش المسح — جرّب تاني'));
}).catch(function(err){ toast(errMsg(err)); });
});
};
var __aps = $('#ap-save');
if(__aps) __aps.onclick = function(){
var o = ($('#ap-old') || {}).value || '', n1 = ($('#ap-new') || {}).value || '', n2 = ($('#ap-new2') || {}).value || '';
if(!o){ toast('اكتب الباسورد الحالي'); return; }
if(n1.length < 6){ toast('الباسورد الجديد 6 حروف على الأقل'); return; }
if(n1 !== n2){ toast('التأكيد مش مطابق'); return; }
var b = $('#ap-save'); b.disabled = true; b.textContent = 'بيغيّر…';
adminSetPassCall(ADM_STAGE, o, n1).then(function(ok){
b.disabled = false; b.textContent = 'غيّر باسورد الأدمن';
if(ok === true){
adminUnlockCall(ADM_STAGE, n1).then(function(res){
if(res && res.ok && res.token){ ADMIN_TOKS[ADM_STAGE] = res.token; ADMIN_TOK = res.token; }
else { ADMIN_TOKS[ADM_STAGE] = null; ADMIN_TOK = null; }
admSave();
['#ap-old','#ap-new','#ap-new2'].forEach(function(sl){ var el = $(sl); if(el) el.value = ''; });
toast('اتغير باسورد الأدمن');
if(!ADMIN_TOK) renderAdmin();
}).catch(function(){ ADMIN_TOK = null; admSave(); toast('اتغير باسورد الأدمن — ادخل تاني'); renderAdmin(); });
} else { pwFail('صفحة الأدمن / تغيير باسورد الأدمن', '', (servant() || {}).name, o); toast(srvErr(ok, 'الباسورد الحالي غلط')); }
}).catch(function(err){ b.disabled = false; b.textContent = 'غيّر باسورد الأدمن'; toast(errMsg(err)); });
};
var _bkEl = $('#adm-backup');
if(_bkEl) _bkEl.onclick = function(){
var btn = $('#adm-backup');
if(btn){ btn.disabled = true; btn.textContent = 'بنجهّز نسخة ' + admStageName() + '…'; }
function done(){ if(btn){ btn.disabled = false; btn.textContent = 'نسخة مرحلة ' + admStageName() + ' (ملف)'; } }
allClassData(function(rows){
rpc('admin_data', { p_admin:adminPass() }).then(function(adm){
var dump = { at: new Date().toISOString(), site: 'madaraesalahad', stage: ADM_STAGE, classes: [] };
var read = 0;
(rows || []).forEach(function(r){
if(!r || isDemoClass(r.cls) || !r.data) return;
read++;
dump.classes.push({ class_code:r.cls, section:r.sec,
students:(r.data.students||[]).filter(function(st){ return !isDemoClass(st.class_code); }),
weekly:r.data.weekly||[], followups:r.data.followups||[], attendance:r.data.attendance||[] });
});
if(adm){
dump.servants = (adm.servants||[]).filter(function(s){ return !isDemoClass(s.class_code) && String(s.code||'').toUpperCase() !== 'DEMO01'; });
dump.activity = adm.activity||[];
dump.classes_pw = adm.classes||[];
dump.master = !!adm.master;
dump.counts = adm.counts||{};
}
/* اجتماعات الخدام (sv_meet) والأرشيف: كانوا ناقصين من النسخة خالص.
   sv_meet_get بيتحقق بباسورد أمناء الخدمة (MEM.amPass) مش بباسورد الأدمن،
   وأي فشل لازم يظهر في الرسالة — ممنوع catch فاضي في مسار النسخة. */
var jx = [], msFail = 0, msMonths = 0, arFail = 0;
function lastMonths(n){
var out = [], d = new Date();
for(var i = 0; i < n; i++){ var dd = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(dd.getFullYear() + '-' + p2(dd.getMonth() + 1)); }
return out;
}
var svc = (servant() || {}).code, amP = MEM.amPass || '';
if(amP){
var months = lastMonths(12);
msMonths = months.length;
months.forEach(function(m){
jx.push(rpc('sv_meet_get', { p_code: svc, p_pass: amP, p_ym: m }).then(function(r){
if(r && r.ok && r.rows){
dump.sv_meet = dump.sv_meet || [];
r.rows.forEach(function(x){ dump.sv_meet.push({ ym: m, sid: x.sid, item: x.item, box: x.box }); });
} else { msFail++; }
}).catch(function(){ msFail++; }));
});
}
jx.push(rpc('archive_list', { p_admin: adminPass() }).then(function(l){
if(Array.isArray(l)) dump.archive = l; else arFail = 1;
}).catch(function(){ arFail = 1; }));

return Promise.all(jx).then(function(){
/* الملف لازم يقول بنفسه إيه اللي مش جواه — عشان محدش يفتكره نسخة كاملة.
   (قبل كده كان بيتكتب بعد ما الملف اتنزّل، فكان بيطلع من غير القسم ده خالص) */
dump.not_included = [];
if(!amP) dump.not_included.push('اجتماعات الخدام — محتاجة باسورد أمناء الخدمة في نفس الجلسة');
if(arFail) dump.not_included.push('الأرشيف — النداء فشل وقت التصدير');
if(msFail) dump.not_included.push('اجتماعات الخدام — فشل في ' + ar(msFail) + ' من ' + ar(msMonths) + ' شهر');
var _real0 = (rows || []).filter(function(r){ return r && !isDemoClass(r.cls); });
var _miss0 = _real0.filter(function(r){ return r.failed; }).length;
if(_miss0) dump.not_included.push('فصول مش اتقرأت: ' + ar(_miss0) + ' من ' + ar(_real0.length));
download('نسخة-مدارس-الأحد-' + stageName(ADM_STAGE) + '-' + todayISO() + '.json', JSON.stringify(dump, null, 2), 'application/json');
done();
try{
localStorage.setItem('ss.lastBackup', JSON.stringify({
at: new Date().toISOString(), stage: ADM_STAGE, classes: read,
students: (dump.classes || []).reduce(function(a, c){ return a + ((c.students || []).length); }, 0),
notIncluded: (dump.not_included || []).length
}));
}catch(e){}
var msTxt = !amP
? 'اجتماعات الخدام: مش اتقرأت (محتاج باسورد أمناء الخدمة — افتح صفحة «أمناء الخدمة» مرة في نفس الجلسة وجرّب تاني)'
: (msFail ? ('اجتماعات الخدام: فشل في ' + ar(msFail) + ' من ' + ar(msMonths) + ' شهر') : ('اجتماعات الخدام: ' + ar((dump.sv_meet || []).length) + ' علامة'));
var arTxt = arFail ? 'الأرشيف: فشل' : ('الأرشيف: ' + ar((dump.archive || []).length) + ' عنصر');
var ex = ' · ' + msTxt + ' · ' + arTxt;
if(!adm) toast(read ? ('نسخة مرحلة ' + admStageName() + ' اتنزّلت — ' + ar(read) + ' فصل' + ex + '، بس من غير الخدام والسجل (التصريح انتهى — ادخل الأدمن تاني)') : ('نسخة مرحلة ' + admStageName() + ' ما نزلتش — مقدرتش أقرا الفصول، جرّب تاني'));
else {
/* العدّاد على نفس أساس read: من غير فصول الديمو، والفشل الحقيقي بس اللي بيتحسب ناقص */
var real = (rows || []).filter(function(r){ return r && !isDemoClass(r.cls); });
var tot = real.length;
var miss = real.filter(function(r){ return r.failed; }).length;
toast(read ? ('نسخة مرحلة ' + admStageName() + ' اتنزّلت — ' + ar(read) + ' من ' + ar(tot) + ' قسم' + ex + (miss ? (' — فيه ' + ar(miss) + ' قسم مش اتقرا، جرّب تاني') : '')) : ('نسخة مرحلة ' + admStageName() + ' ما نزلتش — مقدرتش أقرا الفصول، جرّب تاني'));
}
});
}).catch(function(){ done(); toast('مش قادر أجيب النسخة — جرّب تاني'); });
}, ADM_STAGE);
};
$('#adm-report').onclick = function(){ printReport(d); };
/* رسالة أبونا + تنبيهات الافتقاد: تحميل وأزرار */
try{ fmAdminLoad(); faAdminLoad(); }catch(e){}
if($('#fm-save')) $('#fm-save').onclick = function(){
var fb = $('#fm-save'), ta = $('#fm-body');
var v = ta ? String(ta.value || '').trim() : '';
if(!v){ toast('اكتب الرسالة الأول'); return; }
fb.disabled = true; fb.textContent = 'بيحفظ…';
rpc('father_msg_set', { p_admin:adminPass(), p_body:v }).then(function(ok){
fb.disabled = false; fb.textContent = 'حفظ الرسالة';
if(okTrue(ok)){ toast('اتحفظت الرسالة — ظاهرة دلوقتي لكل زائر', true); fmAdminLoad(); }
else toast('مش قادر أحفظ الرسالة — جرّب تاني');
}).catch(function(){ fb.disabled = false; fb.textContent = 'حفظ الرسالة'; toast('مش قادر أحفظ الرسالة — جرّب تاني'); });
};
if($('#fa-add')) $('#fa-add').onclick = function(){
var ab = $('#fa-add'), inp = $('#fa-body');
var v = inp ? String(inp.value || '').trim() : '';
if(!v){ toast('اكتب التنبيه الأول'); return; }
ab.disabled = true;
rpc('alert_add', { p_admin:adminPass(), p_week:null, p_body:v, p_by:((servant() || {}).name || '') }).then(function(r){
ab.disabled = false;
if(r && r.id){ if(inp) inp.value = ''; toast('اتضاف التنبيه'); faAdminLoad(); }
else toast('مش قادر أضيف التنبيه — جرّب تاني');
}).catch(function(){ ab.disabled = false; toast('مش قادر أضيف التنبيه — جرّب تاني'); });
};
try{
  if(!window.__excHook){ window.__excHook = 1;
  document.addEventListener('click', function(e){
    var b = (e.target && e.target.closest) ? e.target.closest('[data-exc]') : null;
    if(!b) return;
    var d = b.getAttribute('data-exc');
    b.disabled = true;
    var wasEx = isExceptional(d);
    var sel = document.querySelector('[data-excr="' + d + '"]');
    var r = sel ? sel.value : 'استثنائي';
    excSet(d, wasEx ? null : r).then(function(res){
      b.disabled = false;
      if(res === 'ok'){ toast(wasEx ? 'اتشالت العلامة — النسب رجعت' : ('اتعلّمت استثنائي (' + r + ') — مش هتتحسب في النسب')); }
      else { toast('ماحصلش — لازم باسورد الأدمن أو النت فصل'); }
      excRepaint();
      try{ renderClassSub(); }catch(e){}
    });
  });
  }
}catch(e){}
if($('#adm-backup2')) $('#adm-backup2').onclick = function(){ var b1 = $('#adm-backup'); if(b1 && b1.onclick) b1.onclick(); };
if($('#adm-month')) $('#adm-month').onclick = function(){ location.hash = '#/admin/month'; };
archLoad();
archPurgeInit();
recountFollowups();
}
/* ---------- الأرشيف: كل حذف بيتحفظ ٣٠ يوم ---------- */
var ARCH_KIND = { student:'مخدوم', servant:'خادم', weekly:'متابعة أسبوعية', followup:'افتقاد' };
function archLoad(){
var box = document.getElementById('arch-box');
if(!box) return;
rpc('archive_list', { p_admin:adminPass() }).then(function(list){
var box2 = document.getElementById('arch-box');
if(!box2) return;
if(!Array.isArray(list)){
/* رد مش قائمة معناه إن النداء ما نجحش — ما ينفعش نعرضه كإن الأرشيف فاضي */
var why = (list && (list.error || list.message)) ? String(list.error || list.message) : 'مش قادر أجيب الأرشيف — جرّب تحديث الصفحة';
box2.innerHTML = '<div class="banner wine">' + esc(why) + '</div>'; return;
}
/* الأرشيف كمان مقصور على مرحلة الأدمن — اللي مالوش فصل خالص بيفضل ظاهر */
list = list.filter(function(a){ return a && (!a.class_code || admInStage(a.class_code)); });
if(!list.length){ box2.innerHTML = '<div class="muted">الأرشيف فاضي — مفيش حاجة اتشالت في آخر 30 يوم.</div>'; return; }
box2.innerHTML = list.map(function(a){
var ex = a && a.expires_at ? new Date(a.expires_at).getTime() : 0;
var days = ex ? Math.max(0, Math.floor((ex - Date.now()) / 86400000)) : 0;
return '<div class="archrow">' +
'<div class="archmain">' +
'<div class="archtop"><span class="chip">' + esc(ARCH_KIND[a.kind] || a.kind || '') + '</span><b>' + esc(a.label || '—') + '</b></div>' +
'<div class="muted archmeta">' + esc(a.class_code ? classInfo(a.class_code).name : '—') + ' — اتشال ' + esc(fmtDT(a.deleted_at)) + ' — ' + (days > 0 ? 'باقي ' + ar(days) + ' يوم' : 'آخر يوم') + '</div>' +
'</div>' +
'<button class="btn small" data-arch="' + esc(a.id) + '" data-n="' + esc(a.label || '') + '">رجّعه</button>' +
'</div>';
}).join('') +
'<div class="muted" style="margin-top:8px">اللي باقي له «آخر يوم» هيتمسح نهائي بعد آخر 24 ساعة.</div>';
$$('#arch-box button[data-arch]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-arch'), nm = b.getAttribute('data-n');
askConfirm('رجوع من الأرشيف', 'هترجّع ' + nm + ' زي ما كان؟', 'رجّعه', function(){
b.disabled = true; b.textContent = 'بيرجّع…';
rpc('archive_restore', { p_admin:adminPass(), p_id:Number(id) }).then(function(r){
if(r && r.ok === true){ toast('رجع'); renderAdmin(); return; }
b.disabled = false; b.textContent = 'رجّعه';
toast(srvErr(r, 'ماحصلش — جرّب تاني'));
}).catch(function(err){ b.disabled = false; b.textContent = 'رجّعه'; toast(errMsg(err)); });
});
};
});
}).catch(function(err){
var box3 = document.getElementById('arch-box');
if(box3) box3.innerHTML = '<div class="banner wine">' + esc(errMsg(err)) + '</div>';
});
}

/* ---------- تفريغ الأرشيف نهائيًا: تحقق على السيرفر + معاينة أعداد + تأكيد صريح ---------- */
var ARCH_PURGE_WORD = 'امسح نهائي';
function archPurgeInit(){
  var card = document.getElementById('arch-purge-card');
  if(!card) return;
  /* مش أدمن (أو مرحلة إعدادي) = الكارت مش بيبان أصلًا */
  if(ADM_STAGE === 'prep' || !adminPass()){ card.style.display = 'none'; return; }
  card.style.display = '';
  var info = document.getElementById('arch-purge-info');
  var btn = document.getElementById('arch-purge-btn');
  if(info) info.textContent = 'بيحسب الأعداد…';
  if(btn) btn.disabled = true;
  rpc('admin_archive_purge', { p_admin: adminPass(), p_mode: 'info' }).then(function(r){
    if(!r || r.ok !== true){
      if(info) info.textContent = 'مش قادر أجيب أعداد الأرشيف — ' + (srvErr(r, 'جرّب تحديث الصفحة'));
      return;
    }
    var c = r.counts || {};
    var total = Number(r.total || 0);
    if(info){
      info.innerHTML = total
        ? '<b>هيتمسح نهائيًا ' + ar(total) + ' عنصر</b> — ' + archBreak(c)
        : 'الأرشيف فاضي — مفيش حاجة تتفضّي.';
    }
    if(btn){
      btn.disabled = !total;
      btn.onclick = function(){ archPurgeAsk(c, total); };
    }
  }).catch(function(err){
    if(info) info.textContent = 'مش قادر أجيب أعداد الأرشيف — ' + errMsg(err);
  });
}
/* تفصيل الأعداد بكلام واضح — كل نوع موجود في الأرشيف بيتكتب باسمه */
var ARCH_PURGE_LABEL = { student:'مخدوم', servant:'خادم', weekly:'علامة متابعة', followup:'افتقاد', attendance:'حضور', other:'أخرى' };
function archBreak(c){
  var parts = [];
  Object.keys(c || {}).forEach(function(k){
    var n = Number(c[k] || 0); if(!n) return;
    parts.push(ar(n) + ' ' + (ARCH_PURGE_LABEL[k] || k));
  });
  return parts.length ? parts.join(' / ') : '—';
}
function archPurgeAsk(c, tot){
  var total = Number(tot || 0);
  if(!total){ toast('الأرشيف فاضي'); return; }
  modal('<h2 style="color:#9b1c1c;margin:0 0 10px">تفريغ الأرشيف نهائيًا</h2>' +
    '<p class="lead" style="margin:0 0 10px">هيتمسح <b>' + ar(total) + ' عنصر</b> نهائي: ' +
    archBreak(c) + '. ' +
    '<b>مش هيرجع تاني.</b></p>' +
    '<div class="field"><label>اكتب «' + ARCH_PURGE_WORD + '» عشان تأكّد</label>' +
    '<input id="apg-word" autocomplete="off" placeholder="' + ARCH_PURGE_WORD + '"></div>' +
    '<div class="row" style="margin-top:12px">' +
    '<button class="btn" id="apg-go" disabled style="background:#9b1c1c;border-color:#9b1c1c;color:#fff">امسح نهائيًا</button>' +
    '<button class="btn ghost" onclick="closeModal()">إلغاء</button></div>' +
    '<div class="muted" id="apg-msg" style="margin-top:8px"></div>');
  var w = document.getElementById('apg-word');
  var go = document.getElementById('apg-go');
  var msg = document.getElementById('apg-msg');
  if(w && go){
    w.oninput = function(){ go.disabled = (w.value.trim() !== ARCH_PURGE_WORD); };
    w.focus();
  }
  if(go) go.onclick = function(){
    go.disabled = true; go.textContent = 'بيمسح…';
    rpc('admin_archive_purge', { p_admin: adminPass(), p_mode: 'purge', p_confirm: ARCH_PURGE_WORD }).then(function(r){
      if(r && r.ok === true){
        closeModal();
        toast('اتفضّى نهائي — ' + ar(Number(r.total||0)) + ' عنصر اتمسحوا خلاص');
        renderAdmin();
        return;
      }
      go.disabled = false; go.textContent = 'امسح نهائيًا';
      if(msg) msg.textContent = srvErr(r, 'ماحصلش المسح — جرّب تاني');
    }).catch(function(err){
      go.disabled = false; go.textContent = 'امسح نهائيًا';
      if(msg) msg.textContent = errMsg(err);
    });
  };
}
function askRange(cb){
var t = todayISO();
var t0 = floorDate(t.slice(0,8) + '01');
modal('<h2>تقرير الشهر للطباعة</h2><p class="lead">اختار الفترة اللي عايز تطبعها.</p>' +
'<div class="kv" style="margin-top:10px"><div><span>من تاريخ</span><input id="rg-from" type="date" min="' + LAUNCH_DATE + '" value="' + t0 + '"></div>' +
'<div><span>لحد تاريخ</span><input id="rg-to" type="date" min="' + LAUNCH_DATE + '" value="' + t + '"></div></div>' +
'<div class="row" style="margin-top:14px"><button class="btn primary" id="rg-ok">اطبع التقرير</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
var o = $('#rg-ok');
if(o) o.onclick = function(){
var f = $('#rg-from').value, tt = $('#rg-to').value;
if(!f || !tt){ toast('اختار التاريخين'); return; }
f = floorDate(f);
if(tt < f) tt = f;
if(tt < LAUNCH_DATE){ toast('الموقع بدأ ' + arDate(LAUNCH_DATE) + ' — مفيش بيانات قبل كده'); return; }
if(f < LAUNCH_DATE) f = LAUNCH_DATE;
closeModal(); cb(f, tt);
};
}
/* ---------- تجميع بيانات كل الفصول (نسخة احتياطية + تقرير) ---------- */
/* تصريح المرحلة نفسها: إعدادي بتصريح إعدادي وابتدائي بتصريح ابتدائي */
function stageTok(stage){ if(!stage) return adminPass(); return ADMIN_TOKS[stage] || null; }
function allClassData(cb, stage){
var combos = [];
CFG.classes.forEach(function(c){
if(stage && (c.stage || 'primary') !== stage) return;
if(c.split && !c.mixReports){ SECTIONS.forEach(function(sec){ combos.push([c.code, sec.code]); }); }
else combos.push([c.code, null]);
});
/* كل الفصول بتتجاب مع بعض (مش واحدة ورا التانية) — نفس النتيجة بنفس الترتيب،
   بس الوقت بقى وقت أبطأ نداء واحد بدل مجموع النداءات كلها. */
var out = new Array(combos.length), done = 0;
if(!combos.length){ cb(out); return; }
combos.forEach(function(pair, idx){
var cc = pair[0], sc = pair[1];
rpc('admin_class_view', secArg({ p_atok:stageTok(stage), p_class:cc, p_section:sc })).then(function(d){
out[idx] = { cls:cc, sec:sc, data:d || null };
}).catch(function(){
out[idx] = { cls:cc, sec:sc, data:null, failed:1 };
}).then(function(){
done++;
if(done >= combos.length) cb(out);
});
});
}
function isDemoClass(c){ return String(c || '') === 'demo'; }
/* ---------- تجميع بيانات التقرير ---------- */
function buildReport(from, to, cb, stage){
allClassData(function(rows){
var any = (rows || []).some(function(r){ return r && r.data; });
if(!any){ cb(null); return; }
var f = floorDate(from), t = String(to).slice(0,10);
if(t < f) t = f;
var today = todayISO();
var stop = t < today ? t : today;
function countFri(a, b){
if(!a || !b || a > b) return 0;
var d = new Date(+a.slice(0,4), +a.slice(5,7)-1, +a.slice(8,10));
var e = new Date(+b.slice(0,4), +b.slice(5,7)-1, +b.slice(8,10));
var n = 0;
while(d <= e){
var kk = d.getFullYear() + '-' + p2(d.getMonth()+1) + '-' + p2(d.getDate());
if(d.getDay() === 5 && !isSkippedDay(kk)) n++;
d.setDate(d.getDate()+1);
}
return n;
}
var byClass = {}, absentees = [], topList = [], fus = [], allDays = {}, missing = [];
var cal = {};
(function(){
var y = +f.slice(0,4), m = +f.slice(5,7), y2 = +t.slice(0,4), m2 = +t.slice(5,7);
while(y < y2 || (y === y2 && m <= m2)){
monthFridays(y + '-' + p2(m)).forEach(function(d){ if(d >= f && d <= t) cal[d] = 1; });
m++; if(m > 12){ m = 1; y++; }
}
})();
function gOf(r, st){
if(!isSplitCls(r.cls)) return 'all';
if(r.sec === 'boys' || r.sec === 'girls') return r.sec;
if(st && (st.section === 'boys' || st.section === 'girls')) return st.section;
return 'unk';
}
rows.forEach(function(r){
if(!r || isDemoClass(r.cls)) return;
if(!r.data){ missing.push({ cls:r.cls, sec:r.sec || null }); return; }
var sts = (r.data.students||[]).filter(function(x){ return !isDemoClass(x.class_code); });
var byId = {}; sts.forEach(function(st){ byId[st.id] = st; });
var wc = mbWeeklyCounts(r.data.weekly, f, t, function(d){ return !!cal[d]; });
var marks = wc.marks, daySet = wc.daySet;
Object.keys(daySet).forEach(function(d){ allDays[d] = 1; });
var days = Object.keys(daySet).sort();
var c = byClass[r.cls] = byClass[r.cls] || { class_code:r.cls, groups:{}, students:0, present:0, absent:0, expected:0, daySet:{} };
days.forEach(function(d){ c.daySet[d] = 1; });
var buckets = {};
sts.forEach(function(st){ var g = gOf(r, st); (buckets[g] = buckets[g] || []).push(st); });
Object.keys(buckets).forEach(function(g){
var grp = c.groups[g] = c.groups[g] || { g:g, students:0, present:0, absent:0, expected:0, daySet:{} };
days.forEach(function(d){ grp.daySet[d] = 1; });
buckets[g].forEach(function(st){
var reg = st.created_at ? String(st.created_at).slice(0,10) : f;
var denom = 0;
for(var i = 0; i < days.length; i++){ if(days[i] >= reg) denom++; }
var rec = marks[st.id] || { m:0, t:0, s:0 };
var ab = Math.max(0, denom - rec.s);
grp.students++; grp.present += rec.s; grp.absent += ab; grp.expected += denom;
c.students++; c.present += rec.s; c.absent += ab; c.expected += denom;
if(ab > 0) absentees.push({ name:st.name, class_code:r.cls, sec:g, absent:ab });
var pts = rec.m + rec.t + rec.s;
if(pts > 0) topList.push({ name:st.name, class_code:r.cls, sec:g, m:rec.m, t:rec.t, s:rec.s, pts:pts });
});
});
(r.data.followups||[]).forEach(function(x){
var wk = String(x.week || '').slice(0,10);
if(!wk || wk < f || wk > t) return;
if(!cal[wk]) return;
var st = byId[x.sid];
fus.push({ week:wk, name:st ? st.name : '—', class_code:r.cls, sec:(st ? gOf(r, st) : (r.sec || 'unk')), kind:x.kind || '', note:x.note || '', outcome:x.outcome || '', by:x.by || '' });
});
});
var GORD = { girls:0, boys:1, unk:2 };
var classes = Object.keys(byClass).map(function(k){
var c = byClass[k];
c.days = Object.keys(c.daySet).length;
c.pct = c.expected > 0 ? Math.round(c.present * 100 / c.expected) : null;
c.list = Object.keys(c.groups).map(function(g){
var grp = c.groups[g];
grp.class_code = c.class_code;
grp.days = Object.keys(grp.daySet).length;
grp.pct = grp.expected > 0 ? Math.round(grp.present * 100 / grp.expected) : null;
return grp;
}).sort(function(a, b){
var ga = GORD[a.g] == null ? 3 : GORD[a.g], gb = GORD[b.g] == null ? 3 : GORD[b.g];
return ga - gb;
});
c.unk = (c.groups.unk || {}).students || 0;
return c;
}).sort(function(a, b){
var pa = a.pct == null ? -1 : a.pct, pb = b.pct == null ? -1 : b.pct;
if(pb !== pa) return pb - pa;
return a.class_code < b.class_code ? -1 : 1;
});
var groups = [];
classes.forEach(function(c){ c.list.forEach(function(g){ groups.push(g); }); });
absentees.sort(function(a, b){ return b.absent - a.absent; });
topList.sort(function(a, b){ return (b.pts - a.pts) || (b.s - a.s) || (b.m - a.m); });
/* نفس استثناء الافتقاد اللي في الشاشة: 11/12 مش محسوبة، عشان التقرير والشاشة يقولوا نفس الرقم */
fus = fus.filter(function(x){ return !isFolSkippedDay(x.week); });
fus.sort(function(a, b){ return a.week < b.week ? 1 : (a.week > b.week ? -1 : 0); });
/* رقم التقرير = عدد الصفوف المعروضة بالظبط */
/* التقرير يعرض كل سجلات الافتقاد في الفترة — مفيش قص. التقسيم على صفحات A4 بيتعامل مع العدد. */
var students = classes.reduce(function(s, c){ return s + c.students; }, 0);
var unkStudents = classes.reduce(function(s, c){ return s + c.unk; }, 0);
cb({
from: f, to: t, stop: stop,
expected: countFri(f, stop),
recorded: Object.keys(allDays).sort(),
classes: classes,
groups: groups,
missing: missing,
unkStudents: unkStudents,
absentees: absentees.slice(0, 10),
absentTotal: absentees.length,
top: topList.slice(0, 5),
followups: fus,
followTotal: fus.length,
students: students,
stage: (stage || 'primary')
});
}, (stage || 'primary'));
}
/* ---------- بناء مستند الطباعة (A4) ---------- */
function rptPctTxt(p){ return p == null ? '—' : ar(p) + '%'; }
function rptDocHtml(rep, meta){
meta = meta || {};
var cname = function(code){ return (classInfo(code) || {}).name || code || '—'; };
var glabel = function(code, g){
var n = cname(code);
if(g === 'boys') return n + ' أولاد';
if(g === 'girls') return n + ' بنات';
return n;
};
var cls = rep.classes || [];
var grps = [];
cls.forEach(function(c){
if(c.list && c.list.length){ c.list.forEach(function(g){ grps.push(g); }); }
else { grps.push({ g:'unk', class_code:c.class_code, students:c.students, present:c.present, absent:c.absent, expected:c.expected, days:c.days, pct:c.pct }); }
});
var withData = grps.filter(function(g){ return g.pct != null; }).slice().sort(function(a, b){ return b.pct - a.pct; });
var best = withData.length ? withData[0] : null;
var worst = withData.length > 1 ? withData[withData.length - 1] : null;
var totPresent = cls.reduce(function(s, c){ return s + c.present; }, 0);
var totExp = cls.reduce(function(s, c){ return s + c.expected; }, 0);
var totPct = totExp > 0 ? Math.round(totPresent * 100 / totExp) : null;
var recN = (rep.recorded || []).length;
var nBoys = 0, nGirls = 0, nUnk = 0;
grps.forEach(function(g){
if(g.g === 'boys') nBoys += g.students;
else if(g.g === 'girls') nGirls += g.students;
else nUnk += g.students;
});
var gen = meta.at || new Date();
var by = meta.by || 'مشرف الموقع';
var units = [];

units.push({ t:'block', html:
'<div class="rcov">' +
'<div class="rch">كنيسة العذراء مريم برك الخيام</div>' +
'<div class="rsi">مدارس الأحد · madaraesalahad.github.io</div>' +
'<h1 class="rti">تقرير الحضور والغياب</h1>' +
'<div class="rper">المرحلة: <b>' + stageName(rep.stage) + '</b></div>' +
'<div class="rper">الفترة: من <b>' + esc(arDate(rep.from)) + '</b> إلى <b>' + esc(arDate(rep.to)) + '</b>' +
(rep.stop && rep.to && rep.stop < rep.to ? ' — والجمعات محسوبة لحد <b>' + esc(arDate(rep.stop)) + '</b>' : '') + '</div>' +
'<div class="rmeta">' +
'<div><span>عدد الجمعات في الفترة</span><b>' + ar(rep.expected) + '</b></div>' +
'<div><span>جمعات اتسجل فيها حضور</span><b>' + ar(recN) + '</b></div>' +
'<div><span>المخدومين</span><b>' + ar(rep.students) + '</b></div>' +
'</div>' +
'<div class="rwho">اتولّد آليًا من الموقع في ' + esc(fmtDT(gen.toISOString())) + ' — اتصدّر بواسطة: <b>' + esc(by) + '</b></div>' +
'</div>' });

var sumLines = [];
sumLines.push('من ' + esc(arDate(rep.from)) + ' لحد ' + esc(arDate(rep.stop || rep.to)) + ' فيها <b>' + friCountTxt(rep.expected) + '</b>، واتسجل حضور في <b>' + ar(recN) + '</b> منهم.' + ((rep.stop && rep.to && rep.stop < rep.to) ? ' (الجمعات اللي لسه مجتش مش بتتحسب.)' : ''));
sumLines.push('عدد المخدومين <b>' + ar(rep.students) + '</b>، ونسبة الحضور الكلية <b>' + rptPctTxt(totPct) + '</b> من العلامات المتوقعة في الجمعات المسجّلة.');
if(nBoys + nGirls > 0){
var parts = [];
if(nGirls) parts.push('بنات <b>' + ar(nGirls) + '</b>');
if(nBoys) parts.push('أولاد <b>' + ar(nBoys) + '</b>');
sumLines.push('التوزيع: ' + parts.join(' · ') + (nUnk ? ' · جنسهم مش مسجّل <b>' + ar(nUnk) + '</b>' : '') + '.');
} else if(nUnk){
sumLines.push('الجنس مش مسجّل في بيانات الفصول دي، فالمخدومين معروضين بإجمالي الفصل من غير تقسيم.');
}
if(best && worst){
sumLines.push('أعلى نسبة حضور خدمة: <b>' + esc(glabel(best.class_code, best.g)) + '</b> (' + rptPctTxt(best.pct) + ') — أقل نسبة حضور خدمة: <b>' + esc(glabel(worst.class_code, worst.g)) + '</b> (' + rptPctTxt(worst.pct) + ').');
} else if(best){
sumLines.push('القسم اللي فيه بيانات: <b>' + esc(glabel(best.class_code, best.g)) + '</b> (' + rptPctTxt(best.pct) + ').');
} else {
sumLines.push('مفيش حضور متسجل في الفترة دي، فمفيش نسب تتحسب.');
}
units.push({ t:'block', html: '<h2 class="rh2">ملخص تنفيذي</h2><ul class="rsum">' + sumLines.map(function(l){ return '<li>' + l + '</li>'; }).join('') + '</ul>' });

function rowHtml(label, students, days, present, absent, pct, sub){
return '<tr' + (sub ? ' class="rsub"' : '') + '><td class="rn">' + esc(label) + '</td><td>' + ar(students) + '</td><td>' + ar(days) + '</td>' +
'<td>' + (days ? ar(present) : '<span class="rnd">—</span>') + '</td><td>' + (days ? ar(absent) : '<span class="rnd">—</span>') + '</td>' +
'<td class="rb">' + (pct == null ? '<span class="rnd">—</span>' : ar(pct) + '%') + '</td></tr>';
}
units.push({ t:'block', html: '<h2 class="rh2">ملخص الفصول والأقسام</h2>' });
var rows = [];
cls.forEach(function(c){
if(c.list && c.list.length){
c.list.forEach(function(g){ rows.push(rowHtml(glabel(c.class_code, g.g), g.students, g.days, g.present, g.absent, g.pct, false)); });
if(c.list.length > 1){ rows.push(rowHtml('إجمالي ' + cname(c.class_code), c.students, c.days, c.present, c.absent, c.pct, true)); }
} else {
rows.push(rowHtml(cname(c.class_code), c.students, c.days, c.present, c.absent, c.pct, false));
}
});
units.push({ t:'table', head: '<tr><th scope="col">الفصل / القسم</th><th scope="col">مخدومين</th><th scope="col">جمعات مسجّلة</th><th scope="col">حاضر</th><th scope="col">غايب</th><th scope="col">نسبة حضور الخدمة</th></tr>',
rows: rows });
units.push({ t:'block', html: '<p class="rnote">النسبة = حاضر ÷ (حاضر + غايب). المخدوم اللي اتسجل بعد الجمعات المسجّلة مبيتحسبش في المقام.</p>' });

var bars = grps.map(function(g){
var w = g.pct == null ? 0 : Math.max(0, Math.min(100, g.pct));
return '<div class="rbar"><span class="rl">' + esc(glabel(g.class_code, g.g)) + '</span>' +
'<span class="rtrack"><i style="width:' + w + '%"></i></span>' +
'<span class="rv">' + (g.pct == null ? '—' : ar(g.pct) + '%') + '</span></div>';
}).join('');
var notes = ['النسبة بتتحسب من الجمعات اللي اتسجل فيها حضور فعلًا، مش من كل جمعات الشهر. «—» يعني مفيش بيانات مسجلة للقسم في الفترة.'];
/* الجمعات المتشالة من الشهر: لازم تتقال في الورق كمان، مش في الشاشة بس */
(function(){
var sk = [], y = +String(rep.from).slice(0,4), mo = +String(rep.from).slice(5,7);
var y2 = +String(rep.stop || rep.to).slice(0,4), mo2 = +String(rep.stop || rep.to).slice(5,7);
if(!y || !mo || !y2 || !mo2) return;
while(y < y2 || (y === y2 && mo <= mo2)){
skippedInMonth(y + '-' + p2(mo)).forEach(function(d){ sk.push(d); });
mo++; if(mo > 12){ mo = 1; y++; }
}
if(sk.length){ notes.push('الجمعات دي مش محسوبة في التقرير لأنها متشالة من الشهر: <b>' + sk.map(function(x){ return esc(arDate(new Date(x + 'T12:00:00'))); }).join('، ') + '</b>.'); }
})();
if(nUnk){
var unkNames = [];
cls.forEach(function(c){ if(c.unk) unkNames.push(cname(c.class_code) + ' (' + ar(c.unk) + ')'); });
notes.push('فيه <b>' + ar(nUnk) + '</b> مخدوم مالهمش جنس مسجّل في البيانات — ' + esc(unkNames.join('، ')) + ' — وعرضتهم بإجمالي الفصل من غير ما أوزعهم على قسم.');
}
if(rep.missing && rep.missing.length){
var missNames = rep.missing.map(function(m){ return glabel(m.cls, m.sec || 'unk'); });
notes.push('أقسام مفيش لها بيانات راجعة في التقرير: ' + esc(missNames.join('، ')) + '.');
}
units.push({ t:'block', html: '<h2 class="rh2">نسبة الحضور لكل قسم</h2><div class="rchart">' + bars + '</div>' +
'<p class="rnote">' + notes.join('<br>') + '</p>' });

units.push({ t:'block', html: '<h2 class="rh2">أكثر غياب</h2>' });
if(rep.absentees && rep.absentees.length){
units.push({ t:'table', head:'<tr><th scope="col">الاسم</th><th scope="col">الفصل / القسم</th><th scope="col">جمعات غايب</th></tr>',
rows: rep.absentees.map(function(a){
return '<tr><td class="rn">' + esc(a.name) + '</td><td>' + esc(glabel(a.class_code, a.sec)) + '</td><td>' + ar(a.absent) + '</td></tr>';
}) });
units.push({ t:'block', html: '<p class="rnote">أعلى ' + ar(rep.absentees.length) + ' حالات من إجمالي ' + kidN(rep.absentTotal) + ' عندهم غياب في الفترة.</p>' });
} else {
units.push({ t:'block', html: '<p class="rnote">مفيش غياب متسجل في الفترة دي 👌</p>' });
}

units.push({ t:'block', html: '<h2 class="rh2">أفضل المخدومين</h2>' });
if(rep.top && rep.top.length){
units.push({ t:'table', head:'<tr><th scope="col">#</th><th scope="col">الاسم</th><th scope="col">الفصل / القسم</th><th scope="col">قداس</th><th scope="col">خدمة</th><th scope="col">النقاط</th></tr>',
rows: rep.top.map(function(s, i){
return '<tr><td>' + ar(i + 1) + '</td><td class="rn">' + esc(s.name) + '</td><td>' + esc(glabel(s.class_code, s.sec)) + '</td><td>' + ar(s.m) + '</td><td>' + ar(s.s) + '</td><td class="rb">' + ar(s.pts) + '</td></tr>';
}) });
units.push({ t:'block', html: '<p class="rnote">النقاط = مجموع علامات القداس والخدمة والتحضير في الجمعات المسجّلة خلال الفترة.</p>' });
} else {
units.push({ t:'block', html: '<p class="rnote">مفيش علامات متابعة متسجلة في الفترة، فمفيش ترتيب للمخدومين.</p>' });
}

units.push({ t:'block', html: '<h2 class="rh2">الافتقاد والمتابعة</h2>' });
units.push({ t:'block', html: '<p class="rline">عدد زيارات/اتصالات الافتقاد المسجلة في الفترة: <b>' + ar(rep.followTotal) + '</b></p>' });
if(rep.followups && rep.followups.length){
units.push({ t:'table', head:'<tr><th scope="col">التاريخ</th><th scope="col">الاسم</th><th scope="col">الفصل / القسم</th><th scope="col">النوع</th><th scope="col">النتيجة</th></tr>',
rows: rep.followups.map(function(x){
var kind = x.kind === 'phone' ? 'تليفوني' : (x.kind === 'home' ? 'منزلي' : '—');
return '<tr><td>' + esc(arDate(x.week)) + '</td><td class="rn">' + esc(x.name) + '</td><td>' + esc(glabel(x.class_code, x.sec)) + '</td><td>' + kind + '</td><td class="rnt">' + esc([folOutLabel(x.outcome), String(x.note || '').trim()].filter(Boolean).join(' — ') || '—') + '</td></tr>';
}) });
} else {
/* الجمعات المستثناة من الافتقاد بس (مش من الشهر كله) — لازم تتقال،
   وإلا القارئ يفهم إن محدش سجّل حاجة خالص */
var _fsk = [];
(function(){
var lo = String(rep.from).slice(0,10), hi = String(rep.stop || rep.to).slice(0,10);
var y = +lo.slice(0,4), mo = +lo.slice(5,7), y2 = +hi.slice(0,4), mo2 = +hi.slice(5,7);
if(!y || !mo || !y2 || !mo2) return;
while(y < y2 || (y === y2 && mo <= mo2)){
skippedInMonth(y + '-' + p2(mo), true).forEach(function(d){
if(d >= lo && d <= hi && !isSkippedDay(d) && _fsk.indexOf(d) < 0) _fsk.push(d);
});
mo++; if(mo > 12){ mo = 1; y++; }
}
})();
var _fskTxt = _fsk.map(function(d){ return ar(+d.slice(8,10)) + '/' + ar(+d.slice(5,7)); });
units.push({ t:'block', html: '<p class="rnote">مفيش افتقاد متسجل في الفترة دي' +
(_fskTxt.length === 1 ? (' — وجمعة ' + _fskTxt[0] + ' مستثناة من الافتقاد.') :
(_fskTxt.length > 1 ? (' — والجمعات دي مستثناة من الافتقاد: ' + _fskTxt.join('، ') + '.') : '.')) + '</p>' });
}

var unitsJson = JSON.stringify(units).replace(/<\/script/gi, '<\\/script');
var pagSrc = rptPaginate.toString();
var docScript = '(function(){var UNITS=' + unitsJson + ';var RPT=' + pagSrc + ';' +
'var pages=RPT(UNITS);var root=document.getElementById("rroot");' +
'root.innerHTML=pages.map(function(inner,i){return \'<section class="rpg"><div class="rbody">\'+inner+\'</div>' +
'<div class="rfoot"><span>تقرير آلي من موقع مدارس الأحد — كنيسة العذراء مريم برك الخيام</span>' +
'<span>صفحة \'+(i+1)+\' من \'+pages.length+\'</span></div></section>\';}).join("");' +
'window.addEventListener("load",function(){setTimeout(function(){try{if(!window.AndroidHost)window.print()}catch(e){}},450)});})();';
var css = ''
+ '@page{size:A4;margin:0}'
+ '*{box-sizing:border-box}'
+ 'html,body{margin:0;padding:0}'
+ 'body{background:#e9edf2;color:#1f1b16;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;direction:rtl}'
+ '.rwrap{padding:8mm 0}'
+ '.rpg{position:relative;width:210mm;height:297mm;padding:14mm 13mm 22mm;background:#fff;margin:0 auto 8mm;box-shadow:0 2px 12px rgba(0,0,0,.14);overflow:hidden}'
+ '.rbody{height:100%;overflow:hidden}'
+ '.rfoot{position:absolute;bottom:9mm;left:13mm;right:13mm;display:flex;justify-content:space-between;gap:6mm;align-items:center;font-size:8.4pt;color:#6f6657;border-top:.35mm solid #e4dbc9;padding-top:2.2mm}'
+ '.rcov{border:.5mm solid #d9cfb9;border-radius:4mm;padding:10mm 9mm;background:linear-gradient(180deg,#fbf8f1,#fff)}'
+ '.rch{font-size:13pt;font-weight:800;color:#1f4f8b;letter-spacing:.2px}'
+ '.rsi{font-size:9.5pt;color:#6f6657;margin-top:1.5mm}'
+ '.rti{font-size:24pt;margin:9mm 0 4mm;color:#16396a;font-weight:900}'
+ '.rper{font-size:11.5pt;color:#2b2620}'
+ '.rmeta{display:flex;gap:4mm;margin-top:7mm;flex-wrap:wrap}'
+ '.rmeta>div{flex:1 1 40mm;border:.35mm solid #e4dbc9;border-radius:3mm;padding:3.5mm 4mm;background:#fff}'
+ '.rmeta span{display:block;font-size:8.6pt;color:#6b6252;margin-bottom:1.5mm}'
+ '.rmeta b{font-size:15pt;color:#1f4f8b}'
+ '.rwho{margin-top:8mm;font-size:9pt;color:#6f6657;border-top:.35mm dashed #ddd3bf;padding-top:3mm}'
+ '.rh2{font-size:13pt;color:#16396a;margin:0 0 3mm;padding-bottom:1.8mm;border-bottom:.45mm solid #e4dbc9}'
+ '.rsum{margin:0 0 4mm;padding-inline-start:5mm;font-size:10.5pt;line-height:1.9}'
+ '.rline{font-size:10.5pt;margin:0 0 3mm}'
+ '.rnote{font-size:8.8pt;color:#5f5748;margin:2.5mm 0 0;line-height:1.7}'
+ 'table.rt{width:100%;border-collapse:collapse;margin:0 0 3mm;table-layout:fixed}'
+ 'table.rt th{background:#f4efe2;color:#4a4237;font-size:9pt;font-weight:800;padding:2.4mm 2mm;border:.3mm solid #e0d7c3;text-align:center}'
+ 'table.rt td{font-size:9.5pt;padding:2.2mm 2mm;border:.3mm solid #ece4d4;text-align:center;color:#2b2620}'
+ 'table.rt td.rn{text-align:right;font-weight:700}'
+ 'table.rt td.rb{font-weight:800;color:#1f4f8b}'
+ 'table.rt td.rnt{text-align:right;font-size:8.8pt;color:#5a5145;white-space:normal;word-break:break-word}'
+ 'table.rt tbody tr:nth-child(even) td{background:#fcfaf4}'
+ '.rnd{color:#a99f8c}'
+ 'table.rt tr.rsub td{background:#f4efe2;font-weight:800;color:#16396a}'
+ 'table.rt tr.rsub td.rn{font-weight:800}'
+ '.rchart{margin:1mm 0 0}'
+ '.rbar{display:flex;align-items:center;gap:3mm;margin-bottom:2.6mm}'
+ '.rl{flex:0 0 34mm;font-size:9.5pt;font-weight:700;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+ '.rtrack{flex:1 1 auto;height:5.6mm;background:#eee9dd;border-radius:2.8mm;overflow:hidden;display:block}'
+ '.rtrack i{display:block;height:100%;background:linear-gradient(90deg,#2a6cb5,#1f4f8b);border-radius:2.8mm}'
+ '.rv{flex:0 0 16mm;font-size:9.5pt;font-weight:800;color:#1f4f8b;text-align:left}'
+ '.rbtn{position:fixed;inset-block-start:6mm;inset-inline-start:6mm;z-index:9;background:#1f4f8b;color:#fff;border:0;border-radius:3mm;padding:3mm 5mm;font:inherit;font-weight:800;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.2)}'
+ '@media screen and (max-width:820px){.rwrap{zoom:.44}.rbtn{zoom:1}}'
+ '@media print{body{background:#fff}.rwrap{padding:0}.rpg{margin:0;box-shadow:none;break-after:page;page-break-after:always}.rpg:last-child{break-after:auto;page-break-after:auto}.rbtn{display:none!important}}';

return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
'<meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">' +
'<title>تقرير الحضور والغياب — ' + esc(arDate(rep.from)) + ' إلى ' + esc(arDate(rep.to)) + '</title>' +
'<style>' + fontFaceCss() + '</style>' +
'<style>' + css + '</style></head><body>' +
'<button class="rbtn" onclick="window.print()">طباعة / حفظ PDF</button>' +
'<div class="rwrap" id="rroot"></div>' +
'<script>' + docScript + '<\/script>' +
'</body></html>';

}
/* ---------- تقسيم المحتوى على صفحات A4 ---------- */
function rptPaginate(units){
var PH = 297, PADT = 14, PADB = 22, PADX = 13;
var mm = 3.7795275591;
var W = (210 - PADX * 2) * mm;
var H = (PH - PADT - PADB) * mm - 26;
var box = document.createElement('div');
box.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;width:' + W + 'px;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;font-size:16px;';
document.body.appendChild(box);
var pages = [], cur = document.createElement('div');
cur.style.overflow = 'hidden';
box.appendChild(cur);
function pageH(){ return cur.getBoundingClientRect().height; }
function next(){ pages.push(cur.innerHTML); cur = document.createElement('div'); cur.style.overflow = 'hidden'; box.appendChild(cur); }
function addBlock(html){
if(html.indexOf('<h2') === 0 && pageH() > H - 30 * mm){ next(); }
var d = document.createElement('div');
d.innerHTML = html;
cur.appendChild(d);
if(pageH() > H && cur.childNodes.length > 1){ cur.removeChild(d); next(); cur.appendChild(d); }
}
function addTable(head, rows){
var i = 0;
while(i < rows.length){
var t = document.createElement('table');
t.className = 'rt';
var th = document.createElement('thead'); th.innerHTML = head; t.appendChild(th);
var tb = document.createElement('tbody'); t.appendChild(tb);
cur.appendChild(t);
var placed = 0;
while(i < rows.length){
var tr = document.createElement('tr'); tr.innerHTML = rows[i]; tb.appendChild(tr);
if(pageH() > H){
tb.removeChild(tr);
if(placed === 0){ tb.appendChild(tr); i++; placed++; }
break;
}
i++; placed++;
}
if(i < rows.length){ next(); }
}
}
units.forEach(function(u){ if(u.t === 'table') addTable(u.head, u.rows || []); else addBlock(u.html); });
pages.push(cur.innerHTML);
document.body.removeChild(box);
return pages.length ? pages : [''];
}
function printReport(d){
askRange(function(from, to){
/* نفتح النافذة فورًا في نفس ضغطة المستخدم (المتصفح بيسقط صلاحية الفتح بعد ~5 ثواني)، ونكتب فيها مؤشر تحميل، وبعدين نكتب التقرير لما البيانات تجهز */
var w = null;
try{ w = window.open('', '_blank'); }catch(e){ w = null; }
if(w){
try{
w.document.open();
w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content"><title>بيتجهّز التقرير…</title><style>body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;background:#f7f4ec;color:#22303f;margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.b{padding:26px 20px}.sp{width:34px;height:34px;margin:0 auto 16px;border:4px solid #e2dbc9;border-top-color:#1f4f8b;border-radius:50%;animation:r 1s linear infinite}@keyframes r{to{transform:rotate(360deg)}}p{margin:0;font-size:15px;font-weight:700;line-height:1.9}</style></head><body><div class="b"><div class="sp"></div><p>بيتجهّز التقرير…</p><p style="font-size:12.5px;font-weight:600;color:#6b6353">استنى لحد ما البيانات تخلص، وبعدها هتلاقي زرار الطباعة.</p></div></body></html>');
w.document.close();
}catch(e){}
}else{ toast('المتصفح منع فتح النافذة — هنجهّز التقرير وأديك زرار يفتحه'); }
buildReport(from, to, function(rep){
if(!rep){ if(w && !w.closed){ try{ w.close(); }catch(e){} } toast('مش قادر أجيب التقرير — جرّب تاني'); return; }
var by = (servant() || {}).name || (d && d.master ? 'الأدمن الرئيسي' : 'مشرف الموقع');
var html = rptDocHtml(rep, { by: by, at: new Date() });
if(w && !w.closed){ w.document.open(); w.document.write(html); w.document.close(); return; }
reportFallback(html);
}, ADM_STAGE);
});
}
/* لو النافذة اتقفلت أو المتصفح منعها: نحتفظ بالتقرير ونعرض زرار يفتحه بضغطة جديدة */
var _rptHtml = '';
function reportFallback(html){
_rptHtml = html;
modal('<h2>التقرير جاهز</h2><p class="lead">نافذة الطباعة اتقفلت قبل ما التقرير يجهز. دوس الزرار عشان تفتحه.</p><div class="row" style="margin-top:14px"><button class="btn primary" id="rp-open">افتح التقرير للطباعة</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>');
var b = $('#rp-open');
if(b) b.onclick = function(){
var nw = window.open('', '_blank');
if(!nw){ toast('المتصفح منع فتح صفحة الطباعة'); return; }
nw.document.open(); nw.document.write(_rptHtml); nw.document.close();
closeModal();
};
}


/* ===== MB REPORT START ===== */
function isSplitCls(code){ var ci = classInfo(code || (typeof MEM !== 'undefined' && MEM && MEM.cls)); return !!(ci && ci.split); }
/* ================= التقرير الشهري الشامل — منطق التقرير ================= */
var MB_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function mbP2(n){ return (n < 10 ? '0' : '') + n; }
function mbEsc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
function mbAr(n){ return String(n == null ? '' : n); }
function mbToday(){ return (typeof todayISO === 'function') ? todayISO() : (function(){ var d = new Date(); return d.getFullYear() + '-' + mbP2(d.getMonth()+1) + '-' + mbP2(d.getDate()); })(); }
function mbSkipped(d){ return (typeof isSkippedDay === 'function') ? isSkippedDay(d) : false; }
function mbClassList(){ return (typeof CFG !== 'undefined' && CFG.classes) ? CFG.classes : []; }
function mbClassName(code){ if(typeof classInfo === 'function'){ return (classInfo(code) || {}).name || code; } return code; }
function mbIsDemo(c){ return String(c || '') === 'demo'; }
function mbSecName(sec){ return sec === 'boys' ? 'أولاد' : (sec === 'girls' ? 'بنات' : ''); }
/* ===== قاعدة واحدة للصفوف المكررة في «المتابعة الأسبوعية»: آخر صف بيكسب =====
   نفس الدالة مستخدمة في التقرير الشهري الجديد (monthlyData) وفي buildReport القديم،
   فمستحيل الاتنين يطلعوا رقمين مختلفين لنفس البيانات. */
function mbLastWeekly(weekly){
  var seen = {};
  (weekly || []).forEach(function(w){
    if(!w || !w.sid) return;
    var d = String(w.day || '').slice(0,10);
    if(!d) return;
    seen[w.sid + '|' + d] = w;
  });
  return seen;
}
/* نفس القاعدة بعدّ الجمعات: علامات كل مخدوم + الأيام اللي فيها تسجيل */
function mbWeeklyCounts(weekly, from, to, keepDay){
  var seen = mbLastWeekly(weekly), marks = {}, daySet = {};
  Object.keys(seen).forEach(function(k){
    var w = seen[k], d = String(w.day || '').slice(0,10);
    if(from && d < from) return;
    if(to && d > to) return;
    if(keepDay && !keepDay(d)) return;
    if(!(w.m || w.t || w.s)) return;
    daySet[d] = 1;
    var rec = marks[w.sid] = marks[w.sid] || { m:0, t:0, s:0 };
    if(w.m) rec.m++; if(w.t) rec.t++; if(w.s) rec.s++;
  });
  return { marks: marks, daySet: daySet };
}

function mbFridays(ym){
  var y = +ym.slice(0,4), mo = +ym.slice(5,7), out = [], last = new Date(y, mo, 0).getDate();
  for(var dd = 1; dd <= last; dd++){
    if(new Date(y, mo-1, dd).getDay() === 5){
      var key = y + '-' + mbP2(mo) + '-' + mbP2(dd);
      if(!mbSkipped(key)) out.push(key);
    }
  }
  return out;
}
function mbShortDate(d){ return mbAr(+d.slice(8,10)) + ' ' + MB_MONTHS[+d.slice(5,7)-1]; }
function mbAvg(arr){
  var s = 0, n = 0;
  for(var i = 0; i < arr.length; i++){ var v = arr[i]; if(v != null && !isNaN(v)){ s += v; n++; } }
  return n ? Math.round(s / n) : null;
}
function mbPctTxt(p){ return p == null ? '—' : mbAr(p) + '%'; }
function mbCairoISO(v){
  var d = (v instanceof Date) ? v : new Date(v);
  if(!d || isNaN(d.getTime())) return '';
  try{
    var parts = new Intl.DateTimeFormat('en-GB', { timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(d), o = {};
    parts.forEach(function(p){ o[p.type] = p.value; });
    if(o.year && o.month && o.day) return o.year + '-' + o.month + '-' + o.day;
  }catch(e){}
  var t = new Date(d.getTime() + 2*3600*1000);
  return t.getUTCFullYear() + '-' + mbP2(t.getUTCMonth()+1) + '-' + mbP2(t.getUTCDate());
}
function mbRegDate(st){
  var raw = (st && st.created_at) ? st.created_at : '';
  if(!raw) return '0000-00-00';
  if(typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  var c = mbCairoISO(raw);
  return c || String(raw).slice(0,10) || '0000-00-00';
}

/* الأيام: لكل جمعة عدد المسجلين وقتها، القداس، الخدمة، الافتقاد التليفوني والمنزلي، وهل اليوم متسجل أصلًا */
function mbDays(sec, fri){
  var out = [];
  fri.forEach(function(d){
    var denom = 0, mass = 0, serv = 0, phone = 0, home = 0, attRec = false, folRec = false;
    sec.students.forEach(function(st){
      var mk = (sec.marks[st.id] || {})[d];
      var fl = (sec.fol[st.id] || {})[d];
      if(mk && (mk.m || mk.t || mk.s)) attRec = true;
      if(fl && fl.kind) folRec = true;
      if(mbRegDate(st) > d) return;
      denom++;
      if(mk && mk.m) mass++;
      if(mk && mk.s) serv++;
      if(fl && fl.kind === 'phone') phone++;
      if(fl && fl.kind === 'home') home++;
    });
    out.push({
      d: d, denom: denom, mass: mass, serv: serv, phone: phone, home: home,
      attRec: attRec, folRec: folRec, secRec: attRec ? 1 : 0, secTotal: 1,
      pctM: (attRec && denom) ? Math.round(mass * 100 / denom) : null,
      pctS: (attRec && denom) ? Math.round(serv * 100 / denom) : null,
      pctP: (folRec && denom) ? Math.round(phone * 100 / denom) : null
    });
  });
  return out;
}
/* دمج أكتر من قسم في يوم واحد: نجمع الأعداد ونعيد حساب النسب */
function mbPool(dayLists, fri){
  var out = [];
  fri.forEach(function(d, i){
    var mass = 0, serv = 0, phone = 0, home = 0, attRec = false, folRec = false, secRec = 0;
    var denomAll = 0, denomAtt = 0, denomFol = 0;
    dayLists.forEach(function(list){
      var x = list[i]; if(!x) return;
      denomAll += x.denom;
      if(x.attRec){ attRec = true; secRec++; denomAtt += x.denom; mass += x.mass; serv += x.serv; }
      if(x.folRec){ folRec = true; denomFol += x.denom; phone += x.phone; home += x.home; }
    });
    out.push({
      d: d, denom: attRec ? denomAtt : denomAll, denomAll: denomAll, denomAtt: denomAtt, denomFol: denomFol,
      mass: mass, serv: serv, phone: phone, home: home,
      attRec: attRec, folRec: folRec, secRec: secRec, secTotal: dayLists.length,
      pctM: (attRec && denomAtt) ? Math.round(mass * 100 / denomAtt) : null,
      pctS: (attRec && denomAtt) ? Math.round(serv * 100 / denomAtt) : null,
      pctP: (folRec && denomFol) ? Math.round(phone * 100 / denomFol) : null
    });
  });
  return out;
}
/* المتوسط الحسابي لنسب الجمعات المسجّلة فقط — الجمعات اللي مفيهاش تسجيل مش بتتحسب صفر */
function mbRoll(days, students){
  /* الرقم الأساسي = مجموع العلامات ÷ مجموع المقامات (نفس قاعدة الشاشة والتقرير المطبوع).
     متوسط نسب الأيام بيتحفظ كرقم تانٍ واضح إنه «متوسط الأيام». */
  var dAtt = 0, dFol = 0;
  days.forEach(function(x){
    if(x.attRec) dAtt += (x.denom || 0);
    if(x.folRec) dFol += (x.denom || 0);
  });
  var sumM = days.reduce(function(s,x){ return s + x.mass; }, 0);
  var sumS = days.reduce(function(s,x){ return s + x.serv; }, 0);
  var sumP = days.reduce(function(s,x){ return s + x.phone; }, 0);
  var sumH = days.reduce(function(s,x){ return s + x.home; }, 0);
  return {
    pctM: dAtt ? Math.round(sumM * 100 / dAtt) : null,
    pctS: dAtt ? Math.round(sumS * 100 / dAtt) : null,
    pctP: dFol ? Math.round(sumP * 100 / dFol) : null,
    avgM: mbAvg(days.map(function(x){ return x.pctM; })),
    avgS: mbAvg(days.map(function(x){ return x.pctS; })),
    avgP: mbAvg(days.map(function(x){ return x.pctP; })),
    denAtt: dAtt, denFol: dFol,
    recM: days.filter(function(x){ return x.pctM != null; }).length,
    recS: days.filter(function(x){ return x.pctS != null; }).length,
    recP: days.filter(function(x){ return x.pctP != null; }).length,
    sumM: sumM, sumS: sumS, sumP: sumP, sumH: sumH,
    students: students || 0
  };
}
/* عدد الأطفال المختلفين اللي اتصلنا بيهم / اتزاروا في الشهر */
function mbKids(secs){
  var ph = {}, hm = {};
  secs.forEach(function(sec){
    sec.students.forEach(function(st){
      var f = sec.fol[st.id] || {};
      Object.keys(f).forEach(function(d){
        var k = f[d] && f[d].kind;
        if(k === 'phone') ph[st.id] = 1;
        if(k === 'home') hm[st.id] = 1;
      });
    });
  });
  return { phone: Object.keys(ph).length, home: Object.keys(hm).length };
}

function monthlyData(rows, ym, asOf, stageKey){
  asOf = String(asOf || mbToday()).slice(0,10);
  var y = +ym.slice(0,4), mo = +ym.slice(5,7), lastD = new Date(y, mo, 0).getDate();
  var mStart = ym + '-01', mEnd = ym + '-' + mbP2(lastD);
  var allFri = mbFridays(ym), fri = [], fut = [];
  allFri.forEach(function(d){ if(d <= asOf) fri.push(d); else fut.push(d); });
  var _csStage = classStart(stageKey); if(_csStage && _csStage !== LAUNCH_DATE){ fri = fri.filter(function(d){ return d >= _csStage; }); }
  var rep = { ym: ym, y: y, mo: mo, asOf: asOf, allFri: allFri, fri: fri, future: fut, classes: [], missing: [], students: 0,
    stage: stageKey, stageName: ('خدمة ' + stageName(stageKey)), stageNameOld: (stageKey === 'prep' ? 'خدمة إعدادي' : 'خدمات كنيسة العذراء مريم برك الخيام') };
  var acc = {}, order = [];
  (rows || []).forEach(function(r){
    if(!r || mbIsDemo(r.cls)) return;
    if(!r.data){ rep.missing.push({ cls: r.cls, sec: r.sec || null }); return; }
    var sts = (r.data.students || []).filter(function(x){ return x && !mbIsDemo(x.class_code); });
    var marks = {}, fol = {};
    var seenW = mbLastWeekly(r.data.weekly);
    Object.keys(seenW).forEach(function(k){
      var w = seenW[k];
      var d = String(w.day || '').slice(0,10);
      if(!d || d < mStart || d > mEnd) return;
      (marks[w.sid] = marks[w.sid] || {})[d] = { m: !!w.m, t: !!w.t, s: !!w.s };
    });
    (r.data.followups || []).forEach(function(x){
      if(!x || !x.sid) return;
      var d = String(x.week || '').slice(0,10);
      if(!d || d < mStart || d > mEnd) return;
      (fol[x.sid] = fol[x.sid] || {})[d] = { kind: String(x.kind || ''), note: String(x.note || '') };
    });
    sts.forEach(function(st){
      var g = isSplitCls(r.cls) ? ((r.sec === 'boys' || r.sec === 'girls') ? r.sec : ((st.section === 'boys' || st.section === 'girls') ? st.section : 'all')) : 'all';
      var key = r.cls + '|' + g, a = acc[key];
      if(!a){ a = acc[key] = { cls: r.cls, sec: g, students: [], marks: {}, fol: {} }; order.push(key); }
      a.students.push(st);
      if(marks[st.id]) a.marks[st.id] = marks[st.id];
      if(fol[st.id]) a.fol[st.id] = fol[st.id];
    });
  });
  var SECORD = { boys: 0, girls: 1, all: 2 };
  mbClassList().forEach(function(c){
    var secs = order.filter(function(k){ return acc[k].cls === c.code; }).map(function(k){ return acc[k]; });
    if(!secs.length) return;
    secs.sort(function(a, b){ return (SECORD[a.sec] || 0) - (SECORD[b.sec] || 0); });
    secs.forEach(function(s){ s.days = mbDays(s, fri); s.roll = mbRoll(s.days, s.students.length); });
    var cl = { code: c.code, name: c.name, split: !!c.split, sections: secs, students: 0 };
    secs.forEach(function(s){ cl.students += s.students.length; });
    cl.days = mbPool(secs.map(function(s){ return s.days; }), fri);
    cl.roll = mbRoll(cl.days, cl.students);
    var kids = mbKids(secs);
    cl.phoneKids = kids.phone; cl.homeKids = kids.home;
    cl.noPhone = Math.max(0, cl.students - cl.phoneKids);
    rep.classes.push(cl);
    rep.students += cl.students;
  });
  rep.days = mbPool(rep.classes.map(function(c){ return c.days; }), fri);
  rep.roll = mbRoll(rep.days, rep.students);
  var all = mbKids(rep.classes.reduce(function(a, c){ return a.concat(c.sections); }, []));
  rep.phoneKids = all.phone; rep.homeKids = all.home;
  rep.noPhone = Math.max(0, rep.students - rep.phoneKids);
  return rep;
}

/* ================= التقرير الشهري الشامل — التصميم ================= */
function mbKidWord(n){ n = +n; return (n >= 3 && n <= 10) ? 'أطفال' : 'طفل'; }
function mbMonthLabel(rep){ return MB_MONTHS[rep.mo-1] + ' ' + mbAr(rep.y); }
function mbStamp(d){
  var dt = (d instanceof Date) ? d : new Date(d);
  if(isNaN(dt.getTime())) return String(d);
  return mbAr(dt.getDate()) + ' ' + MB_MONTHS[dt.getMonth()] + ' ' + mbAr(dt.getFullYear()) + ' — ' + mbP2(dt.getHours()) + ':' + mbP2(dt.getMinutes());
}
function mbKpi(label, val, sub){
  var k2 = arguments[3];
  return '<div class="mb-kpi"><span>' + mbEsc(label) + '</span><b>' + val + '</b>' + (sub ? '<small>' + mbEsc(sub) + '</small>' : '') + (k2 ? '<small class="mb-kpi2">' + mbEsc(k2) + '</small>' : '') + '</div>';
}
function mbPctCell(p){ return p == null ? '<td class="mb-dash">—</td>' : '<td class="mb-v">' + mbAr(p) + '%</td>'; }

function mbAttTable(days, roll, students, kids, opts){
  opts = opts || {};
  var head = '<tr><th scope="col" style="width:15%">الجمعة</th><th scope="col">المسجلين</th>' +
    '<th scope="col" colspan="2">حضور القداس</th><th scope="col" colspan="2">حضور الخدمة</th>' +
    '<th scope="col" colspan="2">افتقاد تليفوني</th><th scope="col">افتقاد منزلي</th></tr>' +
    '<tr><th scope="col"></th><th scope="col"></th><th scope="col">عدد</th><th scope="col">%</th><th scope="col">عدد</th><th scope="col">%</th><th scope="col">عدد</th><th scope="col">%</th><th scope="col">عدد</th></tr>';
  var partial = false;
  var rows = days.map(function(x){
    var mark = '';
    if(opts.multi && x.attRec && x.secRec > 0 && x.secRec < x.secTotal){ mark = '<sup class="mb-star">*</sup>'; partial = true; }
    var cells = '<td>' + mbAr(x.denom) + '</td>';
    cells += x.attRec ? '<td>' + mbAr(x.mass) + '</td>' : '<td class="mb-dash">—</td>';
    cells += mbPctCell(x.pctM);
    cells += x.attRec ? '<td>' + mbAr(x.serv) + '</td>' : '<td class="mb-dash">—</td>';
    cells += mbPctCell(x.pctS);
    cells += x.folRec ? '<td>' + mbAr(x.phone) + '</td>' : '<td class="mb-dash">—</td>';
    cells += mbPctCell(x.pctP);
    cells += x.folRec ? '<td>' + mbAr(x.home) + '</td>' : '<td class="mb-dash">—</td>';
    return '<tr><td class="n">' + mbEsc(mbShortDate(x.d)) + mark + '</td>' + cells + '</tr>';
  });
  rows.push('<tr class="tot"><td class="n">إجمالي الشهر</td><td>' + mbAr(students) + '</td>' +
    '<td>' + mbAr(roll.sumM) + '</td><td class="mb-dash">—</td>' +
    '<td>' + mbAr(roll.sumS) + '</td><td class="mb-dash">—</td>' +
    '<td>' + mbAr(kids ? kids.phone : roll.sumP) + '</td><td class="mb-dash">—</td>' +
    '<td>' + mbAr(kids ? kids.home : roll.sumH) + '</td></tr>');
  rows.push('<tr class="tot"><td class="n">متوسط الشهر</td><td class="mb-dash">—</td>' +
    '<td class="mb-dash">—</td><td>' + mbPctTxt(roll.pctM) + '</td>' +
    '<td class="mb-dash">—</td><td>' + mbPctTxt(roll.pctS) + '</td>' +
    '<td class="mb-dash">—</td><td>' + mbPctTxt(roll.pctP) + '</td>' +
    '<td class="mb-dash">—</td></tr>');
  return { head: head, rows: rows, partial: partial };
}

function mbGridTable(sec, days, caption){
  var cols = 1 + days.length * 2;
  var head = '<tr><th scope="col" colspan="' + cols + '" class="mb-cap">' + mbEsc(caption) + '</th></tr>' +
    '<tr><th scope="col" rowspan="2" style="width:33%">الاسم</th>' +
    days.map(function(x){
      return x.attRec ? '<th scope="col" colspan="2">' + mbEsc(mbShortDate(x.d)) + '</th>'
        : '<th scope="col" colspan="2" class="mb-na-h">' + mbEsc(mbShortDate(x.d)) + '<br><span>مفيش تسجيل</span></th>';
    }).join('') + '</tr>' +
    '<tr>' + days.map(function(x){
      return x.attRec ? '<th scope="col" class="mb-mk">قداس</th><th scope="col" class="mb-mk">خدمة</th>' : '<th scope="col" class="mb-mk mb-na-h">—</th><th scope="col" class="mb-mk mb-na-h">—</th>';
    }).join('') + '</tr>';
  var CROSS = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="#dcf1e3" stroke="#7fc79a" stroke-width="1.2"/><path d="M12 5.2v13.6M6.6 10.4h10.8" stroke="#111" stroke-width="2.7" stroke-linecap="round" fill="none"/></svg>';
  var rows = sec.students.map(function(st){
    var cells = '';
    days.forEach(function(x){
      if(!x.attRec){ cells += '<td colspan="2" class="mb-na"></td>'; return; }
      if(mbRegDate(st) > x.d){ cells += '<td colspan="2" class="mb-na mb-nb">مش مسجل</td>'; return; }
      var mk = (sec.marks[st.id] || {})[x.d];
      cells += '<td class="mb-mk' + (mk && mk.m ? ' mb-on' : '') + '">' + (mk && mk.m ? CROSS : '') + '</td>';
      cells += '<td class="mb-mk' + (mk && mk.s ? ' mb-on' : '') + '">' + (mk && mk.s ? CROSS : '') + '</td>';
    });
    var _yr = String(st.school_year || '').trim();
    return '<tr class="mb-g"><td class="n">' + mbEsc(st.name) + (_yr ? '<div style="font-size:9pt;color:#6b6353;font-weight:600;margin-top:1px">' + mbEsc(_yr) + '</div>' : '') + '</td>' + cells + '</tr>';
  });
  return { head: head, rows: rows };
}

function mbRollStrip(roll, kids, students){
  return '<div class="mb-roll">' +
    '<div>حضور القداس <b>' + mbPctTxt(roll.pctM) + '</b></div>' +
    '<div>حضور الخدمة <b>' + mbPctTxt(roll.pctS) + '</b></div>' +
    '<div>افتقاد تليفوني <b>' + mbPctTxt(roll.pctP) + '</b> <span class="mb-sub2">(اتصلنا بـ ' + mbAr(kids.phone) + ' من ' + mbAr(students) + ')</span></div>' +
    '<div>افتقاد منزلي <b>' + mbAr(kids.home) + ' ' + mbKidWord(kids.home) + '</b></div>' +
    '</div>';
}
function mbClassBand(cl){
  var sub = kidN(cl.students, mbAr);
  if(cl.split) sub += ' · ' + cl.sections.map(function(s){ return mbSecName(s.sec) + ' ' + mbAr(s.students.length); }).join(' · ');
  return '<div class="mb-band"><h2>' + mbEsc(cl.name) + '</h2><div class="mb-sub">' + sub + '</div></div>';
}
function mbKpis(cl){
  return '<div class="mb-kpis">' +
    mbKpi('حضور القداس', mbPctTxt(cl.roll.pctM), mbAr(cl.roll.sumM) + ' من ' + mbAr(cl.roll.denAtt) + ' · متوسط الجمعات ' + mbPctTxt(cl.roll.avgM)) +
    mbKpi('حضور الخدمة', mbPctTxt(cl.roll.pctS), mbAr(cl.roll.sumS) + ' من ' + mbAr(cl.roll.denAtt) + ' · متوسط الجمعات ' + mbPctTxt(cl.roll.avgS)) +
    mbKpi('افتقاد تليفوني · متوسط التغطية الأسبوعية', mbPctTxt(cl.roll.pctP), 'اتصلنا بـ ' + mbAr(cl.phoneKids) + ' من ' + mbAr(cl.students) + ' مرة على الأقل', mbAr(cl.noPhone) + ' لسه من غير متابعة مسجّلة') +
    mbKpi('افتقاد منزلي', mbAr(cl.homeKids), mbKidWord(cl.homeKids) + ' في الشهر') +
    '</div>';
}
function mbRead(rep){
  var bits = [];
  var withS = rep.classes.filter(function(c){ return c.roll.pctS != null; });
  if(withS.length > 1){
    var best = withS.slice().sort(function(a,b){ return b.roll.pctS - a.roll.pctS; })[0];
    var worst = withS.slice().sort(function(a,b){ return a.roll.pctS - b.roll.pctS; })[0];
    bits.push('أعلى حضور خدمة: <b>' + mbEsc(best.name) + '</b> (' + mbPctTxt(best.roll.pctS) + ') — أقل حضور: <b>' + mbEsc(worst.name) + '</b> (' + mbPctTxt(worst.roll.pctS) + ').');
  }
  if(rep.roll.pctS != null && rep.roll.pctM != null){
    var d = rep.roll.pctS - rep.roll.pctM, ad = Math.abs(d);
    if(!ad){
      bits.push('حضور القداس وحضور الخدمة متساويين في المتوسط (<b>' + mbPctTxt(rep.roll.pctM) + '</b>).');
    } else {
      var hiN = d > 0 ? 'حضور الخدمة' : 'حضور القداس';
      var loN = d > 0 ? 'حضور القداس' : 'حضور الخدمة';
      bits.push(hiN + ' أعلى من ' + loN + ' بـ <b>' + mbAr(ad) + '</b> نقطة (' + mbPctTxt(rep.roll.pctM) + ' قداس مقابل ' + mbPctTxt(rep.roll.pctS) + ' خدمة).');
    }
  }
  var noAtt = 0, noFol = 0, tot = 0;
  rep.classes.forEach(function(c){ c.sections.forEach(function(s){ s.days.forEach(function(x){ tot++; if(!x.attRec) noAtt++; else if(!x.folRec) noFol++; }); }); });
  if(noAtt) bits.push('فيه <b>' + mbAr(noAtt) + '</b> جمعة/قسم من غير أي تسجيل حضور، مش محسوبة صفر.');
  if(noFol) bits.push('وفيه <b>' + mbAr(noFol) + '</b> جمعة متسجل فيها الحضور من غير تسجيل افتقاد.');
  if(!noAtt && !noFol && tot) bits.push('كل الجمعات في الشهر متسجلة حضور وافتقاد.');
  bits.push('أطفال اتصلناهم الشهر: <b>' + mbAr(rep.phoneKids) + ' من ' + mbAr(rep.students) + '</b>، واتزاروا في البيت: <b>' + mbAr(rep.homeKids) + '</b>.');
  return '<div class="mb-note"><b>قراءة سريعة:</b><br>' + bits.map(function(b){ return '• ' + b; }).join('<br>') + '</div>';
}
function mbBars(rep){
  var rows = rep.classes.map(function(c){
    var v = c.roll.pctS == null ? 0 : c.roll.pctS;
    return '<div class="mb-brow">' +
      '<span class="mb-bl">' + mbEsc(c.name) + '</span>' +
      '<span class="mb-bt"><i style="width:' + Math.max(0, Math.min(100, v)) + '%"></i></span>' +
      '<span class="mb-bv">' + mbPctTxt(c.roll.pctS) + '</span>' +
      '<span class="mb-bm">قداس ' + mbPctTxt(c.roll.pctM) + '</span>' +
      '</div>';
  }).join('');
  return '<h2 class="mb-h2">حضور الخدمة لكل فصل</h2><div class="mb-bars">' + rows + '</div>';
}

function monthlyUnits(rep, meta){
  meta = meta || {};
  var units = [], monthName = mbMonthLabel(rep);
  var friTxt = rep.fri.map(function(d){ return mbAr(+d.slice(8,10)); }).join(' · ');
  var cls = rep.classes;
  var missN = (rep.missing || []).length;

  if(!rep.fri.length){
    units.push({ t: 'block', html:
      '<div class="mb-cover">' +
      '<div class="mb-kick">كنيسة العذراء مريم برك الخيام</div>' +
      '<div class="mb-si">مدارس الأحد · ' + mbEsc(rep.stageName) + '</div>' +
      '<div class="mb-rule"></div>' +
      '<h1>تقرير ' + mbEsc(rep.stageName) + '</h1>' +
      '<div class="mb-mo">' + mbEsc(monthName) + '</div>' +
      '<div class="mb-per">لسه مفيش جمعة عدت في الشهر ده، فمفيش أرقام تتحسب. التقرير بيبقى جاهز بعد أول جمعة.</div>' +
      '</div>' });
    return units;
  }

  units.push({ t: 'block', html:
    '<div class="mb-cover">' +
    '<div class="mb-kick">كنيسة العذراء مريم برك الخيام</div>' +
    '<div class="mb-si">مدارس الأحد · ' + mbEsc(rep.stageName) + ' · madaraesalahad.github.io</div>' +
    '<div class="mb-rule"></div>' +
    '<h1>تقرير ' + mbEsc(rep.stageName) + '</h1>' +
    '<div class="mb-mo">' + mbEsc(monthName) + '</div>' +
    (meta.sample ? '<div class="mb-sample">عيّنة للشكل — الأرقام والأسماء وهمية</div>' : '') +
    '<div class="mb-per">الجمعات: <b>' + mbEsc(friTxt || '—') + ' ' + MB_MONTHS[rep.mo-1] + '</b>' +
    ' · عددها <b>' + mbAr(rep.fri.length) + '</b>' +
    (rep.future.length ? ' · لسه فاضل <b>' + mbAr(rep.future.length) + '</b> جمعة مش في التقرير' : '') + '</div>' +
    '</div>' });

  if(missN){
    var missNames = [];
    (rep.missing || []).forEach(function(m){
      var nm = mbClassName(m.cls) + (m.sec ? ' · ' + mbSecName(m.sec) : '');
      if(missNames.indexOf(nm) < 0) missNames.push(nm);
    });
    units.push({ t: 'block', html: '<div class="mb-warn"><b>التقرير ناقص: ' + mbAr(missN) + ' تحميل فصل فشل.</b> الفصول دي مش داخلة في الأرقام تحت: <b>' + mbEsc(missNames.join(' — ')) + '</b>. النسب محسوبة على الفصول اللي اتقرت بس، ومش بتغطي الخدمة كلها. اعمل تحديث للصفحة وجرّب تاني قبل الطباعة.</div>' });
  }

  units.push({ t: 'block', html:
    '<div class="mb-kpis">' +
    mbKpi('المخدومين المسجلين', mbAr(rep.students), missN ? 'الفصول المتاحة بس' : 'الخدمة كلها') +
    mbKpi('حضور القداس', mbPctTxt(rep.roll.pctM), 'متوسط الجمعات') +
    mbKpi('حضور الخدمة', mbPctTxt(rep.roll.pctS), 'متوسط الجمعات') +
    mbKpi('افتقاد تليفوني · متوسط التغطية الأسبوعية', mbPctTxt(rep.roll.pctP), 'متوسط ' + friCountTxt(rep.roll.recP) + ' مسجّلة') +
    mbKpi('افتقاد منزلي', mbAr(rep.homeKids), mbKidWord(rep.homeKids) + ' في الشهر') +
    '</div>' });

  units.push({ t: 'block', html: '<h2 class="mb-h2">الفصول في التقرير</h2>', keep: true });
  units.push({ t: 'table', head: '<tr><th scope="col" style="width:30%">الفصل</th><th scope="col">مخدومين</th><th scope="col">قداس</th><th scope="col">خدمة</th><th scope="col">تليفوني</th><th scope="col">منزلي</th></tr>',
    rows: cls.map(function(c){
      return '<tr><td class="n">' + mbEsc(c.name) + '</td><td>' + mbAr(c.students) + '</td><td>' + mbPctTxt(c.roll.pctM) + '</td><td>' +
        mbPctTxt(c.roll.pctS) + '</td><td>' + mbPctTxt(c.roll.pctP) + '</td><td>' + mbAr(c.homeKids) + '</td></tr>';
    }) });

  units.push({ t: 'block', html:
    '<div class="mb-note"><b>إزاي الأرقام بتتحسب:</b><br>' +
    '• نسبة كل جمعة = الحاضرين من المسجلين في الفصل يوم الجمعة دي (اللي اتسجل بعد الجمعة مش بيتحسب فيها).<br>' +
    '• الرقم الكبير (نسبة الشهر) = مجموع الحضور ÷ مجموع المسجلين في الجمعات المسجّلة — يعني بيدّي وزن أكبر للجمعة اللي فيها مسجلين أكتر.<br>' +'• «متوسط الجمعات» = متوسط نسب كل جمعة لوحدها. ممكن يختلف بنقطة أو اتنين عن الرقم الكبير لو عدد المسجلين اتغير بين الجمعات — الاتنين صح، والفرق في طريقة الحساب بس.<br>' +
    '• «—» يعني الجمعة دي مفيهاش أي تسجيل للفصل، فمش داخلة في الحساب ومش محسوبة صفر.<br>' +
    '• في جدول الجمعات صفّين تحت: «إجمالي الشهر» بيجمع أعداد الجمعات، و«متوسط الشهر» بيحط متوسط النسب — المجموع والنسبة مش في نفس الصف.<br>' +
    '• نسبة الفصل أو المرحلة في أي جمعة = الحاضرين من المسجلين في الأقسام اللي اتسجلت في الجمعة دي بس. القسم اللي مفيهوش تسجيل مش بيدخل في المقام.<br>' +
    '• «مش مسجل» في شبكة الأسماء = الطفل اتضاف بعد الجمعة دي، فمش غايب ومش داخل في نسبة اليوم.<br>' +
    '• الحضور في التقرير = علامة «خدمة» بس. اللي مش متعلّم عليه «خدمة» بيتحسب غايب، حتى لو متعلّم عليه «قداس» أو «تونية». الفاضي = غايب.<br>' +
    '• الافتقاد التليفوني نسبة من كل المسجلين في الفصل، والمنزلي عدد أطفال بس من غير نسبة. مفيش أرقام تونية في التقرير.' +
    '</div>' });

  units.push({ t: 'block', html:
    '<div class="mb-legend">' +
    '<div class="mb-lg"><span class="mb-lbox"><svg viewBox="0 0 24 24" width="11" height="11"><path d="M12 3.2v17.6M7.2 8.6h9.6" stroke="#111" stroke-width="2.8" stroke-linecap="round" fill="none"/></svg></span> حاضر في الجمعة دي</div>' +
    '<div class="mb-lg"><span class="mb-lbox mb-lna">—</span> مفيش تسجيل للجمعة</div>' +
    '<div class="mb-lg"><span class="mb-lbox mb-lem"></span> خانة فاضية = غايب</div>' +
    '<div class="mb-lg"><b>الفاضي = غايب، وعلامة «خدمة» = حاضر.</b></div>' +
    '<div class="mb-lg"><span class="mb-lbox mb-lna mb-nb">مش مسجل</span> الطفل اتضاف بعد الجمعة دي</div>' +
    '<div class="mb-lg"><b>ترتيب التقرير:</b> حضانة ← أولى وتانية ← تالتة ورابعة ← خامسة وسادسة ← الملخص</div>' +
    '</div>' });

  cls.forEach(function(cl){
    units.push({ t: 'break' });
    units.push({ t: 'block', html: mbClassBand(cl) });
    units.push({ t: 'block', html: mbKpis(cl) });
    if(cl.split){
      var at = mbAttTable(cl.days, cl.roll, cl.students, { phone: cl.phoneKids, home: cl.homeKids }, { multi: true });
      units.push({ t: 'block', html: '<h3 class="mb-h3">حضور الجمعات — الفصل كله<i>القداس والخدمة والافتقاد لكل جمعة</i></h3>', keep: true });
      units.push({ t: 'table', head: at.head, rows: at.rows, min: 3 });
      units.push({ t: 'block', html: '<div class="mb-foot-note"><b>الفاضي = غايب.</b> عمود القداس بيعد علامة «قداس»، وعمود الخدمة بيعد علامة «خدمة» — و«خدمة» هي الحضور في تقرير الحضور والغياب. أي جمعة فيها تسجيل ومفيش فيها ولا علامة قداس بتطلع نسبة القداس 0%.<br>«إجمالي الشهر» بيجمع أعداد الجمعات، و«متوسط الشهر» بيحط متوسط النسب. عمود الافتقاد بيعد أطفال مختلفين في الشهر.' + (at.partial ? ' * الجمعة دي متسجلة في قسم واحد بس، فالنسبة عليها لوحدها.' : '') + '</div>' });
    }
    cl.sections.forEach(function(sec){
      var title = cl.split ? (mbSecName(sec.sec) + ' · ' + kidN(sec.students.length, mbAr)) : 'ملخص حضور الجمعات';
      var kids = mbKids([sec]);
      units.push({ t: 'block', html: '<h3 class="mb-h3">' + mbEsc(title) + '<i>' + (cl.split ? cl.name : '') + '</i></h3>', keep: true });
      var t2 = mbAttTable(sec.days, sec.roll, sec.students.length, kids, { multi: false });
      units.push({ t: 'table', head: t2.head, rows: t2.rows, min: 3 });
      units.push({ t: 'block', html: '<div class="mb-foot-note"><b>الفاضي = غايب.</b> عمود القداس بيعد علامة «قداس»، وعمود الخدمة بيعد علامة «خدمة» — و«خدمة» هي الحضور في تقرير الحضور والغياب. أي جمعة فيها تسجيل ومفيش فيها ولا علامة قداس بتطلع نسبة القداس 0%.<br>«إجمالي الشهر» بيجمع أعداد الجمعات، و«متوسط الشهر» بيحط متوسط النسب. عمود الافتقاد بيعد أطفال مختلفين في الشهر.</div>' });
      if(cl.split) units.push({ t: 'block', html: mbRollStrip(sec.roll, kids, sec.students.length) });
    });
    cl.sections.forEach(function(sec){
      var cap = (cl.split ? cl.name + ' — ' + mbSecName(sec.sec) : cl.name) + ' · حضور الجمعات · قداس / خدمة';
      var gtitle = cl.split ? (mbSecName(sec.sec) + ' · حضور الجمعات') : 'حضور الجمعات';
      units.push({ t: 'block', html: '<h3 class="mb-h3">' + mbEsc(gtitle) + '<i>' + kidN(sec.students.length, mbAr) + ' · قداس / خدمة</i></h3>', keep: true });
      var g = mbGridTable(sec, sec.days, cap);
      units.push({ t: 'table', head: g.head, rows: g.rows, min: 10, cls: 'mb-grid' });
    });
  });

  units.push({ t: 'break' });
  units.push({ t: 'block', html:
    '<div class="mb-band mb-band-sum"><h2>ملخص ' + mbEsc(rep.stageName) + '</h2><div class="mb-sub">' + mbEsc(monthName) + ' · ' + kidWord(rep.students) + ' · ' + friWord(rep.fri.length) + (missN ? ' · ناقص ' + mbAr(missN) + ' تحميل فصل' : '') + '</div></div>' });
  units.push({ t: 'block', html:
    '<div class="mb-kpis">' +
    mbKpi('حضور الخدمة', mbPctTxt(rep.roll.pctS), ('كل ' + mbEsc(rep.stageName))) +
    mbKpi('حضور القداس', mbPctTxt(rep.roll.pctM), ('كل ' + mbEsc(rep.stageName))) +
    mbKpi('افتقاد تليفوني · متوسط التغطية الأسبوعية', mbPctTxt(rep.roll.pctP), 'اتصلنا بـ ' + mbAr(rep.phoneKids) + ' من ' + mbAr(rep.students) + ' مرة على الأقل', mbAr(rep.noPhone) + ' لسه من غير متابعة مسجّلة') +
    mbKpi('افتقاد منزلي', mbAr(rep.homeKids), mbKidWord(rep.homeKids) + ' في الشهر') +
    '</div>' });
  units.push({ t: 'block', html: '<h2 class="mb-h2">التفصيل لكل فصل</h2>', keep: true });
  var srow = cls.map(function(c){
    return '<tr><td class="n">' + mbEsc(c.name) + '</td><td>' + mbAr(c.students) + '</td><td>' + mbPctTxt(c.roll.pctM) + '</td><td>' +
      mbPctTxt(c.roll.pctS) + '</td><td>' + mbPctTxt(c.roll.pctP) + '</td><td>' + mbAr(c.homeKids) + '</td></tr>';
  });
  srow.push('<tr class="tot"><td class="n">إجمالي ' + mbEsc(rep.stageName) + '</td><td>' + mbAr(rep.students) + '</td><td>' + mbPctTxt(rep.roll.pctM) + '</td><td>' +
    mbPctTxt(rep.roll.pctS) + '</td><td>' + mbPctTxt(rep.roll.pctP) + '</td><td>' + mbAr(rep.homeKids) + '</td></tr>');
  units.push({ t: 'table', head: '<tr><th scope="col" style="width:30%">الفصل</th><th scope="col">مخدومين</th><th scope="col">قداس</th><th scope="col">خدمة</th><th scope="col">تليفوني</th><th scope="col">منزلي</th></tr>', rows: srow });
  units.push({ t: 'block', html: mbBars(rep) });
  units.push({ t: 'block', html: mbRead(rep) });
  units.push({ t: 'block', html:
    '<div class="mb-note">النسب فوق متوسط نسب الجمعات المسجّلة. الافتقاد التليفوني نسبة من كل المسجلين، والمنزلي عدد أطفال من غير نسبة.<br>«من غير متابعة مسجّلة» معناه مفيش سجل متابعة في الشهر، ومش معناه بالضرورة إن محدش اتصل: ممكن الطفل يكون اتضاف بعد آخر تسجيل، أو التسجيل نفسه ناقص.</div>' });

  units[units.length - 1].html += '<div class="mb-sign"><span>اتولّد آليًا من موقع مدارس الأحد — ' + mbEsc(mbStamp(meta.at || new Date())) + '</span><span>بواسطة: <b>' + mbEsc(meta.by || 'مشرف الموقع') + '</b></span></div>';

  return units;
}

/* ---------- تقسيم المحتوى على صفحات A4 ---------- */
function mbPaginate(units, fit){
  var mm = 3.7795275591;
  var W = (210 - 24) * mm;
  var H = ((297 - 13 - 19) * mm - 8) / (fit || 1);
  var box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;width:' + W + 'px;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;font-size:16px;direction:rtl';
  document.body.appendChild(box);
  var pages = [], cur = document.createElement('div');
  cur.style.overflow = 'hidden'; box.appendChild(cur);
  function pageH(){ return cur.getBoundingClientRect().height; }
  function next(){ pages.push(cur.innerHTML); cur = document.createElement('div'); cur.style.overflow = 'hidden'; box.appendChild(cur); }
  function addBlock(html){
    var d = document.createElement('div'); d.innerHTML = html; cur.appendChild(d);
    if(pageH() > H && cur.childNodes.length > 1){ cur.removeChild(d); next(); cur.appendChild(d); }
  }
  function addTable(head, rows, min, extra){
    var i = 0, balanced = false, pushed = false;
    if(cur.childNodes.length > 1 && rows.length > 3){
      var pr = document.createElement('table'); pr.className = 'mbt' + (extra ? ' ' + extra : '');
      var ph = document.createElement('thead'); ph.innerHTML = head; pr.appendChild(ph);
      var pb = document.createElement('tbody'); pb.appendChild(document.createElement('tr')); pr.appendChild(pb);
      var holder = document.createElement('div'); holder.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;width:' + W + 'px;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;font-size:16px;direction:rtl';
      holder.appendChild(pr); document.body.appendChild(holder);
      var hRow = pr.getBoundingClientRect().height;
      document.body.removeChild(holder);
      if(hRow > 0 && rows.length > 12 && Math.floor((H - pageH()) / hRow) < 5){ next(); pushed = true; }
    }
    while(i < rows.length){
      var t = document.createElement('table');
      t.className = 'mbt' + (extra ? ' ' + extra : '');
      var th = document.createElement('thead'); th.innerHTML = head; t.appendChild(th);
      var tb = document.createElement('tbody'); t.appendChild(tb);
      cur.appendChild(t);
      var placed = 0;
      while(i < rows.length){
        var tr = document.createElement('tr'); tr.innerHTML = rows[i]; tb.appendChild(tr);
        if(pageH() > H){
          tb.removeChild(tr);
          if(placed === 0){ tb.appendChild(tr); i++; placed++; }
          break;
        }
        i++; placed++;
      }
      if(i < rows.length){
        var rem = rows.length - i;
        if(placed < (min || 2) && cur.childNodes.length > 1){
          cur.removeChild(t);
          var hd = (cur.lastElementChild && cur.lastElementChild.querySelector && cur.lastElementChild.querySelector('.mb-h3')) ? cur.lastElementChild : null;
          if(hd) cur.removeChild(hd);
          next();
          if(hd) cur.appendChild(hd);
          i -= placed;
        } else next();
      }
    }
  }
  units.forEach(function(u){
    if(u.t === 'break'){ if(cur.childNodes.length) next(); return; }
    if(u.t === 'table'){ addTable(u.head, u.rows || [], u.min, u.cls); return; }
    if(u.keep && pageH() > H - 42 * mm && cur.childNodes.length){ next(); }
    addBlock(u.html);
  });
  pages.push(cur.innerHTML);
  document.body.removeChild(box);
  return pages.length ? pages : [''];
}

function monthlyDocHtml(rep, meta){
  meta = meta || {};
  var unitsJson = JSON.stringify(monthlyUnits(rep, meta)).replace(/<\/script/gi, '<\\/script');
  var docScript = '(function(){var UNITS=' + unitsJson + ';var PAG=' + mbPaginate.toString() + ';' +
    'var root=document.getElementById("rroot");var F=1;' +
    'function paint(){var pages=PAG(UNITS,F);' +
    'root.innerHTML=pages.map(function(inner,i){return \'<section class="mbpg"><div class="mbbody">\'+inner+\'</div>' +
    '<div class="mbfoot"><span>تقرير آلي من موقع مدارس الأحد — كنيسة العذراء مريم برك الخيام' + (meta.footNote ? ' · ' + mbEsc(meta.footNote) : '') + '</span>' +
    '<span>صفحة \'+(i+1)+\' من \'+pages.length+\'</span></div></section>\';}).join("");}' +
    'function ratio(){var ns=root.querySelectorAll(".mbbody"),r=1;' +
    'for(var i=0;i<ns.length;i++){ if(ns[i].clientHeight>0){ var q=ns[i].scrollHeight/ns[i].clientHeight; if(q>r) r=q; } } return r;}' +
    'function done(){' +
    'var over=false; try{ over = ratio()>1.004; }catch(e){ over=false; }' +
    'if(over){ try{var _w=document.createElement("div");_w.className="mb-overflow";_w.setAttribute("style","position:fixed;top:0;left:0;right:0;z-index:99999;background:#a13a3a;color:#fff;padding:8px 12px;font:700 13px Cairo,Tahoma,sans-serif;text-align:center");_w.textContent="فيه محتوى زيادة عن الصفحة — التقرير مطبوع ناقص. قلّل عدد المخدومين أو اطبع على جزئين.";document.body.appendChild(_w);}catch(e){} }' +
    (meta.noAutoPrint ? '' : 'try{if(!window.AndroidHost)setTimeout(function(){window.print()},80)}catch(e){}') +
    '}' +
    'function step(n){ paint(); setTimeout(function(){ var r=ratio();' +
    'if(r>1.004 && n<4){ F=F*Math.min(1.5,r+0.01); step(n+1); } else { done(); } }, 320); }' +
    'function ready(){' +
    'var ps=[]; if(document.fonts && document.fonts.load){ ["400 16px Cairo","700 16px Cairo","900 16px Cairo"].forEach(function(f){ try{ ps.push(document.fonts.load(f)); }catch(e){} }); }' +
    'Promise.all(ps).then(function(){ setTimeout(function(){ step(0); },150); }).catch(function(){ setTimeout(function(){ step(0); },150); });' +
    '}' +
    'if(document.readyState === "complete"){ ready(); } else { window.addEventListener("load", ready); }' +
    '})();';
  var css = ''
    + '@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}@media print{.mb-overflow{display:none!important}}'
    + 'body{background:#e9edf2;color:#1f1b16;font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;direction:rtl}'
    + '.mbwrap{padding:8mm 0}'
    + '.mbpg{position:relative;width:210mm;height:297mm;padding:13mm 12mm 19mm;background:#fff;margin:0 auto 8mm;box-shadow:0 2px 12px rgba(0,0,0,.14);overflow:hidden}'
    + '.mbbody{height:100%;overflow:hidden}'
    + '.mbfoot{position:absolute;bottom:7mm;left:12mm;right:12mm;display:flex;justify-content:space-between;gap:6mm;align-items:center;font-size:7.4pt;color:#6b6252;border-top:.3mm solid #e4dbc9;padding-top:2mm}'
    + '.mb-cover{border:.5mm solid #d9cfb9;border-radius:4mm;padding:11mm 10mm;background:linear-gradient(180deg,#fbf8f1,#fff)}'
    + '.mb-kick{font-size:11pt;font-weight:800;color:#1f4f8b}'
    + '.mb-si{font-size:8.4pt;color:#6f6657;margin-top:1.2mm}'
    + '.mb-rule{height:.5mm;background:linear-gradient(90deg,#1f4f8b,#c9a227,#1f4f8b);margin:6mm 0 0;border-radius:.3mm}'
    + '.mb-cover h1{font-size:26pt;margin:6mm 0 1mm;color:#16396a;font-weight:900;line-height:1.15}'
    + '.mb-mo{font-size:13.5pt;color:#2b2620;font-weight:800}'
    + '.mb-per{font-size:9.2pt;color:#4a4237;margin-top:4mm}' + '.mb-sample{display:inline-block;margin-top:4mm;background:#fdecea;color:#a3352b;border:.3mm solid #f2c3bc;border-radius:2mm;padding:1.6mm 3mm;font-size:8.4pt;font-weight:800}'
    + '.mb-h2{font-size:12pt;color:#16396a;margin:6mm 0 2mm;padding-bottom:1.5mm;border-bottom:.4mm solid #e4dbc9}'
    + '.mb-kpis{display:flex;gap:2.6mm;margin:4mm 0 1mm}'
    + '.mb-kpi{flex:1 1 0;border:.3mm solid #e4dbc9;border-radius:2.5mm;padding:3mm;background:#fff}'
    + '.mb-kpi span{display:block;font-size:7.8pt;color:#6b6252;margin-bottom:1.2mm}'
    + '.mb-kpi b{font-size:15pt;color:#16396a;font-weight:900;line-height:1.1}'
    + '.mb-kpi .mb-kpi2{color:#8a5a1f;font-weight:700}'
    + '.mb-kpi small{display:block;font-size:7.2pt;color:#9a9080;margin-top:1mm}'
    + '.mb-band{background:linear-gradient(90deg,#16396a,#1f4f8b);color:#fff;border-radius:3mm;padding:4.4mm 5.5mm;margin:0 0 3mm}'
    + '.mb-band h2{margin:0;font-size:16pt;font-weight:900}'
    + '.mb-band .mb-sub{font-size:8.8pt;color:#cfe0f5;margin-top:1.2mm}'
    + '.mb-band-sum{background:linear-gradient(90deg,#12314f,#1f4f8b)}'
    + '.mb-h3{font-size:10.5pt;color:#16396a;font-weight:800;margin:5mm 0 1.8mm;display:flex;justify-content:space-between;align-items:baseline;gap:4mm}'
    + '.mb-h3 i{font-style:normal;font-size:7.8pt;color:#6b6252;font-weight:600}'
    + 'table.mbt{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 1mm}'
    + 'table.mbt th{background:#f4efe2;color:#4a4237;font-size:7.8pt;font-weight:800;padding:1.8mm 1.2mm;border:.25mm solid #e0d7c3;text-align:center;line-height:1.3}'
    + 'table.mbt td{font-size:8.8pt;padding:1.7mm 1.2mm;border:.25mm solid #ece4d4;text-align:center;color:#2b2620}'
    + 'table.mbt td.n{text-align:right;font-weight:700}'
    + 'table.mbt td.mb-v{font-weight:800;color:#1f4f8b}'
    + 'table.mbt td.mb-dash{color:#b5ab98}'
    + 'table.mbt tbody tr:nth-child(even) td{background:#fcfaf4}'
    + 'table.mbt tr.tot td{background:#f4efe2!important;font-weight:900;color:#16396a}'
    + 'table.mbt th.mb-cap{background:#16396a;color:#fff;font-size:8.6pt;text-align:right;padding:2mm 2.2mm;letter-spacing:.2px}'
    + 'table.mbt.mb-grid{table-layout:auto}' + 'table.mbt.mb-grid tr.mb-g td{padding:1mm 1.2mm;font-size:8.2pt}'
    + 'table.mbt td.mb-mk{width:7mm;padding:1mm 0}'
    + 'table.mbt th.mb-mk{width:7mm;font-size:6.6pt}'
    + 'table.mbt td.mb-on{background:#e8f5ec!important}'
    + 'table.mbt th.mb-na-h{color:#a89e8b;font-size:6.8pt;line-height:1.25}'
    + 'table.mbt th.mb-na-h span{font-size:6pt;font-weight:600}'
    + 'table.mbt td.mb-na{background:#f6f3ec!important}'
    + '.mb-star{color:#b45309;font-weight:800}'
    + '.mb-foot-note{font-size:7.6pt;color:#6b6252;margin:1.5mm 0 0}'
    + '.mb-roll{display:flex;flex-wrap:wrap;gap:1.5mm 7mm;margin:2mm 0 0;font-size:8.6pt;color:#2b2620}'
    + '.mb-roll b{color:#16396a}'
    + '.mb-sub2{color:#6b6252;font-size:7.6pt}'
    + '.mb-note{border:.3mm solid #e4dbc9;background:#fbf8f1;border-radius:2.5mm;padding:2.6mm 3.4mm;font-size:7.4pt;color:#6f6657;line-height:1.75;margin-top:2.4mm}'
    + '.mb-note b{color:#4a4237}'
    + '.mb-warn{border:.4mm solid #f2c3bc;background:#fdecea;color:#7d2b22;border-radius:2.5mm;padding:3mm 3.4mm;font-size:8.2pt;line-height:1.7;margin:0 0 3mm}'
    + '.mb-warn b{color:#a3352b}'
    + '.mb-nb{font-size:6.6pt!important;color:#a89e8b!important;font-weight:700}'
    + '.mb-legend{display:flex;flex-wrap:wrap;gap:2mm 6mm;margin-top:4mm;font-size:7.9pt;color:#5a5145;align-items:center}'
    + '.mb-lg{display:flex;align-items:center;gap:1.6mm}'
    + '.mb-lbox{display:inline-flex;align-items:center;justify-content:center;width:6mm;height:5mm;border:.25mm solid #bfe3ca;background:#e8f5ec;border-radius:1.2mm}'
    + '.mb-lbox.mb-lna{background:#f6f3ec;border-color:#ddd3bf;color:#a89e8b;font-size:7pt;font-weight:800}'
    + '.mb-lbox.mb-lem{background:#fff;border-color:#d9cfb9}'
    + '.mb-bars{margin-top:1mm}'
    + '.mb-brow{display:flex;align-items:center;gap:3mm;margin-bottom:2.6mm;font-size:8.8pt}'
    + '.mb-bl{flex:0 0 30mm;font-weight:700;color:#2b2620}'
    + '.mb-bt{flex:1 1 auto;height:5mm;background:#efe9dc;border-radius:2.5mm;overflow:hidden;display:block}'
    + '.mb-bt i{display:block;height:100%;background:linear-gradient(90deg,#2a6cb5,#1f4f8b);border-radius:2.5mm}'
    + '.mb-bv{flex:0 0 14mm;font-weight:800;color:#1f4f8b}'
    + '.mb-bm{flex:0 0 22mm;font-size:7.8pt;color:#6b6252}'
    + '.mb-sign{display:flex;justify-content:space-between;gap:6mm;margin-top:3.5mm;padding-top:2.5mm;border-top:.3mm dashed #ddd3bf;font-size:8pt;color:#6f6657}'
    + '.mb-sign b{color:#16397a}'
        + '@media print{body{background:#fff}.mbwrap{padding:0}.mbpg{margin:0;box-shadow:none;break-after:page;page-break-after:always}.mbpg:last-child{break-after:auto;page-break-after:auto}}'
    + (meta.extraCss || '');
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,interactive-widget=resizes-content">' +
    '<title>التقرير الشهري الشامل — ' + mbEsc(mbMonthLabel(rep)) + '</title>' +
    '<style>' + fontFaceCss() + '</style>' +
    '<style>' + css + '</style></head><body><div class="mbwrap" id="rroot"></div>' +
    '<script>' + docScript + '<\/script></body></html>';
}


/* ---------- صفحة «ملخص الشهر» جوه لوحة الأدمن ---------- */
function mbScreenCss(){
  return '#mbp{--mbn:#16396a;--mbb:#1f4f8b;--mbln:#e4dbc9;--mbtx:#2b2620}'
  + '#mbp .mb-band{background:linear-gradient(90deg,#16396a,#1f4f8b);color:#fff;border-radius:14px;padding:14px 18px;margin:0 0 12px}'
  + '#mbp .mb-band h2{margin:0;font-size:19px;font-weight:900}'
  + '#mbp .mb-band .mb-sub{font-size:12.5px;color:#cfe0f5;margin-top:3px}'
  + '#mbp .mb-kpis{display:flex;gap:8px;margin:10px 0 4px;flex-wrap:wrap}'
  + '#mbp .mb-kpi{flex:1 1 140px;border:1px solid var(--mbln);border-radius:10px;padding:10px;background:#fff}'
  + '#mbp .mb-kpi span{display:block;font-size:11.5px;color:#6b6252;margin-bottom:4px;line-height:1.4}'
  + '#mbp .mb-kpi b{font-size:22px;color:var(--mbn);font-weight:900;line-height:1.1}'
  + '#mbp .mb-kpi small{display:block;font-size:11px;color:#9a9080;margin-top:4px;line-height:1.5}'
  + '#mbp .mb-kpi .mb-kpi2{color:#8a5a1f;font-weight:700}'
  + '#mbp .mb-h2{font-size:16px;color:var(--mbn);margin:16px 0 8px;padding-bottom:5px;border-bottom:1px solid var(--mbln)}'
  + '#mbp .mb-h3{font-size:14px;color:var(--mbn);font-weight:800;margin:14px 0 6px;display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}'
  + '#mbp .mb-h3 i{font-style:normal;font-size:11.5px;color:#6b6252;font-weight:600}'
  + '#mbp .mb-tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 0 6px}'
  + '#mbp table.mbt{width:100%;border-collapse:collapse;margin:0 0 4px;font-size:13px;min-width:520px}'
  + '#mbp table.mbt.mb-grid{min-width:560px}'
  + '#mbp table.mbt th{background:#f4efe2;color:#4a4237;font-size:11.5px;font-weight:800;padding:7px 5px;border:1px solid #e0d7c3;text-align:center;line-height:1.35}'
  + '#mbp table.mbt td{font-size:13px;padding:6px 5px;border:1px solid #ece4d4;text-align:center;color:var(--mbtx)}'
  + '#mbp table.mbt td.n{text-align:right;font-weight:700}'
  + '#mbp table.mbt td.mb-v{font-weight:800;color:var(--mbb)}'
  + '#mbp table.mbt td.mb-dash{color:#b5ab98}'
  + '#mbp table.mbt tbody tr:nth-child(even) td{background:#fcfaf4}'
  + '#mbp table.mbt tr.tot td{background:#f4efe2!important;font-weight:900;color:var(--mbn)}'
  + '#mbp table.mbt th.mb-cap{background:var(--mbn);color:#fff;font-size:12px;text-align:right;padding:8px 9px}'
  + '#mbp table.mbt tr.mb-g td{padding:4px 5px;font-size:12.5px}'
  + '#mbp table.mbt td.mb-mk{width:34px;padding:4px 0}'
  + '#mbp table.mbt th.mb-mk{width:34px;font-size:10px}'
  + '#mbp table.mbt td.mb-on{background:#e8f5ec!important}'
  + '#mbp table.mbt th.mb-na-h{color:#a89e8b;font-size:10.5px;line-height:1.3}'
  + '#mbp table.mbt th.mb-na-h span{font-size:9px;font-weight:600}'
  + '#mbp table.mbt td.mb-na{background:#f6f3ec!important}'
  + '#mbp .mb-star{color:#b45309;font-weight:800}'
  + '#mbp .mb-foot-note{font-size:11.5px;color:#6b6252;margin:2px 0 0;line-height:1.7}'
  + '#mbp .mb-roll{display:flex;flex-wrap:wrap;gap:6px 22px;margin:6px 0 0;font-size:12.5px;color:var(--mbtx)}'
  + '#mbp .mb-roll b{color:var(--mbn)}'
  + '#mbp .mb-sub2{color:#6b6252;font-size:11.5px}'
  + '#mbp .mb-note{border:1px solid var(--mbln);background:#fbf8f1;border-radius:10px;padding:11px 13px;font-size:12px;color:#6f6657;line-height:1.9;margin-top:12px}'
  + '#mbp .mb-note b{color:#4a4237}'
  + '#mbp .mb-warn{border:1px solid #f2c3bc;background:#fdecea;color:#7d2b22;border-radius:10px;padding:11px 13px;font-size:12.5px;line-height:1.8;margin:0 0 12px}'
  + '#mbp .mb-warn b{color:#a3352b}'
  + '#mbp .mb-nb{font-size:9.5px!important;color:#a89e8b!important;font-weight:700}'
  + '#mbp .mb-legend{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:10px;font-size:12px;color:#5a5145;align-items:center}'
  + '#mbp .mb-lg{display:flex;align-items:center;gap:6px}'
  + '#mbp .mb-lbox{display:inline-flex;align-items:center;justify-content:center;width:22px;height:18px;border:1px solid #bfe3ca;background:#e8f5ec;border-radius:4px}'
  + '#mbp .mb-lbox.mb-lna{background:#f6f3ec;border-color:#ddd3bf;color:#a89e8b;font-size:11px;font-weight:800}'
  + '#mbp .mb-lbox.mb-lem{background:#fff;border-color:#d9cfb9}'
  + '#mbp .mb-bars{margin-top:6px}'
  + '#mbp .mb-brow{display:flex;align-items:center;gap:10px;margin-bottom:9px;font-size:13px}'
  + '#mbp .mb-bl{flex:0 0 110px;font-weight:700;color:var(--mbtx)}'
  + '#mbp .mb-bt{flex:1 1 auto;height:12px;background:#efe9dc;border-radius:6px;overflow:hidden;display:block}'
  + '#mbp .mb-bt i{display:block;height:100%;background:linear-gradient(90deg,#2a6cb5,#1f4f8b);border-radius:6px}'
  + '#mbp .mb-bv{flex:0 0 46px;font-weight:800;color:var(--mbb)}'
  + '#mbp .mb-bm{flex:0 0 76px;font-size:11.5px;color:#6b6252}'
  + '#mbp .mb-sign{display:flex;justify-content:space-between;gap:12px;margin-top:18px;padding-top:9px;border-top:1px dashed #ddd3bf;font-size:12px;color:#6f6657;flex-wrap:wrap}'
  + '#mbp .mb-sign b{color:#16397a}'
  + '#mbp .mb-cover{border:2px solid #d9cfb9;border-radius:14px;padding:18px;background:linear-gradient(180deg,#fbf8f1,#fff);margin-bottom:12px}'
  + '#mbp .mb-kick{font-size:14px;font-weight:800;color:var(--mbb)}'
  + '#mbp .mb-si{font-size:12px;color:#6f6657;margin-top:4px}'
  + '#mbp .mb-rule{height:3px;background:linear-gradient(90deg,#1f4f8b,#c9a227,#1f4f8b);margin:12px 0 0;border-radius:2px}'
  + '#mbp .mb-cover h1{font-size:24px;margin:10px 0 2px;color:var(--mbn);font-weight:900;line-height:1.2}'
  + '#mbp .mb-mo{font-size:16px;color:var(--mbtx);font-weight:800}'
  + '#mbp .mb-per{font-size:12.5px;color:#4a4237;margin-top:8px}'
  + '#mbp .mb-sample{display:inline-block;margin-top:8px;background:#fdecea;color:#a3352b;border:1px solid #f2c3bc;border-radius:6px;padding:4px 9px;font-size:12px;font-weight:800}'
  + '@media(max-width:560px){#mbp .mb-kpi{flex:1 1 100%}#mbp .mb-bl{flex:0 0 82px}#mbp .mb-bm{display:none}#mbp table.mbt{min-width:0;font-size:12px}#mbp table.mbt th{font-size:10.5px;padding:6px 3px}#mbp table.mbt td{padding:5px 3px}#mbp table.mbt.mb-grid{min-width:470px}}';
}

function monthlyScreenHtml(rep, meta){
  meta = meta || {};
  var us = monthlyUnits(rep, meta), out = [];
  /* تحذير قبل الطباعة: فصل مالوش أي تسجيل حضور في الشهر هيطلع «—» في التقرير */
  try{
    var noRec = (rep.classes || []).filter(function(c){
      return !((c.days || []).some(function(x){ return x.attRec; }));
    });
    if(noRec.length){
      out.push('<div class="banner wine" style="margin:10px 0"><span>⚠️</span><div><b>قبل ما تطبع:</b> ' +
        noRec.map(function(c){ return esc(mbClassName(c.code)); }).join(' · ') +
        ' مفيهوش أي تسجيل حضور في الشهر ده — هيطلع «—» في التقرير. لو المفروض يتسجل، سجّله الأول وافتح الصفحة تاني.</div></div>');
    }
  }catch(e){}

  us.forEach(function(u){
    if(u.t === 'break') return;
    if(u.t === 'table'){
      out.push('<div class="mb-tw"><table class="mbt' + (u.cls ? ' ' + u.cls : '') + '"><thead>' + u.head + '</thead><tbody>' + (u.rows || []).join('') + '</tbody></table></div>');
      return;
    }
    out.push(u.html);
  });
  return out.join('');
}

var MB_FIRST_YM = '2026-12';
function mbMonthOpts(year, sel){
  var out = '';
  MB_MONTHS.forEach(function(nm, i){
    var m = mbP2(i + 1);
    if(String(year) === '2026' && m < '12') return;
    out += '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + nm + '</option>';
  });
  return out;
}
function renderMonthPage(){
  var app = $('#app');
  /* ملخص الشهر لازم يفتح على مرحلة الأدمن اللي فاتح الصفحة، مش على ابتدائي دايمًا */
  var __stg = ADM_STAGE;
  if(MEM.mbStage !== __stg){ MEM.mbStage = __stg; MEM.mbRows = null; }
  var cur = todayISO().slice(0,7);
  if(cur < MB_FIRST_YM) cur = MB_FIRST_YM;
  var ymv = MEM.mbMonth || cur;
  if(ymv < MB_FIRST_YM) ymv = MB_FIRST_YM;
  var moOpts = mbMonthOpts(ymv.slice(0, 4), ymv.slice(5, 7));
  var ys = '';
  for(var y = 2026; y <= 2030; y++){ ys += '<option value="' + y + '"' + (String(y) === ymv.slice(0, 4) ? ' selected' : '') + '>' + y + '</option>'; }
  app.innerHTML =
    '<div class="row between"><h1 style="margin:0">ملخص الشهر</h1>' +
    '<a class="btn small ghost" href="#/admin">رجوع للأدمن</a></div>' +
    '<div class="row" style="gap:8px;margin-top:10px"><button class="btn small" id="mbp-s1" type="button">ابتدائي</button><button class="btn small" id="mbp-s2" type="button">إعدادي</button></div>' +
    '<div class="card" style="margin-top:12px">' +
    '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">' +
    '<div class="field" style="margin:0;min-width:150px"><label>الشهر</label><select id="mbp-m">' + moOpts + '</select></div>' +
    '<div class="field" style="margin:0;min-width:110px"><label>السنة</label><select id="mbp-y">' + ys + '</select></div>' +
    '<button class="btn primary" id="mbp-print" disabled>طباعة التقرير</button>' +
    '</div>' +
    '<div class="muted" style="margin-top:6px;font-size:11.5px">التقارير متاحة من ديسمبر 2026 — بداية الموقع (مفيش بيانات قبل كده).</div>' +
'<div class="muted" id="mbp-hint" style="margin-top:8px">بيحمّل بيانات الشهر…</div>' +
    '</div>' +
    '<div id="mbp" style="margin-top:14px"></div>';
  var st = document.getElementById('mbp-screen-css');
  if(!st){ st = document.createElement('style'); st.id = 'mbp-screen-css'; document.head.appendChild(st); }
  st.textContent = mbScreenCss();

  var box = $('#mbp'), hint = $('#mbp-hint'), pbtn = $('#mbp-print');
  function paint(rep){
    var by = (servant() || {}).name || 'مشرف الموقع';
    var nf = (rep.fri || []).length;
    var anyRec = false;
    (rep.classes || []).forEach(function(c){
      (c.sections || []).forEach(function(sc){ (sc.days || []).forEach(function(x){ if(x.attRec) anyRec = true; }); });
    });
    if(!nf || !anyRec){
      var head = !nf
        ? 'الشهر ده لسه مفيش فيه جمعات عدّت.'
        : 'مفيش تسجيل حضور في الشهر ده.';
      var body = !nf
        ? 'التقرير بيحسب الجمعات اللي عدّت لحد النهارده بس. لو الشهر لسه ما بدأش أو الجمعات لسه جاية، مفيش حاجة تتطبع — ارجع للشهر ده بعد أول جمعة.'
        : 'فيه ' + friCountTxt(nf) + ' عدّت في الشهر ده، بس مفيش أي تسجيل حضور محفوظ فيها. ده مش معناه إن الحضور صفر — معناه إن الجمعات ما اتسجلتش. سجّل حضور جمعة واحدة على الأقل وبعدها التقرير هيطلع كامل.';
      box.innerHTML = '<div class="card empty">' +
        '<div style="margin-bottom:8px"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="4.6" width="17.6" height="16" rx="2.6" fill="#f4efe2" stroke="#c9bda3" stroke-width="1.4"/><path d="M3.2 9.4h17.6M8 2.8v3.4M16 2.8v3.4" stroke="#c9bda3" stroke-width="1.4" stroke-linecap="round"/><path d="M7.6 13.4h3.2M7.6 17h6.8" stroke="#b5ab98" stroke-width="1.6" stroke-linecap="round"/></svg></div>' +
        '<b>' + head + '</b>' +
        '<div class="muted" style="margin-top:6px;line-height:1.9">' + body + '</div>' +
        '<div class="muted" style="margin-top:8px">الشهر المختار: <b>' + mbEsc(MB_MONTHS[+rep.mo - 1] || '') + ' ' + ar(rep.y) + '</b></div></div>';
      hint.textContent = !nf ? 'مفيش جمعات عدّت في الشهر ده لحد النهارده، فمفيش تقرير يتطبع.' : 'الشهر ده مفيهوش تسجيل حضور، فمفيش تقرير يتطبع.';
      pbtn.disabled = true;
      return;
    }
    box.innerHTML = monthlyScreenHtml(rep, { by: by, at: new Date(), footNote: '' });
    var nstu = +(rep.students || 0);
    hint.textContent = (nstu
      ? ('الشهر ده فيه ' + kidWord(nstu) + '، ' + (nf ? ('و' + friWord(nf) + ' عدّت. ') : 'ولسه مفيش جمع عدّت. '))
      : ('الشهر ده مفيهوش مخدومين، ' + (nf ? ('و' + friWord(nf) + ' عدّت. ') : 'ولسه مفيش جمع عدّت. '))) + 'الطباعة بتطلع نفس التفصيل في PDF مرتب.';
    pbtn.disabled = false;
  }
  /* بوابة باسورد المرحلة: لو التصريح بتاع مرحلة تانية، بنطلب باسوردها هنا نفسها، ومنقفلش الجلسة */
  function stageLabel(){ return MEM.mbStage === 'primary' ? 'الأدمن' : ('أدمن ' + stageName(MEM.mbStage)); }
  function showGate(){
    MEM.mbRows = null;
    pbtn.disabled = true;
    hint.textContent = 'الشهر ده بيحتاج تصريح ' + stageName(MEM.mbStage) + '، مش التصريح اللي معاك.';
    box.innerHTML = '<div class="card" style="max-width:430px">' +
      '<h2 style="margin:0 0 6px;font-size:16px">باسورد ' + esc(stageLabel()) + '</h2>' +
      '<p class="lead" style="margin:0 0 10px">اكتب باسورد ' + esc(stageLabel()) + ' عشان تشوف ملخص الشهر بتاع المرحلة دي.</p>' +
      '<form id="mbg-f" novalidate><div class="field" id="mbg-pass"><label for="mbg-p">باسورد ' + esc(stageLabel()) + '</label>' +
      '<input id="mbg-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
      '<button class="btn primary" type="submit" style="width:100%">دخول</button></form></div>';
    var f = document.getElementById('mbg-f');
    if(!f) return;
    f.onsubmit = function(e){
      e.preventDefault();
      var inp = document.getElementById('mbg-p'), em = document.querySelector('#mbg-pass .errmsg');
      var v = (inp && inp.value ? inp.value : '').trim();
      if(!v){ if(em) em.textContent = 'اكتب الباسورد'; document.getElementById('mbg-pass').classList.add('err'); return; }
      var b = f.querySelector('button'); if(b){ b.disabled = true; b.textContent = 'بيدخل…'; }
      var stg = MEM.mbStage;
      adminUnlockCall(stg, v).then(function(res){
        if(res && res.ok && res.token){
          ADMIN_TOKS[stg] = res.token; ADMIN_TOK = res.token; ADMIN_TOK_AT = Date.now();
          adminTokStart(); admSave(); MEM.mbRows = null; load();
          return;
        }
        if(b){ b.disabled = false; b.textContent = 'دخول'; }
        if(em){ em.textContent = 'الباسورد غلط'; document.getElementById('mbg-pass').classList.add('err'); }
      }).catch(function(){
        if(b){ b.disabled = false; b.textContent = 'دخول'; }
        toast('محصلش الدخول — جرّب تاني');
      });
    };
  }
  function load(){
    var want = $('#mbp-m').value, wy = $('#mbp-y').value;
    if(!want || !wy) return;
    MEM.mbMonth = wy + '-' + want;
    if(!stageTok(MEM.mbStage)){ showGate(); return; }
    box.innerHTML = '<div class="muted">بيتجهّز…</div>';
    hint.textContent = 'بيحمّل بيانات الشهر…';
    pbtn.disabled = true;
    if(MEM.mbRows){ paint(monthlyData(MEM.mbRows, MEM.mbMonth, null, MEM.mbStage)); return; }
    allClassData(function(rows){
      var got = rows || [];
      var any = false;
      for(var k = 0; k < got.length; k++){ if(got[k] && got[k].data){ any = true; break; } }
      if(!any){
        /* البيانات فاضية مش دليل إن التصريح خلص — منقفلش الجلسة ومنرميش المستخدم بره */
        MEM.mbRows = null;
        pbtn.disabled = true;
        box.innerHTML = '';
        hint.textContent = 'مفيش بيانات رجعت للمرحلة دي بالتصريح اللي معاك. جرّب تدخل باسورد ' + stageLabel() + '.';
        showGate();
        return;
      }
      MEM.mbRows = got;
      paint(monthlyData(MEM.mbRows, MEM.mbMonth, null, MEM.mbStage));
    }, MEM.mbStage);
  }
  function paintStage(){ var a = document.getElementById('mbp-s1'), b = document.getElementById('mbp-s2');
    if(a) a.className = 'btn small' + (MEM.mbStage !== 'prep' ? ' primary' : '');
    if(b) b.className = 'btn small' + (MEM.mbStage !== 'primary' ? ' primary' : ''); }
  paintStage();
  (function(){ var a = document.getElementById('mbp-s1'), b = document.getElementById('mbp-s2');
    if(a) a.onclick = function(){ MEM.mbStage = 'primary'; MEM.mbRows = null; paintStage(); load(); };
    if(b) b.onclick = function(){ MEM.mbStage = 'prep'; MEM.mbRows = null; paintStage(); load(); }; })();
  $('#mbp-m').onchange = load;
  $('#mbp-y').onchange = function(){
    var y = $('#mbp-y').value, m = $('#mbp-m').value;
    if(y === '2026' && m < '12') m = '12';
    $('#mbp-m').innerHTML = mbMonthOpts(y, m);
    load();
  };
  pbtn.onclick = function(){ printMonthly(MEM.mbMonth || ymv, null, MEM.mbStage); };
  /* لو المرحلة المختارة معاهاش تصريح، البوابة بتظهر من أول مرة ومنغيرش الجلسة */
  if(!stageTok(MEM.mbStage)){ showGate(); return; }
  load();
}

/* ---------- طباعة تقرير الشهر (من صفحة ملخص الشهر) ---------- */
function printMonthly(ymv, d, stageKey){
  var w = null;
  try{ w = window.open('', '_blank'); }catch(e){ w = null; }
  if(w){
    try{
      w.document.open();
      w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>بيتجهّز التقرير…</title><style>body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;background:#f7f4ec;color:#22303f;margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.b{padding:26px 20px}.sp{width:34px;height:34px;margin:0 auto 16px;border:4px solid #e2dbc9;border-top-color:#1f4f8b;border-radius:50%;animation:r 1s linear infinite}@keyframes r{to{transform:rotate(360deg)}}p{margin:0;font-size:15px;font-weight:700;line-height:1.9}</style></head><body><div class="b"><div class="sp"></div><p>بيتجهّز التقرير…</p><p style="font-size:12.5px;font-weight:600;color:#6b6353">استنى لحد ما البيانات تجهز، وبعدها هتلاقي زرار الطباعة.</p></div></body></html>');
      w.document.close();
    }catch(e){}
  } else { toast('المتصفح منع فتح النافذة — هنحاول تاني'); }
  allClassData(function(rows){
    var rep = monthlyData(rows || [], ymv, null, stageKey);
    var by = (servant() || {}).name || 'مشرف الموقع';
    var html = monthlyDocHtml(rep, { by: by, at: new Date() });
    if(w && !w.closed){ w.document.open(); w.document.write(html); w.document.close(); return; }
    toast('المتصفح منع فتح صفحة الطباعة');
  }, stageKey);
}
/* ===== MB REPORT END ===== */

/* ================= قراءات الجمعة ================= */
/* سجل لكل جمعة في ملف friday-readings.v1.js، والصفحة بتختار الجمعة الجاية لوحدها:
   من السبت اللي قبلها لآخر يوم الجمعة بتوقيت القاهرة. مفيش أي تعديل يدوي أسبوعي. */
var FR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
/* شارة «جديد» على كارت الرئيسية: بتظهر لحد السبت ٢٦/١٢/٢٠٢٦ وبعدها بتختفي خالص */
var FR_BADGE_UNTIL = '2026-12-26';
var FR_ORDER = [
  { k:'paul', name:'البولس' },
  { k:'catholic', name:'الكاثوليكون' },
  { k:'acts', name:'الإبركسيس' },
  { k:'psalm', name:'المزمور' },
  { k:'gospel', name:'الإنجيل' }
];
function frData(){ var d = window.__FRIDAY_READINGS_V1; return (d && d.fridays && d.fridays.length) ? d : null; }
/* كارت الرئيسية مش محتاج ملف القراءات الكامل (٤١٢ كيلو): محتاج بس يعرف أي جمعات ليها سجل.
   fr-card.v1.js ملف صغير (حوالي كيلو) بيتولّد من نفس المصدر وقت البناء. */
function frCardData(){ return window.__FR_CARD_V1 || null; }
var FR_CARD_TRIED = false;
function frCardLoad(cb){
  if(window.__FR_CARD_V1){ if(cb) cb(); return; }
  if(FR_CARD_TRIED) return;
  FR_CARD_TRIED = true;
  var sc = document.createElement('script');
  sc.src = 'fr-card.v1.js';
  sc.onload = function(){ try{ if(cb) cb(); }catch(e){} };
  sc.onerror = function(){ try{ if(cb) cb(); }catch(e){} };
  document.head.appendChild(sc);
}
var FR_DATA_BUSY = false, FR_DATA_TRIES = 0, FR_DATA_FAILED = false, FR_DATA_CB = [];
function frDataFlush(){
  var q = FR_DATA_CB; FR_DATA_CB = [];
  for(var i = 0; i < q.length; i++){ try{ q[i](); }catch(e){} }
}
function frLoadData(cb){
  if(frData()){ FR_DATA_FAILED = false; if(cb) cb(); return; }
  if(FR_DATA_FAILED){ if(cb) cb(); return; }
  if(cb) FR_DATA_CB.push(cb);
  if(FR_DATA_BUSY) return;
  if(FR_DATA_TRIES >= 2){ FR_DATA_FAILED = true; frDataFlush(); return; }
  FR_DATA_BUSY = true; FR_DATA_TRIES++;
  var sc = document.createElement('script');
  sc.src = 'friday-readings.v1.js';
  sc.onload = function(){ FR_DATA_BUSY = false; frDataFlush(); };
  sc.onerror = function(){
    FR_DATA_BUSY = false;
    /* محاولة تانية سريعة بعد ثانية، وبعدها رسالة واضحة بدل التحميل الأبدي */
    setTimeout(function(){ frLoadData(); }, 1000);
  };
  document.head.appendChild(sc);
}
function frRetryData(){
  FR_DATA_FAILED = false; FR_DATA_TRIES = 0; FR_DATA_BUSY = false;
  try{ render(); }catch(e){}
}
function frCairoToday(){
  try{
    var s = new Intl.DateTimeFormat('en-CA', { timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  }catch(e){}
  var d = new Date();
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}
function frDay(iso){ var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
/* تاريخ حقيقي ولا لأ — «2026-13-45» بيعدّي regex الأرقام بس مش تاريخ */
function frValidISO(x){
  var t = String(x || '');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  var p = t.split('-'), y = +p[0], m = +p[1], d = +p[2];
  if(m < 1 || m > 12 || d < 1) return false;
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function frAdd(iso, n){ var d = new Date(frDay(iso).getTime() + n * 86400000); return d.toISOString().slice(0, 10); }
function frDateLabel(iso){ var p = iso.split('-'); return (+p[2]) + ' ' + FR_MONTHS[+p[1] - 1] + ' ' + p[0]; }
function frShortLabel(iso){ var p = iso.split('-'); return (+p[2]) + ' ' + FR_MONTHS[+p[1] - 1]; }
function frNextFriday(iso){ var d = (5 - frDay(iso).getUTCDay() + 7) % 7; return frAdd(iso, d); }
/* ---------- التاريخ القبطي ----------
   الجدول مخزّن بمفتاح قبطي (شهر-يوم) لأن قراءات اليوم بتتكرر كل سنة بنفس التاريخ القبطي.
   أول توت بييجي ١١ سبتمبر، وبيبقى ١٢ سبتمبر في السنة اللي بعدها سنة كبيسة.
   أيام الصوم الكبير والخمسين بتتحرك مع عيد القيامة، فبتتخزن بتاريخها الميلادي (سجل كامل). */
var FR_CMONTHS = ['توت','بابة','هاتور','كيهك','طوبة','أمشير','برمهات','برمودة','بشنس','بؤونة','أبيب','مسرى','نسئ'];
function frLeap(y){ return (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)); }
function frToutDate(gy){
  var d = frLeap(gy + 1) ? 12 : 11;
  return new Date(Date.UTC(gy, 8, d));
}
function frCoptic(iso){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null;
  var p = iso.split('-'), gy = +p[0];
  var t = frToutDate(gy), d = frDay(iso);
  if(d.getTime() < t.getTime()) t = frToutDate(gy - 1);
  var doy = Math.round((d.getTime() - t.getTime()) / 86400000);
  if(doy < 0) return null;
  var m = Math.floor(doy / 30) + 1, dd = (doy % 30) + 1;
  var cy = t.getUTCFullYear() - 283;  /* ١ توت سنة ١ قبطي = سبتمبر ٢٨٤ م */
  return { y:cy, m:m, d:dd, key:(m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd, label:dd + ' ' + FR_CMONTHS[m - 1] + ' ' + cy };
}
/* ---------- محرك السنة القبطية ----------
   المحرك مقسّم: e01..e13 (شهر قبطي لكل ملف) + el (الصوم الكبير) + ep (الخمسين).
   الصفحة بتحمّل جزء اليوم اللي بتعرضه بس، ولو اليوم ليه سجل مكتوب مش بتحمّل حاجة خالص.
   الفكرة: أي جمعة في أي سنة تتحل لوحدها — تاريخ ميلادي → يوم قبطي → قراءات.
   الصوم الكبير والخمسين بيمشوا مع عيد القيامة (حساب أرثوذكسي)، وباقي السنة بالتاريخ القبطي. */
/* الترقيم: البيانات محفوظة بترقيم المصدر (katameros = العبري، ونفس أرقام فان دايك)،
   والعرض بترقيم سبتواجنتي: ناقص ١ لمز ١٠–١٤٧، ومز ١–٩ و١٤٨–١٥٠ زي ما هم.
   مز ٩/١٠، ١١٤/١١٥، ١٤٦/١٤٧ ليهم نجمة لأن الترقيم السبتواجنتي فيهم محتاج تأكيد. */
var FR_PSALM_LXX = false;
function frEng(){ return window.__READINGS_ENGINE_V1 || null; }
function frEasterGreg(y){
  var a = y % 4, b = y % 7, c = y % 19;
  var d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  var mo = Math.floor((d + e + 114) / 31), da = ((d + e + 114) % 31) + 1;
  var t = Date.UTC(y, mo - 1, da) + 13 * 86400000;   /* فصح يوليانس + ١٣ يوم = جريجوري (١٩٠٠–٢٠٩٩) */
  return new Date(t).toISOString().slice(0, 10);
}
/* خريطة الترقيم العبري → السبتواجنتي (مكتوبة صريحة، مش قاعدة طرح):
   ١–٨ زي ما هم · ٩+١٠ = ٩ · ١١–١١٣ ناقص ١ · ١١٤+١١٥ = ١١٣ · ١١٦ = ١١٤/١١٥ ·
   ١١٧–١٤٦ ناقص ١ · ١٤٧ = ١٤٦/١٤٧ · ١٤٨–١٥٠ زي ما هم. */
function frPsLxx(n){
  var k = +n;
  if(k <= 8) return String(k);
  if(k === 9 || k === 10) return '9';
  if(k <= 113) return String(k - 1);
  if(k === 114 || k === 115) return '113';
  if(k === 116) return '114/115';
  if(k <= 146) return String(k - 1);
  if(k === 147) return '146/147';
  return String(k);
}
function frPsSplit(n){ return (+n === 116 || +n === 147); }
/* المزامير المقسمة: العبري ١١٦ آياته ١–٩ = سبتواجنتي ١١٤، وآياته ١٠–١٩ = ١١٥.
   والعبري ١٤٧ آياته ١–١١ = ١٤٦، وآياته ١٢–٢٠ = ١٤٧. بنوزّع الأعداد على المزمورين. */
function frPsSplitRef(ch, vs){
  var cut = (ch === 116) ? 9 : 11;
  var lowCh = (ch === 116) ? '114' : '146';
  var highCh = (ch === 116) ? '115' : '147';
  if(!vs) return { txt: lowCh + '/' + highCh, split: true };
  var toks = String(vs).replace(/،/g, ',').split(',');
  var low = [], high = [], cross = false;
  for(var i = 0; i < toks.length; i++){
    var t = toks[i].trim();
    if(!t) continue;
    var m = t.match(/^(\d+)(?:-(\d+))?$/);
    if(!m){ low.push(t); continue; }
    var lo = +m[1], hi = m[2] ? +m[2] : lo;
    if(hi <= cut) low.push(t);
    else if(lo > cut) high.push(t);
    else { cross = true; low.push(lo + '-' + cut); high.push((cut + 1) + '-' + hi); }
  }
  var parts = [];
  if(low.length) parts.push(lowCh + ':' + low.join('، '));
  if(high.length) parts.push(highCh + ':' + high.join('، '));
  return { txt: parts.join('؛ '), split: cross };
}
function frPsRef(ref){
  if(!ref || !FR_PSALM_LXX) return ref;
  var s = String(ref);
  if(s.indexOf('مزامير') < 0) return s;
  return s.split('؛').map(function(part){
    var p = part.trim(), hasName = false;
    if(p.indexOf('مزامير') === 0){ hasName = true; p = p.slice(6).trim(); }
    var m = p.match(/^(\d+)(?:\s*:\s*(.*))?$/);
    if(!m) return part;
    var k = +m[1], vs = m[2] || '', out = '', star = '';
    if(k === 116 || k === 147){
      var r = frPsSplitRef(k, vs);
      out = r.txt; star = r.split ? ' *' : '';
    } else {
      out = frPsLxx(k) + (vs ? ':' + vs : '');
    }
    return (hasName ? 'مزامير ' : '') + out + star;
  }).join('؛ ');
}
function frPsSpecial(ref){
  if(!FR_PSALM_LXX) return false;
  var hit = false;
  String(ref || '').split('؛').forEach(function(part){
    var p = part.trim();
    if(p.indexOf('مزامير') === 0) p = p.slice(6).trim();
    var m = p.match(/^(\d+)(?:\s*:\s*(.*))?$/);
    if(!m) return;
    var k = +m[1], vs = m[2] || '';
    if(k === 116 || k === 147){
      var r = frPsSplitRef(k, vs);
      if(r.split) hit = true;
    }
  });
  return hit;
}
function frRefStr(parts){
  var E = frEng(); if(!E || !parts || !parts.length) return '';
  return parts.map(function(p){
    var nm = (E.books && (E.books[p[0]] || E.books[String(p[0])])) || p[0];
    return nm + ' ' + p[1] + ':' + p[2];
  }).join('؛ ');
}
function frEngineDay(iso){
  var E = frEng(); if(!E) return null;
  var d = frDay(iso), y = +iso.slice(0, 4);
  var easter = frDay(frEasterGreg(y));
  var diff = Math.round((d.getTime() - easter.getTime()) / 86400000);
  var dow = d.getUTCDay(), rec = null, src = '', ekey = '';
  if(diff >= -55 && diff <= -1){
    var w = Math.floor((diff + 55) / 7) + 1;
    var k = 'W' + w + '-D' + dow;
    if(E.lent && E.lent[k]){ rec = E.lent[k]; src = 'lent'; ekey = k; }
  } else if(diff >= 0 && diff <= 49){
    var w2 = Math.floor(diff / 7);
    var k2 = 'W' + w2 + '-D' + dow;
    if(E.pent && E.pent[k2]){ rec = E.pent[k2]; src = 'pent'; ekey = k2; }
  }
  if(!rec){
    var cp = frCoptic(iso);
    if(cp){
      var k3 = (cp.m < 10 ? '0' : '') + cp.m + '-' + (cp.d < 10 ? '0' : '') + cp.d;
      if(E.annual && E.annual[k3]){ rec = E.annual[k3]; src = 'annual'; ekey = k3; }
    }
  }
  if(!rec) return null;
  return { src:src, key:ekey, name:rec.name || '', day:rec.day || {}, hours:rec.hours || null };
}
function frGenRecord(iso){
  var g = frEngineDay(iso); if(!g) return null;
  var cp = frCoptic(iso), rd = g.day;
  function one(parts){ var r = frRefStr(parts); return r ? { ref:r } : null; }
  var out = { date:iso, coptic:(cp ? cp.label : ''), generated:true, verified:null,
    sources:['katameros.app'], engineName:g.name, engineSrc:g.src,
    readings:{ paul:one(rd.paul), catholic:one(rd.catholic), acts:one(rd.acts),
      psalm:one(rd.liturgy_psalm), gospel:one(rd.liturgy_gospel) } };
  if(rd.prophecy && rd.prophecy.length) out.prophecy = { ref:frRefStr(rd.prophecy) };
  /* أسبوع الآلام: طقس الساعات — بنعرضه بطقس الساعات زي الجمعة العظيمة */
  if(g.hours && g.hours.length){
    out.rite = g.name || 'أسبوع الآلام';
    out.hours = g.hours.map(function(h){
      return { name:h.name || '', psalm:h.psalm || '', gospels:(h.gospels || []).slice() };
    });
  }
  return out;
}
/* المحرك مقسّم: ملف لكل شهر قبطي + ملف للصوم + ملف للخمسين. بنحمّل الجزء اللي محتاجه اليوم بس. */
var FR_ENG_FAILED = false, FR_ENG_CB = {}, FR_ENG_DONE = {};
function frEngNeed(iso){
  var d = frDay(iso), easter = frDay(frEasterGreg(+iso.slice(0, 4)));
  var diff = Math.round((d.getTime() - easter.getTime()) / 86400000);
  if(diff >= -55 && diff <= -1) return 'el';
  if(diff >= 0 && diff <= 49) return 'ep';
  var cp = frCoptic(iso);
  return cp ? ('e' + (cp.m < 10 ? '0' : '') + cp.m) : null;
}
function frEngLoaded(part){
  if(!part) return false;
  if(FR_ENG_DONE[part]) return true;
  /* لو الجزء اتحمّل قبل كده في نفس الجلسة من غير ما نسجله */
  var E = window.__READINGS_ENGINE_V1; if(!E) return false;
  return false;
}
function frLoadEngine(iso, cb){
  var part = frEngNeed(iso);
  if(!part){ if(cb) cb(); return; }
  if(frEngLoaded(part)){ if(cb) cb(); return; }
  if(FR_ENG_CB[part]){ if(cb) FR_ENG_CB[part].push(cb); return; }
  FR_ENG_CB[part] = cb ? [cb] : [];
  var sc = document.createElement('script');
  sc.src = part + '.v1.js';
  sc.onload = function(){ FR_ENG_DONE[part] = true; var q = FR_ENG_CB[part] || []; FR_ENG_CB[part] = null; for(var i = 0; i < q.length; i++){ try{ q[i](); }catch(e){ if(window.console) console.error(e); } } };
  sc.onerror = function(){ FR_ENG_CB[part] = null; FR_ENG_FAILED = true; frEngFailFlush(); };
  document.head.appendChild(sc);
}
function frEngFailFlush(){ try{ render(); }catch(e){} }
function frRetryEngine(){
  FR_ENG_FAILED = false;
  try{ render(); }catch(e){}
}
/* نصوص القراءات الكاملة: ملف لكل نص شهر قبطي (نصين للشهر) + ملف لكل أسبوع صوم/خمسين.
   الصفحة بتحمّل ملف اليوم اللي بتعرضه بس. */
var FR_T_CB = {};
function frTextSlot(iso){
  var g = frEngineDay(iso); if(!g || !g.key) return null;
  var cp = frCoptic(iso);
  if(g.src === 'annual'){
    if(!cp) return null;
    var m = (cp.m < 10 ? '0' : '') + cp.m;
    return { file:'m' + m + (cp.d <= 15 ? 'a' : 'b'), key:g.key };
  }
  if(g.src === 'lent') return { file:'l' + g.key.split('-')[0].toLowerCase(), key:g.key };
  if(g.src === 'pent') return { file:'p' + g.key.split('-')[0].toLowerCase(), key:g.key };
  return null;
}
function frTextFor(iso){
  var slot = frTextSlot(iso); if(!slot) return null;
  var store = window.__FR_T && window.__FR_T[slot.file];
  if(!store) return null;
  return store[slot.key] || null;
}
function frLoadTexts(iso, cb){
  var slot = frTextSlot(iso);
  if(!slot){ if(cb) cb(); return; }
  var store = window.__FR_T && window.__FR_T[slot.file];
  if(store){ if(cb) cb(); return; }
  if(FR_T_CB[slot.file]){ if(cb) FR_T_CB[slot.file].push(cb); return; }
  FR_T_CB[slot.file] = cb ? [cb] : [];
  var sc = document.createElement('script');
  sc.src = slot.file + '.v1.js';
  sc.onload = function(){ var q = FR_T_CB[slot.file] || []; FR_T_CB[slot.file] = null; for(var i=0;i<q.length;i++){ try{ q[i](); }catch(e){} } };
  sc.onerror = function(){ FR_T_CB[slot.file] = null; };
  document.head.appendChild(sc);
}
function frApplyTexts(rec, tx){
  if(!rec || !tx) return rec;
  var out = rec;
  out.readings = out.readings || {};
  var L = tx.l || {};
  ['paul','catholic','acts','psalm','gospel'].forEach(function(k){
    if(L[k] && L[k].text){
      out.readings[k] = out.readings[k] || {};
      out.readings[k].ref = L[k].ref || out.readings[k].ref;
      out.readings[k].full = L[k].text;
    }
  });
  out.hasTexts = true;
  return out;
}
/* اليوم ده واقع في الصوم الكبير أو الخمسين؟ (بيتحدد من فارق عيد القيامة، مش من المحرك) */
function frMovable(iso){
  var p = frEngNeed(iso);
  return p === 'el' || p === 'ep';
}
/* اليوم ده ليه سجل مكتوب بإيد؟ لو أيوه مش محتاجين نحمّل جزء المحرك خالص. */
function frWritten(iso){
  var data = frData(); if(!data) return false;
  var list = data.fridays || [], i;
  for(i = 0; i < list.length; i++){ if(list[i] && list[i].date === iso) return true; }
  if(frMovable(iso)) return false;
  var cp = frCoptic(iso);
  return !!(cp && (data.coptic || {})[cp.key]);
}
/* ---------- شرح الأيام القبطية (٣٦٦ يوم) ----------
   كل شهر قبطي له ملف fxMM.v1.js بيتحمّل بس لما الصفحة تعرض يوم من الشهر ده.
   الملف فيه لكل يوم: الآية المهمة بنصها + «يعني» + النبذة + نركز على إيه + الخيط + السنكسار. */
var FR_EXP_CB = {}, FR_EXP_FAILED = {};
function frExpKey(iso){
  /* الأيام المتحرّكة (صوم/خمسين) مفتاحها أسبوعها ويومها مش اليوم القبطي */
  if(frMovable(iso)){
    var g = frEngineDay(iso);
    if(g && g.key) return (g.src === 'pent' ? 'p' : 'l') + g.key;
    return null;
  }
  var cp = frCoptic(iso); return cp ? cp.key : null;
}
function frExpMonth(iso){
  if(frMovable(iso)) return 'fx-mov';
  var cp = frCoptic(iso); return cp ? ('fx' + (cp.m < 10 ? '0' : '') + cp.m) : null;
}
function frExpFor(iso){
  var k = frExpKey(iso); if(!k) return null;
  return (window.__FR_EXP && window.__FR_EXP[k]) || null;
}
function frLoadExp(iso, cb){
  var file = frExpMonth(iso);
  if(!file || !frExpKey(iso)){ if(cb) cb(); return; }
  if(frExpFor(iso)){ if(cb) cb(); return; }
  /* ملف الشرح لو فشل مرة، مش بنحاول تاني في نفس الجلسة (مافيش ٤٠٤ متكررة ولا رسايل كونسول) */
  if(FR_EXP_FAILED[file]){ if(cb) cb(); return; }
  if(FR_EXP_CB[file]){ if(cb) FR_EXP_CB[file].push(cb); return; }
  FR_EXP_CB[file] = cb ? [cb] : [];
  var sc = document.createElement('script');
  sc.src = file + '.v1.js';
  sc.onload = function(){ var q = FR_EXP_CB[file] || []; FR_EXP_CB[file] = null; for(var i=0;i<q.length;i++){ try{ q[i](); }catch(e){} } };
  sc.onerror = function(){ FR_EXP_CB[file] = null; FR_EXP_FAILED[file] = true; };
  document.head.appendChild(sc);
}
function frApplyExp(rec, exp){
  if(!rec || !exp) return rec;
  var rd = rec.readings = rec.readings || {};
  Object.keys(exp.r || {}).forEach(function(k){
    var e = exp.r[k] || {}, cur = rd[k] = rd[k] || {};
    if(e.ref && !cur.ref) cur.ref = e.ref;
    if(e.full && !cur.full) cur.full = e.full;
    if(e.note && (!cur.verse || !cur.verse.note)) cur.verse = { text:(cur.verse && cur.verse.text) || e.v || '', ref:(cur.verse && cur.verse.ref) || e.vref || '', note:e.note };
    if(e.summary && !cur.summary) cur.summary = e.summary;
    if(e.focus && !cur.focus) cur.focus = e.focus;
  });
  if(exp.thread && !rec.thread) rec.thread = exp.thread;
  /* «نركز على إيه» لليوم: بييجي في ملف الشرح ومكانه كان بيتوه لأيام البصخة (طقس الساعات) */
  if(exp.note && !rec.note) rec.note = exp.note;
  if(exp.s && (!rec.synaxarion || !rec.synaxarion.summary)) rec.synaxarion = exp.s;
  rec.explained = true;
  return rec;
}
function frLookup(date){
  var data = frData(); if(!data) return null;
  var list = data.fridays || [], i;
  /* سجل كامل بالتاريخ الميلادي (الصوم الكبير/الخمسين أو سجل مكتوب صريح) */
  for(i = 0; i < list.length; i++){ if(list[i] && list[i].date === date) return list[i]; }
  /* ولا سجل بالتاريخ القبطي: نفس اليوم القبطي في أي سنة.
     بس لو اليوم ده واقع في الصوم الكبير أو الخمسين، قراءات الصوم هي اللي تتقرأ مش قراءات اليوم القبطي. */
  var cp = frCoptic(date), idx = data.coptic || {};
  var eng = frEngineDay(date);
  var movable = frMovable(date) || !!(eng && (eng.src === 'lent' || eng.src === 'pent'));
  if(cp && idx[cp.key] && !movable){
    var t = idx[cp.key];
    return { date:date, coptic:cp.label, verified:(t.verified === true), sources:t.sources || [], readings:t.readings, synaxarion:t.synaxarion, thread:t.thread };
  }
  /* ولا مكتوب: محرك السنة القبطية يطلّع القراءات (من غير شرح لسه) */
  var gen = frGenRecord(date);
  if(gen) return gen;
  return null;
}
function frActive(iso){
  var data = frData(); if(!data) return null;
  var today = frCairoToday();
  var want = frValidISO(iso) ? iso : '';
  var date = want || frNextFriday(today);
  var rec = frLookup(date);
  return { today:today, date:date, rec:rec, opens:frAdd(date, -6), data:data, isNext:(date === frNextFriday(today)) };
}
function frChipsHTML(){
  return '<span class="fr-tag">البولس</span><span class="fr-tag">الكاثوليكون</span>' +
    '<span class="fr-tag">الإبركسيس</span><span class="fr-tag">المزمور</span><span class="fr-tag">الإنجيل</span><span class="fr-tag">السنكسار</span>';
}
/* أسبوع الآلام: مفيش قراءات خالص (قرار كيرلس ٢١/١٢/٢٠٢٦) — بيتعرض سطرين بس */
function frHolyWeek(iso, r){
  try{
    /* المدى اللي مالوش قراءات: من سبت لعازر (عيد القيامة − ٨) للتلات بعد شم النسيم (عيد القيامة + ٢).
       الحساب من محرك الموقع نفسه (frEasterGreg) — مش من تواريخ مكتوبة في الكود. */
    if(/^\d{4}-\d{2}-\d{2}$/.test(String(iso||''))){
      var _d = frDay(iso), _e = frDay(frEasterGreg(+String(iso).slice(0,4)));
      var _df = Math.round((_d.getTime() - _e.getTime()) / 86400000);
      if(_df >= -8 && _df <= 2) return true;   /* سبت لعازر (−٨) ← التلات بعد شم النسيم (+٢) */
    }
    var k = frExpKey(iso) || '';
    if(/^lW8-/.test(k)) return true;
    var g = frEngineDay(iso);
    if(g && /^lW8-/.test(String(g.key || ''))) return true;
    var nm = (r && (r.rite || r.engineName)) || '';
    if(nm.indexOf('البصخة') >= 0 || nm.indexOf('العظيمة') >= 0) return true;
  }catch(e){}
  return false;
}
/* الزراير في شاشة أسبوع الآلام: اللينك ممكن يكون أي يوم في الأسبوع (مش جمعة)،
   فبنقفش على أقرب جمعة حقيقية — مش ±٧ أيام أعمى (اللي كان بيودّي على أيام مش جمع). */
function frHolyWeekNext(iso){ return isFridayISO(iso) ? frAdd(iso, 7) : frNextFriday(iso); }
function frHolyWeekPrev(iso){ return frAdd(frHolyWeekNext(iso), isFridayISO(iso) ? -14 : -7); }
function frSubLine(r){
  if(!r) return '—';
  if(r.rite) return esc(r.rite) + ' · طقس الساعات';
  var cp = esc(r.coptic || '—');
  return (r.readings && (r.readings.paul || r.readings.gospel)) ? cp + ' · القداس' : cp;
}
/* شارة «جديد»: تظهر أول مرة تفتح فيها الصفحة والقراءات الجديدة لسه ما ابتدتش (قبل سبتها)،
   وبتتخزن إنها اتشافت فمش بترجع تظهر تاني لنفس الجمعة. */
function frBadgeNew(a){
  if(!a || !a.rec || a.today >= a.opens) return false;
  var seen = '';
  try{ seen = localStorage.getItem('fr.badge.v1') || ''; }catch(e){}
  return seen !== a.date;
}
function frBadgeMark(a){ try{ localStorage.setItem('fr.badge.v1', a.date); }catch(e){} }
function frRefHTML(ref){
  var t = String(ref || '');
  var m = t.match(/^(.*?)([0-9٠-٩][0-9٠-٩\s:؛\-–,]*)$/);
  if(!m) return esc(t);
  var name = m[1].trim(), nums = m[2].trim();
  return esc(name) + (name ? ' ' : '') + '<bdi dir="ltr" style="unicode-bidi:isolate">' + esc(nums) + '</bdi>';
}
function latIso(str){
  return esc(str).replace(/([A-Za-z][A-Za-z0-9._\-]*\.[A-Za-z]{2,})/g, '<bdi dir="ltr">$1</bdi>');
}
function frChipsHTML(rec){
  var h = '<span class="fr-tag">البولس</span><span class="fr-tag">الكاثوليكون</span>' +
    '<span class="fr-tag">الإبركسيس</span><span class="fr-tag">المزمور</span><span class="fr-tag">الإنجيل</span>';
  return h + '<span class="fr-tag">السنكسار</span>';
}
function frPsFootnote(r){
  if(!r) return '';
  var refs = [];
  var rd = r.readings || {};
  ['paul','catholic','acts','psalm','gospel'].forEach(function(k){ if(rd[k] && rd[k].ref) refs.push(rd[k].ref); });
  (r.hours || []).forEach(function(o){ if(o && o.psalm) refs.push(o.psalm); });
  var any = refs.some(function(x){ return frPsSpecial(x); });
  return any ? '<div class="fr-note" style="margin-top:6px">* المزمور ده من المزامير اللي انقسمت في السبتواجنتي (١١٦ = ١١٤+١١٥، و١٤٧ = ١٤٦+١٤٧)، فترقيم الآية جوّاه محتاج تأكيد — رقم الإصحاح نفسه صح.</div>' : '';
}
/* ضغطة مزدوجة على أزرار التنقل بين الجُمَع كانت بتعدّي جمعتين — قفل قصير */
try{
  if(!window.__frNavBound){
    window.__frNavBound = 1;
    document.addEventListener('click', function(e){
      var el = e.target;
      while(el && el !== document && !(el.classList && el.classList.contains('fr-nav'))) el = el.parentNode;
      if(!el || el === document || !el.querySelector) return;
      var a = e.target && e.target.closest ? e.target.closest('.fr-nav a') : null;
      if(!a) return;
      var now = Date.now();
      if(window.__frNavT && now - window.__frNavT < 600){ e.preventDefault(); return; }
      window.__frNavT = now;
    }, true);
  }
}catch(e){}
function frNavHTML(a){
  var pd = frAdd(a.date, -7), nd = frAdd(a.date, 7);
  var h = '<div class="fr-nav">' +
    '<a class="btn" href="#/readings/' + pd + '">→ الجمعة اللي فاتت</a>';
  var _act = null; try{ var _a0 = frActive(); _act = _a0 && _a0.date; }catch(e){}
  if(_act && a.date !== _act) h += '<a class="btn" href="#/readings">الجمعة الحالية</a>';
  h += '<a class="btn" href="#/readings/' + nd + '">الجمعة اللي جاية ←</a>' +
  '</div>';
  return h;
}
function frHomeCardHTML(){
  var a = frActive();
  if(!a){
    /* مفيش ملف كامل محمّل — بنستخدم ملف الكارت الصغير بدل ما ننزّل ٤١٢ كيلو للكارت.
       اللي الكارت بيعرضه (التاريخ + سطر أسبوع الآلام + البنود) مش محتاج سجل القراءات نفسه. */
    var cd = frCardData();
    if(!cd){ frCardLoad(function(){ try{ render(); }catch(e){} }); return ''; }
    var _today = frCairoToday(), _date = frNextFriday(_today);
    var _hasRec = (cd.dates || []).indexOf(_date) >= 0;
    if(!_hasRec && !frHolyWeek(_date)) return '';
    a = { today:_today, date:_date, rec:{}, opens:frAdd(_date, -6), data:null, isNext:true };
  }
  if(frBadgeNew(a)) frBadgeMark(a);
  /* أسبوع الآلام مالوش سجل قراءات، فلازم الفحص ده قبل «مفيش سجل» — وإلا الكارت يختفي خالص */
  if(frHolyWeek(a.date)){
    return '<section class="fr-card">' +
      '<div class="fr-card-hd">' +
        '<div class="fr-card-title"><b>قراءات الجمعة</b></div>' +
        '<div class="fr-card-date">' + esc(frDateLabel(a.date)) + '</div>' +
      '</div>' +
      '<div class="fr-card-bd">' +
        '<p>أسبوع الآلام — كل سنة وانتم طيبين</p>' +
        '<div class="fr-card-go"><a class="btn primary" href="#/readings">افتح قراءات الجمعة ←</a></div>' +
      '</div>' +
    '</section>';
  }
  if(!a.rec) return '';
  return '<section class="fr-card">' +
    '<div class="fr-card-hd">' +
      '<div class="fr-card-title">' + (frBadgeNew(a) ? '<span class="chip gold">جديد</span>' : '') + '<b>قراءات الجمعة</b></div>' +
      '<div class="fr-card-date">' + esc(frDateLabel(a.date)) + '</div>' +
    '</div>' +
    '<div class="fr-card-bd">' +
      '<p>الآية المهمة بنصها + شرحها + «نركز على إيه» + الخيط اللي رابطهم — عشان الخادم يشرح للأطفال وهو فاهم.</p>' +
      '<div class="chips fr-card-chips">' + frChipsHTML(a.rec) + '</div>' +
      '<div class="fr-card-go"><a class="btn primary" href="#/readings">افتح قراءات الجمعة ←</a></div>' +
    '</div>' +
  '</section>';
}
function frItemHTML(n, name, ref, summary, focus, syn, verse, full){
  return '<article class="fr-item' + (syn ? ' syn' : '') + '">' +
    '<div class="top"><span class="fr-num">' + n + '</span><h3>' + esc(name) + '</h3>' +
    (ref ? '<span class="fr-ref">' + frRefHTML(frPsRef(ref)) + '</span>' : '') + '</div>' +
    (full ? '<p class="fr-full">' + esc(full) + '</p>' : '') +
    (verse && verse.text ? '<blockquote class="fr-verse">' + esc(verse.text) +
      (verse.ref ? '<cite>' + esc(frPsRef(verse.ref)) + '</cite>' : '') + '</blockquote>' : '') +
    (verse && verse.note ? '<p class="fr-vnote">' + esc(verse.note) + '</p>' : '') +
    (summary ? '<p class="fr-txt">' + esc(summary) + '</p>' : '') +
    (focus ? '<div class="fr-focus"><b>نركز على إيه؟</b> ' + esc(focus) + '</div>' : '') +
  '</article>';
}
function renderReadingsPage(){
  var app = $('#app');
  var _r = route();
  /* رابط فيه تاريخ مش صحيح: لازم رسالة واضحة، مش رجوع صامت للرئيسية */
  if(_r[1] && !frValidISO(_r[1])){
    try{ document.title = 'تاريخ مش صحيح — قراءات الجمعة — مدارس الأحد'; }catch(e){}
    app.innerHTML = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>' +
      '<section class="fr-head"><div class="fr-head-main">' +
        '<div class="fr-kicker">قراءات الجمعة</div>' +
        '<h1>تاريخ مش صحيح</h1>' +
        '<div class="fr-sub">الرابط اللي فتحته فيه تاريخ مش صحيح، أو الجمعة دي مش موجودة. اختار الجمعة اللي تقصدها من الصفحة.</div>' +
      '</div>' +
      '<div class="fr-window"><div class="t">تاريخ غير صحيح</div><div class="d">مفيش يوم بالتاريخ ده</div><div class="t">اختار جمعة من الصفحة</div></div>' +
      '</section>' +
      '<div class="card" style="margin-top:14px;text-align:center;padding:24px 18px">' +
      '<div style="font-size:26px;margin-bottom:6px" aria-hidden="true">📅</div>' +
      '<div class="muted" style="margin-top:6px;font-size:13px;line-height:1.7">الرابط اللي فتحته فيه تاريخ مش صحيح.<br>اختار جمعة من صفحة القراءات.</div>' +
      '<div class="row" style="justify-content:center;margin-top:14px;gap:8px"><a class="btn primary" href="#/readings" style="text-decoration:none">قراءات الجمعة</a><a class="btn ghost" href="#/" style="text-decoration:none">الرئيسية</a></div>' +
      '</div>';
    return;
  }
  var _want = frValidISO(_r[1]) ? _r[1] : frNextFriday(frCairoToday());
  /* أسبوع الآلام: من سبت لعازر لاتنين شم النسيم — سطر واحد بس، مفيش قراءات ولا سنكسار.
     بيتشاف قبل فحص «مش جمعة» عشان السبت والحد والاتنين دول يطلعوا نفس الشاشة. */
  if(frHolyWeek(_want)){
    app.innerHTML = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>' +
      '<section class="fr-head"><div class="fr-head-main">' +
        '<div class="fr-kicker">قراءات الجمعة</div>' +
        '<h1>أسبوع الآلام</h1>' +
        '<div class="fr-sub">كل سنة وانتم طيبين</div>' +
      '</div></section>' +
      '<div class="card" style="margin-top:14px;text-align:center">' +
        '<p class="lead" style="margin:0;font-size:18px;font-weight:700">أسبوع الآلام — كل سنة وانتم طيبين</p>' +
      '</div>' +
      '<div class="fr-nav">' +
        '<a class="btn" href="#/readings/' + esc(frHolyWeekPrev(_want)) + '">→ الجمعة اللي فاتت</a>' +
        '<a class="btn" href="#/readings/' + esc(frHolyWeekNext(_want)) + '">الجمعة اللي جاية ←</a>' +
      '</div>';
    return;
  }
  /* تاريخ صحيح بس مش جمعة: مانسميهوش «الجمعة» ولا نعرض قراءات يوم تاني باسمه */
  if(frValidISO(_r[1]) && !isFridayISO(_r[1])){
    var _wd = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    var _dd = _r[1], _nx = frNextFriday(_dd), _pv = frAdd(_nx, -7);
    var _dayName = _wd[frDay(_dd).getUTCDay()] || '';
    app.innerHTML = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>' +
      '<section class="fr-head"><div class="fr-head-main">' +
        '<div class="fr-kicker">قراءات الجمعة</div>' +
        '<h1>اليوم ده مش جمعة</h1>' +
        '<div class="fr-sub">التاريخ اللي في اللينك ' + esc(frDateLabel(_dd)) + (_dayName ? ' — ' + esc(_dayName) : '') +
        '، والقراءات بتتقرأ يوم الجمعة. اختار الجمعة اللي تقصدها:</div>' +
      '</div></section>' +
      '<div class="row" style="margin-top:14px;gap:10px;flex-wrap:wrap">' +
        '<a class="btn primary" href="#/readings/' + esc(_pv) + '">الجمعة ' + esc(frDateLabel(_pv)) + '</a>' +
        '<a class="btn" href="#/readings/' + esc(_nx) + '">الجمعة ' + esc(frDateLabel(_nx)) + '</a>' +
      '</div>';
    return;
  }
  /* بنستنى ملف البيانات الأول: السجل المكتوب بيتعرف منه، ولو اليوم ليه سجل مش بنحمّل جزء المحرك خالص */
  if(frData() && !frWritten(_want) && !frEngLoaded(frEngNeed(_want)) && !FR_ENG_FAILED){ frLoadEngine(_want, function(){ renderReadingsPage(); }); }
  if(frData() && frExpKey(_want) && !frExpFor(_want)){ frLoadExp(_want, function(){ renderReadingsPage(); }); }
  var a = frActive(_r[1]);
  if(!a){
    if(FR_DATA_FAILED){
      app.innerHTML = '<h1>قراءات الجمعة</h1><div class="card empty"><div class="i">📖</div>' +
        '<b>مش قادر أحمل القراءات</b>' +
        '<div>النت قطع لحظة تحميل ملف القراءات. جرّب تحديث الصفحة، أو اضغط الزرار تحت.</div>' +
        '<div style="margin-top:12px"><button class="btn primary" type="button" onclick="frRetryData()">جرّب تاني</button></div></div>';
      return;
    }
    frLoadData(function(){ render(); });
    app.innerHTML = '<h1>قراءات الجمعة</h1><div class="card empty"><div class="i">📖</div><b>بنحمّل قراءات الجمعة…</b><div>ثانية واحدة.</div></div>';
    return;
  }
  try{ setPageTitle('readings', a.date); }catch(e){}
  var r = a.rec, data = a.data;
  if(r) r = frApplyExp(r, frExpFor(a.date));
  /* السنكسار: ملف منفصل بيتحمّل مرة واحدة، ومصدره katameros.app — مش نص مكتوب عندنا */
  if(r && !(r.synaxarion && r.synaxarion.summary)){
    if(window.__SYNAX_V1){ if(window.__SYNAX_V1[a.date]) r.synaxarion = window.__SYNAX_V1[a.date]; }
    else if(!window.__SYNAX_TRIED){
      window.__SYNAX_TRIED = 1;
      var _sc = document.createElement('script');
      _sc.src = 'fr-synax.v1.js';
      _sc.onload = function(){ try{ renderReadingsPage(); }catch(e){} };
      document.head.appendChild(_sc);
    }
  }
  var _hw = frHolyWeek(a.date, r);

  if(r && r.generated){
    if(!frTextFor(a.date)){ frLoadTexts(a.date, function(){ renderReadingsPage(); }); }
    else { r = frApplyTexts(r, frTextFor(a.date)); }
  }
  /* الميعاد الرسمي للفتح لسه مجاش، بس القراءات ظاهرة فعلًا — النص لازم يقول الحقيقة */
  var _frToday = todayISO();
  var _frState = (!_frToday || !a.date) ? 'current' : (a.date < _frToday ? 'archive' : ((a.opens && _frToday >= a.opens) ? 'current' : 'preview'));
  var h = '<div class="fr-crumb"><a href="#/">الرئيسية</a> › قراءات الجمعة</div>';
  if(r && r.verified === false && !r.pending) h += '<div class="fr-draft">بيانات تجريبية — المحتوى النهائي للسجل ده لسه مش متحط. الشكل والمنطق بس اللي بيتشاف هنا.</div>';
  h += '<section class="fr-head">' +
    '<div class="fr-head-main">' +
      '<div class="fr-kicker">قراءات الجمعة</div>' +
      '<h1>الجمعة ' + esc(frDateLabel(a.date)) + '</h1>' +
      '<div class="fr-sub">' + (_hw ? 'أسبوع الآلام' : frSubLine(r)) + '</div>' +
    '</div>' +
    '<div class="fr-window">' +
      (_frState === 'archive'
        ? '<div class="t">أرشيف</div>' +
          '<div class="d">الجمعة ' + esc(frShortLabel(a.date)) + '</div>' +
          '<div class="t">قراءات جمع قديمة — للمراجعة</div>'
        : (_frState === 'preview'
          ? '<div class="t">معاينة مبكرة</div>' +
            '<div class="d">الجمعة ' + esc(frShortLabel(a.date)) + '</div>' +
            '<div class="t">القراءات الرسمية من السبت ' + esc(frShortLabel(a.opens)) + '</div>'
          : '<div class="t">متاحة من</div>' +
            '<div class="d">السبت ' + esc(frShortLabel(a.opens)) + '</div>' +
            '<div class="t">لحد آخر يوم الجمعة</div>')) +
    '</div>' +
  '</section>' +
  frNavHTML(a);
  if(_frState === 'preview'){
    h += '<div class="card empty" style="margin-top:14px"><div class="i">🗓️</div><b>القراءات لسه معاينة مبكرة</b>' +
      '<div>القراءات الرسمية للجمعة دي بتتاح من السبت ' + esc(frShortLabel(a.opens)) + '. تعالى في ميعادها، أو اختار جمعة متاحة من اللي تحت.</div></div>' +
      frNavHTML(a);
    app.innerHTML = h;
    return;
  }
  if(_hw){
    h += '<div class="card" style="margin-top:14px;text-align:center">' +
      '<h2 style="margin:0 0 10px;font-size:20px">أسبوع الآلام</h2>' +
      '<p class="lead" style="margin:0">كل سنة وحضراتكم طيبين</p></div>';
    app.innerHTML = h;
    return;
  }
  if(!r){
    if(FR_ENG_FAILED){
      h += '<div class="card empty" style="margin-top:14px"><div class="i">📖</div><b>مش قادر أحمل قراءات اليوم</b>' +
        '<div>ملف المحرك اللي بيولّد قراءات أي يوم مش وصل. جرّب تحديث الصفحة، أو اضغط الزرار تحت.</div>' +
        '<div style="margin-top:12px"><button class="btn primary" type="button" onclick="frRetryEngine()">جرّب تاني</button></div></div>';
    } else if(!frEngLoaded(frEngNeed(_want))){
      h += '<div class="card empty" style="margin-top:14px"><div class="i">⏳</div><b>بنحمّل قراءات اليوم…</b>' +
        '<div>ثانية واحدة، بنجيب قراءات الجمعة ' + esc(frDateLabel(a.date)) + '.</div></div>';
    } else {
      var _tdy = todayISO();
      var _why = (a.opens && _tdy && _tdy < a.opens)
        ? 'القراءات الرسمية للجمعة دي بتتاح من السبت ' + esc(frShortLabel(a.opens)) + '، والنص لسه مش منزّل.'
        : 'مفيش سجل للجمعة ' + esc(frDateLabel(a.date)) + ' في ملف القراءات لحد دلوقتي.';
      h += '<div class="card empty" style="margin-top:14px"><div class="i">📖</div><b>قراءات الجمعة دي لسه مش منزّلة</b>' +
        '<div>' + _why + '</div></div>';
    }
    app.innerHTML = h;
    return;
  }
  if(r.pending){
    h += '<div class="fr-draft" style="background:#fdf3e7;border-color:#e6c88a;color:#7a5a1e;margin-top:14px">' +
      '<b>⏳ قراءات الجمعة دي لسه تحت المراجعة ومش منشورة.</b>' +
      '<div style="margin-top:6px">' +
      esc(r.dispute || r.note || 'في فرق بين المصادر على القراءات، فبنراجعها قبل ما تتنشر. اللي تحت هو اللي عندنا لحد دلوقتي وممكن يتغيّر.') +
      '</div></div>';
  }
  /* قرار كيرلس (٢١/١٢/٢٠٢٦): قراءات ساعات البصخة متتعرضش خالص — أسبوع الآلام مالوش قراءات.
     لو وصلنا هنا ولسه فيه rite، بنعرض سطر أسبوع الآلام وبس. */
  if(r.rite){
    h += '<div class="card" style="margin-top:14px;text-align:center"><p class="lead" style="margin:0;font-size:18px;font-weight:700">أسبوع الآلام — كل سنة وانتم طيبين</p></div>';
    app.innerHTML = h;
    return;
  }
  var rd = r.readings || {};
  if(r.generated && !r.explained){
    h += '<div class="fr-draft" style="background:#eef4fb;border-color:#b9cfe6;color:#2f4a63">' +
      (r.hasTexts ? 'القراءات كاملة بنصها لهذا اليوم من القطمارس — الشرح والنبذة لسه هيتكتبوا.' : 'القراءات دي من محرك السنة القبطية (كل يوم قبطي في السنة) — الشرح والآية بالتشكيل والنبذة لسه هييجوا لهذا اليوم.') +
      (r.engineName ? ' <b>' + esc(r.engineName) + '</b>' : '') + '</div>';
  }
  h += '<div class="fr-list">';
  for(var i = 0; i < FR_ORDER.length; i++){
    var it = rd[FR_ORDER[i].k] || {};
    h += frItemHTML(i + 1, FR_ORDER[i].name, it.ref || '', it.summary || '', it.focus || '', false, it.verse || null, it.full || '');
  }
  var nx = FR_ORDER.length;
  var sx = r.synaxarion || {};
  var _sxSum = sx.summary || '';
    try{ if(a.date !== frCairoToday()) _sxSum = _sxSum.replace(/الكنيسة بتفتكر النهاردة/g, 'الكنيسة بتفتكر في اليوم ده'); }catch(e){}
    h += frItemHTML(nx + 1, 'السنكسار', sx.title || '', _sxSum, sx.focus || '', true, null);
  h += '</div>';
  h += frPsFootnote(r);
  if(r.thread){
    var _th = String(r.thread);
    try{ if(a.date !== frCairoToday()) _th = _th.replace(/النهاردة/g, 'في الجمعة دي'); }catch(e){}
    h += '<section class="fr-thread"><b>✚ الخيط اللي رابطهم</b><p>' + esc(_th) + '</p></section>';
  }
  h += '<div class="fr-note">القراءات بتتنزل من السبت اللي قبل الجمعة وتفضل لحد آخر يوم الجمعة، وبعدها بتتغيّر لوحدها لقراءات الجمعة اللي بعدها — مفيش أي تعديل يدوي أسبوعي.' +
    (data.source && data.source.name ? ' المصدر الأساسي: ' + latIso(data.source.name) + '.' : '') + '</div>';
  app.innerHTML = h;
}
/* ================= دليل الاستخدام ================= */
function renderNotFound(){
  try{ document.title = 'الصفحة مش موجودة — مدارس الأحد'; }catch(e){}
  $('#app').innerHTML = '<div class="card" style="max-width:520px;margin:28px auto;text-align:center;padding:26px 20px">' +
    '<div style="font-size:30px;line-height:1;margin-bottom:8px" aria-hidden="true">\uD83E\uDDED</div>' +
    '<h1 style="margin:0 0 8px;font-size:20px">الصفحة مش موجودة</h1>' +
    '<p class="muted" style="margin:0 0 16px;line-height:1.8">الرابط اللي فتحته مش تابع للموقع أو اتغيّر. اختار من اللي تحت.</p>' +
    '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">' +
      '<a class="btn primary" href="#/">الرئيسية</a>' +
      '<a class="btn" href="#/readings">قراءات الجمعة</a>' +
      '<a class="btn" href="#/guide">دليل الاستخدام</a>' +
    '</div></div>';
}
function renderGuide(){
$('#app').innerHTML =
'<h1>دليل الاستخدام</h1>' +
'<p class="lead">كل اللي محتاج تعرفه عشان تشتغل على الموقع، خطوة بخطوة.</p>' +
'<div class="card" style="margin-bottom:14px"><h2>١ · التسجيل والدخول</h2><ol>' +
'<li>افتح الموقع وسجّل: اسمك، رقم الموبايل، والفصل اللي بتخدم فيه. أو ادخل بحساب جوجل.</li>' +
'<li>الموقع هيديك كود من 6 حروف وأرقام. صوّره أو اكتبه في مكان أمين، لأنه بيدخّلك من أي جهاز.</li>' +
'<li>لو رجعت تاني، اكتب الكود في خانة «عندك كود؟» وهتدخل على طول.</li>' +
'</ol></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٢ · فتح الفصل واختيار القسم</h2><ol>' +
'<li><b>بعد ما تدخل</b>، الرئيسية بتعرض فصولك: اختار فصلك واكتب باسورد الفصل (بتاخده من أمين الفصل أو من الأدمن). قبل الدخول الرئيسية عامة ومفيهاش اختيار فصل.</li>' +
'<li>فصول أولى وتانية، وتالتة ورابعة، وخامسة وسادسة، وإعدادي مقسومة قسمين: أولاد وبنات. بعد الباسورد هيظهرلك اختيار القسم، تختار وتدخل على طول من غير باسورد تانية.</li>' +
'<li>حضانة مفيهاش تقسيم، بتدخل عليها مباشرة.</li>' +
'<li>كل حاجة جوه الصفحة بتخص القسم اللي انت فيه: المخدومين، الافتقاد، المتابعة الأسبوعية، ولوحة الشرف. لو عايز تشتغل في القسم التاني، دوس «تغيير القسم» من فوق.</li>' +
'<li>باسورد الفصل واحد للفصل كله، والقسمين بيدخلوا بيه.</li>' +
'</ol></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٣ · المخدومين</h2>' +
'<p>قايمة المخدومين بتظهر بالاسم. دوّر بالاسم أو الموبايل، ودوس «البطاقة» عشان تشوف بيانات المخدوم كاملة أو تعدّلها.</p>' +
'<p class="muted">الإضافة والتعديل محتاجين باسورد التعديل بتاع الفصل.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٤ · الحضور</h2>' +
'<p>مفيش صفحة حضور منفصلة. الحضور بيتحسب من «المتابعة الأسبوعية»: اللي بتعلّم عنده «خدمة» في يوم، بيتحسب حاضر في نفس اليوم.</p>' +
'<p>يعني خدمة واحدة كفاية، ومش محتاج تسجّل الحضور مرتين.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٥ · الافتقاد</h2>' +
'<p>صفحة الافتقاد شبكة شهرية: من فوق اختار الشهر والسنة، وهتلاقي جمعات الشهر كلها أعمدة، وأسماء المخدومين صفوف.</p>' +
'<p>دوس على خانة المخدوم في الجمعة اللي عايزها. أول حاجة تختار نوع الافتقاد: «تليفوني» أو «منزلي» — زرارين كبار جنب بعض.</p>' +
'<p>بعد كده تختار النتيجة: «غير متاح» أو «مبيردش» أو «تم الافتقاد». لازم تختار النوع الأول عشان النتيجة تفتح.</p>' +
'<p>وتحت النتيجة بتلاقي تنبيهات الأسبوع اللي أمين الخدمة ضافها، كل واحدة مربع — علّم على اللي نبّه عليه بس. لو مفيش تنبيهات، الجزء ده مش بيظهر.</p>' +
'<p>الخانة بعد الحفظ بتتحول خضرا ومكتوب فيها نوع الافتقاد، ونقطة صغيرة على طرفها بلون النتيجة (أخضر: تم الافتقاد، برتقالي: مبيردش، أحمر: غير متاح).</p>' +
'<p>لو عايز تشيل افتقاد اتسجل بالغلط: افتح الخانة تاني، ودوس على النوع المختار عشان يتشال، وشيل علامة التنبيهات، واحفظ.</p>' +
'<p>تحت الشبكة تقرير افتقاد الشهر: عدد الافتقادات التليفونية والمنزلية لكل مخدوم، وفي الآخر إجمالي الفصل.</p>' +
'<p><b>البحث والوصول السريع:</b> فوق الشبكة خانة بحث بتدوّر بالاسم أو الموبايل، وجنبها زرار «كمّل من هنا» بينطّك على أول مخدوم لسه من غير افتقاد في الجمعة المفتوحة. والعدّاد جنبهم بيقولك «معروض <bdi dir="ltr">X</bdi> من <bdi dir="ltr">N</bdi>» و«فاضل <bdi dir="ltr">Y</bdi> على الجمعة».</p>' +
'<p><b>لوحة الافتقاد:</b> فوق الشبكة لوحة بتجمّع اللي محتاج متابعة: «غايب جمعتين ورا بعض»، «من غير موبايل»، «من غير تاريخ ميلاد». ومنها زرار «اطبع ورقة الافتقاد» — ورقة فيها الغايبين على آخر جمعة مسجّلة، وموبايل كل واحد، وعمود «غايب جمعتين»، وعمود ملاحظات فاضي.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٦ · المتابعة الأسبوعية</h2>' +
'<p>من فوق اختار الشهر والسنة. الشبكة بتعرض جمعات الشهر أعمدة، وتحت كل جمعة 3 دواير لكل مخدوم: قداس، تونية / إيشارب، وخدمة.</p>' +
'<p>دوس على الدايرة عشان تعلّمها؛ الدايرة بتتحول خضرا وعليها علامة صليب سودا. تدوس عليها تاني عشان تشيل العلامة.</p>' +
'<p>تحت الشبكة تقرير الشهر: عدد كل نوع لكل مخدوم ونسبته، وسطر «إجمالي الفصل». مفيش زرار حساب، النسب بتتحدث لوحدها من اللي علّمته.</p>' +
'<p>فوق الشبكة خانة بحث بالاسم أو الموبايل، وزرار «كمّل من هنا» بينطّك على أول مخدوم لسه معلّمش عليه في الجمعة المفتوحة، والعدّاد بيقولك معروض كام من كام وفاضل كام على الجمعة.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٧ · لوحة الشرف</h2>' +
'<p>الترتيب بالنقاط، وبعده نسبة القداس والتونية / الإيشارب والخدمة لكل مخدوم في الشهر اللي مختاره في «المتابعة الأسبوعية». مفيش زرار حساب: النسب بتتحسب لوحدها من علامات المتابعة الأسبوعية.</p>' +
'<p>اللي بتعدله بنفسك هو النقاط، من «تعديل النقاط»، والزرار ده محتاج باسورد التعديل.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٨ · الاستيراد والتصدير</h2>' +
'<p>الاستيراد بياخد ملف إكسل (<bdi dir="ltr">xlsx</bdi>) أو <bdi dir="ltr">CSV</bdi> فيه شيت بأسماء المخدومين، وأعمدة زي تاريخ الميلاد والموبايلات والنقاط (لو موجودة في نفس الشيت).</p>' +
'<p><b>مهم:</b> أول خطوة في تاب «استيراد وتصدير» تختار القسم من خانة «القسم». الصفوف اللي في الملف وعمود «القسم» بتاعها فيه أولاد أو بنات بتروح قسمها زي ما هو مكتوب، والصفوف اللي من غير قسم بتروح القسم اللي اخترته. مفيش قسم افتراضي: لو مختارتش قسم، الموقع مش هيقبل ترفع الملف.</p>' +
'<p>الموقع بيعرض اللي اتقرا من الملف قبل الحفظ، وبيحذّرك من التواريخ الغلط، ومش بيحفظ حاجة غير لما توافق.</p>' +
'<p>في تاب «استيراد وتصدير»: «تصدير إكسل (<bdi dir="ltr">xlsx</bdi>)»، و«نزّل قالب استيراد» — ملف جاهز بأسماء الأعمدة الصح تملّاه وترفعه.</p>' +
'<p>ملف التصدير بياخد النسب من شهر «المتابعة الأسبوعية» اللي انت مختاره، والشهر مكتوب في اسم الملف.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>٩ · صفحة الأدمن</h2>' +
'<p>صفحة الأدمن خاصة بأمين الخدمة، وبتتفتح بكلمة سر معاه. لو محتاج حاجة منها كلّم أمين الخدمة.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١٠ · صفحتي</h2>' +
'<p>من «صفحتي» فوق في شريط التنقل (بيبان لما تكون داخل بحسابك) تشوف بياناتك: اسمك، صورتك، الإيميل، رقم موبايلك، كودك، والفصل اللي بتخدم فيه.</p>' +
'<p>تقدر تغير صورتك (أو تشيلها)، وتعدّل اسمك والإيميل وتدوس «حفظ البيانات».</p>' +
'<p class="muted">رقم الموبايل والكود للعرض بس. الكود هو اللي بتدخل بيه وهو ثابت — لو ضاع، كلّم الأدمن وهو يبعتهولك من صفحة الخدام. ولو محتاج تغيّر رقمك، الأدمن بيغيّره.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١١ · أمناء الخدمة</h2>' +
'<p>«أمناء الخدمة» شبكة شهرية للخدام: لكل جمعة في الشهر ثلاث خانات — قداس، خدمة، تحضير. بتعلّم الخانة وبتتحفظ على طول، والصفحة نفسها بتقول لك محفوظة على السيرفر (وتظهر من أي جهاز) ولا على الجهاز ده بس.</p>' +
'<p>الصفحة بتتفتح بكلمة سر أمناء الخدمة (وهي مع أمين الخدمة)، وفيها زرار «ضيف خادم» وتصدير الشهر (<bdi dir="ltr">CSV</bdi>) واستيراد خدام من إكسل.</p>' +
'<p>تحت الشبكة تقرير الشهر: كل خادم وعدد القداس والخدمة والتحضير، ونسبتهم من عدد جمعات الشهر (مكتوب «<bdi dir="ltr">X</bdi> من <bdi dir="ltr">N</bdi>» جنب كل رقم).</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١٢ · لو النت قطع أو حصل خطأ</h2>' +
'<p>الحفظ شغال من غير نت: اللي بتعدّله بيتسجّل على جهازك، وبيتحاول يروح للسيرفر أول ما النت يرجع، وعدّاد صغير بيقولك فيه كام حاجة لسه مستنية.</p>' +
'<p>لو حد تاني عدّل نفس الخانة قبلك، بيظهرلك شريط مستمر (مش رسالة بتختفي) بيقولك إن فيه تعديل أحدث — عشان ترجع تراجع وتكتبه تاني.</p>' +
'<p>ولو حصل خطأ غير متوقع في الصفحة، بيطلع شريط أحمر «حصل خطأ غير متوقع — بياناتك محفوظة» فيه زرار تحديث.</p></div>' +
'<div class="card" style="margin-bottom:14px"><h2>١٣ · قراءات الجمعة</h2><ol>' +
'<li>من الرئيسية: كارت <b>قراءات الجمعة</b> اللي تحت. الصفحة بتفتح على الجمعة الجاية تلقائيًا.</li>' +
'<li>القراءات بتتاح من <b>السبت اللي قبل الجمعة</b> لحد آخر يوم الجمعة نفسه.</li>' +
'<li>جوه الصفحة: البولس، الكاثوليكون، الإبركسيس، المزمور، الإنجيل، والسنكسار — كل واحد بنصه وشرحه.</li>' +
'<li>أزرار <b>الجمعة اللي فاتت</b> و<b>الجمعة اللي جاية</b> بتنقلك أسبوع ورا أو قدام.</li>' +
'<li>لو فتحت جمع قديمة، الصفحة بتقول <b>أرشيف</b>؛ ولو جمع لسه ميعادها مجاش، بتقول <b>معاينة مبكرة</b>.</li>' +
'</ol></div>' +
'<div class="card"><h2>١٤ · محتاج مساعدة؟</h2>' +
'<p>لو نسيت الكود أو باسورد الفصل، أو حصلت مشكلة، دوس زرار «مساعدة» اللي فوق في شريط التنقل، واسأله، ولو مش عارف الجواب بيديك زرار تكلّم بيه كيرلس على واتساب. ولو حبيت تكلم كيرلس على واتساب على طول، من جوه المساعد فيه زرار «كلّم كيرلس عاطف».</p></div>';
}
/* ================= بداية ================= */
if(location.pathname.indexOf('demo') < 0){
try{ var _sv = servant(); if(_sv && _sv.class_code === 'demo'){ setServant(null); setAuthTok(null); } }catch(e){}
}
if('serviceWorker' in navigator && location.protocol === 'https:'){ try{ navigator.serviceWorker.register('sw.js?v=2026-12-23-cardoff').catch(function(){}); }catch(e){} }
var OAUTH = grabOAuth();
/* رجوع من جوجل لصفحة «الإدارة»: لو الدخول بدأ من هناك، نرجّعه لنفس الصفحة */
try{ if(OAUTH && OAUTH.ok && localStorage.getItem('ss.sa.back.v1')){ localStorage.removeItem('ss.sa.back.v1'); if((location.hash||'').indexOf('/sa') < 0) location.hash = '#/sa'; } }catch(e){}
render();
/* طابور الحفظ: يظهر العدد اللي لسه مش مرفوع، ويتحاول يرفعه أول ما الصفحة تفتح */
try{ qBadge(); if(qRead().length && navigator.onLine !== false){ qFlush().then(function(n){ qRefreshAfterFlush(n); if(n > 0) toast('اترفع ' + ar(n) + ' حفظ كان مستني النت'); }); } }catch(e){}
if(OAUTH && OAUTH.ok){ setTimeout(googleResolve, 400); }
else if(OAUTH && OAUTH.error){ setTimeout(function(){ modal('<h2>جوجل مارضيش يدخّلك</h2><p class="lead">حصلت مشكلة وقت الدخول بجوجل. جرّب تاني، ولو فضلت جرّب تدخل بكودك.</p><button class="btn primary" onclick="closeModal()">تمام</button>'); }, 60); }
else if(authTok()){ googleResolve(); }
