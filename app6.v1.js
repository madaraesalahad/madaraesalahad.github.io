
(function(){
var WA = '201206720833';
var KB = [];
(function(){
  var node = document.getElementById('ssbot-kb');
  if(node){ try{ KB = JSON.parse(node.textContent) || []; }catch(e){ KB = []; } }
})();
var STOP = {};
('عايز عاوز عايزه عاوزة محتاج محتاجه فين ازاي ازاى ايه اية ممكن لو سمحت يا من فضلك بتاع بخصوص كمان تاني تانى كده كدا يعني حضرتك برضه بردو طب وبعدين بعدين مين امتى ليه لانى علشان عشان امال').split(' ').forEach(function(w){ STOP[nb(w)] = 1; });
var PRE = ['وال','بال','كال','فال','ولل','ال','لل','و'];
var SUF = ['ها','هم','هن','كم','كن','نا','ين','ون','ات','ه','ك','ي'];

function nb(t){
  var s = String(t == null ? '' : t).toLowerCase();
  s = s.replace(/[\u0660-\u0669]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 1584); });
  s = s.replace(/[\u06F0-\u06F9]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 1728); });
  s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  s = s.replace(/[^\u0600-\u06FFa-z0-9]+/g, ' ');
  s = s.replace(/([\u0600-\u06FFa-z0-9])\1+/g, '$1');
  return s.replace(/\s+/g, ' ').trim();
}
function stem(w){
  var x = w, guard = 0, hit = false, i;
  while(guard++ < 2){
    hit = false;
    for(i = 0; i < PRE.length; i++){
      var p = PRE[i];
      if(x.length - p.length >= 3 && x.indexOf(p) === 0){ x = x.slice(p.length); hit = true; break; }
    }
    if(!hit) break;
  }
  guard = 0;
  while(guard++ < 2){
    hit = false;
    for(i = 0; i < SUF.length; i++){
      var suf = SUF[i];
      if(x.length - suf.length >= 3 && x.slice(-suf.length) === suf){ x = x.slice(0, x.length - suf.length); hit = true; break; }
    }
    if(!hit) break;
  }
  return x;
}
function lev(a, b){
  if(Math.abs(a.length - b.length) > 2) return 9;
  var prev = [], cur = [], i, j;
  for(j = 0; j <= b.length; j++) prev[j] = j;
  for(i = 1; i <= a.length; i++){
    cur = [i];
    for(j = 1; j <= b.length; j++){
      cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a.charAt(i-1) === b.charAt(j-1) ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

var NKB = KB.map(function(e, idx){
  var ks = (e.keywords || []).map(function(k){
    var n = nb(k);
    return {t: n, s: stem(n), nw: n.split(' ').length};
  });
  return {i: idx, id: e.id, title: e.title, answer: e.answer, steps: e.steps || [], k: ks};
});
var DF = {};
NKB.forEach(function(e){
  var seen = {};
  e.k.forEach(function(k){ k.t.split(' ').forEach(function(t){ seen[stem(t)] = 1; }); });
  Object.keys(seen).forEach(function(f){ DF[f] = (DF[f] || 0) + 1; });
});
function wt(t){
  var d = DF[t] || 1;
  return d <= 1 ? 10 : d <= 2 ? 8 : d <= 4 ? 6 : d <= 8 ? 4 : 2;
}

function match(q){
  var n = nb(q);
  var out = {entries: [], ranked: []};
  if(!n || !NKB.length) return out;
  var toks = [], raw = n.split(' ');
  for(var i = 0; i < raw.length; i++){
    var t = raw[i];
    if(t.length >= 2 && !STOP[t]){
      var s = stem(t);
      if(toks.indexOf(s) < 0) toks.push(s);
    }
  }
  var pad = ' ' + n + ' ', spad = ' ' + toks.join(' ') + ' ';
  var scored = NKB.map(function(e){
    var sc = 0, used = {}, done = {};
    e.k.forEach(function(k){
      var kst = '';
      if(k.nw > 1) kst = ' ' + k.t.split(' ').map(stem).join(' ') + ' ';
      if(k.nw > 1 && done[kst]) return;
      if(k.nw > 1 && (pad.indexOf(' ' + k.t + ' ') >= 0 || spad.indexOf(kst) >= 0)){
        done[kst] = 1;
        sc += 14 + 2 * k.nw;
        k.t.split(' ').forEach(function(pt){ used[stem(pt)] = 1; });
      } else if(k.nw > 1){
        var parts = k.t.split(' '), hit = 0, head = toks.indexOf(stem(parts[0])) >= 0;
        parts.forEach(function(pt){ if(toks.indexOf(stem(pt)) >= 0) hit++; });
        if(head && hit >= 2 && hit / parts.length >= 0.7) sc += 4 * hit;
      }
    });
    var singles = [];
    e.k.forEach(function(k){ if(k.nw === 1) singles.push(k); });
    toks.forEach(function(t){
      if(used[t]) return;
      var bw = 0;
      for(var j = 0; j < singles.length; j++){
        var k = singles[j], w = wt(k.s), v = 0;
        if(t === k.s) v = w;
        else if(k.s.length >= 4 && t.length > k.s.length && t.indexOf(k.s) === 0) v = Math.max(2, w - 2);
        else if(k.s.length >= 4 && k.s.indexOf(t) === 0 && t.length >= 4) v = Math.max(2, w - 3);
        else if(k.s.length >= 4 && t.length >= 4 && lev(t, k.s) <= 1) v = Math.max(2, w - 3);
        if(v > bw) bw = v;
      }
      sc += bw;
    });
    return {e: e, sc: sc};
  });
  scored.sort(function(a, b){ return (b.sc - a.sc) || (a.e.i - b.e.i); });
  out.ranked = scored.filter(function(x){ return x.sc > 0; });
  if(!scored.length) return out;
  var best = scored[0], second = scored[1] ? scored[1].sc : 0;
  if(best.sc >= 6 && (best.sc >= second * 1.2 || best.sc >= 20)){
    out.entries.push(best.e);
    if(second >= 6 && second >= best.sc * 0.8 && scored[1]) out.entries.push(scored[1].e);
  }
  out.best = best.sc; out.second = second;
  return out;
}

var FOLLOW = ['طب','وبعدين','بعدين','ليه','وليه','ازاي','ومن','منين','مين','يعني','اجيبه','اجيبها','اعمله','بتاعه','هو ده','وازاي','طب ازاي','لو سمحت','تمام','يرجع','تاني'];
function isFollow(q){
  var n = nb(q), raw = n ? n.split(' ') : [], toks = [];
  for(var r = 0; r < raw.length; r++){
    var t = raw[r];
    var st = stem(t);
    if(t.length >= 2 && !STOP[t] && !STOP[st]) toks.push(st);
  }
  /* الاستكمال مش بالطول: لازم يكون السؤال مفيهوش موضوع جديد + فيه إشارة وصل.
     سؤال قصير فيه كلمة معنى (زي «فين التقارير») ده سؤال جديد، مش تكملة. */
  if(toks.length >= 2) return false;
  if(!toks.length) return true;
  var lead = raw.length ? raw[0] : '';
  var conn = /^(و|ف|طب|طيب|وبعدين|بعدين|يعني|تمام|كمان|وكمان)$/.test(lead) ||
             /(هو ده|كده|كدا|بتاعه|بتاعها|تاني|تانى|كمان)/.test(n);
  return conn;
}
var SCOPE = 'أنا مساعد موقع مدارس الأحد بس 🙂 أقدر أساعدك في إيه؟\nالفصول والباسورد، كودك، المخدومين، الافتقاد، أو المتابعة الأسبوعية — اسأل وأنا أشرحلك.';
var ctx = {last: null};
var DEFPICKS = ['باسورد الفصل', 'الكود', 'إضافة مخدوم'];

var SMALL_TALK = [
  [/^(اهلا|أهلا|اهلين|أهلين|هلا|هاي|هالو|السلام عليكم|سلام عليكم|سلام|صباح الخير|مساء الخير)/, 'أهلًا بيك 👋 أنا مساعد مدارس الأحد. أقدر أساعدك في الفصول والباسورد، الكود، المخدومين، الافتقاد، المتابعة الأسبوعية، ولوحة الشرف. تحب تسأل عن إيه؟'],
  [/^(ازيك|إزيك|عامل ايه|عامل إيه|اخبارك|أخبارك|ازاي حالك|إزاي حالك)/, 'الحمد لله تمام 🙂 أنا هنا لو محتاج أي حاجة في موقع مدارس الأحد: فصول، كود، مخدومين، افتقاد، أو متابعة أسبوعية.'],
  [/^(شكرا|شكرًا|متشكر|متشكرة|تسلم|تسلمي|ميرسي|thanks|thank you)/, 'العفو 🌿 تحت أمرك في أي حاجة تخص الموقع.'],
  [/^(انت مين|إنت مين|مين انت|مين إنت|انت ايه|إنت إيه)/, 'أنا مساعد موقع مدارس الأحد — بجاوب على أسئلة الموقع وبساعدك في الفصول، الكود، المخدومين، الافتقاد والمتابعة الأسبوعية.']
];
function smallTalk(text){
  var n = String(text || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[!\u061F?.,،؛:]+/g, ' ').replace(/\s+/g, ' ').trim();
  if(!n) return null;
  for(var i = 0; i < SMALL_TALK.length; i++){
    if(SMALL_TALK[i][0].test(n)) return SMALL_TALK[i][1];
  }
  return null;
}
/* ---------- أسئلة الباسورد والكود ---------- */
var PASS_ASK = 'أهلًا بيك 🙏 أنهي باسورد محتاجه بالظبط؟\n' +
  'لو باسورد الفصل، ده مع كيرلس — كلمه وهو هيبعتهولك.\n' +
  'ولو باسورد الإضافة (بتاع إضافة مخدوم جديد)، ده مع اللي ماسك كشكول الفصل بس.\n' +
  'ولو كودك الشخصي، كلم كيرلس وهو هيقولك كودك كام.\n' +
  'قولي أنهي واحد فيهم وأنا أشرحلك خطوة خطوة.';
var PASS_PICKS = ['باسورد الفصل', 'باسورد الإضافة', 'كودي'];
function passTopic(text){
  var n = nb(text);
  if(!n) return false;
  if(/(باسورد|كلمه السر|password)/.test(n)) return true;
  return /(^| )(كود|كودي|كودك|كودنا|الكود|اكواد|الاكواد)( |$)/.test(n);
}
function passGeneral(text){
  var n = nb(text);
  if(!n) return false;
  var pass = /(باسورد|كلمه السر|password)/.test(n);
  var code = /(^| )(كود|اكواد|الاكواد)( |$)/.test(n);
  var myCode = /(^| )(كودي|كودك|كودنا|الكود)( |$)/.test(n);
  if(!pass && !code) return false;
  if(myCode && !pass) return false;
  if(/(فصل|فصول|خانه|خانة|قسم)/.test(n)) return false;
  if(/(اضاف|كشكول|تعديل)/.test(n)) return false;
  if(/(ادمن|جوكر|admin)/.test(n)) return false;
  if(/(نسي|ضاع|ضايع|فاكر|عارف|غلط|مش شغال|مش بيدخل|فين|فقدت|لاقي|دخول|افتح|اقفل|تغيير|اغير|بدل|جديد)/.test(n)) return false;
  return true;
}
function passKB(text){
  var n = nb(text);
  if(!n || !passTopic(n)) return null;
  function find(id){ for(var i = 0; i < NKB.length; i++){ if(NKB[i].id === id) return NKB[i]; } return null; }
  var isCode = /(^| )(كود|كودي|كودك|كودنا|الكود|اكواد|الاكواد)( |$)/.test(n);
  var isPass = /(باسورد|كلمه السر|password)/.test(n);
  var forgot = /(نسي|نسيت|ضاع|ضايع|فاكر|عارف|مش لاقي|فقدت)/.test(n);
  var wrong = /(غلط|مش شغال|مش بيدخل|مش صح|بيقول)/.test(n);
  var change = /(اغير|تغيير|بدل|جديد)/.test(n);
  var admin = /(ادمن|جوكر)/.test(n);
  var add = /(اضاف|كشكول|تعديل)/.test(n);
  var cls = /(فصل|فصول|خانه|خانة|قسم)/.test(n);
  if(isCode && !isPass){
    if(forgot) return find('kb-04');
    if(wrong) return find('kb-37');
    return find('kb-03');
  }
  if(change) return find('kb-45');
  if(admin) return find('kb-26');
  if(add) return find('kb-20');
  if(wrong) return find('kb-37');
  if(forgot) return find('kb-02');
  if(cls) return find('kb-01');
  if(isCode) return find('kb-03');
  return null;
}
function localAnswer(text){
  if(passGeneral(text)) return {text: PASS_ASK, ok: false, offtopic: false, noWa: true, picks: PASS_PICKS.slice(0, 3)};
  var pk = passKB(text);
  if(pk) return {text: pk.answer, ok: true, picks: []};
  var r = match(text);
  if(!passTopic(text) && ctx.last && isFollow(text) && (!r.entries.length || r.best < 8)){
    return {text: ctx.last.answer, ok: true, picks: [], cont: true};
  }
  if(r.entries.length === 1){
    ctx.last = r.entries[0];
    return {text: r.entries[0].answer, ok: true, picks: []};
  }
  if(r.entries.length > 1){
    ctx.last = r.entries[0];
    var a = r.entries[0], b = r.entries[1];
    return {text: a.answer + '\n\n— وكمان عن «' + b.title + '»:\n' + b.answer, ok: true, picks: []};
  }
  if(!passTopic(text) && ctx.last && isFollow(text)){
    return {text: ctx.last.answer, ok: true, picks: [], cont: true};
  }
  var picks = [], seen = {};
  r.ranked.slice(0, 3).forEach(function(x){
    if(!seen[x.e.title]){ seen[x.e.title] = 1; picks.push(x.e.title); }
  });
  DEFPICKS.forEach(function(l){
    if(picks.length < 3 && !seen[l]){ seen[l] = 1; picks.push(l); }
  });
  if(!r.ranked.length){
    return {text: SCOPE, ok: false, offtopic: true, picks: picks.slice(0, 3)};
  }
  return {text: 'ممكن توضّحلي أكتر؟ 🙂 عايز تعرف حاجة في فصلك، ولا عن المخدومين، ولا عن الافتقاد والمتابعة؟\nلو واحد من دول قريب من سؤالك، دوس عليه:', ok: false, picks: picks.slice(0, 3)};
}

var BOT_CFG = {endpoint: 'https://text.pollinations.ai/openai', key: '', model: 'openai'};
var hist = [];
var HIST_N = 2;
function buildMsgs(text, history){
  var r = match(text), ctxTxt = '';
  r.ranked.slice(0, 5).forEach(function(x){
    ctxTxt += '\n### ' + x.e.title + '\n' + x.e.answer + '\n';
  });
  var sys = 'أنت مساعد موقع مدارس الأحد لكنيسة العذراء مريم برك الخيام. بتتكلم مصري بسيط، ودود ومحترم: مش فصحى متكلفة ومش عامية سوقية.\nردودك قصيرة وطبيعية: جملة أو جملتين، وأقصى حاجة تلات جمل. لو الشرح محتاج خطوات، اكتبها في سطور قصيرة مرقّمة بدل ما تعمل محاضرة.\nاشرح لأي حد بيفهم بالراحة: خادم بيفتح فصله، أو والد بيدور على ابنه. لو السؤال بصيغة عامية أو بسيطة، افهم المقصود ورد من دليل الموقع بمثال من حياتهم.\nلو السؤال مش واضح، اسأل سؤال توضيحي واحد ودود (تقصد كذا ولا كذا؟) — مترفضش ومتقولش إنك مش فاهم.\nممنوع تبدأ ردك باعتذار أو رفض أو «مش واثق» أو «بره السياق» أو تحويل لكيرلس. لو الكلام بعيد خالص عن الموقع، رد بذوق في جملة: «أنا مساعد الموقع بس 🙂 أقدر أساعدك في إيه؟»\nلو حد سلّم أو شكرك أو قال كلمة عادية، رد إنساني قصير وبعدها اعرض المساعدة في نص جملة.\nمتقولش «كلّم كيرلس» غير كآخر حل، وبعد ما تكون شرحت اللي تعرفه.\nممنوع تخترع أي معلومة عن الخدمة أو المخدومين أو الأكواد أو الباسوردات أو أي بيانات؛ ولو المعلومة مش في دليل الموقع قول إنها مش موجودة في الدليل واسأله لو عايز يتكلم مع كيرلس.\nلو حد سأل عن باسورد أو كود من غير ما يحدد نوعه: اسأله «أنهي باسورد محتاجه بالظبط؟» واشرحله باختصار إن باسورد الفصل مع كيرلس، وباسورد الإضافة مع اللي ماسك كشكول الفصل، وكوده الشخصي كيرلس هو اللي يقوله.\nمتطلبش من حد باسورد أو كود، ومتتكلمش عن أي تفاصيل تقنية.' + (ctxTxt ? '\nمعلومات من دليل الموقع:' + ctxTxt : '');
  var msgs = [{role: 'system', content: sys}];
  (history || []).slice(-HIST_N).forEach(function(m){ msgs.push({role: m.role, content: m.content}); });
  if(!history || !history.length || history[history.length - 1].content !== text) msgs.push({role: 'user', content: text});
  return msgs;
}
function pickText(j){
  if(!j) return '';
  if(typeof j === 'string') return j;
  if(j.reply) return String(j.reply);
  if(j.answer) return String(j.answer);
  if(j.text) return String(j.text);
  if(j.choices && j.choices[0]){
    var c = j.choices[0];
    if(c.message && c.message.content) return String(c.message.content);
    if(c.text) return String(c.text);
  }
  if(j.content && typeof j.content === 'string') return j.content;
  return '';
}
var PII_MSG = 'السؤال فيه بيانات شخصية، فمش هبعته لخدمة خارجية.\nلو محتاج مساعدة في حاجة زي كده كلّم كيرلس على واتساب.';
var PII_RE = [
  /[0-9\u0660-\u0669]{7,}/,
  /(^|[^0-9\u0660-\u0669])0(10|11|12|15)[0-9\u0660-\u0669]{7,}/,
  /(كود|باسورد|بين|pin|password|pass|code)[^A-Za-z0-9\u0660-\u0669]{0,12}(?:[A-Za-z0-9\u0660-\u0669]*[A-Za-z][A-Za-z0-9\u0660-\u0669]*|[0-9\u0660-\u0669]{4,})/i,
  /@/,
  /[0-9\u0660-\u0669]{14}/
];
function piiHit(v){
  if(v == null) return false;
  var t = String(v);
  if(!t) return false;
  for(var i = 0; i < PII_RE.length; i++){ if(PII_RE[i].test(t)) return true; }
  return false;
}
function piiBlocked(text, h){
  if(piiHit(text)) return true;
  var arr = (h || []).slice(-HIST_N);
  for(var i = 0; i < arr.length; i++){
    if(arr[i] && arr[i].role !== 'system' && piiHit(arr[i].content)) return true;
  }
  return false;
}
function askBot(text, history, onEarly){
  var h = history || hist;
  return new Promise(function(resolve){
    var done = false;
    function finish(r){ if(done) return; done = true; resolve(r); }
    function local(){ var r = localAnswer(text); finish({text: r.text, source: 'local', ok: r.ok, offtopic: r.offtopic, picks: r.picks, noWa: r.noWa}); }
    if(piiBlocked(text, h)){ finish({text: PII_MSG, source: 'local', ok: false, offtopic: false, pii: true, picks: []}); return; }
    var sm = smallTalk(text);
    if(sm){ finish({text: sm, source: 'local', ok: true, smalltalk: true, picks: []}); return; }
    var m0 = match(text);
    if(m0.entries && m0.entries.length && (m0.entries[0].id === 'kb-35' || m0.entries[0].id === 'kb-45')){ local(); return; }
    if(passTopic(text)){ local(); return; }
    if(!BOT_CFG.endpoint){ local(); return; }
    var earlyTimer = setTimeout(function(){
      if(done) return;
      var r = localAnswer(text);
      try{ if(onEarly) onEarly({text: r.text, ok: r.ok, offtopic: r.offtopic, picks: r.picks, noWa: r.noWa}); }catch(e){}
    }, 4000);
    var ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var hardTimer = setTimeout(function(){
      if(ac){ try{ ac.abort(); }catch(e){} }
      local();
    }, 15000);
    var headers = {'Content-Type': 'application/json'};
    if(BOT_CFG.key) headers['Authorization'] = 'Bearer ' + BOT_CFG.key;
    try{
      fetch(BOT_CFG.endpoint, {
        method: 'POST',
        headers: headers,
        signal: ac ? ac.signal : undefined,
        body: JSON.stringify({model: BOT_CFG.model, messages: buildMsgs(text, h)})
      }).then(function(r){
        if(!r.ok) throw new Error('bad');
        return r.json();
      }).then(function(j){
        clearTimeout(earlyTimer); clearTimeout(hardTimer);
        var t = pickText(j);
        if(!t){ local(); return; }
        finish({text: t, source: 'model', ok: true, picks: []});
      }).catch(function(){
        clearTimeout(earlyTimer); clearTimeout(hardTimer);
        local();
      });
    }catch(e){
      clearTimeout(earlyTimer); clearTimeout(hardTimer);
      local();
    }
  });
}

function waHref(q){
  var page = (location.hash || '#/');
  var txt = 'أهلاً كيرلس، جاي من موقع مدارس الأحد 👋\n' +
    'سؤالي: ' + (q || 'عندي استفسار عن الموقع') + '\n' +
    'الصفحة: ' + page + '\n' +
    'البوت مالوش إجابة.';
  return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(txt);
}
function el(tag, cls, html){ var d = document.createElement(tag); if(cls) d.className = cls; if(html != null) d.innerHTML = html; return d; }
function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
var panel, msgs, input, started = false;
var stickBottom = true, newChip = null, progScrollUntil = 0;
function nearBottom(){ if(!msgs) return true; return (msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight) < 44; }
function chipEl(){
  if(newChip) return newChip;
  newChip = el('button','newmsg','رسالة جديدة ↓');
  newChip.type = 'button';
  newChip.setAttribute('aria-label','رسالة جديدة — انزل لآخر الشات');
  newChip.onclick = function(){ scrollBottom(true); };
  if(panel) panel.appendChild(newChip);
  return newChip;
}
function placeChip(){
  if(!newChip || !panel || !msgs) return;
  var pr = panel.getBoundingClientRect(), mr = msgs.getBoundingClientRect();
  var b = Math.round(pr.bottom - mr.bottom) + 10;
  if(!(b > 0)) b = 10;
  newChip.style.bottom = b + 'px';
}
function showChip(){ var c = chipEl(); if(!c) return; placeChip(); c.classList.add('on'); }
function hideChip(){ if(newChip) newChip.classList.remove('on'); }
function scrollBottom(smooth){
  stickBottom = true;
  hideChip();
  progScrollUntil = Date.now() + (smooth ? 700 : 250);
  if(!msgs) return;
  function go(){
    if(!msgs) return;
    var top = msgs.scrollHeight;
    if(smooth && msgs.scrollTo){ try{ msgs.scrollTo({ top: top, behavior:'smooth' }); return; }catch(e){} }
    msgs.scrollTop = top;
  }
  if(window.requestAnimationFrame) requestAnimationFrame(go);
  setTimeout(go, 60);
  setTimeout(go, 240);
}
function onNewMsg(){ if(nearBottom() || stickBottom) scrollBottom(true); else showChip(); }
function addBot(html, withWa, q){
  var b = el('div','b bot', html);
  if(withWa){
    var a = el('a','wa', '💬 كلّم كيرلس عاطف');
    a.href = waHref(q); a.target = '_blank'; a.rel = 'noopener';
    b.appendChild(document.createElement('br'));
    b.appendChild(a);
  }
  msgs.appendChild(b);
  onNewMsg();
  return b;
}
function addMe(t){
  msgs.appendChild(el('div','b me', esc(t)));
  scrollBottom(false);
}
function addSug(text, labels, q, withWa){
  var b = el('div','b bot', esc(text));
  var box = el('div','sug');
  (labels || []).forEach(function(l){
    var btn = el('button','', esc(l));
    btn.type = 'button';
    btn.onclick = function(){ ask(l); };
    box.appendChild(btn);
  });
  b.appendChild(box);
  if(withWa !== false){
    var a = el('a','wa', '💬 كلّم كيرلس عاطف');
    a.href = waHref(q); a.target = '_blank'; a.rel = 'noopener';
    b.appendChild(document.createElement('br'));
    b.appendChild(a);
  }
  msgs.appendChild(b);
  onNewMsg();
}
function ask(q){
  q = String(q || '').trim();
  if(!q) return;
  addMe(q);
  hist.push({role: 'user', content: q});
  var ty = el('div','b bot typing', '<span></span><span></span><span></span>');
  msgs.appendChild(ty);
  scrollBottom(false);
  var t0 = Date.now();
  var early = null;
  askBot(q, hist, function(r){
    if(ty.parentNode) ty.parentNode.removeChild(ty);
    early = r;
    if(r.ok) addBot(esc(r.text), !r.smalltalk && !r.noWa, q);
    else addSug(esc(r.text), r.picks, q, !r.offtopic && !r.noWa);
  }).then(function(r){
    hist.push({role: 'assistant', content: r.text});
    if(hist.length > 8) hist = hist.slice(-8);
    setTimeout(function(){
      if(ty.parentNode) ty.parentNode.removeChild(ty);
      if(early){
        if(r.source === 'model' && r.text !== early.text){
          var last = msgs.lastChild;
          if(last && last.parentNode === msgs && String(last.className).indexOf('b bot') === 0){
            msgs.removeChild(last);
            addBot(esc(r.text), !r.smalltalk && !r.noWa, q);
          }
        }
        return;
      }
      if(r.ok) addBot(esc(r.text), !r.smalltalk && !r.noWa, q);
      else addSug(esc(r.text), r.picks, q, !r.offtopic && !r.noWa);
    }, Math.max(0, 220 - (Date.now() - t0)));
  });
}

function kbFit(){
  if(!panel) return;
  var vv = window.visualViewport;
  if(!vv || !vv.height){ panel.style.bottom = ''; panel.style.maxHeight = ''; return; }
  var gap = Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0));
  if(gap > 80){
    panel.style.bottom = (gap + 8) + 'px';
    panel.style.maxHeight = Math.max(200, Math.round(vv.height) - 16) + 'px';
  } else {
    panel.style.bottom = '';
    panel.style.maxHeight = '';
  }
}

function build(){
  if(panel) return;
  var MASCOT='<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+
    '<line x1="30" y1="7.5" x2="30" y2="12.5" stroke="#1f4f8b" stroke-width="3" stroke-linecap="round"/>'+
    '<circle cx="30" cy="6" r="3.4" fill="#d9a441"/>'+
    '<rect x="11" y="12" width="38" height="26" rx="9" fill="#1f4f8b"/>'+
    '<rect x="17" y="18" width="26" height="14" rx="5" fill="#ffffff"/>'+
    '<circle cx="24" cy="24.6" r="2.6" fill="#1f4f8b"/>'+
    '<circle cx="36" cy="24.6" r="2.6" fill="#1f4f8b"/>'+
    '<rect x="26" y="28.6" width="8" height="2.4" rx="1.2" fill="#1f4f8b"/>'+
    '<rect x="27" y="38" width="6" height="3" fill="#1f4f8b"/>'+
    '<rect x="17" y="40" width="26" height="18" rx="7" fill="#1f4f8b"/>'+
    '<rect x="25" y="45" width="10" height="3" rx="1.5" fill="#d9a441"/>'+
    '<circle cx="30" cy="52.4" r="2" fill="#2f7d5a"/>'+
    '<line x1="17.5" y1="44" x2="11.5" y2="51" stroke="#1f4f8b" stroke-width="5" stroke-linecap="round"/>'+
    '<g class="m-arm"><line x1="43" y1="44" x2="50" y2="40" stroke="#1f4f8b" stroke-width="5" stroke-linecap="round"/>'+
    '<circle cx="55" cy="37.5" r="4.2" fill="#1f4f8b" stroke="#ffffff" stroke-width="1.8"/></g></svg>';
  panel = el('div','');
  panel.id = 'ssbot';
  panel.innerHTML =
    '<div class="hd"><span class="botava" id="ssbot-bot" aria-hidden="true"></span><div><b>مساعد مدارس الأحد</b><small>اسألني عن أي حاجة في الموقع</small></div>' +
    '<button type="button" id="ssbot-x" aria-label="اقفل">×</button></div>' +
    '<div class="msgs" id="ssbot-msgs"></div>' +
    '<div class="sg" id="ssbot-sg"></div>' +
    '<div class="fine" id="ssbot-fine">سؤالك بيتبعت لخدمة ذكاء اصطناعي خارجية عشان ترد عليك، من غير اسمك ولا بيانات أي مخدوم. لو مش عايز، استخدم «كلّم كيرلس».</div>' +
    '<form id="ssbot-f"><input id="ssbot-i" type="text" aria-label="اكتب سؤالك" placeholder="اكتب سؤالك هنا…" autocomplete="off" maxlength="500"><button type="submit" aria-label="إرسال السؤال">إرسال</button></form>';
  document.body.appendChild(panel);
  var botava = panel.querySelector('#ssbot-bot');
  if(botava){
    botava.innerHTML = MASCOT;
  }
  msgs = panel.querySelector('#ssbot-msgs');
  msgs.addEventListener('scroll', function(){
    if(Date.now() < progScrollUntil) return;
    stickBottom = nearBottom();
    if(stickBottom) hideChip();
  });
  if(window.visualViewport && window.visualViewport.addEventListener){
    var onVV = function(){
      kbFit();
      if(newChip && newChip.classList.contains('on')) placeChip();
      if(panel && panel.classList.contains('open') && stickBottom) scrollBottom(false);
    };
    window.visualViewport.addEventListener('resize', onVV);
    window.visualViewport.addEventListener('scroll', onVV);
  }
  input = panel.querySelector('#ssbot-i');
  var sg = panel.querySelector('#ssbot-sg');
  ['باسورد الفصل بيعمل إيه؟','باسورد الإضافة بيعمل إيه؟','نسيت كودي أعمل إيه؟','إزاي أضيف مخدوم؟','ليه مش شايف فصلي؟','الأرشيف بيرجّع الحذف؟'].forEach(function(t){
    var b = el('button','',esc(t)); b.type = 'button';
    b.onclick = function(){ ask(t); };
    sg.appendChild(b);
  });
  panel.querySelector('#ssbot-x').onclick = function(){ panel.classList.remove('open'); document.body.classList.remove('ss-chat-open'); panel.style.bottom = ''; panel.style.maxHeight = ''; stickBottom = true; hideChip(); restoreScroll(); };
  var sendBtn = panel.querySelector('#ssbot-f button[type="submit"]');
  function syncSend(){ if(sendBtn) sendBtn.disabled = !String(input.value || '').trim(); }
  input.addEventListener('input', syncSend);
  syncSend();
  panel.querySelector('#ssbot-f').onsubmit = function(e){ e.preventDefault(); var v = String(input.value || '').trim(); if(!v){ syncSend(); return; } input.value = ''; syncSend(); ask(v); };
  /* Escape يقفل لوحة المساعدة زي أي نافذة تانية */
  document.addEventListener('keydown', function(e){
    if((e.key || '') !== 'Escape') return;
    if(!panel.classList.contains('open')) return;
    panel.classList.remove('open'); document.body.classList.remove('ss-chat-open'); panel.style.bottom = ''; panel.style.maxHeight = ''; stickBottom = true; hideChip(); restoreScroll();
  });
  var _savedScroll = null;
  function rememberScroll(){ try{ if(_savedScroll === null){ _savedScroll = (window.scrollY || window.pageYOffset || 0); } }catch(e){} }
  function restoreScroll(){ try{ if(_savedScroll !== null){ var y = _savedScroll; _savedScroll = null; window.scrollTo(0, y); } }catch(e){} }
  window.ssbotOpen = function(){
    rememberScroll();
    panel.classList.add('open'); document.body.classList.add('ss-chat-open'); stickBottom = true;
    setTimeout(function(){ try{ window.scrollTo(0, _savedScroll === null ? (window.scrollY||0) : _savedScroll); }catch(e){} }, 0);
    setTimeout(function(){ scrollBottom(false); }, 30);
    setTimeout(function(){ scrollBottom(false); }, 280);
    setTimeout(function(){ try{ var sv = botava && botava.querySelector('svg'); if(botava && (!sv || !sv.getBoundingClientRect().width)){ botava.innerHTML = '<span style="font-size:20px;line-height:1">🤖</span>'; } }catch(e){} }, 140);
    if(!started){
      started = true;
      addBot('أهلاً 👋 أنا مساعد موقع مدارس الأحد.\nاسألني عن أي حاجة في الموقع: الباسوردات معناها إيه، الكود، إضافة مخدوم، الافتقاد، الأرشيف…\n\nمتكتبش هنا باسورد ولا كود — الشات مش محتاجهم ومش بيشوفهم.', false);
    }
    setTimeout(function(){ try{ input.focus({ preventScroll: true }); }catch(e){ try{ input.focus(); }catch(e2){} } }, 80);
  };
  var _ssbotT = 0;
  window.ssbotToggle = function(){
    var _now = Date.now(); if(_now - _ssbotT < 350) return; _ssbotT = _now;
    if(panel.classList.contains('open')){ panel.classList.remove('open'); document.body.classList.remove('ss-chat-open'); panel.style.bottom = ''; panel.style.maxHeight = ''; stickBottom = true; hideChip(); restoreScroll(); }
    else window.ssbotOpen();
  };
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
else build();
/* ---------- سطر نسخة الأندرويد (جوه التطبيق بس) ----------
   بيستخدم نفس العنصر الموجود #app-ver (مفيش عنصر جديد)، وبينقله فوق سطر الحقوق
   عشان يبقى ظاهر ومكانه ثابت في آخر الفوتر.
   بيعرض النسخة المثبتة فعلًا من AndroidHost.getAppVersion.
   لو التطبيق مش بيقول رقمه، بيقول كده بصراحة — من غير ما يخمّن رقم أو يحكم على النسخة. */
(function(){
  var el=document.getElementById('app-ver');
  if(!el||!el.parentNode) return;
  var copy=el.parentNode.querySelector('.copy');
  if(copy&&copy.parentNode===el.parentNode){ el.parentNode.insertBefore(el,copy); }
  var H=window.AndroidHost;
  if(!H) return;
  var v='', VC=0;
  try{
    if(typeof H.getAppVersion==='function'){
      var raw=String(H.getAppVersion()||'').replace(/^\s+|\s+$/g,'');
      if(raw){
        try{ var o=JSON.parse(raw); if(o&&typeof o==='object'){
          if(o.versionName){ v=String(o.versionName); }
          var _vc=parseInt(o.versionCode,10)||0; if(_vc>0){ VC=_vc; }
        } }catch(e){}
        if(!v && /^"?[0-9]+(\.[0-9]+)*"?$/.test(raw)){ v=raw.replace(/"/g,''); }
      }
    }
  }catch(e){ v=''; }
  v=String(v).replace(/[^0-9.]/g,'');
  if(v){
    el.innerHTML='<span class="av-b"><span class="av-dot" aria-hidden="true"></span>نسخة الأندرويد المثبتة على الموبايل: '+v+(VC?' (build '+VC+')':'')+'</span>'+
      '<span class="av-n">دي النسخة اللي شغالة دلوقتي. لو نزلت نسخة أحدث، شريط التحديث بيظهر فوق الصفحة.</span>';
  }else{
    el.className='appver av-unknown';
    el.innerHTML='<span class="av-b"><span class="av-dot" aria-hidden="true"></span>مش قادر أقرا رقم النسخة المثبتة</span>'+
      '<span class="av-n">التطبيق اللي فاتح بيه مش بيقول رقم نسخته، فمش هخمّن. لو فيه نسخة أحدث شريط التحديث بيظهر فوق الصفحة.</span>';
  }
  el.hidden=false;
})();
})();


;

/* حارس: لو الصفحة ما اشتغلتش (السكربت وقع أو اتقطع)، منسيبش المستخدم قدام صفحة بيضا */
(function(){
setTimeout(function(){
try{
var a=document.getElementById('app');
if(!a) return;
var t=(a.innerText||'').replace(/\s+/g,'');
if(t.length) return;
a.innerHTML='<div class="card empty"><div class="i">⚠️</div><div style="margin-top:8px">الصفحة مش قادرة تشتغل دلوقتي — حدّث الصفحة (اسحب لتحت)، ولو المشكلة كملت كلّم المسؤول.</div><button class="btn primary" style="margin-top:12px" onclick="location.reload()">حدّث الصفحة</button></div>';
}catch(e){}
}, 6000);
})();

;
/* اللوجو في شاشة الفتح هو نفسه لوجو الهيدر — من غير أي نسخة زيادة */
try{ var mvl=document.querySelector('#mv-splash .mv-lg'), mvh=document.querySelector('header.site .brand img'); if(mvl&&mvh) mvl.src=mvh.src; }catch(e){}

;

/* ===== رسالة أبونا: الزرار العائم + نافذة الرسالة =====
   الصوت بيتعمل في المتصفح نفسه (WebAudio) ومش بيشتغل غير لما الزائر يدوس،
   والرسالة بتتقرا من دالة سيرفر عامة بترجّع آخر رسالة بس. */
(function(){
var FM_AC = null;
var FM_AUDIO = null;
function fmSound(){
/* صوت ظرف ورقي حقيقي (تسجيل بابير — ملكية عامة، Wikimedia Commons)، قصير وهادي.
   الملف جوه الموقع نفسه، ولو مش اتلاقى أو المتصفح رفض التشغيل بنكمل في صمت. */
try{
if(!FM_AUDIO){
FM_AUDIO = new Audio('envelope-open.mp3');
FM_AUDIO.preload = 'auto';
FM_AUDIO.volume = 0.55;
}
try{ FM_AUDIO.currentTime = 0; }catch(e){}
var pr = FM_AUDIO.play();
if(pr && pr.catch) pr.catch(function(){});
}catch(e){}
}
function fmDate(iso){
try{
/* تاريخ يوم بس (YYYY-MM-DD) بيتقرا UTC — بنرجّعه زي ما هو بدل ما نعيد تفسيره */
var _ds = String(iso == null ? '' : iso).slice(0, 10);
if(/^\d{4}-\d{2}-\d{2}$/.test(_ds) && String(iso).length <= 10){
  var _p = _ds.split('-'), _M = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return (+_p[2]) + ' ' + _M[+_p[1] - 1] + ' ' + _p[0];
}
var d = new Date(iso);
if(isNaN(d.getTime())) return '';
var M = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear();
}catch(e){ return ''; }
}
function fmOpen(){
fmSound();
modal('<div class="fm-wrap">' +
'<div class="fm-stage" id="fm-stage"><div class="fm-env">' +
'<span class="fm-letter"></span><span class="fm-front"></span><span class="fm-flap"></span>' +
'</div></div>' +
'<div class="fm-msg" id="fm-msg">' +
'<div class="fm-msg-h">رسالة أبونا</div>' +
'<div class="fm-msg-b" id="fm-msg-b"><div class="fm-empty">بنجيب الرسالة…</div></div>' +
'</div>' +
'<div class="row" style="margin-top:14px"><button class="btn ghost" id="fm-close">قفل</button></div>' +
'</div>');
var cl = document.querySelector('#fm-close');
if(cl) cl.onclick = function(){ closeModal(); };
setTimeout(function(){
var st = document.querySelector('#fm-stage');
if(st) st.classList.add('open');
}, 40);
setTimeout(function(){
var st = document.querySelector('#fm-stage');
if(st) st.classList.add('gone');
}, 1150);
/* النافذة بتظهر لما المحتوى يبقى جاهز — مش قبل كده، عشان ما تبانش بيضاء فاضية لحظة */
var _fmShown = false;
function fmReveal(){
if(_fmShown) return; _fmShown = true;
var ms = document.querySelector('#fm-msg');
if(ms) ms.classList.add('on');
}
setTimeout(fmReveal, 4000);
rpc('father_msg_get', {}).then(function(d){
var b = document.querySelector('#fm-msg-b');
if(!b) return;
var body = (d && d.body) ? String(d.body) : '';
if(!body){ b.innerHTML = '<div class="fm-empty">مفيش رسالة الأسبوع ده</div>'; fmReveal(); return; }
b.innerHTML = '<div class="fm-text">' + esc(body).replace(/\n/g, '<br>') + '</div>' +
(d.at ? ('<div class="fm-date">' + esc(fmDate(d.at)) + '</div>') : '');
fmReveal();
}).catch(function(){
var b = document.querySelector('#fm-msg-b');
if(b) b.innerHTML = '<div class="fm-empty">مش قادر أجيب الرسالة دلوقتي — اتأكد من النت وجرّب تاني</div>';
fmReveal();
});
}
window.fmOpen = fmOpen;
window.fmDate = fmDate;   /* بيستخدمها قسم الأدمن عشان التاريخ يطلع بتوقيت القاهرة مش UTC */
function fmWire(){
var b = document.getElementById('fm-fab');
if(!b) return;
/* البوابة: مفيش رسالة أبونا لغير المسجل */
try{ if(window.__ss && window.__ss.gateOn && window.__ss.gateOn() && !(window.__ss.servant && window.__ss.servant())){ b.style.display = 'none'; return; } }catch(e0){}
try{
var _ft = document.querySelector('footer.site');
if(_ft && window.IntersectionObserver){
new IntersectionObserver(function(es){
try{ b.classList.toggle('fm-dark', !!(es[0] && es[0].isIntersecting)); }catch(e2){}
}, { rootMargin: '0px 0px -40px 0px' }).observe(_ft);
}
}catch(e3){}
/* مفيش رسالة = الزرار يبان بهتان ومكتوب عليه إن مفيش رسالة (مش يوحي برسالة موجودة) */
rpc('father_msg_get', {}).then(function(d){
var has = !!(d && d.body);
if(has) return;
b.classList.add('fm-none');
b.setAttribute('aria-disabled', 'true');
b.setAttribute('aria-label', 'مفيش رسالة من أبونا دلوقتي');
b.setAttribute('title', 'مفيش رسالة من أبونا دلوقتي');
}).catch(function(){});
b.onclick = function(e){
if(e && e.preventDefault) e.preventDefault();
try{ b.classList.add('fm-pop'); setTimeout(function(){ b.classList.remove('fm-pop'); }, 620); }catch(err){}
fmOpen();
};
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fmWire);
else fmWire();
})();

;

/* ===== fx2 — هيدر، شريط تقدم، وظهور الكروت مع السكرول ===== */
(function(){
try{
var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var head = document.querySelector('header.site');
var app  = document.getElementById('app');
var bar  = null, io = null, raf = false, lastY = -1;

try{
  bar = document.createElement('div'); bar.id = 'fx-bar'; bar.setAttribute('aria-hidden','true');
  document.body.appendChild(bar);
}catch(e){ bar = null; }

try{
  if(!RM && 'IntersectionObserver' in window){
    io = new IntersectionObserver(function(es){
      for(var i=0;i<es.length;i++){
        if(es[i].isIntersecting){
          try{ es[i].target.classList.add('fx-on'); io.unobserve(es[i].target); }catch(e){}
        }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
  }
}catch(e){ io = null; }

function longPage(){
  try{
    var h = (document.documentElement.scrollHeight || 0);
    return h > (window.innerHeight || 800) * 1.6;
  }catch(e){ return false; }
}

function onScroll(){
  raf = false;
  var y = window.pageYOffset || document.documentElement.scrollTop || 0;
  if(y === lastY) return;
  lastY = y;
  try{
    if(bar){
      if(!RM && longPage()){
        var max = (document.documentElement.scrollHeight - window.innerHeight) || 1;
        var pr = y / max; if(pr < 0) pr = 0; if(pr > 1) pr = 1;
        bar.style.transform = 'scaleX(' + pr.toFixed(4) + ')';
        bar.classList.add('on');
      } else {
        bar.classList.remove('on');
      }
    }
  }catch(e){}
}

function kick(){ if(raf) return; raf = true; setTimeout(function(){ try{ revealAbove(); }catch(e){} }, 260);
  (window.requestAnimationFrame || function(f){ return setTimeout(f, 16); })(onScroll);
}

function scan(){
  if(!io || !app) return;
  try{
    var nodes = app.querySelectorAll('.card:not(.fx-seen), .fr-item:not(.fx-seen), .classcard:not(.fx-seen)');
    var vh = window.innerHeight || 800, n = 0;
    for(var i=0;i<nodes.length && n<80;i++){
      var el = nodes[i];
      el.classList.add('fx-seen');
      var r = el.getBoundingClientRect();
      if(r.top > vh * 0.94){ el.classList.add('fx-rev'); io.observe(el); n++; }
    }
  }catch(e){}
}

var t = null;
function scanSoon(){ if(t) clearTimeout(t); t = setTimeout(scan, 220); }

function revealAbove(){
  if(!app) return;
  try{
    var els = app.querySelectorAll('.fx-rev:not(.fx-on)');
    var vh = window.innerHeight || 800;
    for(var i=0;i<els.length;i++){
      var r = els[i].getBoundingClientRect();
      if(r.top < vh){ els[i].classList.add('fx-on'); }
    }
  }catch(e){}
}
var _popNav = false;
try{
  window.addEventListener('popstate', function(){
    _popNav = true; setTimeout(function(){ _popNav = false; }, 500);
    setTimeout(function(){ scanSoon(); revealAbove(); }, 120);
  }, { passive: true });
}catch(e){}
try{
  window.addEventListener('hashchange', function(){
    if(!_popNav){ try{ window.scrollTo(0, 0); lastY = -1; }catch(e){} }
    kick(); scanSoon(); setTimeout(revealAbove, 300);
  }, { passive: true });
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', function(){ kick(); scanSoon(); }, { passive: true });
}catch(e){}

try{
  if(app && window.MutationObserver){
    new MutationObserver(scanSoon).observe(app, { childList: true, subtree: true });
  }
}catch(e){}

if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', function(){ onScroll(); scanSoon(); }, { once: true });
} else { onScroll(); scanSoon(); }
}catch(e){}
})();

;

/* ================= fx4: التاريخ القبطي + اختصارات الكيبورد + تنبيه التعديلات =================
   كل حاجة هنا زيادة على اللي موجود: مفيش أي تغيير في منطق الحفظ ولا في الصلاحيات ولا في قاعدة البيانات. */
(function(){
'use strict';
function $(s, r){ return (r||document).querySelector(s); }
function RM(){ try{ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } }

/* ---------- 1) التاريخ القبطي النهاردة — في هيدر كل الصفحات ---------- */
function rdGreg(y,m,d){                       /* رقم اليوم المطلق من تاريخ ميلادي */
  var leap = (y%4===0 && y%100!==0) || y%400===0;
  var adj = (m<=2) ? 0 : (leap ? -1 : -2);
  return 365*(y-1) + Math.floor((y-1)/4) - Math.floor((y-1)/100) + Math.floor((y-1)/400)
       + Math.floor((367*m-362)/12) + adj + d - 1;
}
var C_ANCHOR = rdGreg(2026,9,11);             /* 1 توت 1743 */
var C_Y0 = 1743;
var C_MONTHS = ['توت','بابه','هاتور','كيهك','طوبة','أمشير','برمهات','برمودة','بشنس','بؤونة','أبيب','مسرى','النسئ'];
function copticOf(y,m,d){
  var rd = rdGreg(y,m,d);
  function start(cy){
    var s = C_ANCHOR, k;
    if(cy >= C_Y0){ for(k=C_Y0;k<cy;k++) s += (k%4===3 ? 366 : 365); }
    else { for(k=cy;k<C_Y0;k++) s -= (k%4===3 ? 366 : 365); }
    return s;
  }
  var cy = C_Y0 + Math.floor((rd - C_ANCHOR)/365.25), s = start(cy), g = 0;
  while(rd < s && g++ < 8){ cy--; s = start(cy); }
  g = 0;
  while(rd >= s + (cy%4===3 ? 366 : 365) && g++ < 8){ cy++; s = start(cy); }
  var yd = rd - s, mo, day;
  if(yd < 360){ mo = Math.floor(yd/30)+1; day = (yd%30)+1; } else { mo = 13; day = yd-360+1; }
  return { y:cy, m:mo, d:day, name:C_MONTHS[mo-1] };
}
function cairoToday(){                         /* تاريخ القاهرة الحقيقي مش تاريخ الجهاز */
  var t = new Date();
  try{
    var p = new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(t), o = {};
    for(var i=0;i<p.length;i++) if(p[i].type) o[p[i].type] = p[i].value;
    if(o.year) return { y:+o.year, m:+o.month, d:+o.day };
  }catch(e){}
  return { y:t.getFullYear(), m:t.getMonth()+1, d:t.getDate() };
}
var CD_EL = null, CD_TXT = '';
function paintCoptic(){
  var bar = $('header.site .vbar .in');
  if(!bar) return false;
  var n = cairoToday(), c = copticOf(n.y, n.m, n.d);
  var txt = c.d + ' ' + c.name + ' ' + c.y;
  if(!CD_EL || !CD_EL.parentNode){
    CD_EL = document.createElement('span');
    CD_EL.className = 'cd';
    bar.appendChild(CD_EL);
  }
  if(CD_TXT !== txt){
    CD_TXT = txt;
    CD_EL.textContent = txt;
    CD_EL.title = 'النهاردة ' + n.d + '/' + n.m + '/' + n.y + ' ميلادي';
    CD_EL.setAttribute('aria-label', 'التاريخ القبطي النهاردة: ' + txt);
  }
  return true;
}
var cdTries = 0;
function cdTick(){ if(!paintCoptic() && cdTries++ < 40) setTimeout(cdTick, 150); }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cdTick, { once:true });
else cdTick();
setInterval(function(){ try{ paintCoptic(); }catch(e){} }, 60000);
document.addEventListener('visibilitychange', function(){ if(!document.hidden){ cdTries = 0; cdTick(); } });

/* ---------- 2) اختصارات الكيبورد ---------- */
function typing(el){
  if(!el) return false;
  var t = (el.tagName || '').toUpperCase();
  return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || el.isContentEditable === true;
}
function modalOn(){ var m = document.getElementById('modal'); return !!(m && m.classList.contains('on')); }
function navTo(href, label){
  var a = document.querySelector('#nav a[href="' + href + '"]');
  if(!a){ longToast('الصفحة دي بتفتح بعد تسجيل الدخول'); return; }
  try{ location.hash = href.replace('#', ''); }catch(e){}
  if(label) shortToast(label);
}
function shortToast(m){
  try{ window.toast(m); }catch(e){}
}
function longToast(m){
  try{
    window.toast(m);
    var t = document.getElementById('toast');
    if(t){ clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('on'); }, 6500); }
  }catch(e){}
}
function openFollow(){
  var b = document.querySelector('#tabs button[data-t="follow"]');
  if(!b){ longToast('افتح فصل الأول — وبعدها f هتوديك على الافتقاد'); return; }
  if(!b.classList.contains('on')) b.click();
  setTimeout(function(){ try{ var p = document.getElementById('pane'); if(p) p.scrollIntoView({ block:'start' }); }catch(e){} }, 140);
}
function helpSheet(){
  longToast('اختصارات: g+h الرئيسية · g+r قراءات الجمعة · g+d الدليل · g+m صفحتي · g+a الأدمن · f الافتقاد · Ctrl+Enter حفظ · Esc قفل');
}
function saveKey(){
  if(!modalOn()) return;
  var b = document.querySelector('#modalbox .btn.primary:not([disabled]), #modalbox .btn.pri:not([disabled])');
  if(b){ try{ b.click(); }catch(e){} }
}
var seq = '', seqT = 0;
document.addEventListener('keydown', function(e){
  try{
    var k = e.key || '';
    if((e.ctrlKey || e.metaKey) && (k === 'Enter' || e.keyCode === 13)){ if(modalOn()){ e.preventDefault(); saveKey(); } return; }
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    if(e.repeat) return;
    if(typing(e.target) || typing(document.activeElement)) return;
    if(k === '?' || k === '؟'){ helpSheet(); return; }
    var c = '';
    if(e.code && /^Key[A-Z]$/.test(e.code)) c = e.code.slice(3).toLowerCase();
    else if(k.length === 1) c = k.toLowerCase();
    if(!c) return;
    if(c === 'g'){ seq = 'g'; clearTimeout(seqT); seqT = setTimeout(function(){ seq = ''; }, 1000); return; }
    if(seq === 'g'){
      seq = '';
      if(c === 'h'){ navTo('#/', null); }
      else if(c === 'r'){ navTo('#/readings', null); }
      else if(c === 'd'){ navTo('#/guide', null); }
      else if(c === 'm'){ navTo('#/me', null); }
      else if(c === 'a'){ navTo('#/admin', null); }
      else if(c === 's'){ navTo('#/amanah', null); }
      return;
    }
    if(c === 'f'){ openFollow(); return; }
  }catch(_e){}
}, true);

/* ---------- 3) تنبيه ناعم قبل ما تسيب تعديلات مش متحفظة ---------- */
var DIRTY = false;
function inModal(el){ try{ return !!(el && el.closest && el.closest('#modalbox')); }catch(e){ return false; } }
document.addEventListener('input', function(e){ if(inModal(e.target)) DIRTY = true; }, true);
document.addEventListener('change', function(e){ if(inModal(e.target)) DIRTY = true; }, true);
function hideAsk(){ var a = document.getElementById('uns-ask'); if(a && a.parentNode) a.parentNode.removeChild(a); }
function showAsk(){
  var box = document.getElementById('modalbox');
  if(!box || document.getElementById('uns-ask')) return;
  var d = document.createElement('div');
  d.className = 'unsaved';
  d.id = 'uns-ask';
  d.setAttribute('role', 'status');
  d.innerHTML = '<b>لسه فيه تعديلات متحفظتش</b><span>لو قفلت دلوقتي هتضيع.</span>' +
    '<div class="ub"><button type="button" class="btn primary" id="uns-stay">رجّعني</button>' +
    '<button type="button" class="btn ghost" id="uns-go">اقفل من غير حفظ</button></div>';
  box.appendChild(d);
  try{ d.scrollIntoView({ block:'nearest' }); }catch(e){}
  var st = document.getElementById('uns-stay'), go = document.getElementById('uns-go');
  if(st) st.onclick = function(){ hideAsk(); };
  if(go) go.onclick = function(){ DIRTY = false; hideAsk(); try{ window.closeModal(1); }catch(e){} };
}
/* Escape على النافذة، أو دوسة برة النافذة: لو فيه تعديلات بنسأل الأول بدل ما نقفل على طول */
document.addEventListener('keydown', function(e){
  if(e.key !== 'Escape' || !modalOn() || !DIRTY) return;
  e.preventDefault(); e.stopPropagation(); showAsk();
}, true);
document.addEventListener('click', function(e){
  if(!modalOn() || !DIRTY) return;
  var mm = document.getElementById('modal');
  if(e.target === mm){ e.preventDefault(); e.stopPropagation(); showAsk(); }
}, true);
/* أي قفل للنافذة (بما فيه بعد الحفظ) بينضّف الحالة */
try{
  var _closeModal = window.closeModal;
  if(typeof _closeModal === 'function'){
    window.closeModal = function(){ DIRTY = false; hideAsk(); return _closeModal.apply(this, arguments); };
  }
}catch(e){}
window.addEventListener('beforeunload', function(ev){
  if(!DIRTY) return;
  ev.preventDefault();
  ev.returnValue = 'لسه فيه تعديلات في النافذة متحفظتش — لو خرجت دلوقتي هتضيع.';
  return ev.returnValue;
});
})();

;

/* ================= fx5: أوتوميشن الافتقاد =================
   ١) بنفتح على عمود الجمعة اللي بيتكتب فيه دلوقتي، ومعلّمينه بالذهبي.
   ٢) آخر خلية اتفتحت بتفضل متعلّمة، والصفحة بتنزل عليها بنعومة أول ما تفتح الافتقاد. */
(function(){
'use strict';
function $(s, r){ return (r||document).querySelector(s); }
function RM(){ try{ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } }
function addDays(iso, n){
  var x = new Date(String(iso).slice(0,10) + 'T00:00:00');
  x.setDate(x.getDate() + n);
  return x.getFullYear() + '-' + ('0'+(x.getMonth()+1)).slice(-2) + '-' + ('0'+x.getDate()).slice(-2);
}
function isFri(d){ return new Date(String(d).slice(0,10) + 'T00:00:00').getDay() === 5; }
function skipFol(d){ try{ return typeof isFolSkippedDay === 'function' && isFolSkippedDay(d); }catch(e){ return false; } }

/* عمود الجمعة اللي بيتكتب فيه دلوقتي: من النهاردة لحد ٧ أيام قدام.
   لو مفيش (يعني عدّينا الجمعة ولسه السبت مجاش)، بنرجع لأقرب جمعة قبله كانت مفتوحة. */
window.folTargetDay = function(){
  try{
    var t = (typeof todayISO === 'function') ? todayISO() : '';
    if(!t) return '';
    var i, d;
    for(i = 0; i <= 7; i++){
      d = addDays(t, i);
      if(isFri(d) && !skipFol(d) && folState(d) === 'open') return d;
    }
    for(i = 1; i <= 7; i++){
      d = addDays(t, -i);
      if(isFri(d) && !skipFol(d) && folState(d) === 'open') return d;
    }
  }catch(e){}
  return '';
};

/* آخر خلية اتفتحت */
var K_LAST = 'ss.fol.last.v1';
function lastGet(){ try{ var v = JSON.parse(localStorage.getItem(K_LAST) || 'null'); return (v && v.sid && v.d) ? v : null; }catch(e){ return null; } }
function lastSet(sid, d){ try{ localStorage.setItem(K_LAST, JSON.stringify({ sid:String(sid), d:String(d), at:Date.now() })); }catch(e){} }

document.addEventListener('click', function(e){
  try{
    var b = e.target && e.target.closest ? e.target.closest('#folb button[data-sid]') : null;
    if(b) lastSet(b.getAttribute('data-sid'), b.getAttribute('data-d'));
    if(e.target && e.target.closest && e.target.closest('#tabs button[data-t="follow"]')) window.__FOL_JUMP = 1;
  }catch(_e){}
}, true);

var __FOL_SEEN = 0;
function folPolish(){
  try{
    var b = document.getElementById('folb');
    if(!b || !b.querySelector('button[data-sid]')){
      if(!b) __FOL_SEEN = 0;
      return;
    }
    var cells = b.querySelectorAll('button[data-d]');
    var order = [], i;
    for(i = 0; i < cells.length; i++){
      var dd = cells[i].getAttribute('data-d');
      if(order.indexOf(dd) < 0) order.push(dd);
    }
    var tgt = window.folTargetDay();
    var idx = order.indexOf(tgt);
    var ths = document.querySelectorAll('#pane table.t thead th');
    for(i = 0; i < ths.length; i++) ths[i].classList.remove('fol-now');
    if(idx >= 0 && ths[idx + 1]) ths[idx + 1].classList.add('fol-now');

    var last = lastGet(), hit = null;
    var btns = b.querySelectorAll('button[data-sid]');
    for(i = 0; i < btns.length; i++){
      btns[i].classList.remove('fol-last');
      if(last && btns[i].getAttribute('data-sid') === last.sid && btns[i].getAttribute('data-d') === last.d){
        btns[i].classList.add('fol-last');
        hit = btns[i];
      }
    }

    /* سطر توضيحي صغير تحت الجدول: العمود المعلّم + الجمعة اللي بتتكتب */
    var grid = b.closest('div');
    var host = grid && grid.parentNode ? grid.parentNode : null;
    if(host && !host.querySelector('.fol-note')){
      var note = document.createElement('div');
      note.className = 'fol-note';
      note.innerHTML = '<span class="g"></span>العمود الذهبي = الجمعة اللي بتتكتب دلوقتي';
      if(grid.nextSibling) host.insertBefore(note, grid.nextSibling); else host.appendChild(note);
    }
    /* سطر في البانر العلوي يقول الجمعة الجاي بوضوح */
    var banner = document.querySelector('#pane .banner.blue');
    var btxt = banner ? (banner.querySelector('div') || banner) : null;
    if(btxt && tgt && !btxt.querySelector('.fol-now-line')){
      var ln = document.createElement('div');
      ln.className = 'fol-now-line';
      ln.textContent = (typeof friLabel === 'function' ? friLabel(tgt) : tgt) + ' — العمود مفتوح للكتابة لحد يوم الجمعة.';
      btxt.appendChild(ln);
    }

    /* fx6: بادج لكل صف محتاج افتقاد */
    try{
      var nm = (typeof window.folNeedMap === 'function') ? window.folNeedMap() : {};
      var trs = b.querySelectorAll('tr[data-fsid]'), needN = 0;
      for(i = 0; i < trs.length; i++){
        var tr = trs[i], sid = tr.getAttribute('data-fsid'), info = nm[sid] || {};
        tr.classList.remove('fol-need');
        var oldB = tr.querySelector('.fol-badge'); if(oldB && oldB.parentNode) oldB.parentNode.removeChild(oldB);
        var firstTd = tr.querySelector('td');
        if(firstTd && info.miss){
          if(info.need) needN++;
          if(info.need) tr.classList.add('fol-need');
          var bg = document.createElement('div');
          bg.className = 'fol-badge ' + (info.need ? 'need' : 'miss');
          bg.textContent = info.need ? 'محتاج افتقاد' : ('غاب ' + (info.day ? ar(+info.day.slice(8,10)) + '/' + ar(+info.day.slice(5,7)) : ''));
          firstTd.appendChild(bg);
        }
      }
      var noteEl = document.querySelector('.fol-note');
      if(noteEl){
        var oldC = noteEl.querySelector('.fol-needcount'); if(oldC && oldC.parentNode) oldC.parentNode.removeChild(oldC);
        if(needN > 0){
          var c = document.createElement('span');
          c.className = 'fol-needcount';
          c.textContent = ar(needN) + ' محتاج افتقاد فوق';
          noteEl.appendChild(c);
        }
      }
    }catch(_e6){}
    if(!__FOL_SEEN){ __FOL_SEEN = 1; window.__FOL_JUMP = 1; }
    if(window.__FOL_JUMP){
      window.__FOL_JUMP = 0;
      var target = hit || (idx >= 0 ? b.querySelector('button[data-d="' + tgt + '"]') : null);
      if(target){
        setTimeout(function(){
          try{ target.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block:'center', inline:'center' }); }
          catch(e){ try{ target.scrollIntoView(); }catch(_e){} }
        }, 90);
      }
    }
  }catch(e){}
}
var t5 = null;
function folSoon(){ if(t5) clearTimeout(t5); t5 = setTimeout(folPolish, 120); }
window.__folPolish = folPolish;
/* #app بيتبدّل بنسخة جديدة مع كل رسمة، فبنراقب body نفسه */
var pane = document.body;
if(pane && window.MutationObserver){ new MutationObserver(folSoon).observe(pane, { childList:true, subtree:true }); }
window.addEventListener('hashchange', function(){ __FOL_SEEN = 0; setTimeout(folSoon, 200); }, { passive:true });
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', folSoon, { once:true }); else folSoon();
})();

;

/* ================= fx6: مين محتاج افتقاد =================
   الغايب في آخر جمعة اتسجلت = محتاج افتقاد. لو لسه مفيش له افتقاد في العمود
   المفتوح، بيطلع أول الصفوف ببادج واضح؛ ولو اتعمل له، بيفضل معلّم ببادج «غاب». */
(function(){
'use strict';
function lastRecordedFriday(){
  try{
    var seen = {}, tdy = todayISO();
    (MEM.data && MEM.data.weekly ? MEM.data.weekly : []).forEach(function(w){
      var d = String((w || {}).day || '').slice(0, 10);
      if(d && (w.s || w.m || w.t)) seen[d] = 1;
    });
    var past = Object.keys(seen).filter(function(x){
      return isFridayISO(x) && !isSkippedDay(x) && x <= tdy;
    }).sort();
    return past.length ? past[past.length - 1] : '';
  }catch(e){ return ''; }
}
window.folNeedMap = function(){
  var out = {};
  try{
    var last = lastRecordedFriday();
    var tgt = (typeof window.folTargetDay === 'function') ? window.folTargetDay() : '';
    var wm = weeklyMap(), fm = folMap();
    (MEM.data && MEM.data.students ? MEM.data.students : []).forEach(function(st){
      var w = last ? ((wm[st.id] || {})[last] || {}) : null;
      var absent = !!(last && w && !w.s);
      var rec = tgt ? ((fm[st.id] || {})[tgt] || {}) : {};
      var followed = !!(rec && rec.kind);
      out[st.id] = { miss:absent, need:(absent && !followed), day:last };
    });
  }catch(e){}
  return out;
};
window.folSortList = function(list){
  try{
    var m = window.folNeedMap(), idx = {};
    list.forEach(function(st, i){ idx[st.id] = i; });
    return list.slice().sort(function(a, b){
      var A = m[a.id] || {}, B = m[b.id] || {};
      if(!!B.need !== !!A.need) return B.need ? 1 : -1;
      if(!!B.miss !== !!A.miss) return B.miss ? 1 : -1;
      return (idx[a.id] || 0) - (idx[b.id] || 0);
    });
  }catch(e){ return list; }
};
})();

;

/* ================= fx7: مؤشر الحفظ الحقيقي =================
   «بيحاول يحفظ» وهو لسه في الطابور، وبيكمّل لوحده أول ما النت يرجع،
   و«اتحفظ» بس لما يترفع فعلاً. مفيش أي تغيير في منطق الحفظ نفسه. */
(function(){
'use strict';
var pend = 0;
try{
  var _qSave = window.qSave;
  if(typeof _qSave === 'function'){
    window.qSave = function(){
      return _qSave.apply(this, arguments).then(function(r){
        if(r === 'retry') pend++;
        return r;
      });
    };
  }
  var _qBadge = window.qBadge;
  if(typeof _qBadge === 'function'){
    window.qBadge = function(){
      var out = _qBadge.apply(this, arguments);
      try{
        if(pend > 0 && !qRead().length && !(Q && Q.rej)){
          pend = 0;
          toast('اتحفظ', true);
        }
      }catch(e){}
      return out;
    };
  }
}catch(e){}
})();

;

/* ================= fx8: شبكة أمان الأخطاء + بحث سريع + فحص بيانات الفصل =================
   كل حاجة هنا زيادة على اللي موجود: مفيش تغيير في منطق الحفظ ولا في الصلاحيات ولا في قاعدة البيانات. */
(function(){
'use strict';
var BUILD = (function(){ try{ var m=document.querySelector('meta[name="build"]'); return (m && m.content) ? m.content : '2026-12-23T05:35'; }catch(e){ return '2026-12-23T05:35'; } })();
var K_ERR = 'ss.lasterr.v1';
var SHOWN_AT = 0;

function curPage(){
  try{ return (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || 'home'; }catch(e){ return '?'; }
}
function errSave(msg, src, line){
  try{
    var l = [];
    try{ l = JSON.parse(localStorage.getItem(K_ERR) || '[]') || []; }catch(e){ l = []; }
    if(!(l instanceof Array)) l = [];
    l.unshift({ m:String(msg || '').slice(0, 280), s:String(src || '').slice(0, 120), l:line || 0, p:curPage(), t:Date.now() });
    localStorage.setItem(K_ERR, JSON.stringify(l.slice(0, 5)));
  }catch(e){}
}
window.ssLastErrors = function(){ try{ return JSON.parse(localStorage.getItem(K_ERR) || '[]') || []; }catch(e){ return []; } };

function errBar(msg){
  if(Date.now() - SHOWN_AT < 8000) return;
  SHOWN_AT = Date.now();
  try{
    var old = document.getElementById('errnet');
    if(old && old.parentNode) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.id = 'errnet';
    d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99998;background:#8a2b3a;color:#fff;' +
      'padding:10px 12px;display:flex;gap:8px;align-items:center;justify-content:space-between;' +
      'font-family:inherit;font-size:12.5px;line-height:1.6;box-shadow:0 -6px 22px rgba(0,0,0,.22)';
    var t = document.createElement('span');
    t.style.cssText = 'flex:1;min-width:0';
    t.textContent = msg;
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = 'تحديث';
    b.style.cssText = 'border:1px solid rgba(255,255,255,.6);background:transparent;color:#fff;font-family:inherit;' +
      'font-size:12.5px;font-weight:800;padding:7px 12px;border-radius:9px;cursor:pointer;white-space:nowrap';
    b.onclick = function(){ location.reload(); };
    var x = document.createElement('button');
    x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'قفل');
    x.style.cssText = 'border:0;background:transparent;color:#fff;font-size:20px;line-height:1;padding:0 4px;cursor:pointer';
    x.onclick = function(){ if(d.parentNode) d.parentNode.removeChild(d); };
    d.appendChild(t); d.appendChild(b); d.appendChild(x);
    document.body.appendChild(d);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 15000);
  }catch(e){}
}

window.addEventListener('error', function(e){
  try{
    var m = (e && e.message) ? String(e.message) : '';
    if(!m || /^Script error/i.test(m)) return;
    errSave(m, e.filename, e.lineno);
    errBar('حصل خطأ غير متوقع — بياناتك محفوظة. لو الشاشة بايظة، اضغط «تحديث».');
  }catch(_e){}
});
window.addEventListener('unhandledrejection', function(e){
  try{
    var r = e && e.reason;
    if(!r) return;
    if(r.status || r.network) return;              /* أخطاء الشبكة بتتعرض في مكانها */
    if(r.name === 'AbortError' || r.name === 'NetworkError') return;
    var m = r.message ? String(r.message) : String(r);
    if(!m || /^Script error/i.test(m)) return;
    errSave(m, 'promise', 0);
    errBar('حصل خطأ غير متوقع — بياناتك محفوظة.');
  }catch(_e){}
});

/* ---------- بحث سريع على المخدومين (نفس تطبيع الحروف اللي في الموقع) ---------- */
window.stFilter = function(list, q){
  q = nrm(q || '');
  if(!q) return list || [];
  return (list || []).filter(function(st){
    if(!st) return false;
    var hay = nrm((st.name || '') + ' ' + (st.phone || '') + ' ' + (st.phone_father || '') + ' ' + (st.phone_mother || '') +
                  ' ' + (st.school_year || '') + ' ' + (st.birth || ''));
    return hay.indexOf(q) !== -1;
  });
};

function jumpTo(sel, list, isEmpty, openDay){
  if(!openDay){ toast('مفيش جمعة مفتوحة للتسجيل دلوقتي'); return; }
  var target = null;
  for(var i = 0; i < list.length; i++){
    if(isEmpty(list[i])){ target = list[i].id; break; }
  }
  if(!target){ toast('كله متسجل على ' + openDay.slice(8,10) + '/' + openDay.slice(5,7) + ' ✓', true); return; }
  var tr = document.querySelector(sel + '[data-id="' + target + '"], ' + sel + '[data-wid="' + target + '"], ' + sel + '[data-fsid="' + target + '"]');
  if(!tr){ toast('المخدوم مش ظاهر في القايمة — امسح البحث'); return; }
  try{ tr.scrollIntoView({ block:'center', behavior:'smooth' }); }catch(e){ try{ tr.scrollIntoView(); }catch(_e){} }
  tr.style.outline = '2px solid var(--gold)';
  setTimeout(function(){ tr.style.outline = ''; }, 2400);
}

/* «كمّل من هنا» في المتابعة الأسبوعية: أول مخدوم لسه من غير أي علامة على الجمعة المفتوحة */
window.wkJumpUnmarked = function(){
  try{
    if(!MEM || !MEM.data) return;
    var ym = MEM.weekMonth || todayISO().slice(0,7);
    var days = monthFridays(ym), open = null;
    days.forEach(function(d){ if(folState(d) === 'open') open = d; });
    var mm = weeklyMap();
    var list = (window.stFilter ? stFilter(MEM.data.students || [], MEM.wkQ) : (MEM.data.students || []));
    jumpTo('#wkb tr', list, function(st){
      var w = (mm[st.id] || {})[open] || {};
      return !(w.m || w.t || w.s);
    }, open);
  }catch(e){}
};

/* «كمّل من هنا» في الافتقاد: أول مخدوم لسه من غير افتقاد على الجمعة المفتوحة */
window.folJumpUnmarked = function(){
  try{
    if(!MEM || !MEM.data) return;
    var ym = MEM.folMonth || todayISO().slice(0,7);
    var days = monthFridays(ym, true), open = null;
    days.forEach(function(d){ if(folState(d) === 'open') open = d; });
    var fm = folMap();
    var list = (window.stFilter ? stFilter(MEM.data.students || [], MEM.folQ) : (MEM.data.students || []));
    jumpTo('#folb tr', list, function(st){ return !((fm[st.id] || {})[open]); }, open);
  }catch(e){}
};

/* ---------- سطر حالة النظام في صفحة الأدمن ---------- */
window.healthLine = function(){
  var out = [];
  out.push('نسخة الموقع: ' + BUILD);
  var pend = 0;
  try{ var q = JSON.parse(localStorage.getItem('ss.queue.v1') || '[]'); pend = (q && q.length) || 0; }catch(e){ pend = 0; }
  out.push(pend ? ('<b style="color:#8a2b3a">فيه ' + ar(pend) + ' حفظ لسه مرفوعش</b>') : 'مفيش حفظ معلّق');
  var e = (window.ssLastErrors ? ssLastErrors() : [])[0];
  if(e){
    var when = '';
    try{ when = fmtDT(e.t); }catch(_e){}
    out.push('آخر خطأ في المتصفح: <span dir="ltr" style="font-size:11px">' + esc(String(e.m).slice(0, 90)) + '</span>' + (when ? (' — ' + esc(when)) : ''));
  } else out.push('مفيش أخطاء متسجلة في المتصفح');
  return out.join(' · ');
};

/* ---------- فحص بيانات الفصل (للأدمن/الجوكر بس) ---------- */
window.ssIntegrityBanner = function(){
  try{
    if(!MEM || !MEM.data || !MEM.data.students) return;
    if(typeof folIsAdmin === 'function' && !folIsAdmin()) return;
    var pane = document.querySelector('#pane');
    if(!pane) return;
    var K = 'ss.intg.' + (MEM.cls || '');
    try{ if(sessionStorage.getItem(K) === '1') return; }catch(e){}
    var ids = {}, dupId = 0, seen = {}, dups = [];
    (MEM.data.students || []).forEach(function(st){
      if(!st || !st.id) return;
      if(ids[st.id]) dupId++; else ids[st.id] = 1;
      var nm = nrm(st.name || '');
      if(!nm) return;
      var k = nm + '|' + (st.section || '');
      if(seen[k]){ if(dups.indexOf(st.name) < 0) dups.push(String(st.name)); } else seen[k] = 1;
    });
    if(!dupId && !dups.length) return;
    var bits = [];
    if(dupId) bits.push('فيه ' + ar(dupId) + ' صف مكرر بنفس المعرّف');
    if(dups.length) bits.push('أسماء مكررة في نفس القسم: ' + dups.slice(0, 6).map(esc).join(' · ') + (dups.length > 6 ? (' وغيرهم ' + ar(dups.length - 6)) : ''));
    var d = document.createElement('div');
    d.className = 'banner blue';
    d.style.marginBottom = '10px';
    d.innerHTML = '<span>🔎</span><div><b>فحص بيانات الفصل:</b> ' + bits.join(' — ') +
      '.<div class="muted" style="margin-top:4px">مفيش حاجة اتغيرت لوحدها — دي ملاحظة بس.</div></div>' +
      '<button type="button" class="btn small ghost" id="intg-x" style="margin-inline-start:auto">تمام</button>';
    pane.insertBefore(d, pane.firstChild);
    var bx = document.getElementById('intg-x');
    if(bx) bx.onclick = function(){ try{ sessionStorage.setItem(K, '1'); }catch(e){} if(d.parentNode) d.parentNode.removeChild(d); };
  }catch(e){}
};

/* ---------- بحث الأدمن/الجوكر على كل فصول المرحلة مرة واحدة ---------- */
var ADM_ALL = {}, ADM_QT = null;
function admCurStage(){ try{ return (ADM_STAGE === 'prep') ? 'prep' : 'primary'; }catch(e){ return 'primary'; } }
function admSecName(code){
  try{ for(var i=0;i<SECTIONS.length;i++){ if(SECTIONS[i].code === code) return SECTIONS[i].name; } }catch(e){}
  return '';
}
function admClsName(code){
  try{ var ci = classInfo(code); if(ci && ci.name) return ci.name; }catch(e){}
  return code || '';
}
function admLoadAll(cb){
  var st = admCurStage(), c = ADM_ALL[st];
  if(c && (Date.now() - c.at) < 300000){ cb(c.rows); return; }
  if(typeof allClassData !== 'function'){ cb(null); return; }
  allClassData(function(rows){ ADM_ALL[st] = { at: Date.now(), rows: rows || [] }; cb(rows || []); }, st);
}
/* ---------- كشف المكرر: عرض بس — مفيش دمج ولا حذف ---------- */
function admNormName(x){
  return String(x || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\s+/g, ' ')
    .trim();
}
function admPhone9(p){
  var d = String(p || '').replace(/\D/g, '');
  if(!d) return '';
  d = d.replace(/^0020/, '').replace(/^20/, '');
  return d.length >= 9 ? d.slice(-9) : '';
}
function admEdit(a, b){
  if(a === b) return 0;
  var m = a.length, n = b.length;
  if(!m) return n; if(!n) return m;
  var prev = [], cur = [], i, j;
  for(j = 0; j <= n; j++) prev[j] = j;
  for(i = 1; i <= m; i++){
    cur = [i];
    for(j = 1; j <= n; j++){
      cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a.charAt(i-1) === b.charAt(j-1) ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}
function admNameSim(a, b){
  if(!a || !b) return 0;
  if(a === b) return 3;                      /* متطابق بعد التطبيع */
  if(a.indexOf(b) !== -1 || b.indexOf(a) !== -1) return 2;  /* واحد جوه التاني */
  var d = admEdit(a, b);
  if(d <= 2) return 1;                        /* فرق حرفين أو أقل */
  return 0;
}
function admNameParts(x){
  var n = admNormName(x);
  var t = n ? n.split(' ') : [];
  return { first: t[0] || '', father: t[1] || '', family: t.length >= 3 ? t[t.length - 1] : '', n: t.length };
}
/* مقارنة كلمة واحدة: تطابق تام، أو فرق حرف واحد بس للأسماء من ٣ حروف وأكثر */
function admTokEq(a, b){
  if(!a || !b) return false;
  if(a === b) return 0;
  if(Math.min(a.length, b.length) < 3) return -1;
  return admEdit(a, b) <= 1 ? 1 : -1;
}
function admDupFind(rows){
  var flat = [];
  (rows || []).forEach(function(r){
    if(!r || !r.data || !r.data.students) return;
    r.data.students.forEach(function(st){
      if(!st || !st.id) return;
      flat.push({ st: st, cls: r.cls, sec: r.sec, stage: r.stage,
        nn: admNormName(st.name), parts: admNameParts(st.name),
        ph: [admPhone9(st.phone), admPhone9(st.phone_father), admPhone9(st.phone_mother)].filter(Boolean),
        bd: String(st.birth || '').slice(0, 10) });
    });
  });
  var pairs = [], seen = {};
  for(var i = 0; i < flat.length; i++){
    for(var j = i + 1; j < flat.length; j++){
      var A = flat[i], B = flat[j];
      if(A.cls !== B.cls) continue;                        /* نفس الفصل بس */
      if(A.st.id === B.st.id && A.sec === B.sec) continue;
      var pa = A.parts, pb = B.parts;
      /* القاعدة: الاسم الأول + اسم الأب + اسم العائلة — مش تشابه في اسم الأب لوحده */
      var f1 = admTokEq(pa.first, pb.first);
      if(f1 < 0) continue;
      var f2 = admTokEq(pa.father, pb.father);
      if(f2 < 0) continue;
      var f3 = 0, famTxt = '';
      if(pa.family && pb.family){
        f3 = admTokEq(pa.family, pb.family);
        if(f3 < 0) continue;                               /* عيلة مختلفة = شخص مختلف */
      } else {
        famTxt = ' (اسم العائلة ناقص في واحد منهم)';
      }
      var phSame = false, k;
      for(k = 0; k < A.ph.length; k++){ if(B.ph.indexOf(A.ph[k]) !== -1) phSame = true; }
      var bdSame = !!(A.bd && B.bd && A.bd === B.bd);
      var soft = (f1 === 1 || f2 === 1 || f3 === 1);
      var why = ['الاسم الأول واسم الأب' + (pa.family && pb.family ? ' واسم العائلة' : '') + ' متطابقين' + famTxt];
      if(soft) why.push('فيه فرق حرف واحد في الاسم');
      if(phSame) why.push('ونفس رقم الموبايل');
      if(bdSame) why.push('ونفس تاريخ الميلاد');
      var key = [A.cls, A.sec, A.st.id, B.cls, B.sec, B.st.id].join('|');
      if(seen[key]) continue;
      seen[key] = 1;
      pairs.push({ a: A, b: B, score: (soft ? 2 : 3) + (phSame ? 2 : 0) + (bdSame ? 2 : 0), why: why.join(' · ') });
    }
  }
  pairs.sort(function(x, y){ return y.score - x.score; });
  return { pairs: pairs, total: flat.length };
}
function admStageLabel(stg){ return stg === 'prep' ? 'إعدادي' : 'ابتدائي'; }
function admLoadBoth(cb){
  var c = ADM_ALL.both;
  if(c && (Date.now() - c.at) < 300000){ cb(c); return; }
  if(typeof allClassData !== 'function'){ cb(null); return; }
  var out = [], stages = {}, done = 0;
  ['primary', 'prep'].forEach(function(stg){
    allClassData(function(rows){
      var miss = 0;
      (rows || []).forEach(function(r){
        if(r && r.data) out.push({ cls: r.cls, sec: r.sec, data: r.data, stage: stg });
        else miss++;
      });
      stages[stg] = { total: (rows || []).length, miss: miss };
      done++;
      if(done === 2){ ADM_ALL.both = { at: Date.now(), rows: out, stages: stages }; cb(ADM_ALL.both); }
    }, stg);
  });
}
function admRender(list, q, failed, stages){
  var box = document.getElementById('adm-qres');
  if(!box) return;
  if(failed){ box.innerHTML = '<div class="muted">مش قادر أجيب بيانات الفصول دلوقتي — جرّب تاني.</div>'; return; }
  if(!list.length){ box.innerHTML = '<div class="muted">مفيش مخدوم بالاسم أو الرقم ده في المرحلتين.</div>'; return; }
  var head = '<div class="muted" style="font-size:12px;margin-bottom:6px">لقيته ' + ar(list.length) + ' نتيجة في المرحلتين</div>';
  try{
    if(stages){
      var unread = [];
      ['primary', 'prep'].forEach(function(stg){
        var x = stages[stg];
        if(x && x.miss && x.miss >= x.total && x.total > 0) unread.push(admStageLabel(stg));
      });
      if(unread.length) head += '<div class="muted" style="font-size:11.5px;margin:-2px 0 6px">مقدرتش أقرأ فصول: ' + esc(unread.join(' و ')) + ' — محتاجة تصريح المرحلة دي.</div>';
    }
  }catch(e){}
  var rows = list.slice(0, 60).map(function(x){
    var st = x.st, ph = st.phone || st.phone_father || st.phone_mother || '';
    return '<tr><td><b>' + esc(st.name || '') + '</b>' +
      (st.school_year ? '<div class="muted" style="font-size:11px">' + esc(st.school_year) + '</div>' : '') + '</td>' +
      '<td>' + esc(admClsName(x.cls)) + (x.sec ? (' — ' + esc(admSecName(x.sec))) : '') + '</td>' +
      '<td dir="ltr" style="text-align:right">' + (ph ? ('<a href="tel:' + esc(String(ph).replace(/[^0-9+]/g, '')) + '">' + esc(ph) + '</a>') : '—') + '</td>' +
      '<td style="text-align:right">' + esc(admStageLabel(x.stage)) + '</td>' +
      '<td style="text-align:right">' + esc(fmtDate(st.birth) || '—') + '</td>' +
      '<td style="text-align:right"><button class="btn small ghost" type="button" data-open-cls="' + esc(x.cls) + '" data-open-name="' + esc(st.name || '') + '">افتح</button></td></tr>';
  }).join('');
  box.innerHTML = head +
    '<div class="tw sw"><table class="t" style="width:100%"><thead><tr><th scope="col">الاسم</th><th scope="col">الفصل</th><th scope="col">الموبايل</th><th scope="col">المرحلة</th><th scope="col">الميلاد</th><th scope="col"></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    (list.length > 60 ? '<div class="muted" style="font-size:12px;margin-top:6px">فيه نتايج أكتر — زوّد حرفين في البحث.</div>' : '');
}
function admSearch(q){
  var box = document.getElementById('adm-qres');
  q = String(q || '').trim();
  if(!box) return;
  if(q.length < 2){ box.innerHTML = ''; return; }
  box.innerHTML = '<div class="muted" style="font-size:12px">بيدوّر…</div>';
  admLoadBoth(function(res){
    if(res === null){ admRender([], q, true); return; }
    var out = [];
    (res.rows || []).forEach(function(r){
      if(!r || !r.data || !r.data.students) return;
      stFilter(r.data.students, q).forEach(function(st){ out.push({ st:st, cls:r.cls, sec:r.sec, stage:r.stage }); });
    });
    admRender(out, q, false, res.stages);
  });
}
/* ---------- مراجعة تغطية قراءات الجمعة ---------- */
window.frReviewRun = function(){
  var box = document.getElementById('fr-rev');
  if(!box) return;
  box.innerHTML = '<div class="muted">بيحمّل جدول القراءات…</div>';
  function build(){
    try{
      var d = window.__FRIDAY_READINGS_V1;
      if(!d){ box.innerHTML = '<div class="muted">مش قادر أحمّل جدول القراءات دلوقتي.</div>'; return; }
      var by = {};
      (d.fridays || []).forEach(function(f){ if(f && f.date) by[f.date] = f; });
      var full = 0, noSyn = 0, empty = 0, none = 0, rows = [];
      var _ds = (d.fridays || []).map(function(f){ return f && f.date; }).filter(Boolean).sort();
      var _last = _ds.length ? _ds[_ds.length - 1] : '';
      var cur = frNextFriday(todayISO()), end = _last, guard = 0;
      if(!_last || cur > _last){ box.innerHTML = '<div class="muted">مفيش جمع قادمة في جدول القراءات.</div>'; return; }
      while(cur <= end && guard++ < 80){
        var f = by[cur], st, col;
        if(f){
          var rd = f.readings || {};
          var core = !!(rd.paul && rd.catholic && rd.acts && rd.gospel && f.thread);
          var hasSyn = !!(f.synaxarion && f.synaxarion.summary) ||
            !!(window.__SYNAX_V1 && window.__SYNAX_V1[cur] && window.__SYNAX_V1[cur].summary);
          var rite = !!(f.rite || (f.hours && f.hours.length));
          if(rite){ st = 'طقس ' + (f.rite || 'ساعات'); col = '#1f6b3b'; full++; }
          else if(!core){ st = 'فاضي'; col = '#a33a3a'; empty++; }
          else if(!hasSyn){ st = 'ناقص السنكسار'; col = '#8a6a1e'; noSyn++; }
          else { st = 'كامل'; col = '#1f6b3b'; full++; }
        } else { st = 'مفيش سجل'; col = '#8a6a1e'; none++; }
        rows.push('<tr><td dir="ltr" style="text-align:right">' + cur + '</td>' +
          '<td style="color:' + col + ';font-weight:800">' + st + '</td>' +
          '<td>' + (f && f.coptic ? esc(f.coptic) : '—') + '</td></tr>');
        cur = frAdd(cur, 7);
      }
      box.innerHTML = '<div class="muted" style="font-size:12px;margin-bottom:8px">' +
        'كامل: <b style="color:#1f6b3b">' + ar(full) + '</b> · ناقص السنكسار: <b style="color:#8a6a1e">' + ar(noSyn) + '</b> · فاضي: <b style="color:#a33a3a">' + ar(empty) + '</b> · مفيش سجل: <b style="color:#6b6b6b">' + ar(none) + '</b>' +
        ' · إصدار الجدول: ' + esc(String(d.version || '') + ' — ' + String(d.updated_at || '')) + '</div>' +
        '<div class="tw sw" style="max-height:420px;overflow:auto"><table class="t" style="width:100%"><thead><tr><th scope="col">الجمعة</th><th scope="col">الحالة</th><th scope="col">القبطي</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
    }catch(e){ box.innerHTML = '<div class="muted">حصل خطأ في قراءة الجدول.</div>'; }
  }
  function afterData(){
    /* السنكسار جاي من ملف منفصل — بنحمّله قبل ما نحسب «ناقص السنكسار» */
    if(!window.__SYNAX_V1 && !window.__SYNAX_TRIED){
      window.__SYNAX_TRIED = 1;
      var sc = document.createElement('script');
      sc.src = 'fr-synax.v1.js';
      sc.onload = function(){ try{ build(); }catch(e){} };
      sc.onerror = function(){ try{ build(); }catch(e){} };
      document.head.appendChild(sc);
      return;
    }
    build();
  }
  try{ if(window.__FRIDAY_READINGS_V1) afterData(); else if(typeof frLoadData === 'function') frLoadData(afterData); else afterData(); }
  catch(e){ build(); }
};
try{
  document.addEventListener('click', function(e){
    if(e.target && e.target.id === 'fr-rev-btn'){ frReviewRun(); }
  });
}catch(e){}
function admDupRender(res){
  var box = document.getElementById('adm-dupres');
  if(!box) return;
  if(!res || !res.pairs){ box.innerHTML = '<div class="muted">مش قادر أقرأ الفصول دلوقتي — جرّب تاني.</div>'; return; }
  if(!res.pairs.length){
    box.innerHTML = '<div class="card" style="padding:12px 14px;border:1px solid #bfe3ca;background:#f4fbf6"><b style="font-size:13.5px">مفيش اشتباه في تكرار</b><div class="muted" style="font-size:11.5px;margin-top:2px">اتفحص ' + ar(res.total) + ' مخدوم.</div></div>';
    return;
  }
  var rows = res.pairs.slice(0, 80).map(function(x){
    function who(z){
      return '<b>' + esc(z.st.name || '') + '</b>' +
        '<div class="muted" style="font-size:11px">' + esc(admClsName(z.cls)) + (z.sec ? (' — ' + esc(admSecName(z.sec))) : '') + ' · ' + esc(admStageLabel(z.stage)) + '</div>';
    }
    return '<tr><td>' + who(x.a) + '</td><td>' + who(x.b) + '</td>' +
      '<td style="font-size:12px">' + esc(x.why) + '</td></tr>';
  }).join('');
  box.innerHTML = '<div class="muted" style="font-size:12px;margin-bottom:6px">فيه ' + ar(res.pairs.length) + ' اشتباه من ' + ar(res.total) + ' مخدوم — <b>عرض بس، مفيش أي تغيير في البيانات.</b></div>' +
    '<div class="tw sw"><table class="t" style="width:100%"><thead><tr><th scope="col">الأول</th><th scope="col">التاني</th><th scope="col">سبب الاشتباه</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    (res.pairs.length > 80 ? '<div class="muted" style="font-size:12px;margin-top:6px">فيه أكتر من ٨٠ — بيتعرض أول ٨٠.</div>' : '');
}
try{
  document.addEventListener('click', function(e){
    var d = (e.target && e.target.id === 'adm-dup') ? e.target : null;
    if(!d) return;
    var box = document.getElementById('adm-dupres');
    if(box) box.innerHTML = '<div class="muted" style="font-size:12px">بيدوّر… (بيقرأ فصول المرحلتين)</div>';
    d.disabled = true;
    admLoadBoth(function(res){
      d.disabled = false;
      if(res === null){ admDupRender(null); return; }
      try{ admDupRender(admDupFind(res.rows)); }
      catch(err){ if(box) box.innerHTML = '<div class="muted">حصل خطأ في الحساب — جرّب تاني.</div>'; }
    });
  });
}catch(e){}
try{
  document.addEventListener('click', function(e){
    var b = (e.target && e.target.closest) ? e.target.closest('[data-open-cls]') : null;
    if(!b) return;
    try{ sessionStorage.setItem('ss.focusName', b.getAttribute('data-open-name') || ''); }catch(err){}
    location.hash = '#/class/' + b.getAttribute('data-open-cls');
  });
}catch(e){}
try{
  document.addEventListener('input', function(e){
    if(!e.target || e.target.id !== 'adm-q') return;
    var v = e.target.value;
    if(ADM_QT) clearTimeout(ADM_QT);
    ADM_QT = setTimeout(function(){ admSearch(v); }, 280);
  });
}catch(e){}
})();

;

/* ================= fx9: لوحة الافتقاد الذكية + ورقة افتقاد للطباعة =================
   زيادة على الموجود: مفيش تغيير في منطق الحفظ ولا في الصلاحيات ولا في قاعدة البيانات. */
(function(){
'use strict';
function ph(st){
  var p = (st && (st.phone || st.phone_father || st.phone_mother)) || '';
  return String(p).replace(/[^0-9+]/g, '');
}
function phTxt(st){
  var p = (st && (st.phone || st.phone_father || st.phone_mother)) || '';
  return String(p || '—');
}
function recFridays(){
  /* الجمعات اللي اتسجل فيها علامة فعلًا، من أول الشهر لآخره */
  /* مصدر الغياب هو المتابعة الأسبوعية (فيها 11/12 كمان) — مش الافتقاد */
  var ym = (typeof MEM !== 'undefined' && MEM.weekMonth) ? MEM.weekMonth : todayISO().slice(0,7);
  var days = monthFridays(ym);
  var cs = classStart(MEM.cls);
  if(cs) days = days.filter(function(x){ return x >= cs; });
  var mm = weeklyMap(), out = [];
  days.forEach(function(d){
    var any = false;
    (MEM.data.students || []).forEach(function(st){
      var w = (mm[st.id] || {})[d] || {};
      if(w.m || w.t || w.s) any = true;
    });
    if(any) out.push(d);
  });
  return out;
}
function absentTwo(){
  var f = recFridays();
  if(f.length < 2) return [];
  var a = f[f.length - 1], b = f[f.length - 2];
  var mm = weeklyMap(), out = [];
  (MEM.data.students || []).forEach(function(st){
    /* مخدوم اتسجل بعد أول جمعة من الاتنين: مش غايب — كان لسه ما دخلش الخدمة */
    var made = String(st.created_at || '').slice(0, 10);
    if(made && made > b) return;
    var w1 = (mm[st.id] || {})[a] || {}, w2 = (mm[st.id] || {})[b] || {};
    var gone1 = !(w1.m || w1.t || w1.s), gone2 = !(w2.m || w2.t || w2.s);
    if(gone1 && gone2) out.push({ st:st, a:a, b:b });
  });
  return out;
}
function missingData(){
  var noPhone = [], noBirth = [];
  (MEM.data.students || []).forEach(function(st){
    if(!ph(st)) noPhone.push(st);
    if(!String(st.birth || '').trim()) noBirth.push(st);
  });
  return { noPhone:noPhone, noBirth:noBirth };
}
function nmList(arr, n){
  var names = arr.slice(0, n).map(function(x){ return esc((x.st || x).name || ''); });
  var rest = arr.length - names.length;
  return names.join(' · ') + (rest > 0 ? (' — وغيرهم ' + ar(rest)) : '');
}
window.folNeedPanel = function(){
  var box = document.getElementById('fol-need');
  if(!box || !MEM || !MEM.data) return;
  var two = absentTwo(), miss = missingData(), f = recFridays();
  var bits = [];
  bits.push('<div class="card" style="margin-bottom:10px;border:1px solid var(--line)">' +
    '<div class="row between" style="gap:8px;flex-wrap:wrap;align-items:center">' +
    '<b style="font-size:14px">لوحة الافتقاد</b>' +
    '<button class="btn small" type="button" id="fol-sheet">اطبع ورقة الافتقاد</button></div>' +
    '<div class="kv" style="margin-top:8px">' +
    '<div><span>غايب جمعتين ورا بعض</span><b>' + ar(two.length) + '</b></div>' +
    '<div><span>من غير موبايل</span><b>' + ar(miss.noPhone.length) + '</b></div>' +
    '<div><span>من غير تاريخ ميلاد</span><b>' + ar(miss.noBirth.length) + '</b></div>' +
    '</div>');
  if(two.length){
    bits.push('<div class="muted" style="font-size:12px;margin-top:8px;line-height:1.8">' +
      'غايبين ' + esc(f[f.length-2].slice(8,10) + '/' + f[f.length-2].slice(5,7)) + ' و' +
      esc(f[f.length-1].slice(8,10) + '/' + f[f.length-1].slice(5,7)) + ': ' + nmList(two, 10) + '</div>');
  } else {
    bits.push('<div class="muted" style="font-size:12px;margin-top:8px">مفيش حد غايب جمعتين ورا بعض' +
      (f.length < 2 ? ' (لسه محتاج جمعتين مسجلين على الأقل)' : '') + '.</div>');
  }
  if(miss.noPhone.length){
    bits.push('<div class="muted" style="font-size:12px;margin-top:4px;line-height:1.8">ناقصهم موبايل: ' + nmList(miss.noPhone, 10) + '</div>');
  }
  if(miss.noBirth.length){
    bits.push('<div class="muted" style="font-size:12px;margin-top:4px;line-height:1.8">ناقصهم تاريخ ميلاد: ' + nmList(miss.noBirth, 10) + '</div>');
  }
  bits.push('</div>');
  box.innerHTML = bits.join('');
  var b = document.getElementById('fol-sheet');
  if(b) b.onclick = function(){ folPrintSheet(); };
};

window.folPrintSheet = function(){
  try{
    var s = servant() || {}, ci = classInfo(MEM.cls) || {};
    var two = absentTwo(), f = recFridays(), mm = weeklyMap();
    var last = f.length ? f[f.length - 1] : '';
    var rows = [], n = 0;
    (MEM.data.students || []).forEach(function(st){
      var w = last ? ((mm[st.id] || {})[last] || {}) : {};
      var absent = last ? !(w.m || w.t || w.s) : false;
      if(!absent) return;
      n++;
      rows.push('<tr><td>' + ar(n) + '</td><td>' + esc(st.name || '') + '</td>' +
        '<td dir="ltr">' + esc(phTxt(st)) + '</td>' +
        '<td>' + (two.some(function(x){ return x.st.id === st.id; }) ? '✔' : '') + '</td>' +
        '<td style="width:22%"></td></tr>');
    });
    if(!rows.length){ toast('مفيش حد غايب على آخر جمعة مسجّلة'); return; }
    var html = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<title>ورقة افتقاد — ' + esc(ci.name || '') + '</title>' +
      '<style>' + fontFaceCss() + '</style><style>' +
      'body{font-family:Cairo,Tahoma,sans-serif;padding:18px;color:#241f18}' +
      'h1{font-size:19px;margin:0 0 4px}.sub{color:#736a5a;font-size:12px;margin-bottom:14px}' +
      'table{width:100%;border-collapse:collapse;font-size:13px}' +
      'th,td{border:1px solid #d8cfbc;padding:7px 8px;text-align:right}' +
      'th{background:#f5efe2;font-weight:800}tr:nth-child(even) td{background:#fcfaf4}' +
      '</style></head><body>' +
      '<h1>ورقة افتقاد — ' + esc(ci.name || '') + (MEM.section ? (' — ' + esc(secLabel(MEM.section) || '')) : '') + '</h1>' +
      '<div class="sub">الجمعة ' + esc(last ? (last.slice(8,10) + '/' + last.slice(5,7) + '/' + last.slice(0,4)) : '—') +
      ' · الخادم: ' + esc(s.name || '') + ' · عدد الغايبين: ' + ar(n) + '</div>' +
      '<table><thead><tr><th>م</th><th>الاسم</th><th>الموبايل</th><th>غايب جمعتين</th><th>ملاحظات الافتقاد</th></tr></thead>' +
      '<tbody>' + rows.join('') + '</tbody></table>' +
      '<div class="sub" style="margin-top:12px">العمود الأخير للكتابة باليد بعد المكالمة.</div>' +
      '</body></html>';
    var w = window.open('', '_blank');
    if(!w){ toast('المتصفح منع فتح صفحة الطباعة — اسمح بالنوافذ المنبثقة'); return; }
    w.document.open(); w.document.write(html); w.document.close();
    setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} }, 500);
  }catch(e){ toast('مش قادر أجهّز ورقة الافتقاد'); }
};
})();

;

/* ===== fx14: الأدوار والصلاحيات + دليل الاستخدام + تصدير سجل النشاط + فحص نسخة الأبلكيشن ===== */
(function(){
function mk(html){ var d=document.createElement('div'); d.innerHTML=html.trim(); return d.firstChild; }
var GUIDE =
'<h2>دليل الاستخدام</h2>' +
'<div style="text-align:right;line-height:1.9">' +
'<b>١) الدخول</b><br>اكتب كود الخادم وباسورد الفصل. لو الكود مش معاك، خُده من أمين فصلك.<br><br>' +
'<b>٢) الحضور</b><br>افتح فصلك، اختار الجمعة، علّم الحاضرين. الحفظ بيتم مع كل علامة.<br><br>' +
'<b>٣) الافتقاد</b><br>لوحة الافتقاد بتوريك مين غايب جمعتين ورا بعض، ومين ناقصه تليفون أو تاريخ ميلاد. زرار ورقة الافتقاد بيطبع الأسماء اللي محتاجة زيارة.<br><br>' +
'<b>٤) المتابعة الأسبوعية</b><br>الشبكة الشهرية لكل الجمَع. «فاضل X» = عدد المخدومين اللي لسه محتاجين متابعة في الجمعة المفتوحة — بيتغيّر مع كل تعليم حضور، لكنه <b>مش بيتأثر بالبحث</b>. و«معروض X من Y» = اللي ظاهر بعد البحث.<br><br>' +
'<b>٥) التقارير</b><br>تقرير الشهر وملخص الشهر بيطلعوا نفس الأرقام. لو ظهر تنبيه قبل الطباعة اقراه، لأنه بيقول إيه الناقص.<br><br>' +
'<b>٦) الأدمن</b><br>بحث شامل في كل الفصول، مراجعة قراءات الجمعة، سجل النشاط، وباسوردات المراحل. أي تعديل على بيانات مخدوم محتاج باسورد التعديل.<br><br>' +
'<b>٧) الأبلكيشن</b><br>لو نزلت نسخة أحدث هيظهر شريط في آخر الصفحة. بياناتك على السيرفر، فالتحديث مش بيضيّع حاجة.' +
'</div>';
function addCard(){
  if(document.getElementById('fx14-roles')) return;
  if(!document.getElementById('adm-out')) return;
  var app=document.getElementById('app'); if(!app) return;
  var card=mk(
   '<div class="card" id="fx14-roles">' +
   '<h3 style="margin:0 0 6px">الأدوار والصلاحيات</h3>' +
   '<div class="muted" style="margin-bottom:10px">مين بيقدر يعمل إيه.</div>' +
   '<div style="overflow:auto"><table class="t"><thead><tr><th scope="col">الدور</th><th scope="col">بيقدر يعمل إيه</th><th scope="col">محتاج إيه</th></tr></thead><tbody>' +
   '<tr><td>خادم</td><td>يفتح فصله ويسجّل الحضور والافتقاد والمتابعة</td><td>كود الخادم + باسورد الفصل</td></tr>' +
   '<tr><td>أمين فصل</td><td>يضيف ويعدّل <b>ويحذف</b> مخدومين فصله. تغيير باسورد الفصل من صفحة الأدمن بس</td><td>باسورد التعديل</td></tr>' +
   '<tr><td>أمين مرحلة</td><td>صفحة الأدمن للمرحلة: كل الفصول، البحث الشامل، التقارير، قراءات الجمعة، سجل النشاط</td><td>باسورد أدمن المرحلة</td></tr>' +
   '<tr><td>الأدمن العام</td><td>كل المراحل الأربعة + باسوردات المراحل + الحظر والاسترجاع</td><td>باسورد الجوكر</td></tr>' +
   '</tbody></table></div>' +
   '<div class="row" style="margin-top:12px;gap:9px">' +
   '<button class="btn small" type="button" id="fx14-guide">دليل الاستخدام</button>' +
   '<button class="btn small ghost" type="button" id="fx14-exp">نزّل المعروض من السجل (CSV)</button>' +
   '</div></div>');
  app.appendChild(card);
  var g=document.getElementById('fx14-guide');
  if(g) g.onclick=function(){ if(typeof modal==='function') modal(GUIDE); };
  var x=document.getElementById('fx14-exp');
  if(x) x.onclick=function(){
    var tb=document.getElementById('actb'); if(!tb){ if(typeof toast==='function') toast('سجل النشاط مش مفتوح'); return; }
    var rows=[['الوقت','مين','عمل إيه','تفاصيل']];
    Array.prototype.forEach.call(tb.querySelectorAll('tr'),function(tr){
      var c=Array.prototype.map.call(tr.children,function(td){ return String(td.textContent||'').replace(/\s+/g,' ').trim(); });
      if(c.length===4) rows.push(c);
    });
    if(rows.length<2){ if(typeof toast==='function') toast('مفيش صفوف ظاهرة في السجل'); return; }
    var csv='\ufeff'+rows.map(function(r){ return r.map(function(v){ v=String(v); if(/^[=+\-@]/.test(v)) v="'"+v; return '"'+v.replace(/"/g,'""')+'"'; }).join(','); }).join('\r\n');
    var name='activity-'+(typeof todayISO==='function'?todayISO():new Date().toISOString().slice(0,10))+'.csv';
    if(typeof download==='function') download(name, csv, 'text/csv;charset=utf-8');
    else { var b=new Blob([csv],{type:'text/csv;charset=utf-8'}); var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; a.click(); }
  };
}
try{
  var mo=new MutationObserver(function(){ if(document.getElementById('adm-out') && !document.getElementById('fx14-roles')) setTimeout(addCard,60); });
  mo.observe(document.documentElement,{childList:true,subtree:true});
}catch(e){}
setInterval(function(){ if(document.getElementById('adm-out')) addCard(); },4000);
function verBar(txt,url){
  if(document.getElementById('fx14-ver')) return;
  var b=mk('<div id="fx14-ver" style="position:fixed;inset-inline:0;bottom:0;z-index:9999;background:#26316f;color:#fff;padding:10px 14px;font-size:14px;display:flex;gap:10px;align-items:center;justify-content:center">' +
   '<span>'+txt+'</span><a href="'+url+'" style="color:#ffd76a;font-weight:700">حمّل التحديث</a>' +
   '<button type="button" style="background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer" aria-label="إغلاق">×</button></div>');
  document.body.appendChild(b);
  var btn=b.querySelector('button'); if(btn) btn.onclick=function(){ b.remove(); };
}
function verNum(x){ return String(x == null ? '' : x).split('.').map(function(p){ return parseInt(p, 10) || 0; }); }
function verCmp(a, b){
  var A = verNum(a), B = verNum(b), n = Math.max(A.length, B.length);
  for(var i = 0; i < n; i++){ var x = A[i] || 0, y = B[i] || 0; if(x !== y) return x > y ? 1 : -1; }
  return 0;
}
function installedVer(){
  try{
    var H=window.AndroidHost;
    if(!H || typeof H.getAppVersion!=='function') return null;
    var raw=String(H.getAppVersion()||'').replace(/^\s+|\s+$/g,'');
    if(!raw) return null;
    var o=null; try{ o=JSON.parse(raw); }catch(e){ o=null; }
    var code=0, name='';
    if(o && typeof o==='object'){ code=parseInt(o.versionCode,10)||0; name=String(o.versionName||'').replace(/[^0-9.]/g,''); }
    else { name=raw.replace(/"/g,'').replace(/[^0-9.]/g,''); }
    if(!code && !name) return null;
    return { code:code, name:name };
  }catch(e){ return null; }
}
try{
  fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(v){
    if(!v || !v.apkUrl) return;
    /* المقارنة دايمًا بالنسخة المثبّتة فعلًا اللي التطبيق بيقولها — مفيش رقم مكتوب في الصفحة.
       التطبيق بيرجّع {"versionName":"1.19","versionCode":22} من AndroidHost.getAppVersion. */
    var inst = installedVer();
    if(!inst) return;
    var svc = parseInt(v.versionCode,10)||0;
    var newer = false;
    if(inst.code > 0 && svc > 0) newer = (svc > inst.code);
    /* مفيش versionCode؟ نقارن الأرقام نفسها — «!==» كانت بتقول «فيه تحديث» حتى لو النسخة اللي على السيرفر أقدم */
    else if(inst.name && v.versionName) newer = (verCmp(v.versionName, inst.name) > 0);
    if(newer) verBar('فيه نسخة أحدث من الأبلكيشن ('+(v.versionName||v.versionCode)+')', v.apkUrl);
  }).catch(function(){});
}catch(e){}
})();
