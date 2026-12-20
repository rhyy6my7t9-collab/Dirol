/* CHERRY MINES для DIROL.
   Подключается одной строкой в index.html. Сам добавляет меню, кнопку и игровой экран.
   Вся игровая логика на сервере (Supabase, функции cm_*). Здесь только интерфейс. */
(function () {
  'use strict';
  var SB_URL = 'https://tkvyeujxwsnavdpaemqh.supabase.co';
  var SB_KEY = 'sb_publishable_UcaXddeeqcHbJpiDrgtXnA_7gW_wART'; // публичный ключ, его можно показывать
  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/[^\/]*$/, '') : '';

  /* ---------- стили ---------- */
  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = base + 'cherry.css';
  document.head.appendChild(link);

  /* ---------- состояние ---------- */
  var db = null, authP = null;
  var st = null;               // состояние от сервера
  var view = { opened: [], mines: [], hit: null, ended: false, just: null, pending: null };
  var mines = 3, busy = false, tab = 'play', mode = 'loading', booted = false, banner = null, bannerT = null;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- мелкие помощники ---------- */
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function fmt(n) { return Number(n).toLocaleString('ru-RU'); }
  function mx(n) { return '\u00d7' + Number(n).toFixed(2); }
  function plMines(n) {
    var a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return n + ' мина';
    if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return n + ' мины';
    return n + ' мин';
  }
  function dur(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    if (h >= 24) return Math.floor(h / 24) + ' д ' + (h % 24) + ' ч';
    return h > 0 ? h + ' ч ' + m + ' мин' : Math.max(1, m) + ' мин';
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ничего */ } }

  /* ---------- графика: глянцевые вишни и мина ---------- */
  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<radialGradient id="cmB" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#ff9aa9"/><stop offset=".35" stop-color="#f0203f"/><stop offset=".75" stop-color="#b30f2e"/><stop offset="1" stop-color="#5e0418"/></radialGradient>' +
    '<linearGradient id="cmL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7be3c0"/><stop offset="1" stop-color="#2e9b73"/></linearGradient>' +
    '<radialGradient id="cmM" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#8b7a9c"/><stop offset=".5" stop-color="#2d1d3a"/><stop offset="1" stop-color="#0d0612"/></radialGradient>' +
    '<symbol id="cm-cherry" viewBox="0 0 64 64">' +
    '<path d="M23 42C25 26 33 14 46 8M42 40C42 26 44 16 46 8" fill="none" stroke="url(#cmL)" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M46 8C54 3 61 7 61 14C55 17 48 15 46 8Z" fill="url(#cmL)"/>' +
    '<circle cx="22" cy="45" r="15" fill="url(#cmB)"/><circle cx="43" cy="43" r="14" fill="url(#cmB)"/>' +
    '<ellipse cx="16" cy="38" rx="5" ry="3.2" transform="rotate(-35 16 38)" fill="#fff" opacity=".8"/>' +
    '<ellipse cx="37.5" cy="36.5" rx="4.5" ry="2.9" transform="rotate(-35 37.5 36.5)" fill="#fff" opacity=".75"/>' +
    '<circle cx="12.5" cy="44" r="1.6" fill="#fff" opacity=".5"/></symbol>' +
    '<symbol id="cm-mine" viewBox="0 0 64 64">' +
    '<path d="M38 16C42 8 48 8 52 12" fill="none" stroke="#b79a6a" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="32" cy="38" r="20" fill="url(#cmM)"/>' +
    '<ellipse cx="24" cy="30" rx="6" ry="3.5" transform="rotate(-35 24 30)" fill="#fff" opacity=".35"/>' +
    '<path d="M52 12l2-6M52 12l6 1M52 12l-1 6" stroke="#ffb347" stroke-width="2.4" stroke-linecap="round"/></symbol>' +
    '</defs></svg>';
  function ic(id, cls) {
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 64 64" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }

  /* ---------- ошибки по-русски ---------- */
  var ERR = {
    nickname_taken: 'Этот ник уже занят. Выберите другой.',
    nickname_invalid: 'Ник: от 3 до 16 символов, только буквы, цифры, _ и -.',
    nickname_reserved: 'Этот ник зарезервирован. Выберите другой.',
    nickname_already_set: 'Ник уже выбран.',
    nickname_required: 'Сначала выберите ник.',
    no_attempts: 'На сегодня попытки закончились.',
    round_limit: 'На сегодня вы сыграли максимум раундов.',
    game_disabled: 'Игра сейчас выключена.',
    round_already_active: 'У вас уже есть начатый раунд. Продолжаем его.',
    no_active_round: 'Этот раунд уже закончен.',
    already_opened: 'Эта ячейка уже открыта.',
    bad_mines: 'Такое количество мин недоступно.',
    'Anonymous sign-ins are disabled': 'Вход в игру выключен. Включите Anonymous Sign-ins в настройках Supabase.'
  };
  function errText(e) {
    var m = (e && e.message) || '';
    for (var k in ERR) { if (m.indexOf(k) > -1) return ERR[k]; }
    return 'Не получилось. Проверьте интернет и попробуйте ещё раз.';
  }

  /* ---------- связь с Supabase ---------- */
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
        if (!s) {
          var r = await c.auth.signInAnonymously();
          if (r.error) throw r.error;
        }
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
      authP = null; await ensureAuth();
      r = await c.rpc(name, args || {});
    }
    if (r.error) throw r.error;
    return r.data;
  }

  /* ---------- каркас: боковое меню, кнопка, игровой экран ---------- */
  document.body.insertAdjacentHTML('beforeend', DEFS);

  var burger = el('button', 'cm-burger');
  burger.type = 'button';
  burger.setAttribute('aria-label', 'Открыть меню');
  burger.setAttribute('aria-expanded', 'false');
  burger.innerHTML = '<i></i><i></i><i></i>';
  var logo = document.querySelector('.logo');
  if (logo) logo.insertBefore(burger, logo.firstChild);
  else { burger.style.cssText = 'position:fixed;top:10px;left:10px;z-index:30'; document.body.appendChild(burger); }

  var scrim = el('div', 'cm-scrim');
  var drawer = el('aside', 'cm-drawer');
  drawer.setAttribute('aria-label', 'Меню');
  drawer.innerHTML = '<div class="cm-d-head"><span>DIROL</span><button class="cm-d-close" type="button" aria-label="Закрыть меню">\u00d7</button></div>' +
    '<a href="#">Главная</a><a href="#news">Новости</a><a href="#photos">Фото</a><a href="#about">Обо мне</a>' +
    '<button class="cm-d-game" type="button">\uD83C\uDF52 CHERRY MINES</button>';
  var pill = el('button', 'cm-pill', '\uD83C\uDF52 Играть');
  pill.type = 'button';
  document.body.appendChild(scrim);
  document.body.appendChild(drawer);
  document.body.appendChild(pill);

  var root = el('div');
  root.id = 'cm-root';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Cherry Mines');
  root.innerHTML =
    '<div class="cm-top"><button class="cm-back" type="button">\u2190 DIROL</button>' +
    '<div class="cm-tabs" role="tablist"><button class="cm-tab" role="tab" data-tab="play" aria-selected="true" type="button">Играть</button>' +
    '<button class="cm-tab" role="tab" data-tab="rating" aria-selected="false" type="button">Рейтинг</button></div></div>' +
    '<div class="cm-main">' +
    '<div id="cm-state"></div>' +
    '<section id="cm-play" hidden>' +
    '<h1 class="cm-title">CHERRY MINES</h1>' +
    '<div class="cm-attempts"><span class="cm-att-ic"></span><span class="cm-att-text"></span></div>' +
    '<div class="cm-boardwrap"><div class="cm-grid"></div></div>' +
    '<div class="cm-info">' +
    '<div class="cm-stat"><small>Множитель</small><b data-k="mult">\u00d71.00</b></div>' +
    '<div class="cm-stat main"><small>Награда</small><b data-k="reward">0</b></div>' +
    '<div class="cm-stat"><small>Следующая вишня</small><b data-k="next">\u2014</b></div></div>' +
    '<div class="cm-setup"><h3>Сколько мин на поле</h3><div class="cm-chips"></div><p class="cm-preview"></p></div>' +
    '<div class="cm-actions"><button class="cm-btn cm-play" type="button">ИГРАТЬ</button>' +
    '<button class="cm-btn cm-cash" type="button">ЗАБРАТЬ НАГРАДУ</button></div>' +
    '<p class="cm-note"></p></section>' +
    '<section id="cm-rating" hidden></section></div>';
  document.body.appendChild(root);
  var toastEl = el('div', 'cm-toast');
  toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);

  function q(s) { return root.querySelector(s); }
  var grid = q('.cm-grid'), wrap = q('.cm-boardwrap'), cells = [];
  for (var i = 0; i < 25; i++) {
    var b = el('button', 'cm-cell');
    b.type = 'button';
    b.dataset.i = i;
    grid.appendChild(b);
    cells.push(b);
  }

  /* ---------- уведомления ---------- */
  var toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3600);
  }

  /* ---------- меню, открытие и закрытие игры ---------- */
  function openDrawer() { drawer.classList.add('on'); scrim.classList.add('on'); burger.setAttribute('aria-expanded', 'true'); }
  function closeDrawer() { drawer.classList.remove('on'); scrim.classList.remove('on'); burger.setAttribute('aria-expanded', 'false'); }
  function openGame() {
    closeDrawer();
    root.hidden = false;
    pill.hidden = true;
    document.documentElement.classList.add('cm-lock');
    if (location.hash !== '#cherry') history.replaceState(null, '', '#cherry');
    if (!booted) boot(); else { refresh(true).then(update).catch(function () { }); }
  }
  function closeGame() {
    root.hidden = true;
    pill.hidden = false;
    document.documentElement.classList.remove('cm-lock');
    if (location.hash === '#cherry') history.replaceState(null, '', location.pathname + location.search);
  }
  burger.addEventListener('click', openDrawer);
  scrim.addEventListener('click', closeDrawer);
  drawer.querySelector('.cm-d-close').addEventListener('click', closeDrawer);
  drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeDrawer); });
  drawer.querySelector('.cm-d-game').addEventListener('click', openGame);
  pill.addEventListener('click', openGame);
  q('.cm-back').addEventListener('click', closeGame);
  window.addEventListener('hashchange', function () {
    if (location.hash === '#cherry') { if (root.hidden) openGame(); }
    else if (!root.hidden) { root.hidden = true; pill.hidden = false; document.documentElement.classList.remove('cm-lock'); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var m = root.querySelector('.cm-modal');
    if (m) m.remove();
    else if (drawer.classList.contains('on')) closeDrawer();
    else if (!root.hidden) closeGame();
  });
  document.addEventListener('visibilitychange', function () {
    if (!root.hidden && booted && !document.hidden && !busy) refresh(true).then(update).catch(function () { });
  });

  /* ---------- вкладки ---------- */
  function renderMode() {
    q('#cm-play').hidden = !(tab === 'play' && mode === 'ready');
    q('#cm-state').hidden = !(tab === 'play' && mode !== 'ready');
    q('#cm-rating').hidden = tab !== 'rating';
  }
  function setTab(t) {
    tab = t;
    root.querySelectorAll('.cm-tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
    renderMode();
    if (t === 'rating') loadRating(null);
  }
  root.querySelectorAll('.cm-tab').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });

  /* ---------- запуск и обновление состояния ---------- */
  function setLoading() {
    mode = 'loading';
    var s = q('#cm-state');
    s.innerHTML = '<div class="cm-load">' + ic('cm-cherry') + '<span>Загружаем игру\u2026</span></div>';
    renderMode();
  }
  function showFail(e) {
    mode = 'fail';
    var s = q('#cm-state');
    s.textContent = '';
    var box = el('div', 'cm-errbox');
    box.appendChild(el('p', null, errText(e)));
    var r = el('button', 'cm-btn cm-play', 'Повторить');
    r.type = 'button';
    r.addEventListener('click', boot);
    box.appendChild(r);
    s.appendChild(box);
    renderMode();
  }
  function resetView() {
    var a = st && st.active_round;
    view = { opened: a ? a.opened.slice() : [], mines: [], hit: null, ended: false, just: null, pending: null };
  }
  async function boot() {
    setLoading();
    try {
      await ensureAuth();
      st = await rpc('cm_get_state');
      st._t = Date.now();
      var saved = parseInt(lsGet('cm_mines'), 10);
      mines = st.active_round ? st.active_round.mines
        : (st.mine_options.indexOf(saved) > -1 ? saved : st.mine_options[0]);
      resetView();
      booted = true;
      mode = 'ready';
      renderMode();
      update();
    } catch (e) { showFail(e); }
  }
  async function refresh(keep) {
    st = await rpc('cm_get_state');
    st._t = Date.now();
    var a = st.active_round;
    if (a) {
      mines = a.mines;
      view.opened = a.opened.slice(); view.ended = false; view.mines = []; view.hit = null; view.msg = '';
      clearBanner();
    } else if (!keep || !view.ended) { resetView(); }
    if (st.mine_options.indexOf(mines) < 0) mines = st.mine_options[0];
  }

  /* ---------- отрисовка игрового экрана ---------- */
  function cellState(i) {
    if (view.opened.indexOf(i) > -1) return 'safe';
    if (view.mines.indexOf(i) > -1) return i === view.hit ? 'mine hit' : 'mine ghost';
    return 'closed';
  }
  function update() {
    if (!st || mode !== 'ready') return;
    var a = st.active_round;
    var attLeft = st.attempts_left, secs = st.seconds_to_reset - (Date.now() - st._t) / 1000;

    // попытки
    var icBox = q('.cm-att-ic');
    icBox.innerHTML = '';
    if (st.attempts_total <= 10) {
      var h = '';
      for (var k = 0; k < st.attempts_total; k++) h += ic('cm-cherry', k < attLeft ? '' : 'used');
      icBox.innerHTML = h;
    }
    q('.cm-att-text').textContent = 'Попытки: ' + attLeft + ' из ' + st.attempts_total;

    // поле
    for (var i = 0; i < 25; i++) {
      var s = cellState(i), c = cells[i];
      var cls = 'cm-cell ' + s + (i === view.just ? ' just' : '') + (i === view.pending ? ' pending' : '');
      if (c.className !== cls) c.className = cls;
      var key = s.split(' ')[0];
      if (c.dataset.s !== key) {
        c.dataset.s = key;
        c.innerHTML = key === 'safe' ? ic('cm-cherry') : key === 'mine' ? ic('cm-mine') : '';
      }
      c.disabled = !(a && !view.ended && s === 'closed') || busy;
      c.setAttribute('aria-label', 'Ячейка ' + (i + 1) + (key === 'safe' ? ', вишня' : key === 'mine' ? ', мина' : ''));
    }

    // цифры
    var mult = q('[data-k="mult"]'), rew = q('[data-k="reward"]'), nxt = q('[data-k="next"]');
    var table = (st.multipliers && st.multipliers[String(mines)]) || [];
    if (a) {
      mult.textContent = mx(a.multiplier);
      rew.textContent = fmt(a.reward);
      nxt.textContent = a.next_multiplier != null ? mx(a.next_multiplier) : '\u2014';
    } else {
      if (!(view.ended && view.win)) { mult.textContent = mx(1); rew.textContent = '0'; }
      nxt.textContent = table.length ? mx(table[0]) : '\u2014';
    }

    // выбор мин и подсказка до начала раунда
    q('.cm-setup').hidden = !!a;
    var chips = q('.cm-chips');
    chips.innerHTML = '';
    st.mine_options.forEach(function (m) {
      var b = el('button', 'cm-chip', plMines(m));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(m === mines));
      b.disabled = busy;
      b.addEventListener('click', function () { mines = m; lsSet('cm_mines', String(m)); update(); });
      chips.appendChild(b);
    });
    if (table.length) {
      q('.cm-preview').innerHTML = 'Первая вишня: <b>' + mx(table[0]) + '</b>, около <b>' +
        fmt(Math.round(st.stake * table[0])) + '</b> очков. Шанс: ' + Math.round((25 - mines) / 25 * 100) + '%. ' +
        'Всё поле: <b>' + mx(table[table.length - 1]) + '</b>.';
    }

    // кнопки
    var blocked = !st.enabled || attLeft <= 0 || st.rounds_left <= 0;
    var play = q('.cm-play'), cash = q('.cm-cash');
    play.hidden = !!a;
    cash.hidden = !a;
    play.disabled = blocked || busy;
    cash.disabled = busy || !a || a.opened.length === 0;

    // сообщение под кнопками
    var note = [];
    if (!st.enabled) note.push('Игра временно выключена.');
    else {
      if (view.msg) note.push(view.msg);
      if (a) {
        var left = 25 - a.opened.length, safe = 25 - a.mines - a.opened.length;
        note.push('Шанс следующей вишни: ' + Math.round(safe / left * 100) + '%. Мина стоит попытки, а забранная награда не стоит.');
      } else if (attLeft <= 0) note.push('Попытки закончились. Новые через ' + dur(secs) + '.');
      else if (st.rounds_left <= 0) note.push('На сегодня раунды закончились. Новые завтра.');
      else if (!view.msg) note.push('Проигрыш тратит попытку. Если забрали награду, попытка остаётся.');
    }
    q('.cm-note').textContent = note.join(' ');
  }

  /* ---------- анимации результата ---------- */
  function clearBanner() {
    if (banner) { banner.remove(); banner = null; }
    clearTimeout(bannerT);
  }
  function countUp(node, to) {
    if (reduce) { node.textContent = '+' + fmt(to); return; }
    var t0 = performance.now(), D = 800;
    (function f(t) {
      var p = Math.min(1, (t - t0) / D);
      node.textContent = '+' + fmt(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  }
  function showBanner(kind, main, sub, count) {
    clearBanner();
    var b = el('div', 'cm-banner ' + kind), m = document.createElement('b'), s = el('span', null, sub);
    b.appendChild(m); b.appendChild(s);
    wrap.appendChild(b);
    banner = b;
    if (count != null) countUp(m, count); else m.textContent = main;
    bannerT = setTimeout(function () { if (banner === b) clearBanner(); }, 3200);
  }
  function burst() {
    if (reduce) return;
    for (var n = 0; n < 14; n++) {
      var sp = el('i', 'cm-spark');
      sp.innerHTML = ic('cm-cherry');
      var ang = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 110;
      sp.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      sp.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
      sp.style.setProperty('--r', (Math.random() * 360 - 180) + 'deg');
      wrap.appendChild(sp);
      (function (x) { setTimeout(function () { x.remove(); }, 1200); })(sp);
    }
  }
  function onWin(pay) {
    view.win = true;
    view.msg = 'Награда получена и добавлена в рейтинг. Попытка осталась.';
    q('[data-k="reward"]').textContent = fmt(pay.reward);
    q('[data-k="mult"]').textContent = mx(pay.multiplier);
    showBanner('win', '', mx(pay.multiplier) + ' \u00b7 очки добавлены в рейтинг', pay.reward);
    burst();
  }
  function onLose() {
    view.win = false;
    view.msg = 'Вы нашли мину, попытка потрачена.';
    wrap.classList.add('lost');
    setTimeout(function () { wrap.classList.remove('lost'); }, 700);
    showBanner('lose', 'Мина!', 'Попыток осталось: ' + st.attempts_left);
  }

  /* ---------- действия игрока ---------- */
  function setBusy(v) { busy = v; update(); }

  async function startRound() {
    setBusy(true);
    try {
      clearBanner();
      view.msg = '';
      st = await rpc('cm_start_round', { p_mines: mines });
      st._t = Date.now();
      resetView();
    } catch (e) { toast(errText(e)); try { await refresh(); } catch (e2) { /* ничего */ } }
    finally { setBusy(false); }
  }
  function onPlay() {
    if (busy || !st) return;
    if (!st.nickname) askNick(); else startRound();
  }

  async function onCell(i) {
    if (busy || !st || !st.active_round || view.ended || view.opened.indexOf(i) > -1) return;
    view.pending = i;
    setBusy(true);
    try {
      var r = await rpc('cm_open_cell', { p_cell: i });
      st = r.state; st._t = Date.now();
      view.pending = null;
      if (r.result === 'safe') {
        view.opened = st.active_round.opened.slice();
        view.just = i;
      } else if (r.result === 'mine') {
        view.opened = r.opened.slice(); view.mines = r.mine_positions.slice();
        view.hit = i; view.ended = true; view.just = null;
        onLose();
      } else if (r.result === 'cleared') {
        view.opened = r.opened.slice(); view.mines = r.payout.mine_positions.slice();
        view.just = i; view.ended = true;
        onWin(r.payout);
      } else if (r.result === 'expired') {
        view.mines = r.mine_positions.slice(); view.ended = true;
        view.msg = 'Раунд закрыт: слишком долго не было ходов. Попытка потрачена.';
      }
    } catch (e) {
      toast(errText(e));
      try { await refresh(); } catch (e2) { /* ничего */ }
    } finally { view.pending = null; setBusy(false); }
  }

  async function onCash() {
    if (busy || !st || !st.active_round) return;
    setBusy(true);
    try {
      var r = await rpc('cm_cashout');
      st = r.state; st._t = Date.now();
      view.just = null;
      if (r.result === 'cashed_out') {
        view.mines = r.payout.mine_positions.slice(); view.ended = true;
        onWin(r.payout);
      } else {
        view.mines = r.mine_positions.slice(); view.ended = true;
        view.msg = 'Раунд закрыт: слишком долго не было ходов. Попытка потрачена.';
      }
    } catch (e) {
      toast(errText(e));
      try { await refresh(); } catch (e2) { /* ничего */ }
    } finally { setBusy(false); }
  }

  grid.addEventListener('click', function (e) {
    var c = e.target.closest('.cm-cell');
    if (c && !c.disabled) onCell(parseInt(c.dataset.i, 10));
  });
  q('.cm-play').addEventListener('click', onPlay);
  q('.cm-cash').addEventListener('click', onCash);

  /* ---------- выбор никнейма ---------- */
  function askNick() {
    var m = el('div', 'cm-modal');
    m.innerHTML = '<div class="cm-card" role="dialog" aria-modal="true" aria-labelledby="cm-nh"><h2 id="cm-nh">Выберите никнейм</h2>' +
      '<p>От 3 до 16 символов: буквы, цифры, _ и -. Ник виден в рейтинге. Он уникален, и поменять его потом нельзя.</p>' +
      '<input type="text" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Например, CherryKing">' +
      '<p class="cm-err" role="alert"></p><div class="cm-row2">' +
      '<button class="cm-btn cm-ghost cm-x" type="button">Отмена</button>' +
      '<button class="cm-btn cm-play cm-ok" type="button">Играть</button></div></div>';
    root.appendChild(m);
    var inp = m.querySelector('input'), err = m.querySelector('.cm-err'), ok = m.querySelector('.cm-ok');
    setTimeout(function () { inp.focus(); }, 50);
    m.querySelector('.cm-x').addEventListener('click', function () { m.remove(); });
    async function save() {
      var v = inp.value.trim();
      if (!/^[A-Za-z\u0410-\u044f\u0401\u04510-9_-]{3,16}$/.test(v)) { err.textContent = ERR.nickname_invalid; return; }
      ok.disabled = true; err.textContent = '';
      try {
        st = await rpc('cm_set_nickname', { p_nick: v });
        st._t = Date.now();
        m.remove();
        update();
        startRound();
      } catch (e) { err.textContent = errText(e); ok.disabled = false; }
    }
    ok.addEventListener('click', save);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
  }

  /* ---------- рейтинг ---------- */
  function parseDay(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function weekLabel(s) {
    var a = parseDay(s), b = new Date(a); b.setDate(b.getDate() + 6);
    var o = { day: 'numeric', month: 'short' };
    return a.toLocaleDateString('ru-RU', o) + ' \u2013 ' + b.toLocaleDateString('ru-RU', o);
  }
  async function loadRating(week) {
    var box = q('#cm-rating');
    box.innerHTML = '<div class="cm-load">' + ic('cm-cherry') + '<span>Загружаем рейтинг\u2026</span></div>';
    try {
      var d = await rpc('cm_leaderboard', { p_week: week || null, p_limit: 50 });
      renderRating(d);
    } catch (e) {
      box.textContent = '';
      var eb = el('div', 'cm-errbox');
      eb.appendChild(el('p', null, errText(e)));
      var r = el('button', 'cm-btn cm-play', 'Повторить');
      r.type = 'button';
      r.addEventListener('click', function () { loadRating(week); });
      eb.appendChild(r);
      box.appendChild(eb);
    }
  }
  function renderRating(d) {
    var box = q('#cm-rating');
    box.textContent = '';
    var idx = d.weeks.indexOf(d.week_start);
    var older = d.weeks[idx + 1], newer = idx > 0 ? d.weeks[idx - 1] : null;

    var bar = el('div', 'cm-weekbar');
    var bp = el('button', null, '\u2039'); bp.type = 'button'; bp.setAttribute('aria-label', 'Предыдущая неделя'); bp.disabled = !older;
    var bn = el('button', null, '\u203a'); bn.type = 'button'; bn.setAttribute('aria-label', 'Следующая неделя'); bn.disabled = !newer;
    bp.addEventListener('click', function () { loadRating(older); });
    bn.addEventListener('click', function () { loadRating(newer); });
    bar.appendChild(bp);
    bar.appendChild(el('div', 'cm-weeklabel', weekLabel(d.week_start)));
    bar.appendChild(bn);
    box.appendChild(bar);
    var cur = d.week_start === d.current_week;
    box.appendChild(el('p', 'cm-weeksub', cur ? 'Текущая неделя. До конца: ' + dur(d.week_ends_in_seconds) : 'Итоги прошедшей недели'));

    if (!d.top.length) {
      box.appendChild(el('div', 'cm-empty', cur ? 'Пока никто не забрал награду. Станьте первым.' : 'За эту неделю результатов нет.'));
      return;
    }
    var pod = el('div', 'cm-podium');
    [1, 0, 2].forEach(function (pos) {
      var t = d.top[pos];
      if (!t) { pod.appendChild(el('div')); return; }
      var p = el('div', 'cm-pod p' + (pos + 1));
      p.appendChild(el('div', 'cm-medal', String(pos + 1)));
      p.appendChild(el('div', 'nm', t.nickname));
      p.appendChild(el('div', 'pt', fmt(t.points)));
      pod.appendChild(p);
    });
    box.appendChild(pod);

    var rows = el('div', 'cm-rows');
    d.top.slice(3).forEach(function (t) {
      var r = el('div', 'cm-row' + (t.is_me ? ' me' : ''));
      r.appendChild(el('span', 'rk', String(t.rank)));
      r.appendChild(el('span', 'nm', t.nickname));
      r.appendChild(el('span', 'pt', fmt(t.points)));
      rows.appendChild(r);
    });
    box.appendChild(rows);

    if (d.me && !d.top.some(function (t) { return t.is_me; })) {
      var me = el('div', 'cm-row me cm-me');
      me.appendChild(el('span', 'rk', String(d.me.rank)));
      me.appendChild(el('span', 'nm', 'Вы' + (st && st.nickname ? ' (' + st.nickname + ')' : '')));
      me.appendChild(el('span', 'pt', fmt(d.me.points)));
      box.appendChild(me);
    }
  }

  window.CherryMines = { open: openGame, close: closeGame };
  if (location.hash === '#cherry') openGame();
})();