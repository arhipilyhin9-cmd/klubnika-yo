// Клубника в шоколаде Йошкар-Ола - демо. Без внешних запросов, ничего не уходит на сервер.
(function () {
  'use strict';
  var D = JSON.parse(document.getElementById('data').textContent);
  var P = D.p; // id -> {s,t,p,show,note,img}
  var NB = '\u00a0';
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB) + NB + '₽'; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- заказ ---------- */
  var S = { pid: D.def || null, nad: false, nadV: 'Любимой маме', nadC: '', top: false, card: '', recv: 'pickup', addr: '', date: '', time: '', name: '', com: '' };
  try { var saved = JSON.parse(sessionStorage.getItem('ky-order') || 'null'); if (saved && P[saved.pid]) S = Object.assign(S, saved); } catch (e) {}
  function store() { try { sessionStorage.setItem('ky-order', JSON.stringify(S)); } catch (e) {} }

  function nadText() { return S.nadV === 'свой' ? (S.nadC || 'свой текст') : S.nadV; }
  function dateText() {
    if (!S.date) return '';
    var d = new Date(S.date + 'T12:00:00');
    var m = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    return d.getDate() + ' ' + m[d.getMonth()];
  }
  function compose() {
    var p = P[S.pid]; if (!p) return { text: '', total: '' };
    var sum = p.p, L = ['Здравствуйте! Хочу заказать:'];
    L.push('- ' + p.t + ' - ' + (p.show || fmt(p.p)) + (p.note ? ' (' + p.note + ')' : ''));
    if (S.nad) { sum += 100; L.push('- надпись из шоколада "' + nadText() + '" - ' + fmt(100)); }
    if (S.top) { sum += 150; L.push('- топпер "С днём рождения" - ' + fmt(150)); }
    if (S.card) L.push('- открытка: ' + S.card + ' - бесплатно');
    var total = (p.show ? 'от ' + fmt(sum - p.p + 500) : fmt(sum));
    L.push('Итого: ' + total + (S.recv === 'delivery' ? ' + доставка' : '') + (p.note && !p.show ? ', цену подтвердите, пожалуйста' : ''));
    L.push(S.recv === 'delivery' ? 'Получение: доставка' + (S.addr ? ', адрес: ' + S.addr : ', адрес напишу') : 'Получение: самовывоз, ул. Меримского');
    var when = [dateText(), S.time ? 'к ' + S.time : ''].filter(Boolean).join(', ');
    if (when) L.push('Когда: ' + when);
    if (S.name) L.push('Имя: ' + S.name);
    if (S.com) L.push('Комментарий: ' + S.com);
    L.push('Подтвердите, пожалуйста, заказ' + (S.recv === 'delivery' ? ' и стоимость доставки' : '') + '.');
    return { text: L.join('\n'), total: total, extra: S.recv === 'delivery' ? '+ доставка, стоимость подтвердим' : 'самовывоз' };
  }

  function paint(panel) {
    var p = P[S.pid];
    var pick = $('[data-pick]', panel);
    if (p && pick) {
      var img = $('img', pick); img.src = D.img + p.img + '-360.jpg'; img.alt = p.a;
      $('[data-pick-t]', pick).textContent = p.t;
      $('[data-pick-p]', pick).textContent = p.show || fmt(p.p);
      $('[data-pick-n]', pick).textContent = p.note || '';
    }
    $$('[data-addon]', panel).forEach(function (el) { el.checked = el.dataset.addon === 'nadpis' ? S.nad : S.top; });
    var nv = $('[data-nad-v]', panel); if (nv) { nv.value = S.nadV; }
    var nc = $('[data-nad-c]', panel); if (nc) { nc.value = S.nadC; nc.hidden = S.nadV !== 'свой'; }
    var nf = $('[data-nad-f]', panel); if (nf) nf.hidden = !S.nad;
    var cs = $('[data-card]', panel); if (cs) cs.value = S.card;
    $$('[name$="recv"]', panel).forEach(function (r) { r.checked = r.value === S.recv; });
    var af = $('[data-addr-f]', panel); if (af) af.hidden = S.recv !== 'delivery';
    ['addr', 'date', 'time', 'name', 'com'].forEach(function (k) { var el = $('[data-f="' + k + '"]', panel); if (el && el !== document.activeElement) el.value = S[k]; });
    var c = compose();
    $('textarea[data-msg]', panel).value = c.text;
    $('[data-total]', panel).textContent = c.total;
    $('[data-extra]', panel).textContent = c.extra;
  }
  var mainPanel = $('[data-main-panel]'), empty = $('[data-order-empty]');
  function paintAll() {
    if (mainPanel) { mainPanel.hidden = !P[S.pid]; if (empty) empty.hidden = !!P[S.pid]; }
    $$('[data-order-panel]').forEach(function (pn) { if (P[S.pid]) paint(pn); }); store();
  }

  function copy(text, panel) {
    var ok = function () { var t = $('[data-toast]', panel); if (t) t.textContent = 'Текст заказа скопирован. Вставьте его в сообщение.'; };
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(ok, function () { legacy(); }); }
    else legacy();
    function legacy() { var ta = $('textarea[data-msg]', panel); ta.removeAttribute('readonly'); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) {} ta.setAttribute('readonly', ''); }
  }

  $$('[data-order-panel]').forEach(function (panel) {
    panel.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.addon === 'nadpis') S.nad = t.checked;
      if (t.dataset.addon === 'topper') S.top = t.checked;
      if (t.hasAttribute('data-nad-v')) S.nadV = t.value;
      if (t.hasAttribute('data-card')) S.card = t.value;
      if (/recv$/.test(t.name)) S.recv = t.value;
      if (t.dataset.f) S[t.dataset.f] = t.value.trim();
      paintAll();
    });
    panel.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset.f) { S[t.dataset.f] = t.value.trim(); paintAll(); }
      if (t.hasAttribute('data-nad-c')) { S.nadC = t.value.trim(); paintAll(); }
    });
    var vk = $('a[data-send="vk"]', panel);
    vk.addEventListener('click', function () { copy(compose().text, panel); });
    $('[data-copy]', panel).addEventListener('click', function () { copy(compose().text, panel); });
    var d = $('[data-f="date"]', panel);
    if (d) { var n = new Date(); d.min = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); }
  });

  var dlg = $('#zakaz-dlg');
  function choose(pid, from) {
    if (!P[pid]) return;
    S.pid = pid; paintAll();
    if (dlg) {
      var card = from && from.closest('[data-product]');
      var ds = $('[data-desc]', dlg);
      ds.textContent = card && $('.ds', card) ? $('.ds', card).textContent : '';
      ds.hidden = !ds.textContent;
      if (!dlg.open) { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); }
      $('.close', dlg).focus();
    } else {
      var z = $('#zakaz'); if (z) z.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-order]');
    if (b && b.dataset.pid) { e.preventDefault(); choose(b.dataset.pid, b); }
  });
  if (dlg) {
    $('.close', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }
  paintAll();

  /* ---------- обложка: наведение на бюджет показывает пример ---------- */
  var heroImg = $('[data-hero-img]'), heroCap = $('[data-hero-cap]');
  if (heroImg && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var orig = { src: heroImg.src, srcset: heroImg.srcset, alt: heroImg.alt, cap: heroCap.innerHTML };
    var timer;
    $$('[data-budget-ex]').forEach(function (a) {
      a.addEventListener('mouseenter', function () {
        var p = P[a.dataset.budgetEx]; if (!p) return;
        clearTimeout(timer);
        heroImg.srcset = ''; heroImg.src = D.img + p.img + '-600.jpg'; heroImg.alt = p.a;
        heroCap.innerHTML = '<span><b></b></span><span></span>';
        heroCap.firstChild.firstChild.textContent = p.t; heroCap.lastChild.textContent = p.show || fmt(p.p);
      });
      a.addEventListener('mouseleave', function () {
        timer = setTimeout(function () { heroImg.src = orig.src; heroImg.srcset = orig.srcset; heroImg.alt = orig.alt; heroCap.innerHTML = orig.cap; }, 180);
      });
    });
  }

  /* ---------- лента Нового года ---------- */
  var nyRow = $('.ny-row');
  $$('[data-ny]').forEach(function (b) { b.addEventListener('click', function () {
    var card = $('li', nyRow); var step = card ? card.getBoundingClientRect().width + 20 : 300;
    nyRow.scrollBy({ left: +b.dataset.ny * step * 2, behavior: reduce ? 'auto' : 'smooth' });
  }); });

  /* ---------- лестница "Сколько ягод?" ---------- */
  var lad = $('#yagody');
  if (lad) {
    var COLS = { 6: 3, 8: 4, 9: 3, 12: 4, 16: 4, 20: 5, 25: 5, 30: 6 };
    var SC = { 6: .74, 8: .78, 9: .81, 12: .85, 16: .9, 20: .94, 25: .97, 30: 1 };
    var dots = $('.berries', lad), prev = 0;
    function setL(n, first) {
      var L = D.ladder.filter(function (x) { return x.n === n; })[0]; if (!L) return;
      $$('.scale button', lad).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.count === n)); });
      $$('[data-box] img', lad).forEach(function (im) { var on = +im.dataset.n === n; im.classList.toggle('off', !on); if (on) im.style.setProperty('--s', SC[n]); });
      $('[data-l-price]', lad).textContent = fmt(L.price);
      $('[data-l-title]', lad).textContent = L.title + (L.size ? ', ' + L.size : '');
      $('[data-l-count]', lad).textContent = n + ' ягод';
      var ob = $('[data-l-order]', lad); ob.dataset.pid = L.id;
      dots.style.gridTemplateColumns = 'repeat(' + COLS[n] + ', 14px)';
      var html = '';
      for (var i = 0; i < n; i++) html += '<i' + (!first && i >= prev && !reduce ? ' class="new"' : '') + '></i>';
      dots.innerHTML = html; prev = n;
      setTimeout(function () { $$('i.new', dots).forEach(function (x) { x.classList.remove('new'); }); }, 600);
    }
    $$('.scale button', lad).forEach(function (b) { b.addEventListener('click', function () { setL(+b.dataset.count); }); });
    lad.addEventListener('keydown', function (e) {
      if (!e.target.closest('.scale')) return;
      var bs = $$('.scale button', lad), i = bs.indexOf(e.target.closest('button'));
      if (e.key === 'ArrowRight' && i < bs.length - 1) { bs[i + 1].focus(); setL(+bs[i + 1].dataset.count); e.preventDefault(); }
      if (e.key === 'ArrowLeft' && i > 0) { bs[i - 1].focus(); setL(+bs[i - 1].dataset.count); e.preventDefault(); }
    });
    // тяжёлые кадры лестницы - после load
    window.addEventListener('load', function () { $$('[data-box] img[data-src]', lad).forEach(function (im) { im.srcset = im.dataset.srcset; im.src = im.dataset.src; im.removeAttribute('data-src'); }); });
    setL(16, true);
  }

  /* ---------- каталог ---------- */
  var grid = $('#k-grid');
  if (grid) {
    var cards = $$('[data-product]', grid), STEP = 24;
    var q = new URLSearchParams(location.search);
    var F = { t: q.get('t') || '', b: q.get('b') || '', s: q.get('s') || '', n: Math.max(STEP, +q.get('n') || STEP) };
    var more = $('#k-more'), cnt = $('#k-count'), empty = $('#k-empty');
    function plural(n) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'позиция' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'позиции' : 'позиций'; }
    function apply(push) {
      var list = cards.filter(function (c) {
        return (!F.t || c.dataset.themes.split(' ').indexOf(F.t) >= 0) && (!F.b || c.dataset.budget === F.b);
      });
      list.sort(function (a, b) {
        if (F.s === 'asc') return a.dataset.price - b.dataset.price || a.dataset.i - b.dataset.i;
        if (F.s === 'desc') return b.dataset.price - a.dataset.price || a.dataset.i - b.dataset.i;
        return a.dataset.i - b.dataset.i;
      });
      cards.forEach(function (c) { c.hidden = true; });
      list.forEach(function (c, i) { grid.appendChild(c); c.hidden = i >= F.n; });
      cnt.textContent = list.length + ' ' + plural(list.length) + (F.t || F.b ? ' по выбранным условиям' : '');
      more.hidden = list.length <= F.n;
      empty.hidden = list.length > 0;
      $$('.f-btn[data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.theme === F.t)); });
      $$('.f-btn[data-budget]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.budget === F.b)); });
      $('[data-sort]').value = F.s;
      if (push !== false) {
        var u = new URLSearchParams();
        if (F.t) u.set('t', F.t); if (F.b) u.set('b', F.b); if (F.s) u.set('s', F.s); if (F.n > STEP) u.set('n', F.n);
        history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '') + location.hash);
      }
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest('.f-btn[data-theme]'), b = e.target.closest('.f-btn[data-budget]');
      if (t) { e.preventDefault(); F.t = t.dataset.theme; F.n = STEP; apply(); }
      if (b) { e.preventDefault(); F.b = F.b === b.dataset.budget ? '' : b.dataset.budget; F.n = STEP; apply(); }
    });
    $('[data-sort]').addEventListener('change', function (e) { F.s = e.target.value; apply(); });
    more.addEventListener('click', function () { F.n += STEP; apply(); });
    $$('.f-reset').forEach(function (r) { r.addEventListener('click', function (e) { e.preventDefault(); F.t = ''; F.b = ''; F.n = STEP; apply(); }); });
    apply(false);
  }
})();
