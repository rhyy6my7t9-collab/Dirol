/* DIROL TAMAGOTCHI для DIROL (версия 2).

Подключается одной строкой в index.html (после cherry.js). Сам добавляет вкладку «ИГРЫ» и игровой экран.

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

// Какие аудиофайлы есть для каждой категории (имена без .m4a). Играет только 8-bit: voice_8bit_<имя>.m4a
var VOICE = {
  hungry: ['hungry_v1', 'hungry_v2'], thirsty: ['thirsty_v1'], sleepy: ['sleepy_v1', 'sleepy_v2'],
  bored: ['bored_v1', 'bored_v2'], happy: ['happy_v1', 'happy_v2'], welcome: ['welcome_v1', 'welcome_v2']
};

var TEXTS = {
  hungry: ["I'm hungry..."], thirsty: ["I'm thirsty..."], sleepy: ["So sleepy..."],
  bored: ["I'm bored..."], happy: ["I'm happy!"], welcome: ["Hey! Welcome back!"]
};

var TASK_LABEL = {
  feed: 'Покормить Dirol', wash: 'Помыть Dirol', play: 'Поиграть с Dirol',
  sleep: 'Уложить Dirol спать', pet: 'Порадовать Dirol', drink: 'Дать Dirol энергетик'
};

var LOW = 25, LOW_MOOD = 35; // ниже этих значений Dirol просит о помощи
var VOICE_GAP = 45000, VOICE_CAT_GAP = 120000, VOICE_MAX = 3;
var WELCOME_GAP = 6 * 3600 * 1000;

// Комната и пол. Числа - доли от высоты/ширины картинки комнаты (0 - верх/лево, 1 - низ/право).
// Если Dirol стоит не на полу, зайди в игре SET -> ПОДОГНАТЬ КОМНАТУ и подвинь его кнопками.
var FLOOR_Y = 0.90;      // где у Dirol ноги (по высоте комнаты)
var CHAR_H = 0.42;       // высота Dirol (доля высоты комнаты)
var CHAR_X = 0.50;       // положение по горизонтали
var CHAR_ASPECT = 0.8;   // ширина рамки персонажа к высоте (не трогать)
// Лицо Dirol в долях размера персонажа (0 - левый/верхний край, 1 - правый/нижний)
var MOUTH_X = 0.405, MOUTH_Y = 0.195; // где у него рот
var HEAD_X = 0.40;                    // середина головы
var CIG_LEN = 0.12;                   // длина сигареты (доля ширины персонажа)
var CIG_X = MOUTH_X - 0.045, CIG_Y = MOUTH_Y + 0.015; // центр сигареты: фильтр во рту, кончик смотрит влево-вниз
var CIG_HAND = true;                  // true - рука держит сигарету
var SMOKE_MS = 6500;     // сколько длится «покурить»

/* ============================================================= */

var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ничего */ } }
function rnd(a, b) { return a + Math.random() * (b - a); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function pad(n, l) { n = String(n); while (n.length < l) n = '0' + n; return n; }
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* ---------- шрифт и стили ---------- */

var f = document.createElement('link');
f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
document.head.appendChild(f);

var css = document.createElement('link');
css.rel = 'stylesheet'; css.href = base + 'tamagotchi.css?v=2'; // ?v=2 заставляет телефон забыть старый CSS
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
def('ghost', ['..wwwww..', '.wwwwwww.', 'wwwwwwwww', 'wwkkwkkww', 'wwkkwkkww', 'wwwwwwwww', 'wwwkkkwww', 'wwwwwwwww', 'ww.www.ww'],
  { w: '#e9f2ff', k: '#2a2a3a' });
def('pad', ['.yy.', 'yyyy', 'yyyy', '.yy.'], { y: '#ffd23f' });
def('smoke', ['.www.', 'wwwww', 'wwwww', 'wwwww', '.www.'], { w: '#d8dbe6' });
// Картинки, которые прислал Dirol (встроены в код, отдельные файлы загружать не нужно)
S.leaf = { u: 'data:image/png;base64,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', w: 25, h: 28 };
S.monster = { u: 'data:image/png;base64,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', w: 19, h: 40 };
S.cig = { u: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACEAAAAOCAYAAAChHnWMAAAC7klEQVR42rWVy2tbRxSHv3N1dS0njhTZrl9JbJeYpIprCF30kdZgLwpZdFFK7X/H/jtKtqVBUJpC9vaiUEJpIVBc2zTBrZ1KiWxdXd25ug89ThauVKdWa0KSA8PAb4b55jzmDLwBU1WKxeILmqRsVJVarUL5jy2tl37TZuQCYL8uqIigqsdAkZ7e3fLXo4c8+uk+QfkxT3YeYrebTH3yhaqq2K8C7nn5N7Q7G2OIzKH65S28/d+pPNkmqpQo7+1iGj5RFFOvuVhTBeY//lztVwWf1OM41lq1zpHrUf7lPtXtH2jUXMIwwI9C7PQgLU2R2DlmPviIyzfeBzg7EsVikZWVFdbX1/uCDw7KuFVXozjGkjRipegkihfbbO/u0Go1OZ8dJT99k4baXJubZ+69Jc7nRhl5a1I8z3uxJroHb25usrS01NfjdrtNGLa0VK6Qu5Cj0+4Qhk2MCUmSOlEY0CGFc+EK9vA1Cgs3SQ2NsfjplwwMZQEk7QzQaib/1NNZkUiShCRJaDQiFQRjfHK5PL5vCIKAOI4RsYiiEBHBTts0Gg3GR0aw003enrsh/VNYBFYQEURVWV1d7T2parWK7VhqWw7Vag3LSpG2HYwxqEIYNei0OxhjyGazuO4R4xMT+HVD3a9x69aHOI4jx0AB9FSkT14GwO4Knu+r53q4rsfWrz9z+/ZnWFYa3/dIkiatZpswDMkMZrh4MUeSxAyP5Lg0PU7GyUgmkzmVupPPth+8p+9u7+rh4SGOk8GYgEuXr/Ddt3e5fv0qs1ffAaBSqdBpw+TkBGlngLGxUcnns6cO3djY6FtLZ5m183hHvr93j+qzI1rNFvsH+5gg4Fm5RBwHQIeFhXlmZmfl3YWCFApzMjycQ0RYW1tDVXtjeXn5OMcvcQEAefq0pHe+ukN2KM/41CQzs9OcOzeIWymzuLwoIgP/yqXSjfDLwv63AT148KN+8/Vd3dv7U7tenewT/ZrVG/lw+gG62n+tvy57DrwDmXnF0uFQAAAAAElFTkSuQmCC', w: 33, h: 14 };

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
  buy: [[440, .06], [660, .06], [880, .14]], err: [[200, .12]],
  die: [[440, .14], [370, .14], [311, .14], [247, .18], [185, .22], [123, .45]]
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

// Запасной 8-bit голос: если файла голоса нет, Dirol "говорит" писками по буквам
function blipVoice(text) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    var t = actx.currentTime, n = Math.min(text.length, 26);
    for (var i = 0; i < n; i++) {
      var ch = text.charCodeAt(i);
      if (ch === 32) { t += .04; continue; }
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'square'; o.frequency.value = 220 + (ch % 12) * 40;
      g.gain.setValueAtTime(.045, t); g.gain.linearRampToValueAtTime(0, t + .06);
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + .06); t += .07;
    }
  } catch (e) { /* только текст */ }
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

var st = null, booted = false, busy = false, dead = false, ghostEl = null, deathEl = null, warned = false, rendered = false;

var root = el('div', 'dt-root'); root.hidden = true;
root.innerHTML =
  '<div class="dt-room"></div>' +
  '<div class="dt-world"><div class="dt-roomimg"></div>' +
  '<div class="dt-stage"><div class="dt-shadowfloor"></div><div class="dt-char"><img class="dt-skin" alt="Dirol"></div><div class="dt-fx"></div></div>' +
  '<div class="dt-bubble dt-px"></div></div>' +
  '<div class="dt-top">' +
  '<div class="dt-r1"><div><div class="dt-name dt-px">DIROL</div><div class="dt-lvl dt-px"></div></div><div class="dt-bal dt-px"><span class="dt-cn"></span></div></div>' +
  '<div class="dt-xp dt-px"><span class="dt-xpt"></span><div class="dt-bar"><i></i></div></div>' +
  '<div class="dt-needs"></div>' +
  '<div class="dt-icons"></div></div>' +
  '<div class="dt-btns"></div>' +
  '<div class="dt-toast dt-px"></div>';
document.body.appendChild(root);

var roomUrl = 'url(' + A + 'room.png)';
root.querySelector('.dt-room').style.backgroundImage = roomUrl;
root.querySelector('.dt-roomimg').style.backgroundImage = roomUrl;

var q = function (s) { return root.querySelector(s); };
var world = q('.dt-world'), stage = q('.dt-stage'), charEl = q('.dt-char'), skinEl = q('.dt-skin'), fx = q('.dt-fx'), bubble = q('.dt-bubble'), toastEl = q('.dt-toast');

root.querySelector('.dt-bal').insertBefore(img('cherry', 2), q('.dt-cn'));

var NEEDS = [['hunger', 'FOOD'], ['thirst', 'DRINK'], ['energy', 'ENERGY'], ['hygiene', 'CLEAN'], ['happiness', 'MOOD']];
var needsBox = q('.dt-needs'), needBars = {};
NEEDS.forEach(function (n) {
  var b = el('button', 'dt-need dt-px' + (n[0] === 'thirst' ? ' tap' : ''));
  b.type = 'button';
  b.innerHTML = '<span>' + n[1] + '</span><div class="dt-bar"><i></i></div>';
  needsBox.appendChild(b); needBars[n[0]] = b;
  if (n[0] === 'thirst') b.addEventListener('click', function () { act('drink'); });
});

var btnBox = q('.dt-btns');
[['feed', 'FEED', 'burger', 'b1'], ['drink', 'DRINK', 'monster', 'b5'], ['sleep', 'SLEEP', 'moon', 'b2'], ['wash', 'WASH', 'foam', 'b3'], ['play', 'PLAY', 'phone', 'b4'], ['smoke', 'SMOKE', 'leaf', 'b6']].forEach(function (b) {
  var x = el('button', 'dt-btn dt-px ' + b[3]); x.type = 'button';
  x.appendChild(img(b[2], b[2] === 'monster' ? .7 : (b[2] === 'leaf' ? .9 : 3))); x.appendChild(document.createTextNode(b[1]));
  x.addEventListener('click', function () { act(b[0]); });
  btnBox.appendChild(x);
});

var iconBox = q('.dt-icons');
function ibtn(txt, cls, fn) { var b = el('button', 'dt-ibtn dt-px ' + (cls || ''), txt); b.type = 'button'; b.addEventListener('click', function () { sfx('click'); fn(); }); iconBox.appendChild(b); return b; }
ibtn('X', '', function () { closeGame(true); });
ibtn('SKIN', '', openShop);
var taskBtn = ibtn('TASK', 'tasks', openTasks);
ibtn('SET', '', openSettings);

function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
}

/* ---------- комната и пол: вся комната видна целиком, Dirol стоит на полу ---------- */

var ROOM = { w: 0, h: 0 };
var roomImg = new Image();
roomImg.onload = function () { ROOM.w = roomImg.naturalWidth; ROOM.h = roomImg.naturalHeight; layout(); };
roomImg.src = A + 'room.png';

var cal = (function () {
  var o = {};
  try { o = JSON.parse(lsGet('dt_cal') || '{}'); } catch (e) { o = {}; }
  function n(v, d) { v = Number(v); return isFinite(v) && v > 0 ? v : d; }
  return { f: n(o.f, FLOOR_Y), c: n(o.c, CHAR_H), x: n(o.x, CHAR_X) };
})();

function layout() {
  if (root.hidden) return;
  var W = root.clientWidth, H = root.clientHeight;
  if (!W || !H) return;
  var topEl = q('.dt-top'), btnEl = q('.dt-btns');
  var y1 = topEl.offsetTop + topEl.offsetHeight + 6;
  var y2 = btnEl.offsetTop - 8;
  var rh = Math.max(140, y2 - y1);
  var iw = ROOM.w || 9, ih = ROOM.h || 16;
  var s = Math.min(W / iw, rh / ih), ww = iw * s, wh = ih * s;
  world.style.width = ww + 'px'; world.style.height = wh + 'px';
  world.style.left = ((W - ww) / 2) + 'px'; world.style.top = (y1 + (rh - wh) / 2) + 'px';
  var ch = cal.c * wh, cw = ch * CHAR_ASPECT;
  stage.style.width = (cw * 1.6) + 'px'; stage.style.height = (ch * 1.12) + 'px';
  stage.style.left = (cal.x * ww) + 'px'; stage.style.top = (cal.f * wh) + 'px';
  bubble.style.bottom = (((1 - (cal.f - cal.c)) * wh) + 4) + 'px';
}
window.addEventListener('resize', function () { layout(); });
window.addEventListener('orientationchange', function () { setTimeout(layout, 250); });
if (window.ResizeObserver) { try { new ResizeObserver(function () { layout(); }).observe(root); } catch (e) { /* не страшно */ } }

var calBar = null;
function openCal() {
  if (calBar) return;
  calBar = el('div', 'dt-cal');
  var info = el('div', 'dt-px dt-calinfo');
  calBar.appendChild(info);
  function upd() {
    info.textContent = 'FLOOR ' + cal.f.toFixed(2) + ' SIZE ' + cal.c.toFixed(2) + ' X ' + cal.x.toFixed(2);
    layout(); lsSet('dt_cal', JSON.stringify(cal));
  }
  var grid = el('div', 'dt-calgrid');
  function hold(label, fn) {
    var b = el('button', 'dt-btn dt-px b3', label); b.type = 'button';
    var t = null;
    function go() { fn(); upd(); }
    function stop() { clearInterval(t); t = null; }
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); go(); stop(); t = setInterval(go, 90); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, stop); });
    grid.appendChild(b);
  }
  hold('UP', function () { cal.f = Math.max(.3, cal.f - .005); });
  hold('DOWN', function () { cal.f = Math.min(1.05, cal.f + .005); });
  hold('SIZE-', function () { cal.c = Math.max(.15, cal.c - .005); });
  hold('SIZE+', function () { cal.c = Math.min(.9, cal.c + .005); });
  hold('LEFT', function () { cal.x = Math.max(.1, cal.x - .005); });
  hold('RIGHT', function () { cal.x = Math.min(.9, cal.x + .005); });
  var reset = el('button', 'dt-btn dt-px b1', 'RESET'); reset.type = 'button';
  reset.addEventListener('click', function () { cal.f = FLOOR_Y; cal.c = CHAR_H; cal.x = CHAR_X; upd(); });
  var ok = el('button', 'dt-btn dt-px b2', 'OK'); ok.type = 'button';
  ok.addEventListener('click', function () { calBar.remove(); calBar = null; toast('Сохранено на этом телефоне'); });
  grid.appendChild(reset); grid.appendChild(ok);
  calBar.appendChild(grid);
  root.appendChild(calBar);
  upd();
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

/* ---------- смерть: если два значения (еда, вода, сон) на нуле ---------- */

function deadCount() {
  var n = 0;
  ['hunger', 'thirst', 'energy'].forEach(function (k) { if (st[k] <= 0) n++; });
  return n;
}

function die(anim) {
  stopSmoke();
  dead = true; root.classList.add('is-dead');
  bubble.classList.remove('on');
  clearInterval(zzzT); sleepUntil = 0;
  function finish() {
    if (!dead || deathEl) return;
    ghostEl = addFx('ghost', HEAD_X, -.02, 'dt-ghost', 0, 1.4);
    deathEl = el('div', 'dt-death');
    deathEl.appendChild(el('div', 'dt-gameover dt-px', 'GAME OVER'));
    deathEl.appendChild(el('p', 'dt-px', 'Dirol умер: два значения упали до нуля.'));
    deathEl.appendChild(btn('ВОСКРЕСИТЬ', 'b2', revive));
    root.appendChild(deathEl);
  }
  if (anim && !reduce) {
    sfx('die'); flash();
    trans = 'a-die'; applyBase();
    clearTimeout(transient.t);
    transient.t = setTimeout(function () { trans = null; applyBase(); finish(); }, 1700);
  } else { trans = null; applyBase(); finish(); }
}

function revived() {
  dead = false; root.classList.remove('is-dead');
  if (deathEl) { deathEl.remove(); deathEl = null; }
  if (ghostEl) { ghostEl.remove(); ghostEl = null; }
  trans = null; applyBase();
  sfx('level'); sparkles(8); bigText('ALIVE!'); transient('a-joy', 1600);
}

var reviving = false;
async function dtAct(a) {
  for (var i = 0; i < 4; i++) {
    try {
      var r = await rpc('dt_action', { p_action: a });
      st = r.state; render(); return r;
    } catch (e) {
      if (((e && e.message) || '').indexOf('cooldown') >= 0 && i < 3) { await wait(1400); continue; }
      throw e;
    }
  }
}
async function revive() {
  if (reviving || !st) return;
  reviving = true;
  try {
    var did = false;
    if (st.hunger <= 0) { await dtAct('feed'); did = true; }
    if (st.thirst <= 0) { if (did) await wait(1300); await dtAct('drink'); }
    if (deadCount() >= 2) toast('Не получилось. Попробуй ещё раз.');
  } catch (e) { toast(errText(e)); }
  finally { reviving = false; }
}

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
  if (dead) {
    charEl.className = 'dt-char ' + (trans || 'a-dead');
    if (moodIcon) { moodIcon.remove(); moodIcon = null; }
    fx.querySelectorAll('.dt-flyx').forEach(function (x) { x.remove(); });
    clearInterval(zzzT);
    return;
  }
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
    var map = { hungry: 'burger', thirsty: 'monster', dirty: 'fly', happy: 'heart' };
    if (map[m]) moodIcon = addFx(map[m], HEAD_X, -.05, 'dt-blinkfx', 0, m === 'thirsty' ? .2 : .8);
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
  if (root.hidden || trans || dead) return;
  idleN = 1 + Math.floor(Math.random() * 3); applyBase();
}, 7000);

/* ---------- анимации действий ---------- */

var MOUTH = [MOUTH_X, MOUTH_Y];

function aFeed(done) {
  var b = addFx('burger', .95, .55, '', 0, 1.1);
  b.style.transition = reduce ? 'none' : 'left .8s steps(8), top .8s steps(8)';
  setTimeout(function () { place(b, MOUTH[0], MOUTH[1] + .02); }, 30);
  transient('a-eat', 3000, function () { addFx('heart', .5, .02, 'dt-rise', 1400, 1); if (done) done(); });
  setTimeout(function () { b.remove(); for (var i = 0; i < 4; i++) addFx('spark', rnd(.4, .6), rnd(.2, .3), 'dt-fall', 900, .5); }, 2300);
}

function aDrink(done) {
  var g = addFx('monster', .95, .5, '', 0, .22);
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

var smoking = false, smokeH = null;

// картинка заданной ширины в пикселях (высота считается сама)
function imgW(n, wpx) {
  var i = img(n, 1);
  i.style.width = wpx + 'px'; i.style.height = (S[n].h * wpx / S[n].w) + 'px';
  return i;
}
function addFxW(n, xc, yc, cls, ms, wpx) {
  var e = imgW(n, wpx);
  if (cls) e.className += ' ' + cls;
  place(e, xc, yc); fx.appendChild(e);
  if (ms) setTimeout(function () { if (e.parentNode) e.remove(); }, ms);
  return e;
}

function stopSmoke() {
  if (!smokeH) return;
  clearInterval(smokeH.puff); clearInterval(smokeH.exhale);
  smokeH.parts.forEach(function (x) { x.remove(); });
  smokeH = null; smoking = false;
}

function aSmoke() {
  if (smoking || trans) return;
  if (Date.now() < sleepUntil) { toast('Dirol спит'); return; }
  smoking = true; sfx('click');
  var cw = stage.clientWidth / 1.6; // ширина персонажа в пикселях
  // сигарета и рука лежат ВНУТРИ персонажа, поэтому двигаются вместе с ним
  var parts = [];
  function hold(n, wpx, xc, yc) {
    var e = imgW(n, wpx); e.className += ' dt-cig';
    e.style.left = (xc * 100) + '%'; e.style.top = (yc * 100) + '%';
    charEl.appendChild(e); parts.push(e);
  }
  hold('cig', cw * CIG_LEN, CIG_X, CIG_Y);
  if (CIG_HAND) hold('hand', cw * 0.05, CIG_X - .012, CIG_Y + .012);
  var tipX = CIG_X - CIG_LEN * 0.5, tipY = CIG_Y + .004;
  var puff = setInterval(function () {
    addFxW('smoke', tipX + rnd(-.01, .01), tipY, 'dt-smoke', 1900, cw * rnd(.03, .05));
  }, 330);
  var exhale = setInterval(function () {
    for (var i = 0; i < 3; i++) setTimeout(function () { addFxW('smoke', MOUTH_X + rnd(-.03, .01), MOUTH_Y + .01, 'dt-smoke', 1900, cw * rnd(.05, .07)); }, i * 120);
  }, 2200);
  smokeH = { puff: puff, exhale: exhale, parts: parts };
  transient('a-smoke', SMOKE_MS, stopSmoke);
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

/* ---------- голос (только 8-bit) и облачко ---------- */

var vs = { last: 0, cat: {}, cnt: {} };

function condOK(c) {
  return ({ hungry: st.hunger < LOW, thirsty: st.thirst < LOW, sleepy: st.energy < LOW, bored: st.happiness < LOW_MOOD, happy: st.happiness >= 85, welcome: true })[c];
}

function say(cat, force) {
  if (!st || dead || !condOK(cat)) return false;
  var now = Date.now();
  if (!force) {
    if (now - vs.last < VOICE_GAP || now - (vs.cat[cat] || 0) < VOICE_CAT_GAP || (vs.cnt[cat] || 0) >= VOICE_MAX) return false;
  }
  vs.last = now; vs.cat[cat] = now; vs.cnt[cat] = (vs.cnt[cat] || 0) + 1;
  var text = pick(TEXTS[cat]);
  bubble.textContent = text; bubble.classList.add('on');
  clearTimeout(say.t); say.t = setTimeout(function () { bubble.classList.remove('on'); }, 4200);

  if (st.settings.voice_on && VOICE[cat]) {
    var fell = false;
    var fb = function () { if (!fell) { fell = true; blipVoice(text); } };
    try {
      var a = new Audio(A + 'voice_8bit_' + pick(VOICE[cat]) + '.m4a');
      a.addEventListener('error', fb);
      var p = a.play(); if (p && p.catch) p.catch(fb);
    } catch (e) { fb(); }
  }
  return true;
}

function checkNeeds() {
  ['hunger:hungry', 'thirst:thirsty', 'energy:sleepy', 'happiness:bored'].forEach(function (p) {
    var c = p.split(':')[1]; if (!condOK(c)) vs.cnt[c] = 0;
  });
  if (dead || Date.now() < sleepUntil) return;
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
  setSkin();

  var n = deadCount();
  if (n >= 2 && !dead) die(rendered);
  else if (n < 2 && dead) revived();
  if (n === 1 && !warned && !dead) { warned = true; toast('Одно значение на нуле! Ещё одно, и Dirol умрёт!'); }
  if (n === 0) warned = false;
  rendered = true;
  if (!dead) applyBase();
  layout();
}

/* ---------- действия ---------- */

async function act(a) {
  if (busy || !st) return;
  if (dead) { toast('Dirol умер. Нажми ВОСКРЕСИТЬ'); return; }
  if (smoking) { toast('Dirol курит...'); return; }
  if (a === 'smoke') { aSmoke(); return; } // только анимация, значения и вишенки не меняются
  busy = true;
  sfx('click');
  try {
    var r = await rpc('dt_action', { p_action: a });
    st = r.state; render();
    var done = function () { if (st.happiness >= 85) say('happy'); else checkNeeds(); };
    if (!dead) {
      if (a === 'feed') { sfx('feed'); aFeed(done); }
      else if (a === 'drink') { sfx('drink'); aDrink(done); }
      else if (a === 'wash') { sfx('wash'); aWash(done); }
      else if (a === 'play') { aPlay(done); }
      else if (a === 'sleep') { aSleep(); }
    }
    if (r.reward_cherries > 0) { setTimeout(function () { sfx('cherry'); floatText('+' + r.reward_cherries, true); }, 500); toast('Задание выполнено!'); }
    if (r.level_up) { setTimeout(function () { sfx('level'); bigText('LEVEL UP!'); transient('a-joy', 1600); sparkles(8); }, 900); }
  } catch (e) {
    var m = (e && e.message) || '';
    if (m.indexOf('cooldown') >= 0) toast(ERR.cooldown); else { sfx('err'); toast(errText(e)); }
  } finally { busy = false; }
}

charEl.addEventListener('click', async function () {
  if (!st || busy || dead) return;
  aTouch();
  try {
    var r = await rpc('dt_action', { p_action: 'pet' }); st = r.state; render();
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
      p_voice_mode: '8bit' // голос только 8-bit
    }).then(function (r) { st = r; w.m.close(); openSettings(); }).catch(function (e) { toast(errText(e)); });
  }
  function row(label, txt, on, fn) {
    var r = el('div', 'dt-set dt-px'); r.appendChild(el('span', '', label));
    var t = el('button', 'dt-toggle dt-px' + (on ? '' : ' off'), txt); t.type = 'button'; t.addEventListener('click', fn);
    r.appendChild(t); w.box.appendChild(r);
  }
  row('ЗВУКИ ИГРЫ', st.settings.sound_on ? 'ВКЛ' : 'ВЫКЛ', st.settings.sound_on, function () { save({ sound: !st.settings.sound_on }); });
  row('ГОЛОС DIROL (8-BIT)', st.settings.voice_on ? 'ВКЛ' : 'ВЫКЛ', st.settings.voice_on, function () { save({ voice: !st.settings.voice_on }); });
  row('КОМНАТА И ПОЛ', 'ПОДОГНАТЬ', true, function () { w.m.close(); openCal(); });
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
  row.appendChild(btn('ЗАКРЫТЬ', 'b3', function () { w.m.close(); closeGame(true); }));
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
    if (!dead && Date.now() - last > WELCOME_GAP && !st.needs_start_skin) { lsSet('dt_welcome', String(Date.now())); setTimeout(function () { say('welcome', true); }, 900); }
    else setTimeout(checkNeeds, 1200);
  } catch (e) { showFail(e); }
}

async function refresh() {
  try { st = await rpc('dt_get_state'); render(); checkNeeds(); } catch (e) { /* тихо: следующая попытка позже */ }
}

/* ---------- вкладка «ИГРЫ» ---------- */

var hub = el('div', 'dt-hub'); hub.hidden = true;
hub.innerHTML = '<div class="dt-hubbox"><h2 class="dt-h dt-px">ИГРЫ</h2><p class="dt-p dt-px">Выбери игру</p><div class="dt-hubgames"></div><div class="dt-hubmsg dt-px"></div><div class="dt-row"></div></div>';
document.body.appendChild(hub);
var hubGames = hub.querySelector('.dt-hubgames'), hubMsg = hub.querySelector('.dt-hubmsg');

function gameCard(title, desc, spr, fn) {
  var c = el('button', 'dt-gcard dt-px'); c.type = 'button';
  c.appendChild(img(spr, 4));
  var t = el('span', 'dt-gtxt');
  t.appendChild(el('b', '', title)); t.appendChild(el('small', '', desc));
  c.appendChild(t);
  c.addEventListener('click', fn);
  hubGames.appendChild(c);
}

// кнопка запуска Cherry Mines, которая уже есть на сайте (боковая панель или плавающая «Играть»)
var drawer = document.querySelector('.cm-drawer');
var pill = el('button', 'dt-pill', 'ИГРЫ'); pill.type = 'button';
pill.setAttribute('aria-label', 'Открыть вкладку игр');
var dg = null, cherryFab = null, cherryItem = null;

function isOurs(n) { return root.contains(n) || hub.contains(n) || n === pill || n === dg; }

function findCherry() {
  if (!cherryItem && drawer) {
    drawer.querySelectorAll('button,a').forEach(function (n) {
      if (cherryItem || isOurs(n)) return;
      if (/cherry|mines|вишн/i.test(n.textContent || '')) cherryItem = n;
    });
  }
  if (cherryItem && !cherryItem.dataset.dtHid) { cherryItem.dataset.dtHid = '1'; cherryItem.style.setProperty('display', 'none', 'important'); }
  if (!cherryFab) {
    document.querySelectorAll('button,a,div[role=button]').forEach(function (n) {
      if (cherryFab || isOurs(n) || n === cherryItem) return;
      var tx = (n.textContent || '').trim();
      if (tx.length > 30 || !/играть/i.test(tx)) return;
      var cs = getComputedStyle(n);
      if (cs.position === 'fixed') cherryFab = n;
    });
  }
  if (cherryFab && !cherryFab.dataset.dtHid) { cherryFab.dataset.dtHid = '1'; cherryFab.style.setProperty('display', 'none', 'important'); }
}
var findTries = 0;
var findT = setInterval(function () { findCherry(); if (++findTries > 20) clearInterval(findT); }, 1000);

function launchCherry() {
  findCherry();
  var n = cherryItem || cherryFab;
  if (!n) { hubMsg.textContent = 'Cherry Mines пока не найден. Обнови страницу.'; return; }
  closeHub();
  n.click();
}

gameCard('DIROL TAMAGOTCHI', 'Ухаживай за Dirol, копи вишенки', 'heart', function () { openGame(); });
gameCard('CHERRY MINES', 'Ищи вишенки и не попадись на мину', 'cherry', launchCherry);

var hubRow = hub.querySelector('.dt-row');
(function () {
  var b = el('button', 'dt-btn dt-px b3', 'ЗАКРЫТЬ'); b.type = 'button';
  b.addEventListener('click', function () { closeHub(); });
  hubRow.appendChild(b);
})();
hub.addEventListener('click', function (e) { if (e.target === hub) closeHub(); });

function openHub() {
  findCherry();
  hubMsg.textContent = '';
  root.hidden = true; hub.hidden = false;
  document.documentElement.classList.add('dt-lock');
  if (location.hash !== '#games') history.replaceState(null, '', '#games');
}
function closeHub() {
  hub.hidden = true;
  document.documentElement.classList.remove('dt-lock');
  if (location.hash === '#games') history.replaceState(null, '', location.pathname + location.search);
}

// плавающую кнопку на главной больше не показываем: игры открываются из вкладки «Игры» и бокового меню
pill.hidden = true;

if (drawer) {
  dg = el('button', 'dt-d-game', '\uD83C\uDFAE ИГРЫ'); dg.type = 'button';
  drawer.appendChild(dg);
  dg.addEventListener('click', function () { var c = drawer.querySelector('.cm-d-close'); if (c) c.click(); openHub(); });
}

function openGame() {
  hub.hidden = true;
  root.hidden = false;
  document.documentElement.classList.add('dt-lock');
  if (location.hash !== '#tama') history.replaceState(null, '', '#tama');
  if (!booted) boot(); else refresh();
  layout(); requestAnimationFrame(function () { layout(); setTimeout(layout, 120); });
}
function closeGame(toHub) {
  root.hidden = true;
  if (calBar) { calBar.remove(); calBar = null; }
  if (location.hash === '#tama') history.replaceState(null, '', location.pathname + location.search);
  if (toHub) openHub();
  else { document.documentElement.classList.remove('dt-lock'); }
}

window.addEventListener('hashchange', function () {
  if (location.hash === '#tama') { if (root.hidden) openGame(); }
  else if (location.hash === '#games') { if (hub.hidden) openHub(); }
  else {
    if (!root.hidden) root.hidden = true;
    if (!hub.hidden) hub.hidden = true;
    document.documentElement.classList.remove('dt-lock');
  }
});

document.addEventListener('visibilitychange', function () { if (!root.hidden && booted && !document.hidden) refresh(); });
setInterval(function () { if (!root.hidden && booted && !document.hidden && !busy && !reviving) refresh(); }, 60000);

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (!hub.hidden) { closeHub(); return; }
  if (root.hidden) return;
  var m = root.querySelector('.dt-modal'); if (m && booted) m.remove(); else if (booted) closeGame(true);
});

if (location.hash === '#tama') openGame();
else if (location.hash === '#games') openHub();

window.DirolTama = { open: openGame, close: closeGame, games: openHub };

})();
