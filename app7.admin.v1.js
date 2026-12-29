/* كود الأدمن والتقارير — بيتحمّل عند فتح #/admin بس، عشان أول تحميل الموقع يبقى أخف.
   لو الملف ده ماجاش أو حصل فيه خطأ، الموقع بيرجع لنسخة app5 الكاملة (fallback في index.html). */
(function(A){
if(!A){ return; }
var $ = A.$, $$ = A.$$,
    ADM_DEL_TOKEN_FIELD = A.ADM_DEL_TOKEN_FIELD,
    ADM_STAGE = A.ADM_STAGE,
    CFG = A.CFG,
    LAUNCH_DATE = A.LAUNCH_DATE,
    MEM = A.MEM,
    PH_STORE = A.PH_STORE,
    SECTIONS = A.SECTIONS,
    SKIP_DAYS = A.SKIP_DAYS,
    admCacheClear = A.admCacheClear,
    admInStage = A.admInStage,
    admSave = A.admSave,
    admSeg = A.admSeg,
    admStageClasses = A.admStageClasses,
    admStageName = A.admStageName,
    adminLockNow = A.adminLockNow,
    adminPass = A.adminPass,
    adminReadyRpc = A.adminReadyRpc,
    adminSetPassCall = A.adminSetPassCall,
    adminTokStart = A.adminTokStart,
    adminTokStop = A.adminTokStop,
    adminUnlockCall = A.adminUnlockCall,
    ar = A.ar,
    arDate = A.arDate,
    askConfirm = A.askConfirm,
    avaHTML = A.avaHTML,
    classInfo = A.classInfo,
    classPayloadOk = A.classPayloadOk,
    classStart = A.classStart,
    clearSharePasses = A.clearSharePasses,
    closeModal = A.closeModal,
    curYM = A.curYM,
    devId = A.devId,
    download = A.download,
    errMsg = A.errMsg,
    esc = A.esc,
    excReason = A.excReason,
    excSet = A.excSet,
    floorDate = A.floorDate,
    fmtDT = A.fmtDT,
    folOutLabel = A.folOutLabel,
    fontFaceCss = A.fontFaceCss,
    friCountTxt = A.friCountTxt,
    friWord = A.friWord,
    isExceptional = A.isExceptional,
    isFolSkippedDay = A.isFolSkippedDay,
    isSkippedDay = A.isSkippedDay,
    kidN = A.kidN,
    kidWord = A.kidWord,
    modal = A.modal,
    monthFridays = A.monthFridays,
    normPhone = A.normPhone,
    notePass = A.notePass,
    nrm = A.nrm,
    phoneOk = A.phoneOk,
    pwFail = A.pwFail,
    pwFailClear = A.pwFailClear,
    render = A.render,
    renderClassSub = A.renderClassSub,
    rpc = A.rpc,
    secArg = A.secArg,
    servant = A.servant,
    setNotePass = A.setNotePass,
    skippedInMonth = A.skippedInMonth,
    srvErr = A.srvErr,
    stageAdmLabel = A.stageAdmLabel,
    stageName = A.stageName,
    toast = A.toast,
    todayISO = A.todayISO,
    waCell = A.waCell,
    ymPage = A.ymPage,
    ymPick = A.ymPick;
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
'<div class="banner wine"><span></span><div><b>البوابة مقفولة مؤقتًا.</b> دخلت باسورد غلط ' + ar(ADM_LOCK_N) + ' مرات من الجهاز ده، فقفلنا المحاولة ' + ar(ADM_LOCK_MIN) + ' دقيقة.' +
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
/* fx194: الشهور كلها متاحة — الكارت بيعرض جمعات الشهر اللي تختاره (يناير…ديسمبر). */
var EXC_YM = '';
function excYmNow(){ var n = new Date(); return n.getFullYear() + '-' + p2(n.getMonth() + 1); }
function excFridaysOf(ym){
  var y = +String(ym).slice(0, 4), m = +String(ym).slice(5, 7), out = [];
  if(!(y > 2000) || !(m >= 1 && m <= 12)) return out;
  var last = new Date(y, m, 0).getDate();
  for(var i = 1; i <= last; i++){
    var dd = new Date(y, m - 1, i);
    if(dd.getDay() === 5) out.push(y + '-' + p2(m) + '-' + p2(i));
  }
  return out;
}
function excFridays(){ return excFridaysOf(EXC_YM || excYmNow()); }
function excYmOpts(){
  var cur = EXC_YM || excYmNow(), y0 = +excYmNow().slice(0, 4), out = [];
  var names = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  /* السنة الحالية والسنة الجاية كلها — عشان يقدر يعلّم جمعات يناير اللي جاية وهو لسه في ديسمبر */
  for(var yy = y0; yy <= y0 + 1; yy++){
    for(var m = 1; m <= 12; m++){
      var v = yy + '-' + p2(m);
      out.push('<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + names[m - 1] + ' ' + ar(yy) + '</option>');
    }
  }
  return out.join('');
}
function excPick(v){ EXC_YM = String(v || ''); try{ excRepaint(); }catch(e){} }
try{ window.__excPick = excPick; }catch(e){}
/* ---------- مفتاح قفل/صيانة الموقع: تحكم من الأدمن بدل تاريخ محفور في الكود ---------- */
var LOCK_KEY = 'maintenance';
var LOCK_DEF_UNTIL = '2027-01-09T00:00:00+02:00';
function lockCfgParse(v){
  var o = null;
  try{ o = (typeof v === 'string') ? JSON.parse(v) : v; }catch(e){ o = null; }
  if(!o || typeof o !== 'object') return null;
  var u = Date.parse(o.until || '');
  return { on: (o.on === false) ? false : true, until: isNaN(u) ? Date.parse(LOCK_DEF_UNTIL) : u, msg: (typeof o.msg === 'string' ? o.msg : '') };
}
/* ---------- توقيت القاهرة: القيمة تتفسر دايمًا كتوقيت مصر مهما كان جهاز الأدمن ---------- */
var CAIRO_TZ = 'Africa/Cairo';
function cairoOffsetMs(utcMs){
  try{
    var dtf = new Intl.DateTimeFormat('en-US', { timeZone: CAIRO_TZ, hour12: false, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit' });
    var o = {}; dtf.formatToParts(new Date(utcMs)).forEach(function(p){ o[p.type] = p.value; });
    var asUtc = Date.UTC(+o.year, +o.month - 1, +o.day, (+o.hour) % 24, +o.minute, +o.second);
    return asUtc - utcMs;
  }catch(e){ return 2 * 3600000; }
}
function cairoParseLocal(str){
  var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(str || ''));
  if(!m) return NaN;
  var base = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], 0);
  var guess = base - cairoOffsetMs(base);
  guess = base - cairoOffsetMs(guess);
  return guess;
}
function cairoParts(ms){
  try{
    var dtf = new Intl.DateTimeFormat('en-GB', { timeZone: CAIRO_TZ, hour12: false, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    var o = {}; dtf.formatToParts(new Date(ms)).forEach(function(p){ o[p.type] = p.value; });
    return { y:o.year, mo:o.month, d:o.day, h:(+o.hour)%24, mi:o.minute };
  }catch(e){ var d = new Date(ms); return { y:String(d.getFullYear()), mo:('0'+(d.getMonth()+1)).slice(-2), d:('0'+d.getDate()).slice(-2), h:d.getHours(), mi:('0'+d.getMinutes()).slice(-2) }; }
}
function cairoLocalInput(ms){ var p = cairoParts(ms); return p.y + '-' + p.mo + '-' + p.d + 'T' + ('0'+p.h).slice(-2) + ':' + p.mi; }
function cairoHuman(ms){
  var p = cairoParts(ms);
  var h12 = p.h % 12; if(h12 === 0) h12 = 12;
  return (+p.d) + ' ' + (MB_MONTHS[(+p.mo) - 1] || '') + ' ' + p.y + ' — ' + h12 + ':' + p.mi + ' ' + (p.h < 12 ? 'ص' : 'م');
}
function lockCfgLocalInput(ms){ return cairoLocalInput(ms); }
function lockCardHTML(cfg, loading){
  cfg = cfg || { on: true, until: Date.parse(LOCK_DEF_UNTIL), msg: '' };
  var when = '';
  try{ when = cairoHuman(cfg.until); }catch(e){ when = '—'; }
  return '<div class="card" style="padding:14px 16px;border:1px solid ' + (cfg.on ? '#e9c86a' : 'var(--line)') + '">' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span aria-hidden="true">' + (cfg.on ? '' : '') + '</span>' +
    '<b style="font-size:14px">حالة الموقع</b>' +
    '<span class="chip ' + (cfg.on ? 'gold' : '') + '">' + (cfg.on ? ('مقفول لحد ' + esc(when)) : 'مفتوح للكل') + '</span></div>' +
    '<div class="muted" style="font-size:11.5px;margin:6px 0 10px">القفل بيظهر لأي زائر في كل صفحات الموقع، وحسابك إنت بس بيدخل. التغيير هنا بيسري على كل الأجهزة فورًا.</div>' +
    (loading ? '<div class="muted">بيحمّل…</div>' :
    '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">' +
      '<label style="display:flex;gap:8px;align-items:center;font-size:13px;font-weight:700;min-height:44px"><input type="checkbox" id="lock-on"' + (cfg.on ? ' checked' : '') + ' style="width:20px;height:20px"> الموقع مقفول</label>' +
      '<div class="field" style="margin:0;min-width:210px"><label for="lock-until">يفتح تاني في (بتوقيت مصر)</label><input type="datetime-local" id="lock-until" value="' + lockCfgLocalInput(cfg.until) + '" style="min-height:44px">' +
      '<div class="muted" id="lock-preview" style="font-size:11.5px;margin-top:4px">هيتحفظ: ' + esc(cairoHuman(cfg.until)) + ' بتوقيت القاهرة</div></div>' +
    '</div>' +
    '<div class="field" style="margin-top:10px"><label for="lock-msg">نص الشاشة (سيبها فاضية للنص الافتراضي)</label><textarea id="lock-msg" rows="3" style="width:100%;font-family:inherit;font-size:13.5px;line-height:1.9;padding:10px;border:1px solid var(--line);border-radius:10px">' + esc(cfg.msg || '') + '</textarea></div>' +
    '<div class="row" style="margin-top:10px;gap:8px"><button class="btn primary" type="button" id="lock-save">حفظ إعدادات القفل</button>' +
    '<span class="muted" id="lock-note" style="font-size:11.5px"></span></div>') +
    '</div>';
}
function lockCardLoad(){
  var box = document.getElementById('adm-lock');
  if(!box) return;
  box.innerHTML = lockCardHTML(null, true);
  rpc('ss_setting', { p_key: LOCK_KEY }).then(function(v){
    var box2 = document.getElementById('adm-lock');
    if(!box2) return;
    box2.innerHTML = lockCardHTML(lockCfgParse(v), false);
    lockCardWire();
  }).catch(function(){
    var box2 = document.getElementById('adm-lock');
    if(!box2) return;
    box2.innerHTML = lockCardHTML(null, false) + '<div class="muted" style="font-size:11.5px;margin-top:6px">مش قادر أقرا الإعداد الحالي — الحفظ هيكتب القيم اللي فوق.</div>';
    lockCardWire();
  });
}
function lockCardWire(){
  var b = document.getElementById('lock-save');
  if(!b) return;
  var uf = document.getElementById('lock-until');
  if(uf) uf.oninput = function(){
    var pv = document.getElementById('lock-preview');
    var ms = cairoParseLocal(uf.value);
    if(pv) pv.textContent = isNaN(ms) ? 'التاريخ مش مفهوم' : ('هيتحفظ: ' + cairoHuman(ms) + ' بتوقيت القاهرة');
  };
  b.onclick = function(){
    var on = !!document.getElementById('lock-on').checked;
    var untilStr = (document.getElementById('lock-until').value || '').trim();
    var msg = (document.getElementById('lock-msg').value || '').trim();
    var note = document.getElementById('lock-note');
    var untilMs = untilStr ? cairoParseLocal(untilStr) : cairoParseLocal('2027-01-09T00:00');
    if(isNaN(untilMs)){ if(note) note.textContent = 'التاريخ مش مفهوم — اختار تاريخ ووقت.'; return; }
    if(on && untilMs <= Date.now()){ if(note) note.textContent = 'التاريخ اللي اختارته عدّى — القفل مش هيتفعّل. اختار وقت جاي.'; return; }
    b.disabled = true; b.textContent = 'بيحفظ…';
    var payload = JSON.stringify({ on: on, until: new Date(untilMs).toISOString(), msg: msg });
    rpc('ss_setting', { p_key: LOCK_KEY, p_val: payload, p_admin: adminPass() }).then(function(res){
      b.disabled = false; b.textContent = 'حفظ إعدادات القفل';
      if(res === 'ok'){
        toast('اتحفظ  — القفل بقى زي ما اخترت على كل الأجهزة');
        lockCardLoad();
      } else if(res === 'denied'){
        if(note) note.textContent = 'مرفوض — لازم باسورد الأدمن.';
      } else {
        if(note) note.textContent = 'القيمة مرفوضة من الموقع — جرّب تاني.';
      }
    }).catch(function(err){
      b.disabled = false; b.textContent = 'حفظ إعدادات القفل';
      if(note) note.textContent = 'ماحصلش — ' + errMsg(err);
    });
  };
}
/* ---------- جدول «إجمالي الأعداد» ----------
   الأرقام بتتحسب من نفس بيانات الفصول اللي الموقع بيستخدمها في باقي الصفحات
   (allClassData + section كل مخدوم) — مفيش عدّاد تاني. */
var ADM_TOTALS = null;
/* fx200: نوع المخدوم لحضانة (وممكن لأي حد من غير قسم) في إعداد على السيرفر —
   مفتاح student_gender_v1 وقيمته { "<student id>": "boy" | "girl" }.
   مفيش أي لمس لحقل section ولا لسجل المخدوم: ده إعداد، والجدول ده بس هو اللي بيقراه. */
/* fx201 (قرار كيرلس ٢٩/١٢): خريطة النوع متحقونة في الكود — مفيش أي كتابة على السيرفر
   ولا على سجلات المخدومين. مفتاحها id المخدوم، وقيمتها boy/girl. اللي مش موجود = «غير محدد». */
var STUDENT_GENDER = {"1dd47dee-4fb4-4a85-abb1-b1fe914d0cd2":"boy","2e88cd0b-3577-4f92-a671-6011d6339809":"boy","f26e0ba9-c325-4283-b885-1850ca5b2a60":"boy","12447cbb-48de-49db-ab34-53ca9c57ed46":"girl","9138a589-6094-4ae6-9c94-fc3ae7383b99":"girl","9c321919-c08b-4857-b199-678c8ea4637a":"girl","86861824-92b3-431d-9657-dc8deca7a6af":"girl","aeb700e7-bc99-4545-a3f0-6d3c83af4a08":"boy","cf66bc46-a3c1-4582-aef5-85270329ff2f":"boy","ff874075-e3c3-47f4-a7f1-f55767790356":"boy","13572f7f-9a4f-4664-8caf-4fbc19c605b1":"boy","3c21eb0b-308b-42d4-8344-74c996eda1b2":"boy","de67f301-cb28-4549-921c-2e07276ba2ab":"boy","10da1de7-9f33-4943-bb73-7e9a021b5761":"girl","bdb224ed-29ff-4795-a2fd-b908c98f11a6":"girl","b30a3873-20b5-4009-bdd7-fb6eb7adc33e":"boy","24705a97-372d-4d71-9be7-fc165852a274":"girl","d1f41c96-28df-4a76-93c3-2fcc2be647bc":"boy","a6c844b5-5018-460e-93f3-8f53e042bce2":"girl","f5166893-c738-4de4-8c88-c0854d926b4a":"girl","9aacb3ec-f676-497a-8b6a-33422edf12bd":"boy","8f8d137d-5558-4225-b604-4e7437a747cb":"boy","b2a23217-9cae-48ef-a30b-6336a755aee8":"boy","f56cba65-357f-4ee3-91af-cd58b526d45f":"girl","e9957fed-4796-4a2e-82e2-6a4635db75ed":"boy","9ae3b223-407f-424e-b1eb-1ec8a56eed43":"girl","202a2b98-7c43-4f02-920f-d451b2774a33":"girl","b84c99c1-8ee8-41a8-99c0-65a7da71a071":"girl","1069fdc8-9104-4ce6-8a72-ea8be41c01ea":"girl","63a2d19d-db13-4651-a868-86089f972d6f":"girl","0c3767ea-7aed-431f-934e-d82ac07857d0":"boy","d0862fc0-b6c6-4f53-a23c-574108009937":"boy","41288212-7dc3-4ff1-87cd-173c5b2212ea":"girl","1de08642-473a-4f70-b4ec-bc4d8ad1ef82":"boy","652662c3-a5f5-4158-a504-d14405704694":"boy","56f8e839-4678-4bc5-b2ed-935ef0e76855":"boy","6c21ef38-6383-4f7e-8e0a-f837fbe6510f":"boy","e1341ff1-ad12-4d73-ae47-6b6102ab42bb":"girl","a4fd39d7-c7b1-4d2a-a1f3-605343f436d4":"boy","b492e61d-a76b-4d53-adef-7da900fa44b6":"boy","f249f235-35ce-46b6-a893-d7955ee8cab5":"boy","b9baaabf-0daa-46bd-94fd-1dac7595103b":"girl","2fde11f8-7e3c-4d60-b29e-09bec2401f94":"boy","a8a4ff2f-ae3a-4e3a-8a7c-452e058d7afc":"boy","5362b382-9290-4218-890d-53c7104e9f9a":"boy","ba7910a3-38e2-4b56-adb7-aa71660369ef":"boy","5ac9a206-128d-4efe-8210-093e6dbf58e0":"girl","9c45a0fc-4534-420e-b191-0e67f4d77504":"girl","64b57780-a9b2-432f-94e5-e87dc59c47a5":"boy","3a23949b-0979-4e85-84ba-aa2dfc94cab6":"boy","a7d10e92-9fea-4250-9120-127a4e98fe34":"boy","ee6104a9-dcd7-4fdb-b142-04b7b9a86f26":"girl","23e1bc90-a591-44b5-aaf7-379a639a57e5":"boy","49b33310-f551-484f-9f20-651ef20be22d":"boy","8ca8adcd-7854-4151-83e3-6b1530bd5c46":"boy","472eb0b7-94ca-47ee-92eb-b82f0cb4a8e0":"girl","ac0ff726-123e-47a1-bd9e-1991ab66084a":"girl","dd1e43d2-2a0f-4e36-8a64-559eeeab6acb":"girl","af518bb4-2d16-4686-96eb-c5a42bb86eab":"boy","817895ee-4ae4-47c5-bed7-ca3fe354f2d8":"boy","46c0329c-2773-4a57-9661-9bb7532bb9ab":"boy","f731f067-6cfe-42ec-a513-6a1df326b76a":"girl","03f8f43b-51e2-4e72-b979-979b6c2eac18":"girl","153b20c4-28b4-4a2a-88cc-45408c7f4f50":"girl","66fe5f9e-80c3-4738-ab9e-56536f0b9509":"girl","dab4feef-b310-4e5b-bf76-f3428d8bc3a0":"girl","663d5731-133d-4c3b-a266-241684c3e9e6":"girl","6b61ed1e-599d-4cb8-82d1-19d278305719":"girl","ccb23109-7017-4f2e-a36c-5d15c5dfaa16":"girl","bdd036d8-916a-4964-9891-65fee410b3d8":"girl","5da5c712-13af-40b3-880e-2a94b64b5b4d":"boy","eca830c0-0fae-4e1c-a9d7-80552ec84967":"boy","42c15fed-c146-4aaf-b157-8aa6ecd04d9f":"boy","5bdbd8d1-5cb3-4237-bfdb-759f3cf41f2d":"girl","34ec217f-bc8e-44a5-932e-ba0347239394":"girl","37ad4bcf-4c1e-4435-b99e-b47590d5428a":"boy","6962bf75-91c9-4d49-90b8-c55e6c101b78":"girl","c1df0a0d-add4-42a2-90d7-40c4fd5b19a5":"girl","320b34ef-f5d8-43d4-a2be-48bd39a22ed0":"girl","96aebc3a-4181-42fa-843e-4f0f15189db4":"boy","4e01b82f-df9f-4782-a928-e371c71966fa":"boy","ec3e61c3-5d33-4c0e-ab8b-c4dca831a6be":"boy","a50a92f6-7047-4c1d-8b70-ceae95530925":"boy","3c483a81-4f1b-4273-a88e-a30db0b23783":"boy","59bbdb57-1846-40fd-8fc9-0dde46ecc9d1":"girl","3d7d035e-480f-4d82-9cdc-c646288a6211":"girl","55dea0e2-ef7e-4c52-a84f-eb5bc22371f4":"boy","fec4b975-3f4f-4b0c-940f-3e3a2921dd91":"boy","23a23859-15f2-4ea4-a835-35269909d1e4":"girl","8523f1e5-29e4-466e-b2d5-9ac500b98ec5":"girl","cc496e02-e4cf-4d38-a51c-0abbbee5c848":"girl","b13be01e-2e8e-46eb-a709-74b248c05bf5":"boy","5b1d535d-cb79-468a-b8bb-091ac494767c":"boy"};
var GENDER_KEY = 'student_gender_v1';
var GENDER_MAP = STUDENT_GENDER;
function genderMapLoad(cb){
  if(STUDENT_GENDER){ cb(STUDENT_GENDER); return; }
  if(GENDER_MAP){ cb(GENDER_MAP); return; }
  var done = false;
  function fin(v){ if(done) return; done = true; GENDER_MAP = (v && typeof v === 'object') ? v : {}; cb(GENDER_MAP); }
  try{
    rpc('ss_setting', { p_key: GENDER_KEY }).then(function(v){
      var o = v;
      try{ if(typeof o === 'string') o = JSON.parse(o); }catch(e){ o = null; }
      fin(o);
    }).catch(function(){ fin(null); });
  }catch(e){ fin(null); }
  setTimeout(function(){ if(!done){ done = true; GENDER_MAP = GENDER_MAP || {}; cb(GENDER_MAP); } }, 6000);
}
function admGroupOf(r, st, gmap){
  if(st && (st.section === 'boys' || st.section === 'girls')) return st.section;
  if(r && (r.sec === 'boys' || r.sec === 'girls')) return r.sec;
  if(st && gmap && st.id){
    var g = gmap[st.id] || gmap[String(st.id)];
    if(g === 'boy' || g === 'boys') return 'boys';
    if(g === 'girl' || g === 'girls') return 'girls';
  }
  return 'unk';
}
function admCountsByClass(rows, gmap){
  var out = {};
  (rows || []).forEach(function(r){
    if(!r || !r.data) return;
    var c = out[r.cls] = out[r.cls] || { all:0, boys:0, girls:0, unk:0 };
    (r.data.students || []).forEach(function(st){
      c.all++;
      var g = admGroupOf(r, st, gmap);
      if(g === 'boys') c.boys++; else if(g === 'girls') c.girls++; else c.unk++;
    });
  });
  return out;
}
function admTotalsTable(stage, cnt, note){
  var cls = CFG.classes.filter(function(c){ return (c.stage || 'primary') === stage; });
  var rows = '', tBoys = 0, tGirls = 0, tAll = 0, kgAll = 0, kgBoys = 0, kgGirls = 0, kgName = '', kgN = 0;
  cls.forEach(function(c){
    var x = cnt[c.code] || { all:0, boys:0, girls:0, unk:0 };
    if(c.split){
      rows += '<tr><td>' + esc(c.name) + '</td><td>أولاد</td><td>' + ar(x.boys) + '</td></tr>';
      rows += '<tr><td></td><td>بنات</td><td>' + ar(x.girls) + '</td></tr>';
      rows += '<tr class="rsub"><td></td><td><b>الإجمالي</b></td><td><b>' + ar(x.all) + '</b></td></tr>';
      /* إجمالي المرحلة = مجموع الفصول المقسمة بس (أولاد + بنات) — الحضانة برّه الحساب ده */
      tBoys += x.boys; tGirls += x.girls; tAll += x.all;
    } else {
      /* fx200: الحضانة بتتقسم أولاد/بنات من خريطة النوع (إعداد student_gender_v1).
         لو لسه مفيش أي نوع متسجل للفصل ده، سطر واحد بالإجمالي زي fx199 — عشان الجدول
         مايعرضش ٠/٠ قبل ما البيانات تتملى. «غير محدد» بيظهر بس لو فيه طفل بلا نوع. */
      var hasG = (x.boys + x.girls) > 0;
      if(hasG){
        rows += '<tr><td>' + esc(c.name) + '</td><td>أولاد</td><td>' + ar(x.boys) + '</td></tr>';
        rows += '<tr><td></td><td>بنات</td><td>' + ar(x.girls) + '</td></tr>';
        rows += '<tr class="rsub"><td></td><td><b>الإجمالي</b></td><td><b>' + ar(x.all) + '</b></td></tr>';
        if(x.unk > 0) rows += '<tr><td></td><td class="muted">غير محدد</td><td class="muted">' + ar(x.unk) + '</td></tr>';
        kgBoys += x.boys; kgGirls += x.girls;
      } else {
        rows += '<tr><td>' + esc(c.name) + '</td><td class="muted">—</td><td>' + ar(x.all) + '</td></tr>';
      }
      kgAll += x.all;
      if(!kgN){ kgName = c.name; kgN++; }
    }
  });
  if(!rows) rows = '<tr><td colspan="3" class="muted">مفيش فصول مسجّلة للمرحلة دي</td></tr>';
  var lines = '';
  if(kgN){
    lines += '<div class="tot-line"><span>إجمالي عدد ' + esc(kgName) + '</span><b>' + ar(kgAll) + '</b></div>';
    lines += '<div class="tot-line"><span>إجمالي عدد أولاد ' + stageName(stage) + '</span><b>' + ar(tBoys) + '</b></div>';
    lines += '<div class="tot-line"><span>إجمالي عدد بنات ' + stageName(stage) + '</span><b>' + ar(tGirls) + '</b></div>';
    lines += '<div class="tot-line"><span>إجمالي عدد ' + stageName(stage) + '</span><b>' + ar(tAll) + '</b></div>';
    lines += '<div class="tot-line big"><span>إجمالي عدد ' + esc(kgName) + ' و' + stageName(stage) + '</span><b>' + ar(kgAll + tAll) + '</b></div>';
  } else {
    lines += '<div class="tot-line"><span>إجمالي عدد أولاد ' + stageName(stage) + '</span><b>' + ar(tBoys) + '</b></div>';
    lines += '<div class="tot-line"><span>إجمالي عدد بنات ' + stageName(stage) + '</span><b>' + ar(tGirls) + '</b></div>';
    lines += '<div class="tot-line big"><span>إجمالي عدد ' + stageName(stage) + '</span><b>' + ar(tAll) + '</b></div>';
  }
  return '<div class="card" style="margin-top:12px;padding:14px 16px">' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:14px">إجمالي الأعداد</b>' +
    '<span class="chip">' + esc(stageName(stage)) + (kgN ? ' ' + ar(tAll) + ' · ' + esc(kgName) + ' ' + ar(kgAll) : ' ' + ar(tAll)) + '</span>' +
    (note ? '<span class="chip gold">' + esc(note) + '</span>' : '') + '</div>' +
    '<div class="muted" style="font-size:11.5px;margin:6px 0 10px">عدد المخدومين في كل فصل وقسم — من نفس بيانات الفصول، مش حساب تاني.</div>' +
    '<div style="overflow-x:auto"><table class="t tot-tbl"><thead><tr><th>المرحلة</th><th>القسم</th><th>العدد</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    lines + '</div>';
}
try{ window.__admTotals = { table: admTotalsTable, counts: admCountsByClass, gender: function(){ return STUDENT_GENDER; } }; }catch(e){}
/* fx205: لو كل الفصول رجعت مرفوضة يبقى تصريح الأدمن مش صالح — بنطلب الباسورد في نفس المكان
   ونكمّل لوحدنا بعد ما يدخل، بدل رسالة مضلّلة تقول «فصول ما رجعش». */
function admAllRejected(rows){
  var n = 0, rej = 0;
  (rows || []).forEach(function(r){
    if(!r || isDemoClass(r.cls)) return;
    n++;
    if(!r.data && r.why === 'reject') rej++;
  });
  return n > 0 && rej === n;
}
function admAuthHost(anchorId){
  var a = document.getElementById(anchorId);
  if(!a || !a.parentNode) return null;
  var d = document.getElementById('adm-auth-box');
  if(!d){
    d = document.createElement('div');
    d.id = 'adm-auth-box';
    a.parentNode.insertBefore(d, a.nextSibling);
  }
  return d;
}
function admAskPass(host, stage, msg, onOk){
  if(!host) return;
  host.innerHTML = '<div class="card" style="padding:14px 16px;border:1px solid #e6c9c9;background:#fdf6f6">' +
    '<b style="font-size:14px">' + esc(msg) + '</b>' +
    '<div class="muted" style="font-size:12px;margin:6px 0 10px">اكتب باسورد الأدمن وهنكمّل لوحدنا — مش محتاج تعمل تحديث للصفحة.</div>' +
    '<div class="field" style="margin:0"><label for="adm-repass">باسورد الأدمن</label>' +
    '<input id="adm-repass" type="password" autocomplete="current-password" style="width:100%"></div>' +
    '<button class="btn primary" id="adm-repass-go" type="button" style="margin-top:10px;width:100%">ادخل وكمّل</button>' +
    '<div class="muted" id="adm-repass-msg" style="font-size:12px;margin-top:8px"></div></div>';
  var inp = document.getElementById('adm-repass'), go = document.getElementById('adm-repass-go'), mm = document.getElementById('adm-repass-msg');
  if(inp) try{ inp.focus(); }catch(e){}
  if(!go) return;
  go.onclick = function(){
    var v = ((inp || {}).value || '').trim();
    if(!v){ if(mm) mm.textContent = 'اكتب الباسورد'; return; }
    go.disabled = true; go.textContent = 'بيتأكد…';
    adminUnlockCall(stage, v).then(function(res){
      go.disabled = false; go.textContent = 'ادخل وكمّل';
      if(!res || !res.ok || !res.token){ if(mm) mm.textContent = 'الباسورد غلط'; return; }
      A.ADMIN_TOKS[stage] = res.token; A.ADMIN_TOK = res.token; A.ADMIN_TOK_AT = Date.now();
      try{ adminTokStart(); admSave(); }catch(e){}
      if(mm) mm.textContent = '';
      try{ host.innerHTML = ''; }catch(e){}   /* الكارت يمشي بعد ما التصريح يتجدد */
      onOk && onOk();
    }).catch(function(e){ go.disabled = false; go.textContent = 'ادخل وكمّل'; if(mm) mm.textContent = errMsg(e); });
  };
}
/* fx213: كود أمناء الخدمة (الجوكر) مختلف عن باسورد الأدمن — قسم «اجتماعات الخدام» بيتقرأ بيه.
   قبل كده لو التصريح اللي في الجلسة مش بيفتحه، النداءات كانت بترجع مرفوضة والكارت يقول «فشل في ١٢ من ١٢»
   وكيرلس مش فاهم إيه الناقص. دلوقتي بنطلبه في نفس المكان ونكمّل. */
function admAskAmeen(host, msg, onOk){
  if(!host) return;
  host.innerHTML = '<div class="card" style="padding:14px 16px;border:1px solid #e6c9c9;background:#fdf6f6">' +
    '<b style="font-size:14px">' + esc(msg || 'اجتماعات الخدام محتاجة كود أمناء الخدمة') + '</b>' +
    '<div class="muted" style="font-size:12px;margin:6px 0 10px">قسم «اجتماعات الخدام» بيتقرأ بكود أمناء الخدمة (الجوكر) — مش باسورد الأدمن. اكتبه وهنكمّل التنزيل لوحدنا.</div>' +
    '<div class="field" style="margin:0"><label for="adm-ameen">كود أمناء الخدمة</label>' +
    '<input id="adm-ameen" type="password" autocomplete="off" style="width:100%"></div>' +
    '<button class="btn primary" id="adm-ameen-go" type="button" style="margin-top:10px;width:100%">ادخل وكمّل</button>' +
    '<div class="muted" id="adm-ameen-msg" style="font-size:12px;margin-top:8px"></div></div>';
  var inp = document.getElementById('adm-ameen'), go = document.getElementById('adm-ameen-go'), mm = document.getElementById('adm-ameen-msg');
  if(inp) try{ inp.focus(); }catch(e){}
  if(!go) return;
  go.onclick = function(){
    var v = ((inp || {}).value || '').trim();
    if(!v){ if(mm) mm.textContent = 'اكتب الكود'; return; }
    go.disabled = true; go.textContent = 'بيتأكد…';
    var st = (ADM_STAGE === 'prep' ? 'prep' : 'primary');
    adminUnlockCall(st, v, 8).then(function(res){
      if(!res || !res.ok || !res.token){ go.disabled = false; go.textContent = 'ادخل وكمّل'; if(mm) mm.textContent = 'الكود غلط'; return; }
      rpc('sv_meet_get', { p_code: (servant() || {}).code, p_pass: res.token, p_ym: bkCurYM() }).then(function(r){
        if(!r || !r.ok){ go.disabled = false; go.textContent = 'ادخل وكمّل'; if(mm) mm.textContent = 'الكود ده مش بيفتح اجتماعات الخدام'; return; }
        MEM.amPass = res.token;
        /* fx216: التوكن الجديد يتخزن في كل مكان باقي الملف بيقرا منه */
        A.ADMIN_TOKS[st] = res.token; A.ADMIN_TOK = res.token; A.ADMIN_TOK_AT = Date.now();
        try{ adminTokStart(); admSave(); }catch(e){}
        try{ if(window.__SSA && window.__SSA.amPassSet) window.__SSA.amPassSet(res.token); }catch(e){}
        try{ host.innerHTML = ''; }catch(e){}
        /* fx213: أي خطأ في الخطوة اللي بعد الدخول بيتقال بنصه — مش رسالة «النت» المضلّلة */
        try{ onOk && onOk(); }
        catch(e){ go.disabled = false; go.textContent = 'ادخل وكمّل'; if(mm) mm.textContent = 'حصل خطأ بعد الدخول (' + String((e && e.message) || e).slice(0, 70) + ') — جرّب تاني'; try{ console.error('[ameen-onok]', e); }catch(e2){} }
      }).catch(function(e){ go.disabled = false; go.textContent = 'ادخل وكمّل'; if(mm) mm.textContent = 'مش قادر أتأكد (' + String((e && (e.message || e.status)) || e).slice(0, 60) + ') — جرّب تاني'; });
    }).catch(function(e){
      go.disabled = false; go.textContent = 'ادخل وكمّل';
      /* التفاصيل التقنية في الكونسول بس — الشاشة بنص مفهوم */
      try{ console.warn('admAskAmeen:', e); }catch(_e){}
      if(mm) mm.textContent = 'مش قادر أفتح الاجتماعات — جرّب الكود تاني';
    });
  };
}
function admTotalsShell(txt, btn){
  return '<div class="card" style="margin-top:12px;padding:14px 16px"><b style="font-size:14px">إجمالي الأعداد</b>' +
    '<div class="muted" style="font-size:12px;margin-top:6px">' + txt + '</div>' +
    (btn ? '<button class="btn small" id="adm-tot-retry" type="button" style="margin-top:10px">جرّب تاني</button>' : '') + '</div>';
}
/* fx204: الكارت ده بقى بيقرا مرة واحدة بس لكل مرحلة، وبيرسم الأرقام أول ما توصل،
   ولو أي فصل ما رجعش بيعيد المحاولة لوحده بدل ما يحفظ أصفار ويسيب المستخدم يعمل reload.
   قبل كده كان بيتبعت نفس الطلب مرتين (مرة مع الرسم من الكاش ومرة مع الرسم الجديد)،
   وأي فشل كان بيتحفظ كأنه نتيجة نهائية. */
var ADM_TOTALS_REQ = null;
function admTotalsPaint(){
  var box = document.getElementById('adm-totals');
  if(!box) return;
  var stage = ADM_STAGE;
  if(ADM_TOTALS && ADM_TOTALS.stage === stage && ADM_TOTALS.cnt){ box.innerHTML = admTotalsTable(stage, ADM_TOTALS.cnt); return; }
  if(ADM_TOTALS_REQ && ADM_TOTALS_REQ.stage === stage){ box.innerHTML = ADM_TOTALS_REQ.lastHTML || admTotalsShell('بجمع الأرقام…'); return; }
  admTotalsLoad(stage, 0);
}
function admTotalsLoad(stage, attempt){
  var box = document.getElementById('adm-totals');
  if(box && ADM_STAGE === stage) box.innerHTML = admTotalsShell(attempt ? 'بحاول تاني…' : 'بجمع الأرقام…');
  var req = { stage: stage, attempt: attempt, lastHTML: '' };
  ADM_TOTALS_REQ = req;
  var finished = false;
  function paintPartial(rows, done, total){
    if(finished || ADM_STAGE !== stage) return;
    var b = document.getElementById('adm-totals');
    if(!b) return;
    var cnt = admCountsByClass(rows, STUDENT_GENDER);
    var got = 0;
    (rows || []).forEach(function(r){ if(r && r.data) got++; });
    if(!got) return;
    req.lastHTML = admTotalsTable(stage, cnt, got < total ? ('بيجمع… ' + ar(got) + ' من ' + ar(total)) : '');
    b.innerHTML = req.lastHTML;
  }
  function finish(rows){
    if(finished) return; finished = true;
    if(ADM_TOTALS_REQ === req) ADM_TOTALS_REQ = null;
    var bad = 0;
    (rows || []).forEach(function(r){ if(!r || !r.data) bad++; });
    if(admAllRejected(rows)){
      var bh = document.getElementById('adm-totals');
      admAskPass(bh, stage, 'تصريح الأدمن انتهى — ادخل باسورد الأدمن تاني', function(){
        ADM_TOTALS = null; admTotalsLoad(stage, 0);
      });
      return;
    }
    if(bad && attempt < 2){
      /* إعادة محاولة لوحدها — من غير ما المستخدم يعمل حاجة */
      setTimeout(function(){ admTotalsLoad(stage, attempt + 1); }, attempt ? 1500 : 600);
      return;
    }
    if(bad){
      var b3 = document.getElementById('adm-totals');
      if(b3 && ADM_STAGE === stage){
        b3.innerHTML = admTotalsShell('مش قادر أجمع أرقام ' + ar(bad) + ' فصل دلوقتي — الأرقام دي ناقصة.', true);
        var rb = document.getElementById('adm-tot-retry');
        if(rb) rb.onclick = function(){ ADM_TOTALS = null; admTotalsLoad(stage, 0); };
      }
      return;
    }
    ADM_TOTALS = { stage: stage, cnt: admCountsByClass(rows, STUDENT_GENDER) };
    var b2 = document.getElementById('adm-totals');
    if(b2 && ADM_STAGE === stage) b2.innerHTML = admTotalsTable(stage, ADM_TOTALS.cnt);
  }
  try{
    allClassData(finish, stage, paintPartial);
  }catch(e){
    finish([]);
  }
}
function excAdminCardHTML(){
  var fs = excFridays();
  var n = fs.filter(isExceptional).length;
  var rows = fs.map(function(d){
    /* يوم متشال من الحساب أصلاً (SKIP_DAYS) — مش «يوم خدمة عادي»، ومش محتاج علامة */
    if(SKIP_DAYS[String(d).slice(0,10)]){
      return '<div class="missrow" style="gap:8px">' +
        '<span class="mn"><span dir="ltr">' + ar(d.slice(8,10)) + '/' + ar(d.slice(5,7)) + '</span>' +
        ' <span class="chip">مش يوم خدمة</span></span>' +
        '<span class="muted" style="font-size:11px">مستثناة من الحساب — مش محتاجة علامة</span></div>';
    }
    var ex = isExceptional(d);
    var sel = '<select data-excr="' + d + '" style="padding:6px 8px;border:1px solid var(--line);border-radius:9px;font-family:inherit;font-size:12px;background:#fff"' + (ex ? ' disabled' : '') + '>' +
      EXC_REASONS.map(function(r){ return '<option value="' + r + '"' + (ex && excReason(d) === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>';
    return '<div class="missrow" style="gap:8px">' +
      '<span class="mn"><span dir="ltr">' + ar(d.slice(8,10)) + '/' + ar(d.slice(5,7)) + '</span>' +
      (ex ? (' <span class="chip gold">معلّمة: ' + esc(excReason(d) || 'استثنائي') + '</span>') : ' <span class="muted" style="font-size:11px">مش معلّمة — يوم خدمة عادي</span>') + '</span>' +
      '<span style="display:flex;gap:6px;align-items:center">' + sel +
      '<button class="btn small ' + (ex ? 'ghost' : 'primary') + '" type="button" data-exc="' + d + '" style="white-space:nowrap">' + (ex ? 'شيل العلامة' : 'علّمها استثنائي') + '</button>' +
      '</span></div>';
  }).join('');
  var mSel = '<select id="exc-m" aria-label="الشهر" onchange="window.__excPick&&window.__excPick(this.value)" style="max-width:100%;padding:7px 10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:12.5px;background:#fff;font-weight:700">' + excYmOpts() + '</select>';
  return '<div class="card" style="margin-top:12px;padding:14px 16px;border:1px solid ' + (n ? '#e9c86a' : 'var(--line)') + '">' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span aria-hidden="true"></span><b style="font-size:14px">جمعة استثنائية</b>' +
    (n ? ('<span class="chip gold">' + ar(n) + ' معلّمة</span>') : '') + mSel + '</div>' +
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
  var miss = (r && r.missing && r.missing.length) ? ('<div class="banner wine" style="margin:8px 0 0;font-size:11.5px"><span></span><div>النسخة دي <b>ناقصة</b>: ' + esc(r.missing.join(' · ')) + '</div></div>') : '';
  return '<div class="card" style="margin-top:12px;padding:14px 16px;border:1px solid ' + ((stale || (r && r.missing && r.missing.length)) ? '#e6c9c9' : '#bfe3ca') + ';background:' + ((stale || (r && r.missing && r.missing.length)) ? '#fdf6f6' : '#f4fbf6') + '">' +
  '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/></svg><b style="font-size:14px">\u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629</b>' +
  '<span class="chip gold">' + ((stale || (r && r.missing && r.missing.length)) ? '\u0645\u062d\u062a\u0627\u062c\u0629 \u0646\u0633\u062e\u0629' : '\u0622\u062e\u0631 \u0646\u0633\u062e\u0629 \u0642\u0631\u064a\u0628\u0629') + '</span></div>' +
  '<div class="muted" style="font-size:12px;margin:6px 0 10px">' + esc(line) + '</div>' + miss +
  '<button class="btn small primary" type="button" id="adm-backup2">\u0646\u0632\u0651\u0644 \u0646\u0633\u062e\u0629 \u062f\u0644\u0648\u0642\u062a\u064a</button>' +
  '<button class="btn small ghost" type="button" id="adm-restore">استرجاع من ملف نسخة</button>' +
  '<input type="file" id="adm-rst-file" accept=".json,application/json" style="display:none"></div>';
}

/* الكارت بيتحدّث بعد أي نسخة ناجحة — من غير reload */
function bkRepaint(){
var host = document.getElementById('adm-bk');
if(!host) return;
host.innerHTML = bkCardHTML();
var b = document.getElementById('adm-backup2');
if(b) b.onclick = function(){ var b1 = $('#adm-backup'); if(b1 && b1.onclick) b1.onclick(); };
if(document.getElementById('adm-restore')) rstWire();
}

/* ================= استرجاع نسخة احتياطية (الأدمن) =================
   قواعد الأمان:
   - مفيش أي كتابة قبل ما الأدمن يختار الفصول ويكتب باسورد الفصل بنفسه وقت الاسترجاع.
   - النسخة اللي مرحلتها مش مرحلة الأدمن المفتوحة بتترفض من غير ما تتعرض أي بيانات منها.
   - الاسترجاع بيمشي بالمخدومين بس دلوقتي (الباقي في الخطوة اللي بعدها) وبيلغي أي صف مش موجود في النسخة؟
     لا: بيضيف/يحدّث اللي في النسخة وبس، ومابيمسحش أي حاجة مش موجودة فيها. */
var _rstDump = null;

function rstWire(){
  var b = document.getElementById('adm-restore');
  var f = document.getElementById('adm-rst-file');
  if(!b || !f) return;
  b.onclick = function(){ try{ f.value = ''; }catch(e){} f.click(); };
  f.onchange = function(){
    var file = f.files && f.files[0];
    if(!file) return;
    var fr = new FileReader();
    fr.onload = function(){
      var dump = null;
      try{ dump = JSON.parse(String(fr.result || '')); }catch(e){ toast('الملف مش نسخة صالحة — مش JSON'); return; }
      rstPreview(dump);
    };
    fr.onerror = function(){ toast('مش قادر أقرا الملف'); };
    fr.readAsText(file);
  };
}

function rstCounts(dump){
  var c = { classes:0, students:0, weekly:0, followups:0, attendance:0, servants:(dump && dump.servants ? dump.servants.length : 0) };
  ((dump && dump.classes) || []).forEach(function(x){
    if(!x || !x.class_code) return;
    c.classes++;
    c.students += (x.students || []).length;
    c.weekly += (x.weekly || []).length;
    c.followups += (x.followups || []).length;
    c.attendance += (x.attendance || []).length;
  });
  return c;
}

function rstPreview(dump){
  if(!dump || dump.site !== 'madaraesalahad'){ toast('الملف ده مش نسخة من موقع مدارس الأحد'); return; }
  if(String(dump.stage || '') !== String(ADM_STAGE || '')){
    toast('النسخة دي لمدرسة تانية — مش هتتفتح من هنا');
    return;
  }
  _rstDump = dump;
  var c = rstCounts(dump);
  var when = dump.at ? new Date(dump.at) : null;
  var whenTxt = when ? (when.toLocaleDateString('ar-EG') + ' — ' + when.toLocaleTimeString('ar-EG')) : 'مش مكتوب';
  var rows = (dump.classes || []).filter(function(x){ return x && x.class_code; }).map(function(x, i){
    var nm = (classInfo(x.class_code) || {}).name || x.class_code;
    return '<label class="row" style="gap:8px;align-items:center;padding:6px 0;border-top:1px solid #eee">' +
      '<input type="checkbox" class="rst-cls" value="' + i + '" checked>' +
      '<span style="flex:1">' + esc(nm) + (x.section && x.section !== 'all' ? (' — ' + esc(x.section === 'boys' ? 'أولاد' : 'بنات')) : '') + '</span>' +
      '<span class="muted" style="font-size:12px">' + ar((x.students || []).length) + ' مخدوم · ' + ar((x.weekly || []).length) + ' علامة · ' + ar((x.followups || []).length) + ' افتقاد</span>' +
      '</label>' +
      (((classInfo(x.class_code) || {}).split && (!x.section || x.section === 'all'))
        ? '<div class="muted" style="font-size:11.5px;line-height:1.7;color:#8a5a00;padding:0 0 6px 26px">الفصل ده مقسوم أولاد/بنات والنسخة مفيهاش قسم — المخدوم هيتحفظ على قسم «all» ومش هيظهر في قسم أولاد ولا بنات.</div>'
        : '');
  }).join('');
  modal('<h2>استرجاع نسخة — معاينة</h2>' +
    '<p class="lead" style="margin-top:8px">النسخة من: <b>' + esc(whenTxt) + '</b> · مرحلة <b>' + esc(admStageName()) + '</b></p>' +
    '<div class="muted" style="font-size:12.5px;margin:6px 0 10px;line-height:1.9">' + ar(c.classes) + ' فصل · ' + ar(c.students) + ' مخدوم · ' + ar(c.weekly) + ' علامة أسبوعية · ' + ar(c.followups) + ' افتقاد</div>' +
    '<div class="banner wine" style="font-size:12px"><span></span><div>الاسترجاع بيكتب على الموقع. هيطلب <b>باسورد كل فصل</b> تختاره، ومش بيحذف أي حاجة مش موجودة في النسخة.</div></div>' +
    '<div style="max-height:240px;overflow:auto;margin-top:10px">' + rows + '</div>' +
    '<div class="row" style="margin-top:14px;gap:9px"><button class="btn ghost" id="rst-no">إلغاء</button>' +
    '<button class="btn primary" id="rst-go">ابدأ استرجاع المخدومين</button></div>', true);
  var no = document.getElementById('rst-no'), go = document.getElementById('rst-go');
  if(no) no.onclick = function(){ closeModal(); };
  if(go) go.onclick = function(){ rstStart(); };
}

function rstSelected(){
  var out = [];
  Array.prototype.forEach.call(document.querySelectorAll('.rst-cls'), function(el){
    if(!el.checked) return;
    var i = +el.value;
    var x = (_rstDump.classes || []).filter(function(y){ return y && y.class_code; })[i];
    if(x) out.push(x);
  });
  return out;
}

function rstStart(){
  var cls = rstSelected();
  if(!cls.length){ toast('اختار فصل واحد على الأقل'); return; }
  closeModal();
  var state = { done:0, ok:0, fail:0, classes:0, skipped:0, log:[], stu:0, wk:0, fu:0 };
  modal('<h2>استرجاع المخدومين</h2>' +
    '<p class="lead" style="margin-top:8px" id="rst-status">ببدأ…</p>' +
    '<div id="rst-body" class="muted" style="font-size:12.5px;line-height:1.9;max-height:220px;overflow:auto;margin-top:8px"></div>' +
    '<div class="row" style="margin-top:14px"><button class="btn ghost" id="rst-close">إلغاء الباقي</button></div>', true);
  var stop = false;
  var cb = document.getElementById('rst-close');
  if(cb) cb.onclick = function(){ stop = true; toast('هيقف بعد الفصل الحالي'); };
  var status = function(t){ var el = document.getElementById('rst-status'); if(el) el.textContent = t; };
  var line = function(t){ var el = document.getElementById('rst-body'); if(el) el.innerHTML += '<div>' + esc(t) + '</div>'; };

  var idx = 0;
  function nextClass(){
    if(stop || idx >= cls.length){ rstFinish(state); return; }
    var c = cls[idx++];
    var nm = (classInfo(c.class_code) || {}).name || c.class_code;
    rstAskPass(nm, function(pass){
      if(pass === null){ line(nm + ': اتخطى'); state.skipped++; nextClass(); return; }
      rpc('edit_unlock', { p_code:(servant() || {}).code, p_class:c.class_code, p_pass:pass, p_device:devId() }).then(function(res){
        if(!res || res.ok !== true){ line(nm + ': باسورد غلط — الفصل اتخطى'); state.skipped++; nextClass(); return; }
        var token = res.token;
        /* طابور شغل واحد للفصل: مخدومين → علامات أسبوعية → افتقاد.
           الحضور مش بيتسترجع: مفيش RPC كتابة للحضور (بيتحسب من المتابعة الأسبوعية). */
        var jobs = [];
        (c.students || []).forEach(function(st){ jobs.push({ t:'stu', st:st }); });
        (c.weekly || []).forEach(function(w){
          if(!w || !w.sid || !w.day) return;
          ['m','t','s'].forEach(function(f){ if(w[f]) jobs.push({ t:'wk', w:w, f:f }); });
        });
        (c.followups || []).forEach(function(fu){ if(fu && fu.sid && fu.week) jobs.push({ t:'fu', fu:fu }); });
        var j = 0;
        (function one(){
          if(stop || j >= jobs.length){ state.classes++; line(nm + ': خلص — ' + ar(j) + ' عملية'); nextClass(); return; }
          var job = jobs[j++];
          status('بسترجع ' + nm + ' — ' + ar(j) + ' من ' + ar(jobs.length));
          var pr;
          if(job.t === 'stu'){
            pr = rpc('student_save', secArg({ p_code:(servant() || {}).code, p_class:c.class_code, p_edit:'', p_token:token, p_device:devId(), p_student:job.st, p_section:(c.section || 'all') }));
          } else if(job.t === 'wk'){
            pr = rpc('weekly_set', { p_code:(servant() || {}).code, p_class:c.class_code, p_entry:'', p_id:job.w.sid, p_day:String(job.w.day).slice(0,10), p_field:job.f, p_val:true, p_admin:null });
          } else {
            pr = rpc('followup_set', { p_code:(servant() || {}).code, p_class:c.class_code, p_entry:'', p_id:job.fu.sid, p_week:String(job.fu.week).slice(0,10), p_kind:job.fu.kind || '', p_note:job.fu.note || '', p_outcome:job.fu.outcome || '', p_alerts:[], p_admin:null });
          }
          pr.then(function(r){
            if(r === 'conflict' || r === 'reject' || r === 'retry'){ state.fail++; line(nm + ': فشل (' + (job.t === 'stu' ? (job.st.name || '') : job.t) + ') — ' + r); }
            else { state.ok++; if(job.t === 'stu') state.stu++; else if(job.t === 'wk') state.wk++; else state.fu++; }
            state.done++;
            one();
          }).catch(function(){ state.fail++; line(nm + ': خطأ (' + job.t + ')'); one(); });
        })();
      }).catch(function(){ line(nm + ': مش قادر أفتح الفصل'); state.skipped++; nextClass(); });
    });
  }
  nextClass();
}

function rstAskPass(clsName, cb){
  modal('<h2>باسورد فصل ' + esc(clsName) + '</h2>' +
    '<p class="lead" style="margin-top:8px">الاسترجاع بيكتب على الموقع — اكتب باسورد الفصل ده عشان يفتح للتعديل.</p>' +
    '<div class="field"><label for="rst-p">باسورد الفصل</label><input id="rst-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
    '<div class="row" style="margin-top:12px;gap:9px"><button class="btn ghost" id="rst-pc">تخطي الفصل</button><button class="btn primary" id="rst-pok">تمام</button></div>', true);
  var i = document.getElementById('rst-p');
  var ok = document.getElementById('rst-pok'), cancel = document.getElementById('rst-pc');
  if(cancel) cancel.onclick = function(){ closeModal(); cb(null); };
  if(ok) ok.onclick = function(){ var v = (i && i.value || '').trim(); if(!v){ toast('اكتب الباسورد'); return; } closeModal(); cb(v); };
  if(i) setTimeout(function(){ try{ i.focus(); }catch(e){} }, 80);
}

/* fx213: اجتماعات الخدام في الملف بتترجع بكود أمناء الخدمة — بنطلبه وقت الاسترجاع نفسه.
   لو المستخدم اختار «من غير الاجتماعات» بنقول كده في الملخص (اختيار، مش عطل). */
function rstMeet(rows, state){
  if(state.meetDone){ rstFinishCard(state); return; }
  modal('<h2>اجتماعات الخدام</h2>' +
    '<p class="lead" style="margin-top:8px">النسخة فيها <b>' + ar(rows.length) + '</b> علامة اجتماعات خدام. القسم ده بيتكتب بكود أمناء الخدمة (الجوكر) — مش باسورد الأدمن.</p>' +
    '<div class="field"><label for="rst-am">كود أمناء الخدمة</label><input id="rst-am" type="password" autocomplete="off"></div>' +
    '<div class="row" style="margin-top:14px;gap:9px;flex-wrap:wrap"><button class="btn primary" id="rst-am-go">استرجع الاجتماعات</button>' +
    '<button class="btn ghost" id="rst-am-skip">من غير الاجتماعات</button></div>' +
    '<div class="muted" id="rst-am-msg" style="font-size:12px;margin-top:8px;line-height:1.9"></div>', true);
  var inp = document.getElementById('rst-am'), go = document.getElementById('rst-am-go'), sk = document.getElementById('rst-am-skip'), mm = document.getElementById('rst-am-msg');
  if(sk) sk.onclick = function(){ state.meetDone = true; state.meetSkipped = true; closeModal(); rstFinishCard(state); };
  if(!go) return;
  go.onclick = function(){
    var v = ((inp || {}).value || '').trim();
    if(!v){ if(mm) mm.textContent = 'اكتب الكود'; return; }
    go.disabled = true; go.textContent = 'بيتأكد…';
    var svc = (servant() || {}).code;
    adminUnlockCall(ADM_STAGE === 'prep' ? 'prep' : 'primary', v, 8).then(function(res){
      if(!res || !res.ok || !res.token){ go.disabled = false; go.textContent = 'استرجع الاجتماعات'; if(mm) mm.textContent = 'الكود غلط'; return; }
      var pass = res.token;
      rpc('sv_meet_get', { p_code: svc, p_pass: pass, p_ym: bkCurYM() }).then(function(r0){
        if(!r0 || !r0.ok){ go.disabled = false; go.textContent = 'استرجع الاجتماعات'; if(mm) mm.textContent = 'الكود ده مش بيفتح اجتماعات الخدام'; return; }
        MEM.amPass = pass;
        try{ if(window.__SSA && window.__SSA.amPassSet) window.__SSA.amPassSet(pass); }catch(e){}
        var byM = {};
        rows.forEach(function(x){ if(!x || !x.ym) return; (byM[x.ym] = byM[x.ym] || []).push(x); });
        var months = Object.keys(byM).sort(), mi = 0, ok = 0, fail = 0;
        if(mm) mm.textContent = 'بسترجع ' + ar(months.length) + ' شهر…';
        function nextMonth(){
          if(mi >= months.length){ state.meetDone = true; state.meetOk = ok; state.meetFail = fail; closeModal(); rstFinishCard(state); return; }
          var ym = months[mi++];
          rpc('sv_meet_get', { p_code: svc, p_pass: pass, p_ym: ym }).then(function(rr){
            if(!rr || !rr.ok || !rr.tok){ fail += byM[ym].length; nextMonth(); return; }
            var tok = rr.tok, exp = rr.exp, k = 0;
            function nextRow(){
              if(k >= byM[ym].length){ if(mm) mm.textContent = 'خلص ' + ar(mi) + ' من ' + ar(months.length) + ' شهر…'; nextMonth(); return; }
              var x = byM[ym][k++];
              rpc('sv_meet_set', { p_code: svc, p_ym: ym, p_sid: x.sid, p_item: x.item, p_box: x.box, p_val: true, p_exp: exp, p_tok: tok })
                .then(function(res){ if(res && res.ok !== false) ok++; else fail++; })
                .catch(function(){ fail++; })
                .then(nextRow);
            }
            nextRow();
          }).catch(function(){ fail += byM[ym].length; nextMonth(); });
        }
        nextMonth();
      }).catch(function(){ go.disabled = false; go.textContent = 'استرجع الاجتماعات'; if(mm) mm.textContent = 'مش قادر أتأكد — جرّب تاني'; });
    }).catch(function(e){ go.disabled = false; go.textContent = 'استرجع الاجتماعات'; if(mm) mm.textContent = errMsg(e); });
  };
}
function rstFinish(state){
  var meetRows = (_rstDump && _rstDump.sv_meet) ? _rstDump.sv_meet : [];
  if(meetRows.length && !state.meetDone){ rstMeet(meetRows, state); return; }
  rstFinishCard(state);
}
function rstFinishCard(state){
  modal('<h2>الاسترجاع خلص</h2>' +
    '<p class="lead" style="margin-top:8px">اتحفظ ' + ar(state.stu) + ' مخدوم · ' + ar(state.wk) + ' علامة أسبوعية · ' + ar(state.fu) + ' افتقاد</p>' +
    '<p class="muted" style="font-size:12.5px;margin-top:6px">فشل ' + ar(state.fail) + ' · فصول اتخطّت ' + ar(state.skipped) + '</p>' +
    (state.meetOk || state.meetFail || state.meetSkipped
      ? ('<p class="muted" style="font-size:12.5px;margin-top:6px">اجتماعات الخدام: ' +
          (state.meetSkipped ? 'اتخطّت (اختيار)' : (ar(state.meetOk || 0) + ' علامة اترجعت' + (state.meetFail ? (' · ' + ar(state.meetFail) + ' فشلت') : ''))) + '</p>')
      : '') +
    '<div class="muted" style="font-size:12.5px;margin-top:8px;line-height:1.9">اللي فشل مكتوب تحت. الاسترجاع مابيحذفش أي حاجة.</div>' +
    '<div class="row" style="margin-top:14px"><button class="btn primary" id="rst-end">تمام</button></div>', true);
  var b = document.getElementById('rst-end');
  if(b) b.onclick = function(){ closeModal(); try{ loadClass && loadClass(); }catch(e){} };
}

/* مسار فشل صريح: مهلة محددة، وبعدها رسالة عربية وزرار «جرّب تاني» — مفيش انتظار مفتوح */
/* اسم الصفحة من الهاش مع تجاهل أي باراميترات (#/admin?x=1 تبقى admin) */
function pgSeg(){
var h = String(location.hash || '#/').replace(/^#\/?/, '');
h = h.split('?')[0].split('&')[0];
return h.split('/')[0] || '';
}
function admFailCard(msg, retryFn){
var app = $('#app');
if(!app) return;
app.innerHTML = '<h1>صفحة الأدمن</h1>' +
'<div class="card empty" style="max-width:520px"><div class="i"></div>' +
'<div style="font-weight:800;margin-bottom:6px">' + esc(msg || 'مش قادر أجيب بيانات الأدمن') + '</div>' +
'<div class="muted" style="font-size:12.5px;line-height:1.8;margin-bottom:12px">اتأكد من النت وجرّب تاني. مفيش أي حاجة اتغيرت في بيانات الموقع.</div>' +
'<button class="btn primary" id="adm-retry">جرّب تاني</button></div>';
var b = document.getElementById('adm-retry');
if(b) b.onclick = function(){ try{ retryFn ? retryFn() : renderAdmin(); }catch(e){ location.reload(); } };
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
'<div class="banner wine"><span></span><div><b>الصفحة مش متاحة لسه.</b> مفيش باسورد أدمن متعيّن لحد دلوقتي، وأول باسورد بيتحط من حساب خادم داخل. سجّل دخولك الأول وبعدها افتح صفحة الأدمن.</div></div>' +
'<a class="btn primary" href="#/">رجوع للرئيسية</a></div>';
return;
}
var _lk = admLockActive();
if(_lk){ app.innerHTML = admLockHtml(_lk); return; }
app.innerHTML = '<h1>صفحة الأدمن</h1>' +
(window.__ADM_EXPIRED ? '<div class="banner wine" style="margin:10px 0"><span></span><div><b>التصريح بتاعك انتهى أو اتلغى.</b> اكتب باسورد الأدمن تاني عشان تدخل.</div></div>' : '') +
admSeg() +
(ready ? '<p class="lead">اكتب باسورد الأدمن.</p>' : '<div class="banner blue"><span></span><div><b>أول مرة:</b> اختار باسورد الأدمن. خليه ٦ حروف على الأقل، ومتقولهوش لحد.</div></div>') +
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
/* عدّاد الساعتين بيبدأ من هنا. قبل كده لو التصريح القديم كان خلص، A.ADMIN_TOK_AT بيفضل
   بالقيمة القديمة، فالحساب يطلع «الوقت خلص من زمان» ويحوّله لثانية واحدة — ويتقفل تاني. */
A.ADMIN_TOK_AT = Date.now();
A.ADMIN_TOKS[ADM_STAGE] = res.token; A.ADMIN_TOK = res.token; adminTokStart(); admSave(); render();
}).catch(function(err){ btn.disabled = false; btn.textContent = 'دخول'; toast(errMsg(err)); });
};
}).catch(function(err){ app.innerHTML = '<div class="card empty">' + esc(errMsg(err)) + '</div>'; });
return;
}
var __c = admCacheGet();
var _admRt2 = window.__RT || 0;
if(__c){ MEM.admin = __c.d; paintAdmin(__c.d, __c.t || 1); }
else app.innerHTML = '<h1>صفحة الأدمن</h1><div class="muted">بيحمّل…</div>';
var _admDone = false;
var _admWatch = setTimeout(function(){
  if(_admDone) return;
  try{
    var ap = $('#app');
    if(ap && (ap.innerText || '').indexOf('بيحمّل') >= 0){
      admFailCard('مش قادر أجيب بيانات الأدمن — النت بطيء أو الموقع مش بيرد.', function(){ renderAdmin(); });
    }
  }catch(e){}
}, 13000);
rpc('admin_data', { p_admin:pass }).then(function(d){
_admDone = true; clearTimeout(_admWatch);
/* لو المستخدم ساب صفحة الأدمن قبل ما الرد يوصل: نرمي الرد بدل ما نرسم فوق صفحته */
var _pgNow = pgSeg();
if((window.__RT || 0) !== _admRt2 || _pgNow !== 'admin') return;
if(!d || d.ok === false){
/* التوكن بقى مرفوض على السيرفر: بنمسحه من الجهاز ومن الذاكرة، وبنمسح أرقام الكاش
   (مينفعش حد يقرا أرقام قديمة على إنها حالية)، وبنطلب الباسورد برسالة واضحة
   بدل ما الصفحة تفضل على «بيحمّل» أو على بانر «بيانات محفوظة» للأبد. */
A.ADMIN_TOKS[ADM_STAGE] = null;
if(A.ADMIN_TOK === pass) A.ADMIN_TOK = null;
if(!A.ADMIN_TOKS.primary && !A.ADMIN_TOKS.prep){ A.ADMIN_TOK_AT = 0; adminTokStop(); }
admSave(); admCacheClear(); MEM.admin = null;
window.__ADM_EXPIRED = 1;
renderAdmin();
return;
}
window.__ADM_EXPIRED = 0;
MEM.admin = d;
try{ admCacheSet(d); paintAdmin(d); }
catch(e){ admFailCard('وصل رد من الموقع بس مش قادر أعرضه — جرّب تاني.', function(){ renderAdmin(); }); }
}).catch(function(err){
_admDone = true; clearTimeout(_admWatch);
var _pgNow2 = pgSeg();
if((window.__RT || 0) !== _admRt2 || _pgNow2 !== 'admin') return;
/* فشل فوري (شبكة/سيرفر) لازم يبان بنفس شكل مسار المهلة: عنوان الصفحة + رسالة + «جرّب تاني».
   قبل كده كان بيمسح الصفحة كلها ويحطّ رسالة لوحدها في مستطيل، فمفيش زرار ومفيش عنوان. */
admFailCard(String(errMsg(err) || '').replace(/\s*—\s*اتأكد من النت وجرّب تاني\.?$/, ''), function(){ renderAdmin(); });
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
/* أرقام الفصول من دالة خفيفة (أعداد بس) بدل تحميل تفاصيل كل فصل.
   لو الدالة مش موجودة على السيرفر أو رجعت أي حاجة غريبة، بنرجع للطريقة القديمة. */
var ADM_STATS = {}, ADM_STATS_AT = 0, ADM_STATS_TTL = 60000;
function admStatsCombos(stage){
var combos = [];
CFG.classes.forEach(function(c){
if(stage && (c.stage || 'primary') !== stage) return;
if(c.split && !c.mixReports){ SECTIONS.forEach(function(sec){ combos.push([c.code, sec.code]); }); }
else combos.push([c.code, null]);
});
return combos;
}
function recountFollowups(){
var el = document.getElementById('st-fu');
if(!el) return;
setTimeout(function(){ var e3 = document.getElementById('st-fu');
if(e3 && String(e3.textContent).trim() === '…'){ e3.textContent = '—'; e3.title = 'مش قادر أحسب العدد دلوقتي'; } }, 25000);
try{
var combos = admStatsCombos(ADM_STAGE);
function lightFail(){ allClassData(function(rows){ recountFollowupsHeavy(rows); }, ADM_STAGE); }
if(!combos.length){ lightFail(); return; }
var out = new Array(combos.length), done = 0, failed = false;
combos.forEach(function(pair, idx){
rpc('admin_class_stats', { p_atok:stageTok(ADM_STAGE), p_class:pair[0], p_section:pair[1] }).then(function(d){
if(!d || typeof d !== 'object' || typeof d.followups !== 'number'){ failed = true; return; }
out[idx] = d;
}).catch(function(){ failed = true; }).then(function(){
done++;
if(done < combos.length) return;
if(failed){ lightFail(); return; }
var n = 0; out.forEach(function(d){ n += (d && d.followups) || 0; });
ADM_STATS = {}; out.forEach(function(d, i){ ADM_STATS[combos[i].join('|')] = d; }); ADM_STATS_AT = Date.now();
var e2 = document.getElementById('st-fu');
if(e2){ e2.textContent = ar(n); e2.title = 'عدد صفوف الافتقاد المسجّلة'; }
});
});
}catch(e){ try{ allClassData(function(rows){ recountFollowupsHeavy(rows); }, ADM_STAGE); }catch(e2){} }
}
function recountFollowupsHeavy(rows){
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
(_staleAt ? '<div class="banner wine" style="margin-top:10px"><div><b>أرقام قديمة</b> — دي بيانات محفوظة من آخر زيارة لصفحة الأدمن' + admAgo(_staleAt) + '، ولسه بتتحدّث. متعتمدش على الأرقام اللي تحت لحد ما الرسالة دي تختفي.</div></div>' : '') +
admSeg() +
'<div class="grid stats" style="margin-top:12px">' +
'<div class="stat"><b>' + ar(c.servants||0) + '</b><span>خادم مسجّل</span></div>' +
'<div class="stat"><b id="st-stu" data-n="' + (c.students||0) + '">' + ar(c.students||0) + '</b><span>مخدوم</span></div>' +
'<div class="stat"><b>' + ar(c.service_month||0) + '</b><span>خدمات مسجّلة الشهر (كل الفصول)</span></div>' +
'<div class="stat"><b id="st-fu" title="بيتحسب من صفوف الفصول">…</b><span>افتقاد (من التأسيس)</span></div>' +
'</div>' +
'<div class="muted" id="adm-health" style="margin-top:10px;font-size:12px;line-height:1.9">' + (window.healthLine ? healthLine() : '') + '</div>' +
'<div id="adm-totals"></div>' +
'<h2 style="margin:20px 0 8px">دوّر على مخدوم في كل الفصول</h2>' +
'<div class="card" style="max-width:680px">' +
'<div class="field" style="margin:0"><input id="adm-q" type="search" maxlength="60" placeholder="اسم المخدوم أو موبايله…" autocomplete="off"></div>' +
'<div class="muted" id="adm-qhint" style="font-size:12px;margin-top:6px">بيدوّر في فصول كل المراحل مرة واحدة، وبيقولك الفصل والقسم والمرحلة — وفيه زرار «افتح» بيوصلك للمخدوم على طول.</div>' +
'<div id="adm-qres" style="margin-top:10px"></div></div>' +

'<h2 style="margin:20px 0 8px">أدوات</h2>' +
'<div class="row adm-tools"><button class="btn primary" id="adm-month">ملخص الشهر — الأرقام والطباعة</button>' +
/* fx208 (قرار كيرلس): زرار «تقرير الشهر للطباعة» المستقل اتشال — الطباعة بقت جوه «ملخص الشهر». */
'<button class="btn" id="adm-backup" title="ملف بيانات (JSON) للاحتفاظ والاسترجاع — مش تقرير للطباعة">نسخة مرحلة ' + admStageName() + ' (ملف بيانات)</button></div>' +
'<div id="adm-bk">' + bkCardHTML() + '</div>' +
'<div id="adm-bk-prog" role="status" aria-live="polite" hidden style="margin:10px 0 0">' +
  '<div style="height:8px;border-radius:6px;background:#ece6d8;overflow:hidden"><i id="adm-bk-bar" style="display:block;height:100%;width:0%;background:#2f6b46;transition:width .3s ease"></i></div>' +
  '<div class="muted" id="adm-bk-txt" style="font-size:12px;margin-top:6px;line-height:1.8"></div></div>' +
'<h2 style="margin:20px 0 8px">الأرشيف — اللي اتشال في آخر ٣٠ يوم</h2>' +
'<div class="card" style="padding:14px 16px">' +
'<div class="muted" style="font-size:12px;line-height:1.8">أي حذف (مخدوم، خادم، متابعة أسبوعية، حضور، افتقاد) بيتحفظ هنا ٣٠ يوم بدل ما يضيع، وتقدر ترجّعه بزرار واحد.</div>' +
'<div id="arch-box" style="margin-top:10px"><div class="muted">لسه مفتحتش القائمة.</div></div>' +
'<button class="btn small" type="button" id="arch-open" style="margin-top:10px">اعرض الأرشيف</button>' +
'</div>' +
'<div class="card" id="arch-purge-card" style="display:none;margin-top:12px;padding:14px 16px;border:1px solid #e6c9c9;background:#fdf6f6">' +
'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span aria-hidden="true"></span><b style="font-size:14px">تفريغ الأرشيف نهائيًا</b></div>' +
'<div class="muted" id="arch-purge-info" style="font-size:12px;margin:6px 0 10px">بيحسب الأعداد…</div>' +
'<button class="btn small" type="button" id="arch-purge-btn" disabled>امسح نهائي</button>' +
'</div>' +
'<h2 style="margin:20px 0 8px">جمعة استثنائية</h2>' +
'<div id="adm-exc">' + excAdminCardHTML() + '</div>' +
'<h2 style="margin:20px 0 8px">قفل الموقع (صيانة)</h2>' +
'<div id="adm-lock"></div>' +
(ADM_STAGE === 'primary' ? '' : (
'<h2 style="margin:20px 0 8px">الخدام</h2>' +
'<div class="tw sw sc svw"><table class="t sv"><thead><tr><th scope="col">الاسم</th><th scope="col">الكود</th><th scope="col">الفصل</th><th scope="col">الموبايل</th><th scope="col">آخر دخول</th><th scope="col"></th></tr></thead><tbody id="svb"></tbody></table></div>' +
'<h2 style="margin:20px 0 8px">باسوردات الفصول</h2>' +
'<div class="grid g2" id="pwb"></div>')) +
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
'';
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
        if(!o || n2.length < 6){ toast('الباسورد الجديد ٦ حروف على الأقل'); return; }
        ppb.disabled = true; ppb.textContent = 'بيحفظ…';
        rpc('admin_set_prep_password', { p_old:o, p_new:n2 }).then(function(ok){
          ppb.disabled = false; ppb.textContent = 'غيّر باسورد إعدادي';
          if(okTrue(ok)){ toast('اتغيّر — ادخل بالباسورد الجديد'); A.ADMIN_TOKS.prep = null; A.ADMIN_TOK = null; admSave(); renderAdmin(); }
          else toast('الباسورد الحالي غلط');
        }).catch(function(e){ ppb.disabled = false; ppb.textContent = 'غيّر باسورد إعدادي'; toast(errMsg(e)); });
      };
    }
  }
}
try{ admTotalsPaint(); }catch(e){}
$('#adm-out').onclick = function(){
modal('<h2>تسجيل الخروج</h2><p class="lead" style="margin-top:8px">هتقفل صفحة الأدمن على الجهاز ده. أي جهاز تاني فاتح صفحة الأدمن هيفضل فاتح لحد ما تصريحه يخلص لوحده (ساعتين على الأقصى).</p>' +
'<div class="row" style="margin-top:16px;gap:9px"><button class="btn ghost" id="lo-cancel">إلغاء</button><button class="btn" id="lo-ok">موافق</button></div>');
var c0 = document.querySelector('#lo-cancel'), o0 = document.querySelector('#lo-ok');
if(c0) c0.onclick = function(){ closeModal(); };
if(o0) o0.onclick = function(){ closeModal(); clearSharePasses(); try{ PH_STORE.clear(); A.PH_MEM = {}; admCacheClear(); }catch(e){} adminLockNow(); renderAdmin(); };
};
var _aclog = $('#adm-clear-log'); if(_aclog) _aclog.onclick = function(){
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
'<div class="muted" style="margin-top:8px">لو غيّرت الفصل هنا، بيتغيّر فعلًا على الموقع. الكود مش بيتغير من هنا.</div>' +
'<div class="row" style="margin-top:14px;gap:9px"><button class="btn" id="as-save">حفظ</button><button class="btn ghost" id="as-cancel">إلغاء</button></div>');
document.querySelector('#as-cancel').onclick = function(){ closeModal(); };
document.querySelector('#as-save').onclick = function(){
var n2 = ((document.querySelector('#as-name') || {}).value || '').trim();
var p2 = normPhone((document.querySelector('#as-phone') || {}).value || '');
var c2 = ((document.querySelector('#as-class') || {}).value || '');
if(n2.length < 2){ toast('اكتب الاسم'); return; }
if(p2 !== normPhone(ph0) && !phoneOk(p2)){ toast('رقم الموبايل لازم ١١ رقم ويبدأ بـ ٠١'); return; }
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
modal('<h2>باسورد الإضافة والتعديل</h2><p class="lead">الحذف بيطلب باسورد الإضافة والتعديل بتاع مرحلة «' + esc(classInfo(cls).name) + '» كل مرة، والتحقق بيحصل على الموقع.</p>' +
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
askConfirm('حذف حساب خادم', 'هيتشال حساب ' + nm + ' ومش هيعرف يدخل الموقع. الحساب هيروح الأرشيف، ولو محتاج ترجّعه كلّم أمين الخدمة.', 'احذف الحساب', function(){
adminStagePass(cls, code, function(tok){
/* التحقق من باسورد المرحلة اتعمل على السيرفر في adminStagePass (edit_unlock)،
وموصلناش هنا غير لما رجع تصريح صحيح. الحذف نفسه بنفس المسار القديم.
لو الدالة اتقفلت على السيرفر بعدين، هنا المكان اللي بيتبعت فيه p_class/p_token. */
var delArgs = { p_admin:adminPass(), p_id:id };
delArgs[ADM_DEL_TOKEN_FIELD] = tok || '';
rpc('admin_servant_delete', delArgs).then(function(ok){
if(okTrue(ok)){ toast('اتشال — في الأرشيف ٣٠ يوم'); renderAdmin(); }
else { toast('الحذف اترفض من الموقع — جرّب تاني، ولو اتكرر كلّم المسؤول'); renderAdmin(); }
}).catch(function(err){ toast(errMsg(err)); });
});
});
};
});
};
(function drawSv(i){ var el=document.getElementById('svb'); if(!el) return; el.insertAdjacentHTML('beforeend', __svRows.slice(i, i+50).join('')); if(i+50 < __svRows.length){ setTimeout(function(){ drawSv(i+50); }, 0); } else { __svBind(); } })(0);
var _pwb = $('#pwb'); if(_pwb) _pwb.innerHTML = admStageClasses().map(function(cl){
var row = (d.classes||[]).filter(function(x){ return x.code === cl.code; })[0] || {};
function pwRow(kind, label, saved){
return '<div class="field" style="margin-top:10px" data-pw="' + cl.code + '-' + kind + '" data-saved="' + (saved ? '1' : '0') + '">' +
'<label>' + label + '</label>' +
'<div class="row" style="gap:8px;align-items:center;flex-wrap:nowrap">' +
'<input type="password" data-c="' + cl.code + '" data-k="' + kind + '" autocomplete="new-password" placeholder="' + (saved ? '••••••' : '٤ حروف على الأقل') + '" style="flex:1;min-width:0">' +
(saved ? '<span class="chip green">محفوظ </span>' : '') +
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
toast(v ? 'اتحفظت الملاحظة على جهازك ' : 'الملاحظة اتمسحت');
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
if(v.length < 4){ toast('الباسورد ٤ حروف على الأقل'); return; }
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
if(v.length < 4){ toast('الباسورد ٤ حروف على الأقل'); return; }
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
if(n1.length < 6){ toast('الباسورد الجديد ٦ حروف على الأقل'); return; }
if(n1 !== n2){ toast('التأكيد مش مطابق'); return; }
var b = $('#ap-save'); b.disabled = true; b.textContent = 'بيغيّر…';
adminSetPassCall(ADM_STAGE, o, n1).then(function(ok){
b.disabled = false; b.textContent = 'غيّر باسورد الأدمن';
if(ok === true){
adminUnlockCall(ADM_STAGE, n1).then(function(res){
if(res && res.ok && res.token){ A.ADMIN_TOKS[ADM_STAGE] = res.token; A.ADMIN_TOK = res.token; }
else { A.ADMIN_TOKS[ADM_STAGE] = null; A.ADMIN_TOK = null; }
admSave();
['#ap-old','#ap-new','#ap-new2'].forEach(function(sl){ var el = $(sl); if(el) el.value = ''; });
toast('اتغير باسورد الأدمن');
if(!A.ADMIN_TOK) renderAdmin();
}).catch(function(){ A.ADMIN_TOK = null; admSave(); toast('اتغير باسورد الأدمن — ادخل تاني'); renderAdmin(); });
} else { pwFail('صفحة الأدمن / تغيير باسورد الأدمن', '', (servant() || {}).name, o); toast(srvErr(ok, 'الباسورد الحالي غلط')); }
}).catch(function(err){ b.disabled = false; b.textContent = 'غيّر باسورد الأدمن'; toast(errMsg(err)); });
};
var _bkEl = $('#adm-backup');
if(_bkEl) _bkEl.onclick = function(){ bkStart(); };
/* ---------- النسخة الاحتياطية: باسورد أمناء الخدمة قبل التنزيل ----------
   قسم «اجتماعات الخدام» بيتقرأ بباسورد أمناء الخدمة مش بباسورد الأدمن.
   قبل كده كانت النسخة بتنزل ناقصة القسم ده في صمت لو الصفحة مااتفتحتش في نفس الجلسة. */
function bkStart(allowPartial){
if(!MEM.amPass && !allowPartial){ bkAskPass(); return; }
bkCollect(!!allowPartial);
}
function bkCurYM(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
function bkAskPass(){
modal('<h2>نسخة كاملة محتاجة باسورد أمناء الخدمة</h2>' +
'<p class="lead" style="margin-top:8px">قسم «اجتماعات الخدام» بيتقرأ بباسورد أمناء الخدمة (الجوكر)، مش بباسورد الأدمن. من غيره النسخة بتنزل ناقصة القسم ده — ومش هتنفع ترجّع بيها الاجتماعات بعدين.</p>' +
'<div class="field" id="bkp-f"><label for="bkp-p">باسورد أمناء الخدمة</label><input id="bkp-p" type="password" autocomplete="off"><div class="errmsg">الباسورد غلط</div></div>' +
'<div class="row" style="margin-top:14px;gap:9px;flex-wrap:wrap">' +
'<button class="btn primary" id="bkp-ok">افتح وكمّل النسخة</button>' +
'<button class="btn ghost" id="bkp-skip">نسخة من غير القسم ده</button>' +
'</div>');
var inp = document.querySelector('#bkp-p'), okb = document.querySelector('#bkp-ok'), sk = document.querySelector('#bkp-skip');
var fld = document.querySelector('#bkp-f');
function err(m){ var e = document.querySelector('#bkp-f .errmsg'); if(e) e.textContent = m; if(fld) fld.classList.add('err'); }
function go(){
var v = (inp && inp.value || '').trim();
if(!v){ err('اكتب الباسورد'); return; }
if(fld) fld.classList.remove('err');
okb.disabled = true; okb.textContent = 'بيتأكد…';
adminUnlockCall(ADM_STAGE === 'prep' ? 'prep' : 'primary', v, 8).then(function(res){
if(!res || !res.ok || !res.token){ okb.disabled = false; okb.textContent = 'افتح وكمّل النسخة'; err((window.__SSA && window.__SSA.gateErr) ? window.__SSA.gateErr(res, 'الباسورد غلط') : 'الباسورد غلط'); return; }
/* تأكيد إن التصريح بيفتح الاجتماعات فعلًا قبل ما نبني عليه النسخة */
rpc('sv_meet_get', { p_code: (servant() || {}).code, p_pass: res.token, p_ym: bkCurYM() }).then(function(r){
if(!r || !r.ok){ okb.disabled = false; okb.textContent = 'افتح وكمّل النسخة'; err('التصريح ده مش بيفتح اجتماعات الخدام'); return; }
MEM.amPass = res.token;
/* fx216: نفس السطر الناقص — من غيره admin_data بيمشي بالتوكن المنتهي والنسخة تفشل */
A.ADMIN_TOKS[ADM_STAGE] = res.token; A.ADMIN_TOK = res.token; A.ADMIN_TOK_AT = Date.now();
try{ adminTokStart(); admSave(); }catch(e){}
try{ if(window.__SSA && window.__SSA.amPassSet) window.__SSA.amPassSet(res.token); }catch(e){}
closeModal();
toast('اتفتح — بنجهّز النسخة الكاملة');
bkCollect(false);
}).catch(function(){ okb.disabled = false; okb.textContent = 'افتح وكمّل النسخة'; err('مش قادر أتأكد من الباسورد — جرّب تاني'); });
}).catch(function(){ okb.disabled = false; okb.textContent = 'افتح وكمّل النسخة'; err('مش قادر أتأكد من الباسورد — جرّب تاني'); });
}
if(okb) okb.onclick = go;
if(inp) inp.onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); go(); } };
if(sk) sk.onclick = function(){
closeModal();
askConfirm('نسخة ناقصة', 'النسخة هتنزل من غير «اجتماعات الخدام» — القسم ده محتاج باسورد أمناء الخدمة. لو محتاج نسخة كاملة، اقفل الرسالة دي وابدأ النسخة من جديد واكتب الباسورد. تكمل ناقصة؟', 'نزّلها ناقصة', function(){ bkCollect(true); });
};
}
function bkCollect(partial){
var btn = $('#adm-backup');
/* مؤشر تقدّم: التصدير بياخد لحد دقيقة على البيانات الحقيقية، فمن غير مؤشر بيبان واقف.
   الأرقام تقديرية على مراحل معروفة (فصول → اجتماعات → أرشيف → بناء الملف)، مش وهمية:
   كل خطوة بتتحدّث لما الخطوة اللي قبلها تخلص فعلًا. */
var progEl = document.getElementById('adm-bk-prog');
var barEl = document.getElementById('adm-bk-bar');
var txtEl = document.getElementById('adm-bk-txt');
function bkProg(pct, txt){
  try{
    if(progEl) progEl.hidden = false;
    if(barEl) barEl.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if(txtEl) txtEl.textContent = txt || '';
  }catch(e){}
}
/* فشل: الشرايط بتفضل عند آخر نسبة (مش ١٠٠٪) وبتتحول أحمر، ومفيش كلمة «خلصت» —
   المؤشر ميقولش نجاح والتوست بيقول فشل في نفس اللحظة. */
function bkProgFail(msg){
  try{
    if(progEl) progEl.hidden = false;
    if(barEl) barEl.style.background = '#a33a2f';
    if(txtEl) txtEl.textContent = msg || 'النسخة ما نزلتش';
    setTimeout(function(){ try{ if(progEl) progEl.hidden = true; if(barEl){ barEl.style.background = '#2f6b46'; } }catch(e){} }, 6000);
  }catch(e){}
}
function bkProgDone(){
  try{
    if(barEl) barEl.style.width = '100%';
    if(txtEl) txtEl.textContent = 'خلصت';
    setTimeout(function(){ try{ if(progEl) progEl.hidden = true; if(barEl) barEl.style.width='0%'; }catch(e){} }, 1600);
  }catch(e){}
}
/* fx205: من غير تصريح صالح مفيش أي فصول هترجع — بنطلب الباسورد الأول ونكمّل في نفس الضغطة */
if(!stageTok(ADM_STAGE)){
  admAskPass(admAuthHost('adm-bk'), ADM_STAGE, 'محتاج باسورد الأدمن عشان تعمل النسخة', function(){ bkCollect(partial); });
  return;
}
bkProg(5, 'بجهّز النسخة…');
if(btn){ btn.disabled = true; btn.textContent = 'بنجهّز نسخة ' + admStageName() + '…'; }
function done(){ if(btn){ btn.disabled = false; btn.textContent = 'نسخة مرحلة ' + admStageName() + ' (ملف)'; } }
/* fx203: النسخة بتاعة مرحلة الأدمن الحالية بس — قبل كده كانت بتطلب فصول كل المراحل
   بنفس تصريح المرحلة الحالية، ففصول إعدادي/ثانوي/جامعة بترجع مرفوضة والنسخة بتتوقف. */
function bkBuild(rows){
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
/* نسخة ناقصة أخطر من مفيش نسخة: لو أي فصل ما رجعش، مننزّلش الملف خالص */
var badN = 0;
(rows || []).forEach(function(r){ if(r && !isDemoClass(r.cls) && !r.data) badN++; });
if(badN){
  var badNames = (rows || []).filter(function(r){ return r && !isDemoClass(r.cls) && !r.data; }).map(function(r){
    var nm = ''; try{ nm = (classInfo(r.cls) || {}).name || r.cls; }catch(e){ nm = r.cls; }
    if(r.sec === 'boys') nm += ' — أولاد'; else if(r.sec === 'girls') nm += ' — بنات';
    return nm;
  });
  if(admAllRejected(rows)){
    /* كل الفصول مرفوضة = التصريح مش صالح، مش مشكلة نت ولا فصول ناقصة */
    done();
    bkProgFail('النسخة ما نزلتش — تصريح الأدمن انتهى');
    admAskPass(admAuthHost('adm-bk'), ADM_STAGE, 'تصريح الأدمن انتهى — ادخل باسورد الأدمن تاني', function(){ bkCollect(partial); });
    return;
  }
  done(); bkProgFail('النسخة ما نزلتش — ' + clsCountTxt(badN) + ' ما رجعش: ' + badNames.join(' · '));
  toast('نسخة ' + admStageName() + ' مش هتتنزّل ناقصة — ' + clsCountTxt(badN) + ' ما رجعش (' + badNames.slice(0,3).join(' · ') + (badNames.length > 3 ? ' …' : '') + '). جرّب تاني.');
  return;
}
bkProg(35, 'اتقرأ ' + ar(read) + ' قسم — بقرأ الخدام والسجل…');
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
var jx = [], msFail = 0, msMonths = 0, arFail = 0, _msDone = 0;
function lastMonths(n){
var out = [], d = new Date();
for(var i = 0; i < n; i++){ var dd = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(dd.getFullYear() + '-' + p2(dd.getMonth() + 1)); }
return out;
}
var svc = (servant() || {}).code, amP = MEM.amPass || '';
var needAmeen = false;
/* fx213: التصريح بيتجدد كل ساعة (exp بيرجع من السيرفر)، فتصريح قديم في الذاكرة بيخلّي
   الـ١٢ شهر كلهم يرفضوا والكارت يقول «فشل». بنجرّب نداء واحد الأول، ولو مش صالح
   بنطلب كود أمناء الخدمة على طول بدل ١٢ نداء فاشل. */
if(amP){
var months = lastMonths(12);
msMonths = months.length;
jx.push(rpc('sv_meet_get', { p_code: svc, p_pass: amP, p_ym: bkCurYM() }).then(function(pr){
if(!pr || !pr.ok || !pr.tok){ amP = ''; MEM.amPass = ''; msMonths = 0; needAmeen = true; return; }
return Promise.all(months.map(function(m){
return rpc('sv_meet_get', { p_code: svc, p_pass: amP, p_ym: m }).then(function(r){
_msDone++; bkProg(35 + Math.round(35 * _msDone / months.length), 'اجتماعات الخدام ' + ar(_msDone) + ' من ' + ar(months.length) + '…');
if(r && r.ok && r.rows){
dump.sv_meet = dump.sv_meet || [];
r.rows.forEach(function(x){ dump.sv_meet.push({ ym: m, sid: x.sid, item: x.item, box: x.box }); });
} else { msFail++; }
}).catch(function(){ msFail++; });
}));
}).catch(function(){ amP = ''; MEM.amPass = ''; msMonths = 0; needAmeen = true; }));
}
jx.push(rpc('archive_list', { p_admin: adminPass() }).then(function(l){
if(Array.isArray(l)) dump.archive = l; else arFail = 1;
}).catch(function(){ arFail = 1; }));

return Promise.all(jx).then(function(){
/* fx213: كل شهور الاجتماعات مرفوضة = الكود اللي في الجلسة مش بيفتح القسم ده.
   بنطلبه ونعيد في نفس الضغطة، بدل «فشل في ١٢ من ١٢ شهر» اللي مش مفهومة. */
if((needAmeen || (amP && msMonths && msFail >= msMonths)) && !partial){
  MEM.amPass = '';
  done();
  bkProgFail('النسخة ما نزلتش — اجتماعات الخدام محتاجة كود أمناء الخدمة');
  admAskAmeen(admAuthHost('adm-bk'), 'اجتماعات الخدام محتاجة كود أمناء الخدمة', function(){ bkCollect(partial); });
  return;
}
/* الملف لازم يقول بنفسه إيه اللي مش جواه — عشان محدش يفتكره نسخة كاملة.
   (قبل كده كان بيتكتب بعد ما الملف اتنزّل، فكان بيطلع من غير القسم ده خالص) */
dump.not_included = [];
if(!amP) dump.not_included.push('النسخة نزلت بدون اجتماعات الخدام (محتاجة كود أمناء الخدمة)');
if(arFail) dump.not_included.push('الأرشيف — النداء فشل وقت التصدير');
if(msFail) dump.not_included.push('اجتماعات الخدام — ' + ar(msFail) + ' من ' + ar(msMonths) + ' شهر مش اتقرأوا (محتاج كود أمناء الخدمة)');
var _real0 = (rows || []).filter(function(r){ return r && !isDemoClass(r.cls); });
var _miss0 = _real0.filter(function(r){ return r.failed; }).length;
if(_miss0) dump.not_included.push('فصول مش اتقرأت: ' + ar(_miss0) + ' من ' + ar(_real0.length));
bkProg(72, 'الاجتماعات خلصت (' + ar((dump.sv_meet || []).length) + ' علامة) — بجهّز الملف…');
bkProg(92, 'ببني الملف (' + ar(read) + ' قسم)…');
download('نسخة-مدارس-الأحد-' + stageName(ADM_STAGE) + '-' + todayISO() + '.json', JSON.stringify(dump, null, 2), 'application/json');
done(); bkProgDone();
try{
localStorage.setItem('ss.lastBackup', JSON.stringify({
at: new Date().toISOString(), stage: ADM_STAGE, classes: read,
students: (dump.classes || []).reduce(function(a, c){ return a + ((c.students || []).length); }, 0),
notIncluded: (dump.not_included || []).length,
partial: !!(dump.not_included || []).length,
missing: (dump.not_included || []).slice(0, 4)
}));
}catch(e){}
/* الكارت لازم يتحدّث بعد النسخة — قبل كده كان بيفضل «معملتش نسخة» لحد ما الصفحة تتعاد */
bkRepaint();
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
}).catch(function(){ done(); bkProgFail('مش قادر أجيب النسخة — جرّب تاني'); toast('مش قادر أجيب النسخة — جرّب تاني'); });
}
/* fx205: محاولة تانية لوحده للفصول اللي ما رجعتش (نت موبايل بيسقط نداء من سبعة)
   — قبل ما نقول للمستخدم «ما نزلتش» ونخليه يعمل كل حاجة من الأول. */
function bkRead(attempt){
allClassData(function(rows){
var badR = 0;
(rows || []).forEach(function(r){ if(r && !isDemoClass(r.cls) && !r.data) badR++; });
if(badR && attempt < 1 && !admAllRejected(rows)){
bkProg(15, 'بحاول تاني في ' + clsCountTxt(badR) + ' ما رجعش…');
bkRead(attempt + 1);
return;
}
bkBuild(rows);
}, ADM_STAGE);
}
bkRead(0);
}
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
      else { toast('ماحصلش — اتأكد من باسورد الأدمن والنت'); }
      excRepaint();
      try{ renderClassSub(); }catch(e){}
    });
  });
  }
}catch(e){}
if($('#adm-backup2')) $('#adm-backup2').onclick = function(){ var b1 = $('#adm-backup'); if(b1 && b1.onclick) b1.onclick(); };
if($('#adm-restore')) rstWire();
if($('#adm-month')) $('#adm-month').onclick = function(){ location.hash = '#/admin/month'; };
/* الأرشيف: الصندوق بقى موجود في الصفحة، والقراءة بتتم أول ما المستخدم يفتحه — مش نداء زيادة في كل زيارة */
var _archOpen = $('#arch-open');
if(_archOpen) _archOpen.onclick = function(){
_archOpen.disabled = true; _archOpen.textContent = 'بيجيب الأرشيف…';
try{ archLoad(); }catch(e){}
try{ archPurgeInit(); }catch(e){}
setTimeout(function(){ _archOpen.disabled = false; _archOpen.textContent = 'حدّث القائمة'; }, 800);
};
recountFollowups();
try{ lockCardLoad(); }catch(e){}
}
/* ---------- الأرشيف: كل حذف بيتحفظ ٣٠ يوم ---------- */
var ARCH_KIND = { student:'مخدوم', servant:'خادم', weekly:'متابعة أسبوعية', followup:'افتقاد', attendance:'حضور' };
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
if(!list.length){ box2.innerHTML = '<div class="muted">الأرشيف فاضي — مفيش حاجة اتشالت في آخر ٣٠ يوم.</div>'; return; }
box2.innerHTML = list.map(function(a){
var ex = a && a.expires_at ? new Date(a.expires_at).getTime() : 0;
var days = ex ? Math.max(0, Math.floor((ex - Date.now()) / 86400000)) : 0;
return '<div class="archrow">' +
'<div class="archmain">' +
'<div class="archtop"><span class="chip">' + esc(ARCH_KIND[a.kind] || 'عنصر') + '</span><b>' + esc(a.label || '—') + '</b></div>' +
'<div class="muted archmeta">' + esc(a.class_code ? classInfo(a.class_code).name : '—') + ' — اتشال ' + esc(fmtDT(a.deleted_at)) + ' — ' + (days > 0 ? 'باقي ' + ar(days) + ' يوم' : 'آخر يوم') + '</div>' +
'</div>' +
((a.kind === 'attendance')
 ? '<div class="muted" style="font-size:11.5px;line-height:1.7;color:#8a5a00;max-width:200px;text-align:left">الحضور مش بيتسترجع من الأرشيف — الحضور بيتحسب تلقائي من المتابعة الأسبوعية. هيتمسح بعد ٣٠ يوم ومش هينفع يترجع.</div>'
 : '<button class="btn small" data-arch="' + esc(a.id) + '" data-n="' + esc(a.label || '') + '">رجّعه</button>') +
'</div>';
}).join('') +
'<div class="muted" style="margin-top:8px">اللي باقي له «آخر يوم» هيتمسح نهائي بعد آخر ٢٤ ساعة.</div>';
$$('#arch-box button[data-arch]').forEach(function(b){
b.onclick = function(){
var id = b.getAttribute('data-arch'), nm = b.getAttribute('data-n');
askConfirm('رجوع من الأرشيف', 'هترجّع ' + nm + ' زي ما كان؟', 'رجّعه', function(){
b.disabled = true; b.textContent = 'بيرجّع…';
/* مهلة زي مسار تحميل الأدمن: لو السيرفر سكت خالص، الزر مايفضلش عالق على «بيرجّع…»
   للأبد — بنرجّعه ونقول للمستخدم إن النداء مارجعش، والصف بيفضل في الأرشيف. */
var _rsDone = false;
var _rsWatch = setTimeout(function(){
  if(_rsDone) return;
  _rsDone = true;
  b.disabled = false; b.textContent = 'رجّعه';
  toast('مش قادر أوصل للموقع — جرّب تاني');
}, 13000);
rpc('archive_restore', { p_admin:adminPass(), p_id:Number(id) }).then(function(r){
if(_rsDone) return;
_rsDone = true; clearTimeout(_rsWatch);
if(r && r.ok === true){
  toast('رجع'); renderAdmin();
  /* القايمة لازم ترسم نفسها بعد الاسترجاع — قبل كده كانت تفضل «لسه مفتحتش القائمة» فتبان كأن الأرشيف اتمسح */
  setTimeout(function(){
    try{
      var ob = document.getElementById('arch-open'); if(ob) ob.textContent = 'حدّث القائمة';
      archLoad();
    }catch(e){}
  }, 450);
  return;
}
b.disabled = false; b.textContent = 'رجّعه';
toast(srvErr(r, 'ماحصلش — جرّب تاني'));
}).catch(function(err){
if(_rsDone) return;
_rsDone = true; clearTimeout(_rsWatch);
b.disabled = false; b.textContent = 'رجّعه'; toast(errMsg(err)); });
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
function stageTok(stage){ if(!stage) return adminPass(); return A.ADMIN_TOKS[stage] || null; }
function allClassData(cb, stage, onRow){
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
/* رد مش شكل بيانات فصل (خطأ/توكن بايظ) = فشل تحميل، مش فصل فاضي */
/* fx205: بنفرّق بين «السيرفر رفض التصريح» (بيرجع null) و«الرد مش شكل بيانات» و«النت فصل» —
   عشان الرسالة تقول للمستخدم الحقيقة بدل «فصول ما رجعش» وهي محتاجة باسورد. */
out[idx] = classPayloadOk(d) ? { cls:cc, sec:sc, data:d }
  : { cls:cc, sec:sc, data:null, failed:1, why:((d === null || d === undefined) ? 'reject' : 'shape') };
}).catch(function(){
out[idx] = { cls:cc, sec:sc, data:null, failed:1, why:'net' };
}).then(function(){
done++;
/* fx204: اللي بيرسم ممكن يعرض الأرقام اللي وصلت على طول بدل ما يستنى الكل */
if(onRow){ try{ onRow(out, done, combos.length); }catch(e){} }
if(done >= combos.length) cb(out);
});
});
}
function isDemoClass(c){ return String(c || '') === 'demo'; }
/* صيغة عربية صحيحة لعدد الفصول: فصل واحد / فصلين / N فصول */
function clsCountTxt(n){ n = +n || 0; if(n === 1) return 'فصل واحد'; if(n === 2) return 'فصلين'; if(n <= 10) return ar(n) + ' فصول'; return ar(n) + ' فصل'; }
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
}, (stage || ADM_STAGE));   /* fx206: لو حد نده من غير مرحلة، ناخد مرحلة الأدمن الحالية مش «ابتدائي» على العميان */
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
units.push({ t:'block', html: '<p class="rnote">مفيش غياب متسجل في الفترة دي </p>' });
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
'function rPrint(){try{ if(window.AndroidHost && typeof window.AndroidHost.print==="function"){ window.AndroidHost.print(); return; } }catch(e){} try{ window.print(); }catch(e){} }' +
'window.rPrint=rPrint;' +
'window.addEventListener("load",function(){setTimeout(function(){try{if(!(window.AndroidHost && typeof window.AndroidHost.print==="function"))window.print()}catch(e){}},450)});})();';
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
'<button class="rbtn" type="button" onclick="rPrint()">طباعة / حفظ PDF</button>' +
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
/* fx207: لو المتصفح منع النافذة الجديدة، التقرير بيتفتح **في نفس التاب** —
   بلينك blob (تاريخ المتصفح بيرجع بيه للموقع) ولو ده اتمنع برضه، document.write.
   قبل كده كان الزرار بيحاول window.open تاني، فالمستخدم كان بيقف على «المتصفح منع». */
var _rptHtml = '';
function rptSameTab(html){
  try{
    var b = new Blob([html], { type: 'text/html;charset=utf-8' });
    var u = URL.createObjectURL(b);
    location.href = u;
    setTimeout(function(){ try{ URL.revokeObjectURL(u); }catch(e){} }, 120000);
    return true;
  }catch(e){}
  try{ document.open(); document.write(html); document.close(); return true; }catch(e2){ return false; }
}
function reportFallback(html, title){
  _rptHtml = html;
  modal('<h2>' + esc(title || 'التقرير جاهز') + '</h2>' +
    '<p class="lead" style="margin-top:8px">المتصفح منع فتح نافذة الطباعة. التقرير جاهز — دوس الزرار وهيتفتح هنا في نفس الصفحة، وتقدر تطبعه أو تحفظه PDF من زرار الطباعة اللي جواه.</p>' +
    '<div class="row" style="margin-top:16px;gap:9px;flex-wrap:wrap"><button class="btn primary" id="rp-same">افتح التقرير هنا</button>' +
    '<button class="btn ghost" id="rp-open">جرّب نافذة جديدة</button>' +
    '<button class="btn ghost" id="rp-cancel">إلغاء</button></div>');
  var sb = $('#rp-same'), ob = $('#rp-open'), cb = $('#rp-cancel');
  if(sb) sb.onclick = function(){
    closeModal();
    if(!rptSameTab(_rptHtml)) toast('مش قادر أفتح التقرير هنا — جرّب من متصفح تاني');
  };
  if(ob) ob.onclick = function(){
    var nw = null;
    try{ nw = window.open('', '_blank'); }catch(e){ nw = null; }
    if(!nw){ toast('المتصفح منع النافذة — استخدم «افتح التقرير هنا»'); return; }
    try{ nw.document.open(); nw.document.write(_rptHtml); nw.document.close(); closeModal(); }catch(e){ toast('مش قادر أكتب في النافذة — استخدم «افتح التقرير هنا»'); }
  };
  if(cb) cb.onclick = function(){ closeModal(); };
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
  rows.push('<tr class="tot"><td class="n">نسبة الشهر</td><td class="mb-dash">—</td>' +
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
  if(noFol) bits.push('وفيه <b>' + mbAr(noFol) + '</b> جمعة/قسم متسجل فيها الحضور من غير تسجيل افتقاد.');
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
    '</div>' +
    '<div class="mb-note">«المخدومين المسجلين» = عدد المخدومين المسجلين في الخدمة. نسبة الشهر بتتحسب على مجموع المسجلين في الجمعات، مش على الرقم ده.</div>' });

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
    '• في جدول الجمعات صفّين تحت: «إجمالي الشهر» بيجمع أعداد الجمعات، و«نسبة الشهر» بيحط نسبة الشهر نفسها (مجموع الحضور ÷ مجموع المسجلين) — المجموع والنسبة مش في نفس الصف. متوسط نسب الجمعات لوحده مكتوب في الكارت فوق باسم «متوسط الجمعات».<br>' +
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
      units.push({ t: 'block', html: '<div class="mb-foot-note"><b>الفاضي = غايب.</b> عمود القداس بيعد علامة «قداس»، وعمود الخدمة بيعد علامة «خدمة» — و«خدمة» هي الحضور في تقرير الحضور والغياب. أي جمعة فيها تسجيل ومفيش فيها ولا علامة قداس بتطلع نسبة القداس 0%.<br>«إجمالي الشهر» بيجمع أعداد الجمعات، و«نسبة الشهر» بيحط نسبة الشهر نفسها (مجموع الحضور ÷ مجموع المسجلين). عمود الافتقاد بيعد أطفال مختلفين في الشهر.' + (at.partial ? ' * الجمعة دي متسجلة في قسم واحد بس، فالنسبة عليها لوحدها.' : '') + '</div>' });
    }
    cl.sections.forEach(function(sec){
      var title = cl.split ? (mbSecName(sec.sec) + ' · ' + kidN(sec.students.length, mbAr)) : 'ملخص حضور الجمعات';
      var kids = mbKids([sec]);
      units.push({ t: 'block', html: '<h3 class="mb-h3">' + mbEsc(title) + '<i>' + (cl.split ? cl.name : '') + '</i></h3>', keep: true });
      var t2 = mbAttTable(sec.days, sec.roll, sec.students.length, kids, { multi: false });
      units.push({ t: 'table', head: t2.head, rows: t2.rows, min: 3 });
      units.push({ t: 'block', html: '<div class="mb-foot-note"><b>الفاضي = غايب.</b> عمود القداس بيعد علامة «قداس»، وعمود الخدمة بيعد علامة «خدمة» — و«خدمة» هي الحضور في تقرير الحضور والغياب. أي جمعة فيها تسجيل ومفيش فيها ولا علامة قداس بتطلع نسبة القداس 0%.<br>«إجمالي الشهر» بيجمع أعداد الجمعات، و«نسبة الشهر» بيحط نسبة الشهر نفسها (مجموع الحضور ÷ مجموع المسجلين). عمود الافتقاد بيعد أطفال مختلفين في الشهر.</div>' });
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
    'function mPrint(){try{ if(window.AndroidHost && typeof window.AndroidHost.print==="function"){ window.AndroidHost.print(); return; } }catch(e){} try{ window.print(); }catch(e){ try{ if(window.AndroidHost && window.AndroidHost.toast){ window.AndroidHost.toast("الطباعة مش متاحة هنا — استخدم زرار المشاركة وحفظ PDF"); } }catch(e2){} } }' +
    'window.mPrint=mPrint;' +
    (meta.noAutoPrint ? '' : 'setTimeout(function(){try{ if(!(window.AndroidHost && typeof window.AndroidHost.print==="function")) { window.print(); } }catch(e){}},80)') +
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
    /* fx209: زرار طباعة ظاهر جوه الصفحة — قبل كده الصفحة كانت بتطبع لوحدها بس، وجوه الـAPK مكنتش بتطبع خالص */
    + '.mbtn{position:fixed;inset-block-start:6mm;inset-inline-start:6mm;z-index:9;background:#1f4f8b;color:#fff;border:0;border-radius:3mm;padding:3mm 5mm;font:700 13px Cairo,system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
    + '@media screen and (max-width:820px){.mbtn{position:sticky;top:0;margin:8px auto;display:block;width:calc(100% - 24px)}}'
    + '@media print{.mbtn{display:none!important}}'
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
    '<style>' + css + '</style></head><body>' +
    '<button class="mbtn" type="button" onclick="mPrint()">طباعة / حفظ PDF</button>' +
    '<div class="mbwrap" id="rroot"></div>' +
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
      out.push('<div class="banner wine" style="margin:10px 0"><span></span><div><b>قبل ما تطبع:</b> ' +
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
  var cur = curYM();
  if(cur < MB_FIRST_YM) cur = MB_FIRST_YM;
  var ymv = ymPage('mb');
  if(ymv < MB_FIRST_YM) ymv = MB_FIRST_YM;
  var moOpts = mbMonthOpts(ymv.slice(0, 4), ymv.slice(5, 7));
  var ys = '';
  for(var y = 2026; y <= 2030; y++){ ys += '<option value="' + y + '"' + (String(y) === ymv.slice(0, 4) ? ' selected' : '') + '>' + ar(y) + '</option>'; }
  app.innerHTML =
    '<div class="row between"><h1 style="margin:0">ملخص الشهر</h1>' +
    '<a class="btn small ghost" href="#/admin">رجوع للأدمن</a></div>' +
    '<div class="row" style="gap:8px;margin-top:10px"><button class="btn small" id="mbp-s1" type="button">ابتدائي</button><button class="btn small" id="mbp-s2" type="button">إعدادي</button></div>' +
    '<div class="card" style="margin-top:12px">' +
    '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">' +
    '<div class="field" style="margin:0;min-width:150px"><label>الشهر</label><select id="mbp-m">' + moOpts + '</select></div>' +
    '<div class="field" style="margin:0;min-width:110px"><label>السنة</label><select id="mbp-y">' + ys + '</select></div>' +
    '<button class="btn primary" id="mbp-print" type="button" disabled>طباعة / PDF</button>' +
    '</div>' +
    '<div class="muted" style="margin-top:6px;font-size:11.5px">التقارير متاحة من ديسمبر ٢٠٢٦ — بداية الموقع (مفيش بيانات قبل كده).</div>' +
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
        ? 'الشهر ده لسه مفيش فيه جمعات للمرحلة عدّت.'
        : 'مفيش تسجيل حضور في الشهر ده.';
      var body = !nf
        ? 'التقرير بيحسب الجمعات اللي عدّت لحد النهارده بس. لو الشهر لسه ما بدأش أو الجمعات لسه جاية، مفيش حاجة تتطبع — ارجع للشهر ده بعد أول جمعة.'
        : 'فيه ' + friCountTxt(nf) + ' للمرحلة عدّت في الشهر ده، بس مفيش أي تسجيل حضور محفوظ فيها. ده مش معناه إن الحضور صفر — معناه إن الجمعات ما اتسجلتش. سجّل حضور جمعة واحدة على الأقل وبعدها التقرير هيطلع كامل.';
      box.innerHTML = '<div class="card empty">' +
        '<div style="margin-bottom:8px"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="4.6" width="17.6" height="16" rx="2.6" fill="#f4efe2" stroke="#c9bda3" stroke-width="1.4"/><path d="M3.2 9.4h17.6M8 2.8v3.4M16 2.8v3.4" stroke="#c9bda3" stroke-width="1.4" stroke-linecap="round"/><path d="M7.6 13.4h3.2M7.6 17h6.8" stroke="#b5ab98" stroke-width="1.6" stroke-linecap="round"/></svg></div>' +
        '<b>' + head + '</b>' +
        '<div class="muted" style="margin-top:6px;line-height:1.9">' + body + '</div>' +
        '<div class="muted" style="margin-top:8px">الشهر المختار: <b>' + mbEsc(MB_MONTHS[+rep.mo - 1] || '') + ' ' + ar(rep.y) + '</b></div></div>';
      hint.textContent = !nf ? 'مفيش جمعات للمرحلة عدّت في الشهر ده لحد النهارده، فمفيش تقرير يتطبع.' : 'الشهر ده مفيهوش تسجيل حضور، فمفيش تقرير يتطبع.';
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
          A.ADMIN_TOKS[stg] = res.token; A.ADMIN_TOK = res.token; A.ADMIN_TOK_AT = Date.now();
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
    MEM.mbMonth = wy + '-' + want; ymPick('mb', MEM.mbMonth);
    if(!stageTok(MEM.mbStage)){ showGate(); return; }
    box.innerHTML = '<div class="muted">بيتجهّز…</div>';
    hint.textContent = 'بيحمّل بيانات الشهر…';
    pbtn.disabled = true;
    if(MEM.mbRows){ paint(monthlyData(MEM.mbRows, MEM.mbMonth, null, MEM.mbStage)); return; }
    allClassData(function(rows){
      var got = rows || [];
      /* أي فصل ما رجعش (فشل نداء أو رد مش شكل بيانات) = التقرير ما يتعرضش ناقص */
      var bad = [];
      for(var kb = 0; kb < got.length; kb++){ if(!got[kb] || !got[kb].data) bad.push(got[kb] || {}); }
      if(bad.length){
        MEM.mbRows = null;
        pbtn.disabled = true;
        var badNames = [];
        for(var kn = 0; kn < bad.length; kn++){
          var nm = (mbClassName(bad[kn].cls) || bad[kn].cls || 'فصل') + (bad[kn].sec ? ' · ' + mbSecName(bad[kn].sec) : '');
          if(badNames.indexOf(nm) < 0) badNames.push(nm);
        }
        box.innerHTML = '<div class="card empty">' +
          '<div style="font-size:17px;font-weight:800;color:#1f2a37;margin-bottom:8px">بيانات ' + clsCountTxt(bad.length) + ' مش رجعت</div>' +
          '<div class="muted" style="margin-bottom:14px">' + esc(badNames.join(' — ')) + ' — التقرير مش هيتعرض ناقص عشان الأرقام ما تطلعش غلط.</div>' +
          '<button class="btn primary" type="button" id="mbp-retry">جرّب تاني</button>' +
          '<div style="margin-top:10px"><button class="btn small ghost" type="button" id="mbp-regate">ادخل باسورد ' + esc(stageLabel()) + '</button></div>' +
          '</div>';
        hint.textContent = 'بيانات ' + clsCountTxt(bad.length) + ' مش رجعت — جرّب تاني.';
        var rb = document.getElementById('mbp-retry'); if(rb) rb.onclick = function(){ load(); };
        var rg = document.getElementById('mbp-regate'); if(rg) rg.onclick = function(){ MEM.mbRows = null; showGate(); };
        return;
      }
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
  stageKey = stageKey || MEM.mbStage || ADM_STAGE;   /* fx206: من غير مرحلة الطلب بيروح لكل المراحل */
  var w = null;
  try{ w = window.open('', '_blank'); }catch(e){ w = null; }
  if(w){
    try{
      w.document.open();
      w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>بيتجهّز التقرير…</title><style>body{font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;background:#f7f4ec;color:#22303f;margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.b{padding:26px 20px}.sp{width:34px;height:34px;margin:0 auto 16px;border:4px solid #e2dbc9;border-top-color:#1f4f8b;border-radius:50%;animation:r 1s linear infinite}@keyframes r{to{transform:rotate(360deg)}}p{margin:0;font-size:15px;font-weight:700;line-height:1.9}</style></head><body><div class="b"><div class="sp"></div><p>بيتجهّز التقرير…</p><p style="font-size:12.5px;font-weight:600;color:#6b6353">استنى لحد ما البيانات تجهز، وبعدها هتلاقي زرار الطباعة.</p></div></body></html>');
      w.document.close();
    }catch(e){}
  } else { toast('المتصفح منع فتح النافذة — التقرير هيتفتح هنا'); }
  allClassData(function(rows){
    var rep = monthlyData(rows || [], ymv, null, stageKey);
    var by = (servant() || {}).name || 'مشرف الموقع';
    var html = monthlyDocHtml(rep, { by: by, at: new Date() });
    if(w && !w.closed){ w.document.open(); w.document.write(html); w.document.close(); return; }
    /* fx207: النافذة اتمنعت — التقرير بيتفتح في نفس التاب بدل رسالة وخلاص */
    reportFallback(html, 'ملخص الشهر جاهز');
  }, stageKey);
}
/* ===== MB REPORT END ===== */
/* ===== fx218: النسخة الكاملة للموقع — بتتبني من صفحة «الإدارة» =====
   نسخة واحدة فيها كل المراحل (اللي ليها تصريح في الجلسة) + الخدام + اجتماعات الخدام
   + الأرشيف + إعدادات الموقع. الصور مش جوه النسخة — مساراتها بس.
   أي مرحلة مقفولة بتتكتب بالاسم في الشاشة وفي الملف، والملف ينزل بالباقي. */
var BK_ALL_RUN = false;
var BK_ALL_KEYS = ['maintenance', 'student_gender_v1', 'exceptional_fridays', 'site_ui_v1'];
function bkAllTok(){
  try{ return (ADMIN_TOKS && (ADMIN_TOKS[ADM_STAGE] || ADMIN_TOKS.primary)) || MEM.amPass || null; }
  catch(e){ return null; }
}
function bkAllPaint(host, pct, txt){
  try{
    var pr = host.querySelector('#bk-all-prog'), bar = host.querySelector('#bk-all-bar'), t = host.querySelector('#bk-all-txt');
    if(pr) pr.hidden = false;
    if(bar) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if(t) t.textContent = txt || '';
  }catch(e){}
}
function bkAllCard(host){
  if(!host) return;
  host.innerHTML =
    '<div class="card" id="bk-all-card" style="padding:14px 16px">' +
    '<div style="font-size:15px;font-weight:800;margin-bottom:6px">نسخة الموقع الكاملة</div>' +
    '<div class="muted" style="font-size:12px;line-height:1.8">نسخة واحدة فيها كل المراحل والفصول والمخدومين والمتابعة والافتقار والحضور والخدام، ومعاهم أمناء الخدمة واجتماعاتهم والأرشيف وإعدادات الموقع. الصور مش جوه النسخة — مساراتها بس.</div>' +
    '<div id="bk-all-prog" hidden style="margin-top:10px"><div style="height:8px;background:#e8e2d4;border-radius:99px;overflow:hidden"><div id="bk-all-bar" style="height:8px;width:0%;background:#2f6b46;transition:width .2s"></div></div><div class="muted" id="bk-all-txt" style="font-size:12px;margin-top:6px"></div></div>' +
    '<button class="btn primary" id="bk-all-go" type="button" style="margin-top:10px;width:100%">نزّل نسخة الموقع الكاملة</button>' +
    '<div class="muted" id="bk-all-msg" style="font-size:12px;margin-top:8px"></div>' +
    '</div>';
  var go = host.querySelector('#bk-all-go');
  if(go) go.onclick = function(){ bkAllGo(host); };
}
function bkAllGo(host){
  if(!host || BK_ALL_RUN) return;
  var tok = bkAllTok();
  if(!tok){
    admAskAmeen(host, 'النسخة الكاملة محتاجة باسورد أمناء الخدمة', function(){ bkAllCard(host); bkAllGo(host); });
    return;
  }
  BK_ALL_RUN = true;
  var go = host.querySelector('#bk-all-go'), msg = host.querySelector('#bk-all-msg');
  if(go){ go.disabled = true; go.textContent = 'بجمع البيانات…'; }
  if(msg) msg.textContent = '';
  var dump = { app: 'madaraesalahad', kind: 'site-backup', v: 1, at: new Date().toISOString(),
    stages: {}, meetings: {}, archive: [], settings: {}, missing: [] };
  var stages = (typeof STAGES !== 'undefined' && STAGES) ? STAGES : [];
  var totalSteps = stages.length + 2;
  var step = 0;
  function nextStep(txt){ step++; bkAllPaint(host, Math.round(step * 90 / totalSteps), txt); }
  function fail(){ BK_ALL_RUN = false; if(go){ go.disabled = false; go.textContent = 'نزّل نسخة الموقع الكاملة'; } }
  function finish(){
    try{
      var body = JSON.stringify(dump, null, 2);
      download('نسخة-الموقع-الكامل-' + todayISO() + '.json', body, 'application/json');
      bkAllPaint(host, 100, 'خلصت');
      var missTxt = dump.missing.length ? (' — ناقص: ' + dump.missing.length) : '';
      if(msg) msg.textContent = 'النسخة اتنزّلت — ' + Math.round(body.length / 1048576 * 10) / 10 + ' ميجا' + missTxt;
      try{ console.info('site-backup', { bytes: body.length, missing: dump.missing }); }catch(_e){}
      toast('نسخة الموقع الكامل اتنزّلت' + missTxt);
    }catch(e){ try{ console.warn('bkAll finish', e); }catch(_e){} }
    fail();
  }
  /* ١) إعدادات الموقع */
  var setP = Promise.resolve();
  BK_ALL_KEYS.forEach(function(k){
    setP = setP.then(function(){
      return rpc('ss_setting', { p_key: k }).then(function(v){ dump.settings[k] = v; },
        function(){ dump.missing.push('إعداد ' + k + ' ما رجعش'); });
    });
  });
  setP.then(function(){
    nextStep('الإعدادات خلصت');
    /* ٢) المراحل واحدة ورا التانية */
    var p = Promise.resolve();
    stages.forEach(function(s){
      p = p.then(function(){
        var t = null; try{ t = ADMIN_TOKS[s.code]; }catch(e){ t = null; }
        if(!t){ dump.missing.push(s.name + ' — مقفولة: محتاجة باسورد المرحلة'); nextStep(s.name + ': مقفولة'); return; }
        bkAllPaint(host, Math.round(step * 90 / totalSteps), 'بجمع ' + s.name + '…');
        return rpc('admin_data', { p_admin: t }).then(function(d){
          if(!d){ dump.missing.push(s.name + ' — بيانات المرحلة ما رجعتش'); nextStep(s.name + ': فشلت'); return; }
          var st = { name: s.name, meta: d, classes: [] };
          dump.stages[s.code] = st;
          var combos = [];
          (CFG.classes || []).forEach(function(c){
            if((c.stage || 'primary') !== s.code) return;
            if(c.split && !c.mixReports){ (SECTIONS || []).forEach(function(sec){ combos.push([c.code, sec.code]); }); }
            else combos.push([c.code, null]);
          });
          var q = Promise.resolve();
          combos.forEach(function(pair){
            q = q.then(function(){
              return rpc('admin_class_view', secArg({ p_atok: t, p_class: pair[0], p_section: pair[1] })).then(function(d2){
                if(classPayloadOk(d2)) st.classes.push({ cls: pair[0], sec: pair[1], data: d2 });
                else dump.missing.push(s.name + ' / ' + pair[0] + (pair[1] ? (' ' + pair[1]) : '') + ' — ما رجعش');
              }, function(){ dump.missing.push(s.name + ' / ' + pair[0] + ' — النداء فشل'); });
            });
          });
          return q.then(function(){ nextStep(s.name + ': ' + st.classes.length + ' قسم'); });
        }, function(){ dump.missing.push(s.name + ' — بيانات المرحلة فشلت'); nextStep(s.name + ': فشلت'); });
      });
    });
    /* ٣) اجتماعات الخدام + الأرشيف */
    p = p.then(function(){
      var t = null; try{ t = ADMIN_TOKS[ADM_STAGE] || ADMIN_TOKS.primary; }catch(e){ t = null; }
      var svc = ''; try{ svc = (servant() || {}).code || ''; }catch(e){ svc = ''; }
      bkAllPaint(host, Math.round(step * 90 / totalSteps), 'بجمع اجتماعات الخدام…');
      var y = new Date().getFullYear();
      var q = Promise.resolve();
      for(var m = 1; m <= 12; m++){
        (function(mm){
          q = q.then(function(){
            var ym = y + '-' + ('0' + mm).slice(-2);
            return rpc('sv_meet_get', { p_code: svc, p_pass: t, p_ym: ym }).then(function(r){
              if(r && r.ok) dump.meetings[ym] = r.rows || r; else dump.missing.push('اجتماعات ' + ym + ' — ما رجعتش');
            }, function(){ dump.missing.push('اجتماعات ' + ym + ' — النداء فشل'); });
          });
        })(m);
      }
      return q.then(function(){
        return rpc('archive_list', { p_admin: t }).then(function(l){ dump.archive = l || []; },
          function(){ dump.missing.push('الأرشيف — النداء فشل'); });
      }).then(function(){ nextStep('الاجتماعات والأرشيف خلصوا'); });
    });
    p.then(finish, function(e){ try{ console.warn('bkAll', e); }catch(_e){} bkAllPaint(host, 0, 'مش قادر أجمع النسخة — جرّب تاني'); fail(); });
  }, function(){ bkAllPaint(host, 0, 'مش قادر أقرا الإعدادات — جرّب تاني'); fail(); });
}
/* اللي بيستخدمه app5 من برّه */
A.renderAdmin = renderAdmin;
A.paintAdmin = paintAdmin;
A.buildReport = buildReport;
A.allClassData = allClassData;
A.recountFollowups = recountFollowups;
A.bkCardHTML = bkCardHTML;
A.excRepaint = excRepaint;
A.cairoHuman = cairoHuman;
A.isSplitCls = isSplitCls;
A.mbLastWeekly = mbLastWeekly;
A.okTrue = okTrue;
A.ADM_CACHE_K = ADM_CACHE_K;
A.bkAllCard = bkAllCard;
A.adminReady = true;
})(window.__SSA);
