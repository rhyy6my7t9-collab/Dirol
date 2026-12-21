/* DIROL TAMAGOTCHI для DIROL.
   Подключается одной строкой в index.html (после cherry.js). Сам добавляет кнопку и игровой экран.
   Вся игровая логика, вишенки и награды - на сервере (Supabase, функции dt_*). Здесь только картинка и звук. */
(function () {
  'use strict';
  var SB_URL = 'https://tkvyeujxwsnavdpaemqh.supabase.co';
  var SB_KEY = 'sb_publishable_UcaXddeeqcHbJpiDrgtXnA_7gW_wART'; // публичный ключ, его можно показывать
  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/[^\/]*$/, '') : '';
  var A = base + 'tama/';

  /* ================= НАСТРОЙКИ (меняйте здесь) ================= */
  var SKIN_FILE = {
    casual: '01_casual.png', king: '02_king.png', business: '03_business.png',
    west_coast: '04_west_coast.png', vampire_prince: '05_vampire_prince.png', y2k: '06_y2k.png',
    nba_legend: '07_nba_legend.png', skater: '08_skater.png', racer: '09_racer.png'
  };
  // Какие аудиофайлы есть для каждой категории (имена без .m4a)
  var VOICE = {
    hungry: ['hungry_v1', 'hungry_v2'], thirsty: ['thirsty_v1'], sleepy: ['sleepy_v1', 'sleepy_v2'],
    bored: ['bored_v1', 'bored_v2'], happy: ['happy_v1', 'happy_v2'], welcome: ['welcome_v1', 'welcome_v2']
  };
  // ВРЕМЕННЫЕ тексты облачка. Впишите сюда то, что реально говорится в ваших записях.
  var TEXTS = {
    hungry: ["I'm hungry..."], thirsty: ["I'm thirsty..."], sleepy: ["So sleepy..."],
    bored: ["I'm bored..."], happy: ["I'm happy!"], welcome: ["Hey! Welcome back!"]
  };
  var TASK_LABEL = {
    feed: 'Покормить Dirol', wash: 'Помыть Dirol', play: 'Поиграть с Dirol',
    sleep: 'Уложить Dirol спать', pet: 'Порадовать Dirol', drink: 'Напоить Dirol'
  };
  var LOW = 25, LOW_MOOD = 35;               // ниже этих значений Dirol просит о помощи
  var VOICE_GAP = 45000, VOICE_CAT_GAP = 120000, VOICE_MAX = 3; // паузы между репликами, лимит повторов
  var WELCOME_GAP = 6 * 3600 * 1000;         // приветствие не чаще раза в 6 часов
  /* ============================================================= */

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ничего */ } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pad(n, l) { n = String(n); while (n.length < l) n = '0' + n; return n; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ---------- шрифт и стили ---------- */
  var f = document.createElement('link');
  f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
  document.head.appendChild(f);
  var css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = base + 'tamagotchi.css';
  document.head.appendChild(css);

  /* ---------- пиксельные картинки, нарисованные кодом ---------- */
  var S = {};
  function def(n, rows, pal) {
    var h = rows.length, w = rows[0].length, c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    for (var y = 0; y < h; y++) for (var i = 0; i < w; i++) {
      var k = rows[y].charAt(i);
      if (pal[k]) { x.fillStyle = pal[k]; x.fillRect(i, y, 1, 1); }
    }
    S[n] = { u: c.toDataURL(), w: w, h: h };
  }
  def('cherry', ['....gg....', '...g..g...', '..g....g..', '.rrr..rrr.', 'rRRRrrRRRr', 'rRwRrrRwRr', 'rRRRrrRRRr', '.rrr..rrr.'],
    { r: '#8a0f2a', R: '#ff3b5c', w: '#ffd0d8', g: '#3fa34d' });
  def('burger', ['...bbbbbb...', '..bBBBBBBb..', '.bBBsBBsBBb.', '.bBBBBBBBBb.', '.gggggggggg.', '.cccccccccc.', '.mmmmmmmmmm.', '.bBBBBBBBBb.', '..bbbbbbbb..'],
    { b: '#a05a1a', B: '#e8a23a', s: '#fff3c4', g: '#4cbf4c', c: '#ffd23f', m: '#7a2f1a' });
  def('glass', ['kkkkkkkk', 'k.ww.wwk', 'k.ww.wwk', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', '.kbbbbk.', '.kbbbbk.', '..kkkk..'],
    { k: '#dfe9ff', w: '#ffffff66', b: '#4aa8ff' });
  def('phone', ['kkkkkkkk', 'kwwwwwwk', 'kwsssswk', 'kwsssswk', 'kwsssswk', 'kwsssswk', 'kwsssswk', 'kwsssswk', 'kwsssswk', 'kwsssswk', 'kwwwwwwk', 'kwwhhwwk', 'kwwhhwwk', 'kkkkkkkk'],
    { k: '#8a8fa0', w: '#f4f6fb', s: '#2b6cff', h: '#c0c4d0' });
  def('drop', ['..b..', '..b..', '.bbb.', 'bbwbb', 'bbbbb', 'bbbbb', '.bbb.'], { b: '#4aa8ff', w: '#ffffff' });
  def('heart', ['.rr.rr.', 'rRRrRRr', 'rRRRRRr', '.rRRRr.', '..rRr..', '...r...'], { r: '#a0102e', R: '#ff4d79' });
  def('fly', ['w.k.w', 'wkkkw', '.kkk.', '..k..'], { k: '#111111', w: '#9fd8ff' });
  def('foam', ['..www..', '.wcccw.', 'wcccccw', 'wcccccw', 'wcccccw', '.wcccw.', '..www..'], { w: '#ffffff', c: '#bfe6ff' });
  def('spark', ['..y..', '..y..', 'yyyyy', '..y..', '..y..'], { y: '#ffd23f' });
  def('moon', ['..yyyy..', '.yyy....', 'yyy.....', 'yyy.....', 'yyy.....', 'yyy.....', '.yyy..yy', '..yyyyy.'], { y: '#ffe98a' });
  def('hand', ['.sss.', 'sssss', 'sssss', '.sss.'], { s: '#e8b99a' });

  function img(n, scale, cls) {
    var i = new Image();
    i.src = S[n].u; i.draggable = false;
    i.className = 'dt-spr ' + (cls || '');
    i.style.width = (S[n].w * scale) + 'px'; i.style.height = (S[n].h * scale) + 'px';
    return i;
  }

  /* ---------- звуки (маленькие 8-битные писки, без музыки) ---------- */
  var actx = null;
  var SFX = {
    click: [[660, .04]], feed: [[300, .06], [400, .06], [300, .06]], drink: [[800, .05], [700, .05], [600, .05]],
    wash: [[500, .05], [600, .05], [700, .05], [800, .05]], cherry: [[988, .07], [1319, .14]],
    level: [[523, .1], [659, .1], [784, .1], [1047, .28]], phone: [[1200, .03], [900, .03], [1200, .03]],
    buy: [[440, .06], [660, .06], [880, .14]], err: [[200, .12]]
  };
  function sfx(n) {
    if (!st || !st.settings.sound_on) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime;
      SFX[n].forEach(function (s) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'square'; o.frequency.value = s[0];
        g.gain.setValueAtTime(.05, t); g.gain.linearRampToValueAtTime(0, t + s[1]);
        o.connect(g); g.connect(actx.destination);
        o.start(t); o.stop(t + s[1]); t += s[1];
      });
    } catch (e) { /* звук не обязателен */ }
  }

  /* ---------- связь с Supabase (та же анонимная сессия, что у Cherry Mines) ---------- */
  var db = null, authP = null;
  async function client() {
    if (!db) {
      var mod = await import('https://esm.sh/@supabase/supabase-js@2');
      db = mod.createClient(SB_URL, SB_KEY);
    }
    return db;
  }
  function ensureAuth() {
    if (!authP) {
      authP = (async function () {
        var c = await client();
        var s = (await c.auth.getSession()).data.session;
        if (!s) { var r = await c.auth.signInAnonymously(); if (r.error) throw r.error; }
      })();
      authP.catch(function () { authP = null; });
    }
    return authP;
  }
  async function rpc(name, args) {
    await ensureAuth();
    var c = await client();
    var r = await c.rpc(name, args || {});
    if (r.error && /not_authenticated|JWT/i.test(r.error.message || '')) {
      authP = null; await ensureAuth(); r = await c.rpc(name, args || {});
    }
    if (r.error) throw r.error;
    return r.data;
  }
  var ERR = {
    cooldown: 'Подожди секунду...', not_enough_cherries: 'Не хватает вишенок', already_owned: 'Этот образ уже куплен',
    skin_not_owned: 'Сначала купи этот образ', choose_start_skin_first: 'Сначала выбери образ',
    'Anonymous sign-ins are disabled': 'Вход в игру выключен. Включите Anonymous Sign-ins в Supabase.',
    'Could not find the function': 'Игра ещё не установлена в базе. Запустите dirol-tama.sql.'
  };
  function errText(e) {
    var m = (e && e.message) || '';
    for (var k in ERR) if (m.indexOf(k) >= 0) return ERR[k];
    return 'Не получилось. Проверь интернет и попробуй ещё раз.';
  }

  /* ---------- каркас ---------- */
  var st = null, booted = false, busy = false;
  var root = el('div', 'dt-root'); root.hidden = true;
  root.innerHTML =
    '<div class="dt-room"></div>' +
    '<div class="dt-stage"><div class="dt-shadowfloor"></div><div class="dt-char"><img class="dt-skin" alt="Dirol"></div><div class="dt-fx"></div></div>' +
    '<div class="dt-bubble dt-px"></div>' +
    '<div class="dt-top">' +
    '<div class="dt-r1"><div><div class="dt-name dt-px">DIROL</div><div class="dt-lvl dt-px"></div></div><div class="dt-bal dt-px"><span class="dt-cn"></span></div></div>' +
    '<div class="dt-xp dt-px"><span class="dt-xpt"></span><div class="dt-bar"><i></i></div></div>' +
    '<div class="dt-needs"></div></div>' +
    '<div class="dt-icons"></div>' +
    '<div class="dt-btns"></div>' +
    '<div class="dt-toast dt-px"></div>';
  document.body.appendChild(root);
  root.querySelector('.dt-room').style.backgroundImage = 'url(' + A + 'room.png)';
  var q = function (s) { return root.querySelector(s); };
  var stage = q('.dt-stage'), charEl = q('.dt-char'), skinEl = q('.dt-skin'), fx = q('.dt-fx'), bubble = q('.dt-bubble'), toastEl = q('.dt-toast');
  root.querySelector('.dt-bal').insertBefore(img('cherry', 2), q('.dt-cn'));

  var NEEDS = [['hunger', 'FOOD'], ['thirst', 'DRINK'], ['energy', 'ENERGY'], ['hygiene', 'CLEAN'], ['happiness', 'MOOD']];
  var needsBox = q('.dt-needs'), needBars = {};
  NEEDS.forEach(function (n) {
    var b = el('button', 'dt-need dt-px' + (n[0] === 'thirst' ? ' tap' : ''));
    b.type = 'button';
    b.innerHTML = '<span>' + n[1] + '</span><div class="dt-bar"><i></i></div>';
    needsBox.appendChild(b); needBars[n[0]] = b;
    if (n[0] === 'thirst') b.addEventListener('click', function () { act('drink'); }); // нажми на шкалу жажды, чтобы напоить
  });

  var btnBox = q('.dt-btns');
  [['feed', 'FEED', 'burger', 'b1'], ['sleep', 'SLEEP', 'moon', 'b2'], ['wash', 'WASH', 'foam', 'b3'], ['play', 'PLAY', 'phone', 'b4']].forEach(function (b) {
    var x = el('button', 'dt-btn dt-px ' + b[3]); x.type = 'button';
    x.appendChild(img(b[2], 3)); x.appendChild(document.createTextNode(b[1]));
    x.addEventListener('click', function () { act(b[0]); });
    btnBox.appendChild(x);
  });

  var iconBox = q('.dt-icons');
  function ibtn(txt, cls, fn) { var b = el('button', 'dt-ibtn dt-px ' + (cls || ''), txt); b.type = 'button'; b.addEventListener('click', function () { sfx('click'); fn(); }); iconBox.appendChild(b); return b; }
  ibtn('X', '', closeGame);
  ibtn('SKIN', '', openShop);
  var taskBtn = ibtn('TASK', 'tasks', openTasks);
  ibtn('SET', '', openSettings);

  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
  }

  /* ---------- эффекты ---------- */
  function unit() { return Math.max(2, Math.round(stage.clientWidth / 42)); }
  function place(e, xc, yc) { // xc, yc - доля ширины/высоты персонажа
    e.style.left = ((0.30 + xc) / 1.6 * 100) + '%';
    e.style.top = ((0.12 + yc) / 1.12 * 100) + '%';
    e.style.marginLeft = (-parseFloat(e.style.width) / 2) + 'px';
    e.style.marginTop = (-parseFloat(e.style.height) / 2) + 'px';
  }
  function addFx(n, xc, yc, cls, ms, k) {
    var e = img(n, unit() * (k || 1), cls);
    place(e, xc, yc); fx.appendChild(e);
    if (ms) setTimeout(function () { if (e.parentNode) e.remove(); }, ms);
    return e;
  }
  function addZ(xc, yc, ms) {
    var e = el('div', 'dt-px dt-rise', 'Z');
    e.style.cssText = 'position:absolute;color:#cfe0ff;font-size:' + (unit() * 3) + 'px;left:' + ((0.30 + xc) / 1.6 * 100) + '%;top:' + ((0.12 + yc) / 1.12 * 100) + '%';
    fx.appendChild(e); setTimeout(function () { e.remove(); }, ms || 1400);
  }
  function floatText(txt, withCherry) {
    var e = el('div', 'dt-float dt-px dt-rise');
    if (withCherry) e.appendChild(img('cherry', 2));
    e.appendChild(document.createTextNode(' ' + txt));
    e.style.marginLeft = '-40px';
    root.appendChild(e); setTimeout(function () { e.remove(); }, 1500);
  }
  function bigText(txt) {
    var e = el('div', 'dt-levelup dt-px', txt);
    root.appendChild(e); setTimeout(function () { e.remove(); }, 1800);
  }
  function sparkles(n) {
    for (var i = 0; i < n; i++) setTimeout(function () { addFx('spark', rnd(.1, .9), rnd(.1, .9), 'dt-pop', 700, 1); }, i * 90);
  }
  function flash() { var e = el('div', 'dt-flash'); root.appendChild(e); setTimeout(function () { e.remove(); }, 450); }

  /* ---------- состояние персонажа ---------- */
  var idleN = 1, trans = null, sleepUntil = 0, moodIcon = null, zzzT = null;
  function moodKey() {
    var low = [];
    if (st.hunger < LOW) low.push('hungry');
    if (st.thirst < LOW) low.push('thirsty');
    if (st.energy < LOW) low.push('sleepy');
    if (st.hygiene < LOW) low.push('dirty');
    if (st.happiness < LOW_MOOD) low.push('bored');
    if (low.length >= 2) return 'angry';
    if (low.length === 1) return low[0];
    return st.happiness >= 85 ? 'happy' : 'ok';
  }
  function applyBase() {
    if (!st) return;
    var m = moodKey(), sleeping = Date.now() < sleepUntil;
    var c = 'dt-char';
    if (trans) c += ' ' + trans;
    else if (sleeping) c += ' a-sleep';
    else if (m === 'angry') c += ' m-angry';
    else if (m === 'hungry' || m === 'thirsty' || m === 'sleepy' || m === 'bored') c += ' m-sad';
    else c += ' a-idle' + idleN;
    if (st.hygiene < 40) c += ' m-dirty';
    charEl.className = c;
    // значок настроения над головой
    if (moodIcon) { moodIcon.remove(); moodIcon = null; }
    if (!trans && !sleeping) {
      var map = { hungry: 'burger', thirsty: 'drop', dirty: 'fly', happy: 'heart' };
      if (map[m]) moodIcon = addFx(map[m], .5, -.05, 'dt-blinkfx', 0, .8);
      else if (m === 'sleepy' || m === 'bored' || m === 'angry') {
        moodIcon = el('div', 'dt-px dt-blinkfx', m === 'sleepy' ? 'Zz' : (m === 'bored' ? '...' : '!!'));
        moodIcon.style.cssText = 'position:absolute;font-size:' + (unit() * 3) + 'px;color:' + (m === 'angry' ? '#ff3b5c' : '#cfe0ff') + ';left:' + (0.8 / 1.6 * 100) + '%;top:2%;margin-left:-14px';
        fx.appendChild(moodIcon);
      }
    }
    // мухи, если давно не мылся
    var flies = fx.querySelectorAll('.dt-flyx');
    if (st.hygiene < LOW && !flies.length) {
      for (var i = 0; i < 3; i++) { var fl = addFx('fly', rnd(.2, .8), rnd(.1, .5), 'dt-fly dt-flyx', 0, .9); fl.style.animationDelay = (-i * .35) + 's'; }
    } else if (st.hygiene >= LOW) { flies.forEach(function (x) { x.remove(); }); }
    // Z-ки во сне
    clearInterval(zzzT);
    if (sleeping && !trans) zzzT = setInterval(function () { addZ(.7, .06, 1400); }, 1100);
  }
  function transient(cls, ms, done) {
    trans = cls; applyBase();
    clearTimeout(transient.t);
    transient.t = setTimeout(function () { trans = null; applyBase(); if (done) done(); }, ms);
  }
  setInterval(function () { // разные idle, чтобы не повторять один цикл
    if (root.hidden || trans) return;
    idleN = 1 + Math.floor(Math.random() * 3); applyBase();
  }, 7000);

  /* ---------- анимации действий ---------- */
  var MOUTH = [.5, .17];
  function aFeed(done) {
    var b = addFx('burger', .95, .55, '', 0, 1.1);
    b.style.transition = reduce ? 'none' : 'left .8s steps(8), top .8s steps(8)';
    setTimeout(function () { place(b, MOUTH[0], MOUTH[1] + .02); }, 30);
    transient('a-eat', 3000, function () { addFx('heart', .5, .02, 'dt-rise', 1400, 1); if (done) done(); });
    setTimeout(function () { b.remove(); for (var i = 0; i < 4; i++) addFx('spark', rnd(.4, .6), rnd(.2, .3), 'dt-fall', 900, .5); }, 2300);
  }
  function aDrink(done) {
    var g = addFx('glass', .95, .5, '', 0, 1.2);
    g.style.transition = reduce ? 'none' : 'left .6s steps(6), top .6s steps(6)';
    setTimeout(function () { place(g, MOUTH[0] + .04, MOUTH[1] + .03); }, 30);
    transient('a-drink', 2400, done);
    setTimeout(function () { g.remove(); }, 2000);
    for (var i = 0; i < 4; i++) (function (i) { setTimeout(function () { addFx('drop', rnd(.45, .55), .25, 'dt-fall', 900, .8); }, 700 + i * 300); })(i);
  }
  function aWash(done) {
    for (var i = 0; i < 12; i++) (function (i) { setTimeout(function () { addFx('foam', rnd(.15, .85), rnd(.1, .85), 'dt-pop', 1200, rnd(.7, 1.3)); }, i * 220); })(i);
    for (var j = 0; j < 8; j++) (function (j) { setTimeout(function () { addFx('drop', rnd(.2, .8), .02, 'dt-fall', 900, .8); }, j * 330); })(j);
    transient('a-wash', 3000, function () { sparkles(6); if (done) done(); });
  }
  function aPlay(done) {
    var ph = addFx('phone', .5, .42, 'dt-glow-ph', 0, 1.1);
    ph.style.animation = 'dt-glow .5s steps(2) infinite';
    var hl = addFx('hand', .41, .45, '', 0, 1.2), hr = addFx('hand', .59, .45, '', 0, 1.2);
    var tp = setInterval(function () { sfx('phone'); hr.style.marginTop = (parseFloat(hr.style.marginTop) + (Math.random() > .5 ? 2 : -2)) + 'px'; hl.style.marginTop = (parseFloat(hl.style.marginTop) + (Math.random() > .5 ? 2 : -2)) + 'px'; }, 380);
    var ex = setInterval(function () { addFx(Math.random() > .5 ? 'heart' : 'spark', rnd(.3, .7), .02, 'dt-rise', 1400, .8); }, 1600);
    transient('a-play', 6500, function () {
      clearInterval(tp); clearInterval(ex);
      [ph, hl, hr].forEach(function (x) { x.remove(); });
      if (done) done();
    });
  }
  function aTouch() {
    sfx('click');
    addFx('heart', rnd(.35, .65), .0, 'dt-rise', 1400, .9);
    if (!trans) transient('a-touch', 620);
  }
  function aSleep() {
    sleepUntil = Date.now() + st.sleep_seconds_left * 1000;
    applyBase();
    setTimeout(applyBase, st.sleep_seconds_left * 1000 + 100);
  }

  /* ---------- голос и облачко ---------- */
  var vs = { last: 0, cat: {}, cnt: {} };
  function condOK(c) {
    return ({ hungry: st.hunger < LOW, thirsty: st.thirst < LOW, sleepy: st.energy < LOW, bored: st.happiness < LOW_MOOD, happy: st.happiness >= 85, welcome: true })[c];
  }
  function say(cat, force) {
    if (!st || !condOK(cat)) return false;
    var now = Date.now();
    if (!force) {
      if (now - vs.last < VOICE_GAP || now - (vs.cat[cat] || 0) < VOICE_CAT_GAP || (vs.cnt[cat] || 0) >= VOICE_MAX) return false;
    }
    vs.last = now; vs.cat[cat] = now; vs.cnt[cat] = (vs.cnt[cat] || 0) + 1;
    bubble.textContent = pick(TEXTS[cat]); bubble.classList.add('on');
    clearTimeout(say.t); say.t = setTimeout(function () { bubble.classList.remove('on'); }, 4200);
    if (st.settings.voice_on && VOICE[cat]) {
      try {
        var a = new Audio(A + 'voice_' + (st.settings.voice_mode === '8bit' ? '8bit' : 'original') + '_' + pick(VOICE[cat]) + '.m4a');
        var p = a.play(); if (p && p.catch) p.catch(function () { /* нет файла или браузер не разрешил - остаётся текст */ });
      } catch (e) { /* только текст */ }
    }
    return true;
  }
  function checkNeeds() {
    ['hunger:hungry', 'thirst:thirsty', 'energy:sleepy', 'happiness:bored'].forEach(function (p) { // сбрасываем счётчик, когда потребность закрыта
      var c = p.split(':')[1]; if (!condOK(c)) vs.cnt[c] = 0;
    });
    if (Date.now() < sleepUntil) return;
    var order = ['hungry', 'thirsty', 'sleepy', 'bored'];
    for (var i = 0; i < order.length; i++) if (say(order[i])) return;
  }

  /* ---------- вывод состояния ---------- */
  function setSkin() {
    var src = A + 'skin_' + (SKIN_FILE[st.skin] || SKIN_FILE.casual);
    if (skinEl.getAttribute('src') !== src) skinEl.src = src;
  }
  function render() {
    q('.dt-lvl').textContent = 'LEVEL ' + pad(st.level, 2) + ' ' + st.level_name;
    q('.dt-cn').textContent = st.cherries;
    var max = st.xp_to == null;
    q('.dt-xpt').textContent = 'XP ' + pad(st.xp, 3) + (max ? ' MAX' : ' / ' + st.xp_to);
    q('.dt-xp .dt-bar i').style.width = (max ? 100 : Math.max(0, Math.min(100, (st.xp - st.xp_from) / (st.xp_to - st.xp_from) * 100))) + '%';
    NEEDS.forEach(function (n) {
      var v = st[n[0]], bar = needBars[n[0]].querySelector('.dt-bar');
      bar.firstChild.style.width = v + '%';
      bar.classList.toggle('low', v < (n[0] === 'happiness' ? LOW_MOOD : LOW));
    });
    var open = (st.tasks || []).filter(function (t) { return !t.rewarded; }).length;
    taskBtn.innerHTML = 'TASK' + (open ? '<b>' + open + '</b>' : '');
    if (st.sleep_seconds_left > 0 && Date.now() >= sleepUntil) { sleepUntil = Date.now() + st.sleep_seconds_left * 1000; }
    setSkin(); applyBase();
  }

  /* ---------- действия ---------- */
  async function act(a) {
    if (busy || !st) return;
    busy = true;
    sfx('click');
    try {
      var r = await rpc('dt_action', { p_action: a });
      st = r.state; render();
      var done = function () { if (st.happiness >= 85) say('happy'); else checkNeeds(); };
      if (a === 'feed') { sfx('feed'); aFeed(done); }
      else if (a === 'drink') { sfx('drink'); aDrink(done); }
      else if (a === 'wash') { sfx('wash'); aWash(done); }
      else if (a === 'play') { aPlay(done); }
      else if (a === 'sleep') { aSleep(); }
      if (r.reward_cherries > 0) { setTimeout(function () { sfx('cherry'); floatText('+' + r.reward_cherries, true); }, 500); toast('Задание выполнено!'); }
      if (r.level_up) { setTimeout(function () { sfx('level'); bigText('LEVEL UP!'); transient('a-joy', 1600); sparkles(8); }, 900); }
    } catch (e) {
      var m = (e && e.message) || '';
      if (m.indexOf('cooldown') >= 0) toast(ERR.cooldown); else { sfx('err'); toast(errText(e)); }
    } finally { busy = false; }
  }
  charEl.addEventListener('click', async function () {
    if (!st || busy) return;
    aTouch();
    try { var r = await rpc('dt_action', { p_action: 'pet' }); st = r.state; render();
      if (r.reward_cherries > 0) { sfx('cherry'); floatText('+' + r.reward_cherries, true); toast('Задание выполнено!'); }
    } catch (e) { /* лишние касания игнорируем */ }
  });

  /* ---------- окна ---------- */
  function modal(title) {
    var m = el('div', 'dt-modal'), box = el('div', 'dt-box');
    box.appendChild(el('h2', 'dt-h dt-px', title));
    m.appendChild(box); root.appendChild(m);
    m.close = function () { m.remove(); };
    return { m: m, box: box };
  }
  function btn(txt, cls, fn) { var b = el('button', 'dt-btn dt-px ' + (cls || 'b1'), txt); b.type = 'button'; b.addEventListener('click', function () { sfx('click'); fn(); }); return b; }
  function skinCard(s, extra) {
    var c = el('button', 'dt-card dt-px'); c.type = 'button';
    var i = new Image(); i.src = A + 'skin_' + SKIN_FILE[s.id]; c.appendChild(i);
    c.appendChild(document.createTextNode(s.name));
    if (extra) { var em = el('em', extra.cls || '', extra.txt); if (extra.cherry) em.appendChild(img('cherry', 1)); c.appendChild(em); }
    return c;
  }

  function startPicker() {
    return new Promise(function (resolve) {
      var w = modal('ВЫБЕРИ ОБРАЗ'), chosen = null;
      w.box.appendChild(el('p', 'dt-p dt-px', 'Это бесплатные образы. Остальные можно купить позже.'));
      var grid = el('div', 'dt-skins'), cards = {};
      st.skins.filter(function (s) { return s.starter; }).forEach(function (s) {
        var c = skinCard(s);
        c.addEventListener('click', function () { chosen = s.id; sfx('click'); Object.keys(cards).forEach(function (k) { cards[k].classList.toggle('sel', k === chosen); }); });
        cards[s.id] = c; grid.appendChild(c);
      });
      w.box.appendChild(grid);
      var row = el('div', 'dt-row');
      row.appendChild(btn('ГОТОВО', 'b2', async function () {
        if (!chosen) { toast('Выбери образ'); return; }
        try { st = await rpc('dt_choose_start_skin', { p_skin: chosen }); w.m.close(); resolve(); }
        catch (e) { toast(errText(e)); }
      }));
      w.box.appendChild(row);
    });
  }

  function openShop() {
    var w = modal('ОБРАЗЫ');
    w.box.appendChild(el('p', 'dt-p dt-px', 'Новый образ стоит ' + st.skin_price + ' вишенок. Купленное остаётся навсегда.'));
    var grid = el('div', 'dt-skins');
    st.skins.forEach(function (s) {
      var owned = st.owned_skins.indexOf(s.id) >= 0, on = st.skin === s.id;
      var c = skinCard(s, owned ? { txt: on ? 'НАДЕТ' : 'ТВОЙ', cls: 'ok' } : { txt: String(st.skin_price), cherry: true });
      if (on) c.classList.add('sel');
      if (!owned) c.classList.add('lock');
      c.addEventListener('click', async function () {
        sfx('click');
        if (owned) {
          if (on) return;
          try { st = await rpc('dt_select_skin', { p_skin: s.id }); render(); sparkles(5); w.m.close(); } catch (e) { toast(errText(e)); }
        } else {
          if (st.cherries < st.skin_price) { sfx('err'); toast('Не хватает вишенок'); return; }
          confirmBuy(s, w);
        }
      });
      grid.appendChild(c);
    });
    w.box.appendChild(grid);
    var row = el('div', 'dt-row'); row.appendChild(btn('ЗАКРЫТЬ', 'b3', w.m.close)); w.box.appendChild(row);
  }
  function confirmBuy(s, shopW) {
    var w = modal('ПОКУПКА');
    w.box.appendChild(el('p', 'dt-p dt-px', 'Купить образ ' + s.name + ' за ' + st.skin_price + ' вишенок? Они спишутся с баланса.'));
    var row = el('div', 'dt-row');
    row.appendChild(btn('НЕТ', 'b3', w.m.close));
    row.appendChild(btn('ДА', 'b2', async function () {
      try {
        st = await rpc('dt_buy_skin', { p_skin: s.id });
        w.m.close(); shopW.m.close(); render(); flash(); sfx('buy'); sparkles(10); transient('a-joy', 1600);
        floatText('-' + st.skin_price, true);
      } catch (e) { toast(errText(e)); w.m.close(); }
    }));
    w.box.appendChild(row);
  }

  function openTasks() {
    var w = modal('ЗАДАНИЯ');
    w.box.appendChild(el('p', 'dt-p dt-px', 'Каждый день три задания. Награда за каждое один раз.'));
    (st.tasks || []).forEach(function (t) {
      var r = el('div', 'dt-task dt-px' + (t.rewarded ? ' done' : ''));
      r.appendChild(el('span', '', t.rewarded ? 'OK' : '..'));
      r.appendChild(el('span', '', TASK_LABEL[t.key] || t.key));
      var rw = el('span'); rw.appendChild(img('cherry', 2)); r.appendChild(rw);
      w.box.appendChild(r);
    });
    var row = el('div', 'dt-row'); row.appendChild(btn('ЗАКРЫТЬ', 'b3', w.m.close)); w.box.appendChild(row);
  }

  function openSettings() {
    var w = modal('НАСТРОЙКИ');
    function save(patch) {
      var s = st.settings;
      return rpc('dt_set_settings', {
        p_sound: patch.sound != null ? patch.sound : s.sound_on,
        p_voice: patch.voice != null ? patch.voice : s.voice_on,
        p_voice_mode: patch.mode || s.voice_mode
      }).then(function (r) { st = r; w.m.close(); openSettings(); }).catch(function (e) { toast(errText(e)); });
    }
    function row(label, txt, on, fn) {
      var r = el('div', 'dt-set dt-px'); r.appendChild(el('span', '', label));
      var t = el('button', 'dt-toggle dt-px' + (on ? '' : ' off'), txt); t.type = 'button'; t.addEventListener('click', fn);
      r.appendChild(t); w.box.appendChild(r);
    }
    row('ЗВУКИ ИГРЫ', st.settings.sound_on ? 'ВКЛ' : 'ВЫКЛ', st.settings.sound_on, function () { save({ sound: !st.settings.sound_on }); });
    row('ГОЛОС DIROL', st.settings.voice_on ? 'ВКЛ' : 'ВЫКЛ', st.settings.voice_on, function () { save({ voice: !st.settings.voice_on }); });
    row('ТИП ГОЛОСА', st.settings.voice_mode === '8bit' ? '8-BIT' : 'ОРИГИНАЛ', true, function () { save({ mode: st.settings.voice_mode === '8bit' ? 'original' : '8bit' }); });
    var r = el('div', 'dt-row'); r.appendChild(btn('ЗАКРЫТЬ', 'b3', w.m.close)); w.box.appendChild(r);
  }

  /* ---------- запуск ---------- */
  var loader = null;
  function showLoader() {
    loader = el('div', 'dt-load dt-px'); loader.appendChild(img('cherry', 4)); loader.appendChild(el('span', '', 'LOADING...'));
    root.appendChild(loader);
  }
  function hideLoader() { if (loader) { loader.remove(); loader = null; } }
  function showFail(e) {
    hideLoader();
    var w = modal('ОШИБКА');
    w.box.appendChild(el('p', 'dt-p dt-px', errText(e)));
    var row = el('div', 'dt-row');
    row.appendChild(btn('ЗАКРЫТЬ', 'b3', function () { w.m.close(); closeGame(); }));
    row.appendChild(btn('ЕЩЁ РАЗ', 'b2', function () { w.m.close(); boot(); }));
    w.box.appendChild(row);
  }
  async function boot() {
    showLoader();
    try {
      st = await rpc('dt_get_state');
      var bonus = st.login_bonus;
      if (st.needs_start_skin) { hideLoader(); await startPicker(); }
      hideLoader(); booted = true; render();
      if (bonus > 0) setTimeout(function () { sfx('cherry'); floatText('+' + bonus + ' DAILY', true); }, 400);
      var last = Number(lsGet('dt_welcome') || 0);
      if (Date.now() - last > WELCOME_GAP && !st.needs_start_skin) { lsSet('dt_welcome', String(Date.now())); setTimeout(function () { say('welcome', true); }, 900); }
      else setTimeout(checkNeeds, 1200);
    } catch (e) { showFail(e); }
  }
  async function refresh() {
    try { st = await rpc('dt_get_state'); render(); checkNeeds(); } catch (e) { /* тихо: следующая попытка позже */ }
  }

  /* ---------- вход со страницы сайта ---------- */
  var pill = el('button', 'dt-pill', 'TAMA'); pill.type = 'button';
  pill.setAttribute('aria-label', 'Открыть DIROL TAMAGOTCHI');
  document.body.appendChild(pill);
  var drawer = document.querySelector('.cm-drawer');
  if (drawer) {
    var dg = el('button', 'dt-d-game', '\uD83D\uDC7E DIROL TAMAGOTCHI'); dg.type = 'button';
    drawer.appendChild(dg);
    dg.addEventListener('click', function () { var c = drawer.querySelector('.cm-d-close'); if (c) c.click(); openGame(); });
  }
  function openGame() {
    root.hidden = false; pill.hidden = true;
    document.documentElement.classList.add('dt-lock');
    if (location.hash !== '#tama') history.replaceState(null, '', '#tama');
    if (!booted) boot(); else refresh();
  }
  function closeGame() {
    root.hidden = true; pill.hidden = false;
    document.documentElement.classList.remove('dt-lock');
    if (location.hash === '#tama') history.replaceState(null, '', location.pathname + location.search);
  }
  pill.addEventListener('click', openGame);
  window.addEventListener('hashchange', function () {
    if (location.hash === '#tama') { if (root.hidden) openGame(); }
    else if (!root.hidden) { root.hidden = true; pill.hidden = false; document.documentElement.classList.remove('dt-lock'); }
  });
  document.addEventListener('visibilitychange', function () { if (!root.hidden && booted && !document.hidden) refresh(); });
  setInterval(function () { if (!root.hidden && booted && !document.hidden && !busy) refresh(); }, 60000);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || root.hidden) return;
    var m = root.querySelector('.dt-modal'); if (m && booted) m.remove(); else if (booted) closeGame();
  });
  if (location.hash === '#tama') openGame();
  window.DirolTama = { open: openGame, close: closeGame };
})();
