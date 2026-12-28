/* Used twice: by build.mjs (static pages) and in the browser (filters, search, cart). One card, one price format. */
var II = {
  IMG: 'img/',
  SZ: [
    { k: '10x10', t: '10 × 10 in', cm: '25.4 × 25.4 cm', w: 10, h: 10 },
    { k: '20x20', t: '20 × 20 in', cm: '50.8 × 50.8 cm', w: 20, h: 20 },
    { k: '30x30', t: '30 × 30 in', cm: '76.2 × 76.2 cm', w: 30, h: 30 },
    { k: '30x40', t: '30 × 40 in', cm: '76.2 × 101.6 cm', w: 30, h: 40 }
  ],
  // size of one poster in inches; the 16 car posters are landscape in the largest size
  dim: function (p, i) { var s = II.SZ[i]; return i === 3 && p.land ? { w: 40, h: 30, t: '40 × 30 in' } : { w: s.w, h: s.h, t: s.t }; },
  // Percent off for 0, 1, 2 and 3 or more posters in one order. Idea of Igor Novikov, not in the live shop yet. [0, 0, 0, 0] switches it off everywhere.
  OFF: [0, 0, 5, 10],
  off: function (n) { return II.OFF[Math.min(n, 3)]; },
  less: function (sum, n) { return Math.round(sum * (100 - II.off(n)) / 100); },
  nextOff: function (n) { return n < 3 && II.OFF[3] ? (n < 2 ? II.OFF[2] + '% off with 2 posters, ' + II.OFF[3] + '% off with 3 or more.' : 'Add one more for ' + II.OFF[3] + '%\u00a0off.') : ''; },
  esc: function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); },
  money: function (c) { return '$' + (c / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); },
  sizes: function (p) { return [0, 1, 2, 3].filter(function (i) { return p.price[i] != null; }); },
  buyable: function (p, i) { return p.stock && p.price[i] > 0; },
  from: function (p) { return Math.min.apply(0, p.price.filter(function (x) { return x > 0; })); },
  img: function (p, w, R) { return R + II.IMG + 'p/' + p.id + '-' + w + '.webp'; },
  url: function (p, R) { return R + 'product/' + p.slug + '/index.html'; },
  // the size strip: every size drawn in the same scale, price below
  strip: function (p) {
    return '<ul class="strip">' + II.sizes(p).map(function (i) {
      var d = II.dim(p, i);
      return '<li><i style="--w:' + d.w + ';--h:' + d.h + '"></i><span class="sz">' + d.w + '×' + d.h + '</span><span>' + (p.price[i] ? II.money(p.price[i]) : 'no price') + '</span></li>';
    }).join('') + '</ul>';
  },
  card: function (p, R, size) {
    var one = II.sizes(p).length === 1, e = II.esc, line;
    if (!p.stock) line = 'Sold out';
    else if (size != null && p.price[size]) line = '<b>' + II.money(p.price[size]) + '</b> for ' + II.dim(p, size).t;
    else line = one ? '<b>' + II.money(II.from(p)) + '</b>, 1 size' : 'from <b>' + II.money(II.from(p)) + '</b>';
    return '<li class="card' + (p.stock ? '' : ' out') + '"' + ' style="--t:' + p.tone[0] + ';--tt:' + p.tone[1] + '"><a href="' + II.url(p, R) + (size != null ? '#' + II.SZ[size].k : '') + '">' +
      '<span class="pic"><img src="' + II.img(p, 400, R) + '" width="400" height="400" loading="lazy" alt="' + e(p.subject + ' pop art poster') + '"></span>' +
      '<h3>' + (p.tq ? '<span class="q">' + e(p.tq) + '</span> ' : '') + '<span class="' + (p.tq ? 'who' : 'q') + '">' + e(p.tr) + '</span></h3></a>' +
      '<p class="from">' + line + '</p>' + (p.stock ? II.strip(p) : '') + '</li>';
  }
};
/* Demo behaviour. Prices, stock and orders come from WooCommerce later (see docs/THEME-PLAN.md). */
(function () {
  var R = document.body.dataset.r, D = window.IID, $ = function (s, e) { return (e || document).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || document).querySelectorAll(s)); };
  var esc = II.esc, money = II.money;
  var P = D.P.map(function (a, n) { return { n: n, id: a[0], slug: a[1], subject: a[2], origin: a[3], quote: a[4], price: a[5], stock: !!(a[6] & 1), land: !!(a[6] & 2), cats: a[7], color: a[8], topic: a[9], words: a[10], edge: a[11], tone: [a[12], a[13]], tq: a[14], tr: a[15], name: a[15] + (a[14] ? ' ' + a[14] : '') }; });
  var ID = {}; P.forEach(function (p) { ID[p.id] = p; });
  var CX = {}; D.C.forEach(function (c, i) { CX[c[0]] = i; });

  // ---- storage: localStorage, and window.name for browsers that give every file its own storage
  var mem = {}; try { mem = JSON.parse(window.name || '{}').ii || {}; } catch (e) {}
  function get(k, d) { var a = null; try { a = JSON.parse(localStorage.getItem('ii-' + k)); } catch (e) {} var b = mem[k]; if (b && (!a || b.t > a.t)) a = b; return a ? a.v : d; }
  function set(k, v) { var o = { t: Date.now(), v: v }; mem[k] = o; try { localStorage.setItem('ii-' + k, JSON.stringify(o)); } catch (e) {} try { window.name = JSON.stringify({ ii: mem }); } catch (e) {} }
  var valid = function (l) { return ID[l.id] && II.buyable(ID[l.id], l.s); };
  function cart() { return get('cart', []).filter(valid); }
  function count() { var n = cart().reduce(function (a, l) { return a + l.q; }, 0); $$('[data-count]').forEach(function (e) { e.textContent = n; }); }
  function add(id, s, q) { var c = cart(), l = c.filter(function (x) { return x.id === id && x.s === s; })[0]; if (l) l.q = Math.min(99, l.q + q); else c.push({ id: id, s: s, q: q }); set('cart', c); count(); }
  var tt; function toast(html, undo, img) { var t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.innerHTML = (img ? '<img src="' + img + '" alt="">' : '') + '<p>' + html + '</p>' + (undo ? '<button>Undo</button>' : ''); t.hidden = false; if (undo) $('button', t).onclick = function () { undo(); t.hidden = true; }; clearTimeout(tt); tt = setTimeout(function () { t.hidden = true; }, 7000); }
  function added(p, s, q) { toast(esc(p.subject) + ', ' + II.dim(p, s).t + (q > 1 ? ', ' + q + ' pieces' : '') + ' is in your cart. <a href="' + R + 'cart/index.html">See cart</a>', null, II.img(p, 160, R)); }
  count();

  // ---- search: words can match the start of a word, or have a small typing mistake
  function norm(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/gi, 'o').toLowerCase().replace(/be@r?brick/g, 'bearbrick').replace(/['’‘`.]/g, '').replace(/[^a-z0-9#]+/g, ' ').trim(); }
  var STOP = { the: 1, a: 1, of: 1, and: 1, poster: 1, posters: 1, pop: 1, art: 1, framed: 1, print: 1 };
  P.forEach(function (p) { p.F = [[norm(p.subject + ' ' + p.origin), 10], [norm(p.quote), 6], [norm(p.topic >= 0 ? D.T[p.topic] : ''), 7], [norm(p.cats.map(function (c) { return D.C[c][1]; }).join(' ')), 4], [norm(p.words + ' ' + p.slug), 3]].map(function (f) { return { t: f[0], w: f[0].split(' '), v: f[1] }; }); });
  function near(a, b) { // up to 1 wrong letter, 2 in long words
    var m = a.length > 7 ? 2 : 1; if (Math.abs(a.length - b.length) > m || a[0] !== b[0] && a.slice(1) !== b.slice(1)) return false;
    var prev = [], cur, i, j; for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) { cur = [i]; for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[b.length] <= m;
  }
  window.IIsearch = search;
  function search(q, list) {
    q = norm(q); var ts = q.split(' ').filter(function (t) { return t && !STOP[t]; }); if (!ts.length) ts = q.split(' ').filter(Boolean); if (!ts.length) return list || P;
    var L = list || P;
    function hit(t, fuzzy) { return L.map(function (p) { var b = 0; p.F.forEach(function (f) { f.w.forEach(function (w) { var s = w === t ? 1 : w.indexOf(t) === 0 && (t.length > 1 || ts.length > 1) ? .8 : fuzzy && t.length > 3 && near(t, w) ? .4 : 0; if (s * f.v > b) b = s * f.v; }); }); return b; }); }
    var rows = ts.map(function (t) { var h = hit(t); return h.some(Boolean) ? h : hit(t, true); });
    return L.map(function (p, i) { var s = 0; for (var k = 0; k < rows.length; k++) { if (!rows[k][i]) return null; s += rows[k][i]; } if (p.F[0].t === q) s += 12; else if (p.F[0].t.indexOf(q) >= 0) s += 6; if (p.F[1].t.indexOf(q) >= 0) s += 6; return [s, i, p]; }).filter(Boolean).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
  }
  window.IIsearch = search;

  // ---- header
  var mb = $('.menu-b'), menu = $('#menu'); function closeMenu() { menu.hidden = true; mb.setAttribute('aria-expanded', 'false'); }
  mb.onclick = function () { menu.hidden = !menu.hidden; mb.setAttribute('aria-expanded', String(!menu.hidden)); };
  document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('.menu,.menu-b')) closeMenu(); $$('.sugg').forEach(function (s) { if (!s.parentNode.contains(e.target)) s.hidden = true; }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!menu.hidden) { closeMenu(); mb.focus(); } $$('.sugg').forEach(function (s) { s.hidden = true; }); } });
  $$('[data-find]').forEach(function (f) {
    var i = $('input', f), box = $('.sugg', f), live = !!$('[data-list*="search"]');
    i.addEventListener('input', function () {
      if (live) return; var q = i.value.trim(); if (q.length < 2) { box.hidden = true; return; }
      var r = search(q), gs = D.C.filter(function (c) { return c[3] && c[0] !== 'shop-all' && norm(c[1]).split(' ').some(function (w) { return w.indexOf(norm(q)) === 0; }); }).slice(0, 3);
      box.innerHTML = (gs.length ? '<h3>Groups</h3>' + gs.map(function (c) { return '<a href="' + R + c[2] + 'index.html">' + esc(c[1]) + ' (' + c[3] + ')</a>'; }).join('') : '') + (r.length ? '<h3>Posters</h3>' + r.slice(0, 6).map(function (p) { return '<a href="' + II.url(p, R) + '"><img src="' + II.img(p, 160, R) + '" alt="" width="48" height="48"><span>' + esc(p.subject) + (p.quote ? '<small>' + esc(p.quote) + '</small>' : '') + '</span></a>'; }).join('') + '<a href="' + R + 'search/index.html?q=' + encodeURIComponent(q) + '"><b>See all ' + r.length + ' results</b></a>' : gs.length ? '' : '<h3>Nothing found for “' + esc(q) + '”</h3>'); box.hidden = false;
    });
    i.addEventListener('focus', function () { if (box.innerHTML && i.value.trim().length > 1 && !live) box.hidden = false; });
    f.addEventListener('focusout', function (e) { if (e.relatedTarget && !f.contains(e.relatedTarget)) box.hidden = true; });
  });
  // the menu for phones, and the sticky header: 1 low row after some scrolling
  // It slides in from the right and out again. Close it with the button, the dark area, Escape or a swipe to the right.
  var mm = $('#mm'), calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches, closing = 0;
  function openMenu() { clearTimeout(closing); mm.style.transform = ''; if (!mm.open) mm.showModal(); mm.getBoundingClientRect(); mm.classList.add('in'); }
  function shutMenu(now) { clearTimeout(closing); mm.classList.remove('in'); mm.style.transform = ''; if (now || calm) { if (mm.open) mm.close(); } else closing = setTimeout(function () { if (mm.open) mm.close(); }, 280); }
  $('[data-mm]').onclick = openMenu;
  mm.addEventListener('cancel', function (e) { e.preventDefault(); shutMenu(); });
  mm.addEventListener('click', function (e) { if (e.target === mm || e.target.closest('[data-close],a')) shutMenu(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) shutMenu(true); });
  (function () { // swipe
    var x0, y0, dx = 0, side = null;
    mm.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; side = null; }, { passive: true });
    mm.addEventListener('touchmove', function (e) {
      var x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
      if (side === null && Math.abs(x) + Math.abs(y) > 10) side = Math.abs(x) > Math.abs(y) * 1.4;
      if (side) { dx = Math.max(0, x); mm.classList.add('drag'); mm.style.transform = 'translateX(' + dx + 'px)'; }
    }, { passive: true });
    function end() { if (!mm.classList.contains('drag')) return; mm.classList.remove('drag'); mm.getBoundingClientRect(); if (dx > 70) shutMenu(); else mm.style.transform = ''; }
    mm.addEventListener('touchend', end); mm.addEventListener('touchcancel', end);
  })();
  // the groups open and close softly, 1 at a time
  $$('details', mm).forEach(function (d) { d.removeAttribute('name'); });
  function fold(d, open) {
    var u = $('ul', d), from = d.open ? u.offsetHeight : 0;
    if (d.anim) d.anim.cancel();
    d.classList.toggle('on', open); if (open) d.open = true;
    if (calm || !u.animate) { d.open = open; return; }
    u.style.overflow = 'hidden';
    var full = u.scrollHeight, a = d.anim = u.animate([{ height: from + 'px', opacity: open ? 0 : 1 }, { height: (open ? full : 0) + 'px', opacity: open ? 1 : 0 }], { duration: 260, easing: 'cubic-bezier(.25,.8,.3,1)' });
    a.onfinish = function () {
      d.anim = null; u.style.overflow = ''; d.open = open; if (!open) return;
      var top = $('summary', d).getBoundingClientRect().top, h = $('.mm-h', mm).offsetHeight; if (top < h) mm.scrollBy({ top: top - h, behavior: 'smooth' });
    };
  }
  $$('summary', mm).forEach(function (s) { s.addEventListener('click', function (e) {
    e.preventDefault(); var d = s.parentNode, open = !d.classList.contains('on');
    $$('details.on', mm).forEach(function (o) { if (o !== d) fold(o, false); }); fold(d, open);
  }); });
  var head = $('.head'), slim = false; function onScroll() { var y = window.scrollY, on = slim ? y > 60 : y > 150; if (on !== slim) { slim = on; head.classList.toggle('slim', on); $('#hq').placeholder = on && innerWidth < 900 ? 'Search' : 'Person, film, team or quote'; } } window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  window.addEventListener('resize', function () { if (innerWidth >= 1180 && mm.open) shutMenu(true); if (innerWidth < 1180) closeMenu(); });
  // the live shop searches at /?s=word : send that address to the search page
  var U = new URLSearchParams(location.search); if (document.body.classList.contains('home') && U.get('s')) location.replace(R + 'search/index.html?q=' + encodeURIComponent(U.get('s')));

  // ---- lists
  var box = $('[data-list]'); if (box) (function () {
    var base = JSON.parse(box.dataset.list), form = $('[data-filters]'), grid = $('[data-grid]'), shown = 24, big = base.search && $('#hq'), fq = $('#fq');
    var all = P.filter(function (p) { return (!base.cat || p.cats.indexOf(CX[base.cat]) >= 0) && (!base.tag || (' ' + p.words + ' ').indexOf(' ' + base.tag + ' ') >= 0); });
    if (base.search) { fq.closest('.f').hidden = true; big.value = U.get('q') || ''; }
    ['group', 'topic', 'sort', 'q'].forEach(function (k) { if (form[k] && U.get(k) && !(k === 'q' && base.search)) form[k].value = U.get(k); });
    ['color', 'size'].forEach(function (k) { $$('input[name=' + k + ']', form).forEach(function (r) { r.checked = r.value === U.get(k); }); });
    function val(k) { return form[k] ? (form[k].value || '') : ''; }
    function run(first) {
      var q = (base.search ? big : fq).value.trim(), r = q ? search(q, all) : all.slice(), z = II.SZ.map(function (s) { return s.k; }).indexOf(val('size'));
      if (val('group')) r = r.filter(function (p) { return p.cats.indexOf(CX[val('group')]) >= 0; });
      if (val('topic')) r = r.filter(function (p) { return D.T[p.topic] === val('topic'); });
      if (val('color')) r = r.filter(function (p) { return D.K[p.color] === val('color'); });
      if (z >= 0) r = r.filter(function (p) { return II.buyable(p, z); });
      if (val('sort') === 'name') r.sort(function (a, b) { return norm(a.subject) < norm(b.subject) ? -1 : 1; });
      if (val('sort') === 'old') r = r.sort(function (a, b) { return b.n - a.n; });
      grid.innerHTML = r.slice(0, shown).map(function (p) { return II.card(p, R, z >= 0 ? z : null); }).join('');
      $('[data-n]').textContent = r.length + (r.length === 1 ? ' poster' : ' posters') + (base.search && q ? ' for “' + q + '”' : '');
      $('[data-more]').hidden = r.length <= shown; $('[data-none]').hidden = !!r.length;
      var u = new URLSearchParams(); if (q) u.set('q', q); ['group', 'topic', 'color', 'size', 'sort'].forEach(function (k) { if (val(k)) u.set(k, val(k)); });
      var any = !!u.toString(); $('[data-clear]').hidden = !any; if (!first) try { history.replaceState(null, '', location.pathname + (any ? '?' + u : '')); } catch (e) {}
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('input', function () { shown = 24; run(); });
    // a second click on a chosen colour or size takes it off
    $$('input[type=radio]', form).forEach(function (r) { r.addEventListener('pointerdown', function () { r.was = r.checked; }); r.addEventListener('click', function () { if (r.was) { r.checked = false; r.was = false; shown = 24; run(); } }); });
    if (big) { big.addEventListener('input', function () { shown = 24; run(); }); big.form.addEventListener('submit', function (e) { e.preventDefault(); run(); }); }
    $('[data-more] button').onclick = function () { var n = shown; shown += 24; run(); var a = $$('.card a', grid)[n]; if (a) a.focus({ preventScroll: true }); };
    $('[data-clear]').onclick = function () { form.reset(); $$('input[type=radio]', form).forEach(function (r) { r.checked = false; }); if (big) big.value = ''; fq.value = ''; shown = 24; run(); };
    var tb = $('.tools-b'); tb.onclick = function () { var o = form.classList.toggle('open'); tb.setAttribute('aria-expanded', String(o)); };
    if (U.toString()) run(true);
  })();

  // ---- home
  $$('[data-sizeposter]').forEach(function (b) { b.onclick = function () { var p = ID[b.dataset.sizeposter]; $$('[data-sizeposter]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); { var sc = $('#sizes'); sc.style.setProperty('--t', p.tone[0]); sc.style.setProperty('--tt', p.tone[1]); } $$('[data-szrow] li').forEach(function (li, i) { var d = II.dim(p, i), f = $('.frame', li); f.style.setProperty('--w', d.w); f.style.setProperty('--h', d.h); f.style.setProperty('--edge', p.edge); $('img', f).src = II.img(p, 400, R); $('.tape', li).textContent = d.t; $('b', li).textContent = money(p.price[i]); }); }; });
  $$('[data-quotes] button').forEach(function (b) { b.onclick = function () { $$('[data-quotes] li').forEach(function (l) { var on = l.contains(b); l.classList.toggle('on', on); $('button', l).setAttribute('aria-expanded', String(on)); }); }; });
  $$('[data-tab]').forEach(function (b) { b.onclick = function () { $$('[data-tab]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); $$('[data-set]').forEach(function (s) { s.hidden = s.dataset.set !== b.dataset.tab; }); }; });
  $$('[data-addset]').forEach(function (b) { b.onclick = function () { var l = b.dataset.addset.split(','); l.forEach(function (x) { x = x.split('.'); add(+x[0], +x[1], 1); }); toast(l.length + (l.length === 1 ? ' poster is' : ' posters are') + ' in your cart. <a href="' + R + 'cart/index.html">See cart</a>'); }; });

  // ---- poster page
  var pdp = $('[data-pdp]'); if (pdp) (function () {
    var p = ID[pdp.dataset.pdp], main = $('[data-main]'), form = $('[data-buy]');
    $$('.th button').forEach(function (b, n) { b.onclick = function () { main.src = b.dataset.src; main.width = b.dataset.w; main.height = b.dataset.h; main.alt = b.dataset.alt; main.classList.toggle('raw', n > 0); $$('.th button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }; });
    if (!form) return; var qty = $('#qty'), rs = $$('input[name=size]', form);
    function cur() { return +rs.filter(function (r) { return r.checked; })[0].value; }
    function q() { return Math.max(1, Math.min(99, parseInt(qty.value, 10) || 1)); }
    function show() { var s = cur(), d = II.dim(p, s); $('[data-total]').textContent = money(p.price[s] * q()); $('[data-stickline]').textContent = d.t + ', ' + money(p.price[s] * q()); }
    function pick(s) { rs.forEach(function (r) { if (+r.value === s && !r.disabled) r.checked = true; }); show(); }
    var h = II.SZ.map(function (s) { return s.k; }).indexOf(location.hash.slice(1)); if (h >= 0) pick(h); else show();
    form.addEventListener('input', show); qty.addEventListener('change', function () { qty.value = q(); show(); });
    function go() { add(p.id, cur(), q()); added(p, cur(), q()); }
    form.addEventListener('submit', function (e) { e.preventDefault(); go(); }); $('[data-add2]').onclick = go;
    var sv = $('[data-save]'); function sync() { var on = get('saved', []).indexOf(p.id) >= 0; sv.setAttribute('aria-pressed', String(on)); sv.textContent = on ? 'Saved' : 'Save'; } sync();
    sv.onclick = function () { var l = get('saved', []), i = l.indexOf(p.id); if (i < 0) l.unshift(p.id); else l.splice(i, 1); set('saved', l); sync(); if (i < 0) toast('Saved. <a href="' + R + 'my-account/wishlist/index.html">See saved posters</a>'); };
    var st = $('[data-stick]'); if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { var off = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; st.hidden = !off; document.body.classList.toggle('has-stick', off); }).observe($('[data-add]'));
  })();
  var sg = $('[data-saved]'); if (sg) { var sl = get('saved', []).filter(function (i) { return ID[i]; }); sg.innerHTML = sl.map(function (i) { return II.card(ID[i], R); }).join(''); $('[data-saved-none]').hidden = !!sl.length; }

  // ---- wall builder
  var bld = $('[data-builder]'); if (bld) (function () {
    var wall = $('[data-wall]'), st = get('wall', null), sel = -1, ww = $('#ww'), sofa = $('[data-sofa]');
    if (!st) st = { w: window.innerWidth < 700 ? 96 : 120, paint: '#dde3e8', sofa: true, items: [] };
    st.items = st.items.filter(function (i) { return valid({ id: i.id, s: i.s }); });
    function place(k) { var s = D.S[k]; if (!s) return; var w = 0, t = 0; s.forEach(function (i) { w = Math.max(w, i[2] + II.SZ[i[1]].w); t = Math.max(t, i[3] + II.SZ[i[1]].h); }); st.items = s.map(function (i) { return { id: i[0], s: i[1], x: Math.max(0, (st.w - w) / 2 + i[2]), y: Math.max(2, 34 - t / 2 + i[3]) }; }); sel = -1; }
    function dim(i) { return II.dim(ID[i.id], i.s); }
    function clamp(i) { var d = dim(i); i.x = Math.max(0, Math.min(st.w - d.w, i.x)); i.y = Math.max(0, Math.min(96 - d.h, i.y)); }
    function put(id, s) { var i = { id: id, s: s, x: 0, y: 0 }, d = dim(i), x, y, ok; // first free place from the left
      outer: for (y = Math.max(2, 34 - d.h / 2); y < 96 - d.h; y += 6) for (x = 4; x <= st.w - d.w; x += 2) { ok = st.items.every(function (o) { var e = dim(o); return x >= o.x + e.w + 2 || o.x >= x + d.w + 2 || y >= o.y + e.h + 2 || o.y >= y + d.h + 2; }); if (ok) { i.x = x; i.y = y; break outer; } }
      if (!ok) { i.x = (st.w - d.w) / 2; i.y = 10; } clamp(i); st.items.push(i); sel = st.items.length - 1; }
    function tidy() { var l = st.items.slice().sort(function (a, b) { return dim(b).h - dim(a).h || dim(b).w - dim(a).w; }), rows = [[]], w = 0; l.forEach(function (i) { var d = dim(i); if (w + d.w > st.w - 8 && w) { rows.push([]); w = 0; } rows[rows.length - 1].push(i); w += d.w + 3; });
      var H = rows.reduce(function (a, r) { return a + dim(r[0]).h + 3; }, -3), y = Math.max(1, (st.sofa ? 34 : 48) - H / 2); rows.forEach(function (r) { var W = r.reduce(function (a, i) { return a + dim(i).w + 3; }, -3), x = (st.w - W) / 2, h = dim(r[0]).h; r.forEach(function (i) { var d = dim(i); i.x = x; i.y = y + (h - d.h) / 2; clamp(i); x += d.w + 3; }); y += h + 3; }); }
    function save() { set('wall', st); }
    function undoable(msg, f) { var old = JSON.stringify(st.items); f(); draw(); toast(msg, function () { st.items = JSON.parse(old); sel = -1; draw(); }); }
    function drop(n) { undoable('Poster removed.', function () { st.items.splice(n, 1); sel = -1; }); }
    function draw() {
      wall.style.setProperty('--ww', st.w); wall.style.setProperty('--paint', st.paint); $('.sofa', wall).hidden = !st.sofa; sofa.checked = st.sofa; ww.value = st.w; $$('input[name=paint]').forEach(function (r) { r.checked = r.value === st.paint; });
      $$('.wp', wall).forEach(function (e) { e.remove(); }); $('[data-empty]').hidden = !!st.items.length; var dark = ['#24344a', '#34383d', '#a65a45'].indexOf(st.paint) >= 0; $('[data-empty]').style.color = dark ? '#fff' : '';
      st.items.forEach(function (i, n) { var p = ID[i.id], d = dim(i), b = document.createElement('button'); b.type = 'button'; b.className = 'wp' + (n === sel ? ' sel' : ''); b.dataset.n = n; b.style.cssText = '--x:' + i.x + ';--y:' + i.y; b.setAttribute('aria-label', p.subject + ', ' + d.t + '. Move with the arrow keys.'); b.innerHTML = '<span class="frame" style="--w:' + d.w + ';--h:' + d.h + ';--edge:' + p.edge + '"><img src="' + II.img(p, 400, R) + '" alt="" draggable="false"></span>'; wall.appendChild(b); });
      $('[data-blist]').innerHTML = st.items.map(function (i, n) { var p = ID[i.id]; return '<li class="' + (n === sel ? 'sel' : '') + '"><img src="' + II.img(p, 160, R) + '" width="56" height="56" alt=""><a href="' + II.url(p, R) + '">' + esc(p.subject) + '</a><b>' + money(p.price[i.s]) + '</b><div style="grid-column:2/-1"><label for="bz' + n + '">Size of ' + esc(p.subject) + '</label><select id="bz' + n + '" data-bz="' + n + '">' + II.sizes(p).filter(function (s) { return II.buyable(p, s); }).map(function (s) { return '<option value="' + s + '"' + (s === i.s ? ' selected' : '') + '>' + II.dim(p, s).t + ', ' + money(p.price[s]) + '</option>'; }).join('') + '</select></div><button class="lnk" data-brm="' + n + '">Remove</button></li>'; }).join('');
      var t = st.items.reduce(function (a, i) { return a + ID[i.id].price[i.s]; }, 0), c = st.items.length; $('[data-bn]').textContent = c + (c === 1 ? ' poster' : ' posters') + (II.off(c) ? ', ' + II.off(c) + '% off' : ''); $('[data-btotal]').textContent = money(II.less(t, c)); $('[data-ball]').disabled = !c; save();
    }
    function results() { var q = $('#bs').value.trim(), l = (q ? search(q) : P).filter(function (p) { return p.stock && II.buyable(p, II.sizes(p)[0]); }).slice(0, 5); $('[data-bres]').innerHTML = l.length ? l.map(function (p) { return '<li><button data-badd="' + p.id + '"><img src="' + II.img(p, 160, R) + '" alt="" width="48" height="48"><span>' + esc(p.subject) + '<small>from ' + money(II.from(p)) + '</small></span><b>Add</b></button></li>'; }).join('') : '<li>Nothing found. Try another name.</li>'; }
    var ad = U.get('add'), sk = U.get('set'); if (sk && D.S[sk]) place(sk); if (ad) ad.split(',').forEach(function (x) { x = x.split('.'); if (ID[x[0]] && II.buyable(ID[x[0]], +x[1])) put(+x[0], +x[1]); });
    if (sk || ad) try { history.replaceState(null, '', location.pathname); } catch (e) {}
    draw(); results(); $('#bs').addEventListener('input', results);
    bld.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.badd) { var p = ID[b.dataset.badd]; put(p.id, II.buyable(p, 1) ? 1 : II.sizes(p)[0]); draw(); } else if (b.dataset.brm) drop(+b.dataset.brm); else if (b.dataset.useset) { place(b.dataset.useset); draw(); } });
    bld.addEventListener('change', function (e) { var t = e.target; if (t.dataset.bz) { var i = st.items[+t.dataset.bz], o = dim(i), d; i.s = +t.value; d = dim(i); i.x += (o.w - d.w) / 2; i.y += (o.h - d.h) / 2; clamp(i); sel = +t.dataset.bz; draw(); var n = $('#bz' + sel); if (n) n.focus(); } else if (t.name === 'paint') { st.paint = t.value; draw(); } else if (t === ww) { st.w = +t.value; st.items.forEach(clamp); draw(); } else if (t === sofa) { st.sofa = t.checked; draw(); } });
    $('[data-tidy]').onclick = function () { tidy(); draw(); }; $('[data-wipe]').onclick = function () { if (st.items.length) undoable('Wall cleared.', function () { st.items = []; sel = -1; }); };
    $('[data-ball]').onclick = function () { st.items.forEach(function (i) { add(i.id, i.s, 1); }); toast(st.items.length + (st.items.length === 1 ? ' poster is' : ' posters are') + ' in your cart. <a href="' + R + 'cart/index.html">See cart</a>'); };
    wall.addEventListener('pointerdown', function (e) { var b = e.target.closest('.wp'); if (!b) return; var n = +b.dataset.n, i = st.items[n], u = wall.clientWidth / st.w, x0 = e.clientX, y0 = e.clientY, ox = i.x, oy = i.y; sel = n; $$('.wp', wall).forEach(function (x) { x.classList.toggle('sel', x === b); }); $$('[data-blist] li').forEach(function (l, k) { l.classList.toggle('sel', k === n); }); b.setPointerCapture(e.pointerId);
      function mv(ev) { i.x = ox + (ev.clientX - x0) / u; i.y = oy + (ev.clientY - y0) / u; clamp(i); b.style.setProperty('--x', i.x); b.style.setProperty('--y', i.y); }
      function up() { b.removeEventListener('pointermove', mv); i.x = Math.round(i.x * 2) / 2; i.y = Math.round(i.y * 2) / 2; clamp(i); b.style.setProperty('--x', i.x); b.style.setProperty('--y', i.y); save(); }
      b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up, { once: true }); b.addEventListener('pointercancel', up, { once: true }); });
    wall.addEventListener('keydown', function (e) { var b = e.target.closest('.wp'); if (!b) return; var n = +b.dataset.n, i = st.items[n], k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); i.x += k[0]; i.y += k[1]; clamp(i); b.style.setProperty('--x', i.x); b.style.setProperty('--y', i.y); save(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(n); $('#bs').focus(); } });
  })();

  // ---- cart and checkout
  function lines() { return cart().map(function (l) { return { l: l, p: ID[l.id], d: II.dim(ID[l.id], l.s), sum: ID[l.id].price[l.s] * l.q }; }); }
  function total() { return lines().reduce(function (a, x) { return a + x.sum; }, 0); }
  var frame = function (x) { return '<span class="frame" style="--w:' + x.d.w + ';--h:' + x.d.h + ';--edge:' + x.p.edge + '"><img src="' + II.img(x.p, 400, R) + '" alt=""></span>'; };
  function pieces() { return cart().reduce(function (a, l) { return a + l.q; }, 0); }
  var totals = function () { var n = pieces(), t = total(), e = II.less(t, n), next = II.nextOff(n); return '<div><span>Subtotal</span><span>' + money(t) + '</span></div>' + (e < t ? '<div><span>' + II.off(n) + '% off, ' + n + ' posters</span><span>−' + money(t - e) + '</span></div>' : '') + '<div><span>Shipping</span><span>Free</span></div><div class="all"><span>Total</span><span>' + money(e) + '</span></div>' + (next ? '<p class="small">' + next + '</p>' : ''); };
  var cb = $('[data-cart]'); if (cb) (function () {
    function draw() { var L = lines(); if (!L.length) { cb.innerHTML = '<div class="none"><h2>Your cart is currently empty.</h2><p>Before you proceed to checkout, you need to add some products to your shopping cart. You will find a lot of interesting products on our "Shop" page.</p><p><a class="btn" href="' + R + 'shop/index.html">Return to shop</a></p></div>'; return; }
      cb.innerHTML = '<div class="cg"><ul>' + L.map(function (x, n) { return '<li class="ci" style="--t:' + x.p.tone[0] + ';--tt:' + x.p.tone[1] + '"><a class="cf" href="' + II.url(x.p, R) + '" tabindex="-1" aria-hidden="true">' + frame(x) + '</a><div><h2><a href="' + II.url(x.p, R) + '">' + esc(x.p.name) + '</a></h2><p>' + x.d.t + ', ' + money(x.p.price[x.l.s]) + ' each</p></div><div class="pr2">' + money(x.sum) + '</div><div class="qx"><label for="s' + n + '">Size</label><select id="s' + n + '" data-sz="' + n + '">' + II.sizes(x.p).filter(function (z) { return II.buyable(x.p, z); }).map(function (z) { return '<option value="' + z + '"' + (z === x.l.s ? ' selected' : '') + '>' + II.dim(x.p, z).t + ', ' + money(x.p.price[z]) + '</option>'; }).join('') + '</select><label for="q' + n + '">Quantity</label><input id="q' + n + '" type="number" min="1" max="99" value="' + x.l.q + '" data-q="' + n + '"><button class="lnk" data-rm="' + n + '">Remove</button></div></li>'; }).join('') + '</ul><div class="tot">' + totals() + '<a class="btn main" href="' + R + 'checkout/index.html">Go to checkout</a><p class="small">Import tax and duty are not included. Your country may ask for them.</p></div></div>'; }
    draw(); cb.addEventListener('change', function (e) { var k = e.target.dataset.sz; if (k != null) { var a = cart(), l = a[+k], z = +e.target.value, o = a.filter(function (y) { return y !== l && y.id === l.id && y.s === z; })[0]; if (o) { o.q = Math.min(99, o.q + l.q); a.splice(+k, 1); } else l.s = z; set('cart', a); count(); draw(); var f = $('#s' + a.indexOf(o || l)); if (f) f.focus(); return; }
      if (e.target.dataset.q) { var c = cart(); c[+e.target.dataset.q].q = Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1)); set('cart', c); count(); draw(); } });
    cb.addEventListener('click', function (e) { var n = e.target.dataset.rm; if (n == null) return; var old = cart(), c = cart(), p = ID[c[+n].id]; c.splice(+n, 1); set('cart', c); count(); draw(); toast(esc(p.subject) + ' was removed.', function () { set('cart', old); count(); draw(); }); });
  })();
  function check(f) { var bad = null; $$('input[required],select[required]', f).forEach(function (i) { var m = !i.value.trim() ? 'Fill in: ' + $('label[for=' + i.id + ']').textContent.toLowerCase() + '.' : i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value.trim()) ? 'Write the email like name@example.com.' : ''; var e = $('#' + i.id + '-e'); if (e) { e.textContent = m; i.setAttribute('aria-describedby', e.id); } i.setAttribute('aria-invalid', String(!!m)); if (m && !bad) bad = i; }); if (bad) bad.focus(); return !bad; }
  var co = $('[data-checkout]'); if (co) { var L = lines(), os = $('[data-osum]'); if (!L.length) { os.innerHTML = '<p>Your cart is currently empty.</p><p><a href="' + R + 'shop/index.html">Return to shop</a></p>'; $('button', co).disabled = true; } else os.innerHTML = '<ul>' + L.map(function (x) { return '<li><img src="' + II.img(x.p, 160, R) + '" width="56" height="56" alt=""><span>' + esc(x.p.subject) + '<br><span class="soft">' + x.d.t + (x.l.q > 1 ? ', ' + x.l.q + ' pieces' : '') + '</span></span><b>' + money(x.sum) + '</b></li>'; }).join('') + '</ul><div class="tot">' + totals() + '</div>';
    co.addEventListener('submit', function (e) { e.preventDefault(); if (check(co)) { set('last', cart()); set('cart', []); location.href = 'order-received/index.html'; } }); }
  var dn = $('[data-done]'); if (dn) { var last = get('last', []).filter(valid); dn.innerHTML = last.length ? '<h2>Thank you. Your order has been received.</h2><p>This is a preview: no order was sent and nothing was paid. In the finished shop, the order number and the confirmation email come here.</p><div class="done-w">' + last.map(function (l) { return frame({ p: ID[l.id], d: II.dim(ID[l.id], l.s) }); }).join('') + '</div><p><a class="btn" href="' + R + 'shop/index.html">Back to the posters</a></p>' : '<h2>No order here</h2><p>Orders show here after the checkout.</p><p><a class="btn" href="' + R + 'shop/index.html">See all posters</a></p>'; }
  $$('[data-demo]').forEach(function (f) { f.noValidate = true; f.addEventListener('submit', function (e) { e.preventDefault(); $('.msg', f).textContent = check(f) ? f.dataset.demo : ''; }); });
})();
/* Poster page, from the design by Igor Novikov (28 December 2026). Runs after app.js. */
(function () { // the drawings: in inches, coloured by the page
  var A = {
    sofa: '<svg role="img" aria-label="Sofa, 84 inches wide" viewBox="0 0 84 33" style="position: absolute; left: calc(var(--cx) - 42 * var(--in)); bottom: calc(6.5 * var(--in)); width: calc(84 * var(--in)); height: calc(33 * var(--in)); display: block; overflow: visible"><ellipse cx="42" cy="32.7" rx="42.5" ry="1.1" style="fill: rgba(6, 10, 12, 0.3)"></ellipse><path d="M7.6 28.6h2l-.9 4.2h-.8zM74.4 28.6h2l-.3 4.2h-.8z" style="fill: #0e1012"></path><path d="M5 2.6Q5 .7 7 .6Q42-.5 77 .6Q79 .7 79 2.6V24H5z" style="fill: var(--s1)"></path><path d="M8.4 4.9Q8.4 2.6 10.6 2.5Q25 1.6 39.6 2.5Q41.7 2.6 41.7 4.9V18.6H8.4z" style="fill: var(--s2)"></path><path d="M42.3 4.9Q42.3 2.6 44.4 2.5Q59 1.6 73.4 2.5Q75.6 2.6 75.6 4.9V18.6H42.3z" style="fill: var(--s2)"></path><path d="M9.2 3.6Q25 2 41 3.6M43 3.6Q59 2 74.8 3.6" style="fill: none; stroke: rgba(255, 255, 255, 0.16); stroke-width: 0.28"></path><path d="M8.4 14.6H75.6V18.6H8.4z" style="fill: rgba(6, 10, 12, 0.2)"></path><path d="M71.4 7.2Q65 5.6 58.8 6.4Q57.5 6.6 57.4 7.9Q57 13 57.8 17.6H71.4Q72.6 12.4 72.6 8.6Q72.6 7.5 71.4 7.2z" style="fill: var(--s5)"></path><path d="M4.4 22.6H79.6V29H4.4z" style="fill: var(--s1)"></path><path d="M7.4 18.6Q7.4 16.5 9.5 16.4Q25 15.5 40 16.4Q41.8 16.5 41.8 18.5V21.6Q41.8 23.3 40 23.3H9.2Q7.4 23.3 7.4 21.6z" style="fill: var(--s3)"></path><path d="M42.2 18.5Q42.2 16.5 44 16.4Q59 15.5 74.5 16.4Q76.6 16.5 76.6 18.6V21.6Q76.6 23.3 74.8 23.3H44Q42.2 23.3 42.2 21.6z" style="fill: var(--s3)"></path><path d="M8.6 17.2Q25 16 41 17.1M43 17.1Q59 16 75.4 17.2" style="fill: none; stroke: rgba(255, 255, 255, 0.16); stroke-width: 0.28"></path><path d="M0 11.4Q0 9 2.4 9H5.4Q7.8 9 7.8 11.4V29H1.4Q0 29 0 27.6z" style="fill: var(--s4)"></path><path d="M76.2 11.4Q76.2 9 78.6 9H81.6Q84 9 84 11.4V27.6Q84 29 82.6 29H76.2z" style="fill: var(--s4)"></path><path d="M.7 11.2Q.7 9.7 2.4 9.6H5.4Q7.1 9.7 7.1 11.2M76.9 11.2Q76.9 9.7 78.6 9.6H81.6Q83.3 9.7 83.3 11.2" style="fill: none; stroke: rgba(255, 255, 255, 0.16); stroke-width: 0.28"></path></svg>',
    sit: '<svg class="gr-man" role="img" aria-label="Person 5 ft 9 in tall sitting on the sofa" viewBox="0 -20 42 56" style="position: absolute; left: calc(var(--cx) - 42 * var(--in)); bottom: calc(3.5 * var(--in)); width: calc(42 * var(--in)); height: calc(56 * var(--in)); overflow: visible"><path d="M9 16.4Q18.6 13.4 29 16.4L30 19H8z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M15.9-10.4H20.5V-6.4Q18.2-3.4 15.9-6.4z" style="fill: var(--ps)"></path><path d="M15.9-8.6Q18.2-6.4 20.5-8.6V-7.2Q18.2-5 15.9-7.2z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M15.4-7.3Q18.2-4.2 21-7.3Q23.6-6 25.6-5.2Q27.8-4.2 28 -1L27 7.6Q26.4 12 26.6 16.6H10Q10.2 12 9.6 7.6L8.4-1Q8.6-4.2 10.8-5.2Q12.8-6 15.4-7.3z" style="fill: var(--pt)"></path><path d="M15.4-7.3Q18.2-4.2 21-7.3L21.7-6.95Q18.2-3 14.7-6.95z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M11.1 0.6Q10.9 4 11.3 7M25.3 0.6Q25.4 3.4 25 6.4M13 9.6Q15.6 10.8 18 10.6" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M12.2 12.4Q15 11 18 13.2Q21.2 11 24.4 12.4L25 17.4H11.6z" style="fill: var(--pp1)"></path><path d="M12.2 12.4Q15 11 18 13.2Q21.2 11 24.4 12.4L25 17.4H11.6z" style="fill: rgba(10, 14, 18, 0.24)"></path><path d="M8.6 14.9Q8.7 11.2 12.4 11.1Q16.2 11.2 16.2 14.9Q16.2 18.6 15.4 22.4Q14.8 27.4 14.6 31.4H10.7Q10.2 26.4 9.7 21.6Q8.6 17.6 8.6 14.9z" style="fill: var(--pp1)"></path><path d="M20.2 14.9Q20.3 11.2 24 11.1Q27.8 11.2 27.9 14.9Q28 18.6 27.4 22.4Q27.3 27.4 27.2 31.4H23.3Q22.5 26.4 21.5 21.6Q20.2 17.6 20.2 14.9z" style="fill: var(--pp1)"></path><path d="M16.2 14.9Q16.2 18.6 15.4 22.4Q14.8 27.4 14.6 31.4H13.2Q13.7 24 14.1 19.6Q14.6 14.4 12.8 11.1Q16.2 11.2 16.2 14.9zM20.2 14.9Q20.3 12.4 22 11.6Q21.4 16 22.6 20.6Q23.7 26 24.4 31.4H23.3Q22.5 26.4 21.5 21.6Q20.2 17.6 20.2 14.9z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M10.9 15.6Q12.6 16.9 14.6 15.8M22.2 15.8Q24 16.9 25.8 15.6" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M10.9 31H14.5L14.9 32.6Q15.2 34.8 12.6 34.9Q9.6 34.9 9.9 32.8z" style="fill: var(--pw)"></path><path d="M23.4 31H27L28.2 32.8Q28.6 34.9 25.6 34.9Q23 34.8 23.1 32.6z" style="fill: var(--pw)"></path><path d="M9.9 33.6Q12.4 34.4 15 33.6L14.9 34Q14.6 34.9 12.6 34.9Q9.9 34.9 9.9 33.6zM23.1 33.6Q25.7 34.4 28.3 33.6Q28.2 34.9 25.6 34.9Q23.3 34.9 23.1 33.6z" style="fill: #ffffff"></path><path d="M2.7 10.2Q2.4 8.4 4 7.9L6.8 8.3Q7.3 9.8 6.6 11.6Q6.1 13.4 4.6 13.3Q3 13.2 2.7 10.2z" style="fill: var(--ps)"></path><path d="M3.9 11.2V13M5 11.4V13.1" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M10.8-5.2Q8.3-4.4 7.6-1.4L3.7 6.6Q2.5 8.6 3 9.6Q4.8 10.6 7.2 10Q8.6 9.4 9.4 7.6L12-0.4z" style="fill: var(--pt)"></path><path d="M12-0.4L9.4 7.6Q8.6 9.4 7.2 10Q6.6 10.2 6 10.2Q7.8 8.6 8.7 6.2L10.9 0z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M19.1 5.8H22.7V9.2Q22.7 10 21.9 10H19.9Q19.1 10 19.1 9.2z" style="fill: var(--pm)"></path><path d="M19.1 6.7H18.4Q17.4 6.8 17.4 7.9Q17.4 9 18.6 9H19.1" style="fill: none; stroke: var(--pm); stroke-width: 0.6"></path><path d="M25.6-5.2Q28.1-4.4 28.8-1.4L31 6.8Q31.4 9.6 29.4 10.6L24.2 11.4L23.5 8L26.7 6.6L24.4-0.4z" style="fill: var(--pt)"></path><path d="M24.4-0.4L26.7 6.6L23.5 8L23.7 9L27.8 7.4L25.6-0.2z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M24.3 7.6L24.9 11.2Q22.8 12.2 21 11.6Q20.1 11.2 20.3 10.3L20.8 8.4Q21.6 7.2 24.3 7.6z" style="fill: var(--ps)"></path><path d="M21 9.2H22.8M20.8 10.3H22.7" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M14.9-14.2Q14.1-14.4 14.2-13.2Q14.4-11.8 15.3-11.8zM21.5-14.2Q22.3-14.4 22.2-13.2Q22-11.8 21.1-11.8z" style="fill: var(--ps)"></path><path d="M14.9-14.6Q14.9-17.2 18.2-17.2Q21.5-17.2 21.5-14.6L21.3-11.6Q20.8-8.4 18.2-8.3Q15.6-8.4 15.1-11.6z" style="fill: var(--ps)"></path><path d="M14.6-13.4Q13.9-17.8 17.6-18Q19-18.5 20.6-17.7Q22.4-16.8 21.8-13.4L21.4-14.9Q20.8-15.7 19.4-15.5Q17-15.1 15.6-15.9Q15-15.2 14.6-13.4z" style="fill: var(--ph)"></path><path d="M16.2-13.5Q16.8-13.9 17.4-13.5M19-13.5Q19.6-13.9 20.2-13.5" style="fill: none; stroke: var(--ph); stroke-width: 0.32; stroke-linecap: round"></path><path d="M16.8-12.6V-12.4M19.6-12.6V-12.4" style="fill: none; stroke: var(--ph); stroke-width: 0.55; stroke-linecap: round"></path><path d="M18.2-12.2L18-11.1H18.5M17.1-10Q18.2-9.2 19.3-10" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path></svg>',
    stand: '<svg class="st-man" aria-hidden="true" viewBox="0 -38 36 74" style="position: absolute; left: calc(var(--cx) + 37 * var(--in)); bottom: calc(3.4 * var(--in)); width: calc(36 * var(--in)); height: calc(74 * var(--in)); overflow: visible"><ellipse cx="18.4" cy="33.6" rx="13" ry="1" style="fill: rgba(6, 10, 12, 0.3)"></ellipse><path d="M10.1 -4H26.5Q26.9 6 25.9 16Q25.5 24 25 31.6H21.1Q20.4 22 19.8 15.4L18.3 3.6L16.8 15.4Q16.2 22 15.5 31.6H11.6Q11.1 24 10.7 16Q9.7 6 10.1 -4z" style="fill: var(--pp1)"></path><path d="M18.3 3.6L16.8 15.4Q16.2 22 15.5 31.6H14.1Q14.7 20 15.1 13.6Q15.7 7 17.3 1.4zM18.3 3.6L19.8 15.4Q20.4 22 21.1 31.6H22.3Q21.5 21 20.9 14Q20.3 7 19.2 1.4z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M10.1 -1.6H26.5V0.4Q18 2 10.1 0.4z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M11.4 15.4Q13 16.4 14.8 15.5M21.8 15.5Q23.6 16.4 25.2 15.4M12.2 29.8Q13.6 30.4 15 29.8M21.6 29.8Q23 30.4 24.4 29.8" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M11.6 31.2H15.5L15.8 32.6Q16 34.6 13.4 34.6Q10.2 34.6 10.5 32.7z" style="fill: var(--pw)"></path><path d="M21.1 31.2H25L26.1 32.7Q26.4 34.6 23.4 34.6Q20.6 34.6 20.8 32.6z" style="fill: var(--pw)"></path><path d="M10.5 33.4Q13 34.1 15.9 33.4Q15.7 34.6 13.4 34.6Q10.6 34.6 10.5 33.4zM20.8 33.4Q23.5 34.1 26.2 33.4Q26 34.6 23.4 34.6Q20.9 34.6 20.8 33.4z" style="fill: #ffffff"></path><path d="M5.6 -2.2H9.2Q9.8 0.8 9 3Q8.4 4.8 7 4.4Q5.2 3.4 5.6 -2.2z" style="fill: var(--ps)"></path><path d="M7 1.6V3.8M8.1 1.6V3.6" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M10.8 -23.2Q8.3 -22.4 7.6 -19.4L5.5 -9.8Q4.9 -6 5.2 -1.4H9.4Q9.3 -5.4 10 -8.6L12.4 -18z" style="fill: var(--pt)"></path><path d="M12.4 -18L10 -8.6Q9.3 -5.4 9.4 -1.4H8.2Q8.1 -5.6 8.8 -9L11 -18z" style="fill: rgba(10, 14, 18, 0.14)"></path><g transform="translate(0 -18)"><path d="M15.9-10.4H20.5V-6.4Q18.2-3.4 15.9-6.4z" style="fill: var(--ps)"></path><path d="M15.9-8.6Q18.2-6.4 20.5-8.6V-7.2Q18.2-5 15.9-7.2z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M15.4-7.3Q18.2-4.2 21-7.3Q23.6-6 25.6-5.2Q27.8-4.2 28 -1L27 7.6Q26.4 12 26.6 16.6H10Q10.2 12 9.6 7.6L8.4-1Q8.6-4.2 10.8-5.2Q12.8-6 15.4-7.3z" style="fill: var(--pt)"></path><path d="M15.4-7.3Q18.2-4.2 21-7.3L21.7-6.95Q18.2-3 14.7-6.95z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M11.1 0.6Q10.9 4 11.3 7M25.3 0.6Q25.4 3.4 25 6.4M13 9.6Q15.6 10.8 18 10.6" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M19.1 5.8H22.7V9.2Q22.7 10 21.9 10H19.9Q19.1 10 19.1 9.2z" style="fill: var(--pm)"></path><path d="M19.1 6.7H18.4Q17.4 6.8 17.4 7.9Q17.4 9 18.6 9H19.1" style="fill: none; stroke: var(--pm); stroke-width: 0.6"></path><path d="M25.6-5.2Q28.1-4.4 28.8-1.4L31 6.8Q31.4 9.6 29.4 10.6L24.2 11.4L23.5 8L26.7 6.6L24.4-0.4z" style="fill: var(--pt)"></path><path d="M24.4-0.4L26.7 6.6L23.5 8L23.7 9L27.8 7.4L25.6-0.2z" style="fill: rgba(10, 14, 18, 0.14)"></path><path d="M24.3 7.6L24.9 11.2Q22.8 12.2 21 11.6Q20.1 11.2 20.3 10.3L20.8 8.4Q21.6 7.2 24.3 7.6z" style="fill: var(--ps)"></path><path d="M21 9.2H22.8M20.8 10.3H22.7" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path><path d="M14.9-14.2Q14.1-14.4 14.2-13.2Q14.4-11.8 15.3-11.8zM21.5-14.2Q22.3-14.4 22.2-13.2Q22-11.8 21.1-11.8z" style="fill: var(--ps)"></path><path d="M14.9-14.6Q14.9-17.2 18.2-17.2Q21.5-17.2 21.5-14.6L21.3-11.6Q20.8-8.4 18.2-8.3Q15.6-8.4 15.1-11.6z" style="fill: var(--ps)"></path><path d="M14.6-13.4Q13.9-17.8 17.6-18Q19-18.5 20.6-17.7Q22.4-16.8 21.8-13.4L21.4-14.9Q20.8-15.7 19.4-15.5Q17-15.1 15.6-15.9Q15-15.2 14.6-13.4z" style="fill: var(--ph)"></path><path d="M16.2-13.5Q16.8-13.9 17.4-13.5M19-13.5Q19.6-13.9 20.2-13.5" style="fill: none; stroke: var(--ph); stroke-width: 0.32; stroke-linecap: round"></path><path d="M16.8-12.6V-12.4M19.6-12.6V-12.4" style="fill: none; stroke: var(--ph); stroke-width: 0.55; stroke-linecap: round"></path><path d="M18.2-12.2L18-11.1H18.5M17.1-10Q18.2-9.2 19.3-10" style="fill: none; stroke: rgba(10, 14, 18, 0.26); stroke-width: 0.3; stroke-linecap: round; stroke-linejoin: round"></path></g></svg>'
  };
  [].forEach.call(document.querySelectorAll('[data-svg]'), function (e) { e.outerHTML = A[e.dataset.svg]; });
})();
/* Reviews: a carousel that scrolls by itself only when the buyer asks (swipe, trackpad, keys or the arrows) */
(function () {
  var s = document.querySelector('[data-rw]'); if (!s) return;
  var l = s.querySelector('[data-rwl]'), p = s.querySelector('[data-rwp]'), n = s.querySelector('[data-rwn]'), c = s.querySelector('[data-rwc]'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  function items() { var pg = [].slice.call(l.children); if (getComputedStyle(pg[0]).display !== 'contents') return pg; return [].slice.call(l.querySelectorAll('.rw-c')).sort(function (a, b) { return a.style.order - b.style.order; }); } // whole pages, or single reviews on phones
  function step(i) { return i[1].offsetLeft - i[0].offsetLeft; }
  function per(i) { return Math.max(1, Math.round(l.clientWidth / step(i))); }
  function draw() { var i = items(), left = l.scrollLeft, end = l.scrollWidth - l.clientWidth, pages = Math.ceil(i.length / per(i)), at = left >= end - 4 ? pages : Math.min(pages, Math.floor(left / step(i) / per(i) + 0.5) + 1); c.textContent = at + ' of ' + pages; p.setAttribute('aria-disabled', String(left < 4)); n.setAttribute('aria-disabled', String(left >= end - 4)); }
  function go(d) { var i = items(), k = Math.round(l.scrollLeft / step(i)) + d * per(i); l.scrollTo({ left: Math.max(0, k * step(i)), behavior: calm.matches ? 'auto' : 'smooth' }); }
  p.onclick = function () { go(-1); }; n.onclick = function () { go(1); };
  l.addEventListener('scroll', draw, { passive: true }); addEventListener('resize', draw);
  l.addEventListener('click', function (e) { var b = e.target.closest('[data-rwo]'); if (b) b.closest('.rw-c').classList.add('open'); });
  draw();
})();
/* In a room: a gallery picture that shows this page's poster in any size, or in all sizes side by side. It shares the size with the buy box. */
(function () {
  var gr = document.querySelector('[data-gr]'); if (!gr) return;
  var big = gr.parentNode, room = gr.firstElementChild, bar = gr.querySelector('[data-grz]'), form = document.querySelector('[data-buy]'), th = document.querySelector('.th'), btn = th.querySelector('[data-grth]'), GAP = 3;
  var row = window.IID.P.filter(function (a) { return a[0] === +document.querySelector('[data-pdp]').dataset.pdp; })[0], land = !!(row[6] & 2), main = th.querySelector('[data-src]'), all = false;
  var rs = [].slice.call(form.querySelectorAll('input[name=size]')), size = function () { return +rs.filter(function (r) { return r.checked; })[0].value; };
  var S = rs.map(function (r) { var z = +r.value, d = II.dim({ land: land }, z); return { z: z, w: d.w, h: d.h, t: d.t, off: r.disabled }; }), sold = S.filter(function (s) { return !s.off; });
  var W = sold.reduce(function (a, s) { return a + s.w + GAP; }, -GAP);
  room.style.setProperty('--edge', row[11]); if (W > 102) room.style.setProperty('--in', 'calc(100cqw/' + (W + 8) + ')');
  var note = document.createElement('p'); note.className = 'gr-n'; th.after(note);
  var hung = sold.map(function (s) { var b = document.createElement('button'); b.type = 'button'; b.className = 'gr-p'; b.innerHTML = '<span><img alt=""></span><b></b>'; b.querySelector('img').src = main.dataset.src; b.onclick = function () { pick(s.z); }; room.insertBefore(b, bar); return b; });
  bar.innerHTML = S.map(function (s) { return '<button type="button" data-grs="' + s.z + '"' + (s.off ? ' disabled' : '') + '>' + s.t.replace(' in', '') + '</button>'; }).join('') + (sold.length > 1 ? '<button type="button" data-grs="all">All sizes</button>' : ''); bar.style.gridTemplateColumns = 'repeat(' + bar.children.length + ',minmax(0,1fr))';
  function pick(z) { rs.forEach(function (r) { if (+r.value === z) r.checked = true; }); form.dispatchEvent(new Event('input', { bubbles: true })); draw(); }
  function draw() {
    var z = size(), one = S.filter(function (s) { return s.z === z; })[0], x = -W / 2;
    gr.classList.toggle('all', all);
    hung.forEach(function (b, i) { // one poster: they all hang in one place; all sizes: each goes to its own
      var s = all ? sold[i] : one, now = !all || s.z === z, at = all ? x + s.w / 2 : s.w > 34 ? 4 : 0; x += s.w + GAP;
      b.style.setProperty('--x', at); b.style.setProperty('--w', s.w); b.style.setProperty('--h', s.h); b.classList.toggle('now', now); b.lastChild.innerHTML = s.t.replace(' in', '<i> in</i>');
      b.inert = !all; b.setAttribute('aria-label', 'Choose ' + s.t); b.setAttribute('aria-pressed', String(now));
    });
    [].forEach.call(bar.children, function (b) { b.setAttribute('aria-pressed', String(all ? b.dataset.grs === 'all' : b.dataset.grs === String(z))); });
    note.textContent = !gr.hidden && S[S.length - 1].z === 3 && (all || z === 3) ? 'The ' + S[S.length - 1].t + ' picture is an example. The shop has no photo of that shape yet.' : '';
  }
  function open(on) { gr.hidden = !on; big.classList.toggle('gr-on', on); if (on) [].forEach.call(th.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b === btn)); }); draw(); }
  bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; all = b.dataset.grs === 'all'; if (all) draw(); else pick(+b.dataset.grs); });
  btn.onclick = function () { open(true); };
  th.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b !== btn) open(false); });
  form.addEventListener('input', draw); draw();
})();
/* Build your wall: several posters above the sofa, each in its own size. The real discount belongs in the shop's cart (WooCommerce): here it is only shown. */
(function () {
  var sec = document.querySelector('[data-wallb]'); if (!sec) return;
  var OFF = II.OFF, GAP = 3, BASE = 46.5, SOFA = 84;
  // z: size of every spot (0 is 10 × 10, 1 is 20 × 20, 2 is 30 × 30, 3 is 30 × 40), lead: the spot of this page's poster
  var LAY = [{ t: 'Two', z: [1, 1], lead: 0 }, { t: 'Three', z: [1, 1, 1], lead: 1 }, { t: 'Big middle', z: [1, 2, 1], lead: 1 }, { t: 'Four', z: [1, 1, 1, 1], lead: 0, cols: 2 }, { t: 'Five', z: [0, 0, 0, 0, 0], lead: 2 }];
  var $ = function (s, e) { return (e || sec).querySelector(s); }, doc = function (s) { return document.querySelector(s); }, esc = function (t) { var d = document.createElement('i'); d.textContent = t; return d.innerHTML; };
  var R = document.body.dataset.r, ALL = window.IID.P, ID = {}; ALL.forEach(function (a) { ID[a[0]] = a; });
  var me = +doc('[data-pdp]').dataset.pdp, own = +sec.dataset.wcat, lay = 1, spots = [], bench = [], edit = -1, cat = own, shown = 24, room = $('[data-wroom]'), pool = [];
  var ix = function (slug) { return window.IID.C.map(function (c) { return c[0]; }).indexOf(slug); };
  var CATS = [own].concat(['sports-posters', 'movies', 'music', 'anime-poster-plaques', 'pop-art-posters-public-figures-celebrities', 'dogs', 'shop-all'].map(ix)).filter(function (c, i, l) { return c >= 0 && l.indexOf(c) === i; }).map(function (c) { return [c, window.IID.C[c][1]]; });
  var thumb = function (id) { return R + 'img/p/' + id + '-160.webp'; }, big = function (id) { return R + 'img/p/' + id + '-400.webp'; };
  var sold = function (id, z) { return !!(ID[id][6] & 1) && ID[id][5][z] > 0; }, dim = function (s) { return II.dim({ land: !!s.id && !!(ID[s.id][6] & 2) }, s.z); };
  var fit = function (id, z) { return [z, z - 1, z - 2, z - 3, z + 1, z + 2, z + 3].filter(function (k) { return k >= 0 && k < 4 && sold(id, k); })[0]; };
  var on = function (id) { return spots.some(function (s) { return s.id === id; }); }, empty = function () { return spots.map(function (s) { return s.id; }).indexOf(0); };
  var tags = ID[me][10].split(' '), like = function (a) { return a[10].split(' ').some(function (t) { return t && tags.indexOf(t) >= 0; }) ? 0 : 1; };
  var similar = ALL.filter(function (a) { return a[7].indexOf(own) >= 0 && a[6] & 1 && a[0] !== me; }).map(function (a, i) { return [like(a), i, a[0]]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });

  function setLay(i) { // posters stay when the layout changes; those that do not fit wait and come back
    var L = LAY[i], first = !spots.length || on(me), ids = spots.map(function (s) { return s.id; }).filter(function (id) { return id && id !== me; }).concat(bench);
    lay = i; spots = L.z.map(function (z) { return { id: 0, z: z }; }); if (first) spots[L.lead] = { id: me, z: fit(me, L.z[L.lead]) };
    spots.forEach(function (s) { if (!s.id && ids.length) { s.id = ids.shift(); s.z = fit(s.id, s.z); } }); bench = ids; edit = -1; draw();
  }
  function place() { // inches: x from the middle of the sofa, y from the floor line
    var c = LAY[lay].cols || spots.length, d = spots.map(dim), rows = [], W = 0, y = BASE;
    for (var i = 0; i < d.length; i += c) rows.push(d.slice(i, i + c));
    var cw = []; rows.forEach(function (r) { r.forEach(function (e, k) { cw[k] = Math.max(cw[k] || 0, e.w); }); }); W = cw.reduce(function (a, w) { return a + w + GAP; }, -GAP);
    var out = []; rows.slice().reverse().forEach(function (r, ri) { var H = Math.max.apply(0, r.map(function (e) { return e.h; })), x = -W / 2, line = r.map(function (e, k) { var o = { x: x + (cw[k] - e.w) / 2, y: y + (H - e.h) / 2, w: e.w, h: e.h, t: e.t }; x += cw[k] + GAP; return o; }); y += H + GAP; out = line.concat(out); });
    return { W: W, at: out };
  }
  function draw() {
    var p = place(), n = 0, full = 0;
    spots.forEach(function (s) { if (s.id) { n++; full += ID[s.id][5][s.z]; } });
    pool.forEach(function (b, i) { b.hidden = i >= spots.length; b.style.display = i >= spots.length ? 'none' : ''; });
    spots.forEach(function (s, i) {
      var b = pool[i], o = p.at[i]; if (!b) { b = pool[i] = document.createElement('button'); b.type = 'button'; b.dataset.wspot = i; room.appendChild(b); }
      b.className = 'wb-s ' + (s.id ? 'on' : 'off') + (i === edit ? ' now' : ''); ['x', 'y', 'w', 'h'].forEach(function (k) { b.style.setProperty('--' + k, o[k]); });
      b.setAttribute('aria-label', s.id ? ID[s.id][2] + ', ' + o.t + '. Change' : 'Empty spot, ' + o.t + '. Pick a poster');
      if (s.id) b.style.setProperty('--edge', ID[s.id][11]);
      if (b.dataset.id !== String(s.id) || (!s.id && b.dataset.t !== o.t)) { b.dataset.id = s.id; b.dataset.t = o.t; b.innerHTML = s.id ? '<img src="' + thumb(s.id) + '" alt=""><img src="' + big(s.id) + '" alt="" onerror="this.remove()">' : '<u>+</u>' + (o.w >= 20 ? o.t : ''); }
    });
    var top = Math.max.apply(0, p.at.map(function (o) { return o.y + o.h; }));
    room.style.setProperty('--Hn', Math.max(94, top + 4)); room.style.setProperty('--Wn', Math.max(90, p.W + 6));
    sec.classList.toggle('tall', top > 90); room.classList.toggle('w1', p.W > 78); room.classList.toggle('w2', p.W > 94);
    room.style.setProperty('--W', p.W); $('.wb-w span').textContent = p.W + ' in';
    $('[data-wmain2]').hidden = edit >= 0; $('[data-wedit]').hidden = edit < 0; sec.classList.toggle('ed', edit >= 0);
    $('[data-wlay]').innerHTML = LAY.map(function (L, i) { return '<button type="button" data-wl="' + i + '" aria-pressed="' + (i === lay) + '">' + icon(L) + L.t + '</button>'; }).join('');
    $('[data-wlist2]').innerHTML = spots.map(function (s, i) {
      var name = s.id ? esc(ID[s.id][2]) : 'empty spot ' + (i + 1), land = !!s.id && !!(ID[s.id][6] & 2);
      return '<li><label class="wb-sz"><span aria-hidden="true">' + p.at[i].t + '</span><select data-wrow="' + i + '" aria-label="Size of ' + name.replace(/"/g, '&quot;') + '">' + II.SZ.map(function (z, k) { var ok = !s.id || sold(s.id, k); return '<option value="' + k + '"' + (k === s.z ? ' selected' : '') + (ok ? '' : ' disabled') + '>' + II.dim({ land: land }, k).t + (s.id ? ', ' + (ok ? II.money(ID[s.id][5][k]) : 'not sold') : '') + '</option>'; }).join('') + '</select></label>' +
        '<button type="button" data-wspot="' + i + '">' + (s.id ? '<img src="' + thumb(s.id) + '" alt=""><span><b>' + name + '</b><span class="wb-ln">' + II.money(ID[s.id][5][s.z]) + '<em>Change</em></span></span>' : '<i>+</i><span><b>Empty spot</b><span class="wb-ln"><em>Pick a poster</em></span></span>') + '</button></li>';
    }).join('');
    $('[data-wfill]').hidden = empty() < 0;
    $('[data-wnote]').textContent = (p.W > SOFA ? 'This set is wider than the sofa. ' : '') + (spots.some(function (s) { return s.id && s.z === 3; }) ? 'The picture in the largest size is an example: the shop has no photos of that shape yet.' : '');
    var off = II.off(n), sum = II.less(full, n), save = 'You save ' + II.money(full - sum), cta = n > 1 ? 'Add ' + n + ' to cart' : 'Add to cart', b = $('[data-addset]');
    $('[data-wsum]').textContent = II.money(sum); $('[data-wfull]').textContent = off ? II.money(full) : '';
    $('[data-wperk]').textContent = (off ? off + '% off. ' + save + '. ' : '') + II.nextOff(n);
    b.textContent = cta; b.disabled = !n; b.dataset.addset = spots.filter(function (s) { return s.id; }).map(function (s) { return s.id + '.' + s.z; }).join(',');
    stick(n, sum, cta); if (edit >= 0) panel();
  }
  function icon(L) { var c = L.cols || L.z.length, u = 0.6, h = '', y = 33; for (var r = Math.ceil(L.z.length / c) - 1; r >= 0; r--) { var z = L.z.slice(r * c, r * c + c), k = L.z.length === 5 ? 0.8 : u, w = z.map(function (q) { return II.SZ[q].w * k; }), H = Math.max.apply(0, w), x = 26 - (w.reduce(function (a, b) { return a + b; }, 0) + 2.4 * (z.length - 1)) / 2; if (L.cols) { H = H * 1.2; w = w.map(function (q) { return q * 1.2; }); x = 26 - (w[0] * 2 + 2.4) / 2; } w.forEach(function (q) { h += '<rect x="' + x.toFixed(1) + '" y="' + (y - H + (H - q) / 2).toFixed(1) + '" width="' + q.toFixed(1) + '" height="' + q.toFixed(1) + '"/>'; x += q + 2.4; }); y -= H + 2.4; } return '<svg viewBox="0 0 52 34" aria-hidden="true">' + h + '</svg>'; }
  function panel() {
    var s = spots[edit], q = $('#wb-q').value.trim(), l = (q ? window.IIsearch(q).map(function (p) { return p.id; }) : cat === own ? similar : ALL.filter(function (a) { return a[7].indexOf(cat) >= 0; }).map(function (a) { return a[0]; })).filter(function (id) { return id === me || fit(id, s.z) != null; });
    if (!q && cat === own && !on(me)) l = [me].concat(l); l = l.filter(function (id) { return ID[id][6] & 1; });
    $('[data-wetitle]').textContent = s.id ? ID[s.id][2] : 'Poster ' + (edit + 1) + ' of ' + spots.length;
    $('[data-wez]').innerHTML = II.SZ.map(function (z, i) { var t = II.dim({ land: !!s.id && !!(ID[s.id][6] & 2) }, i).t.replace(' in', ''), ok = !s.id || sold(s.id, i); return '<button type="button" data-wsize="' + i + '" aria-pressed="' + (i === s.z) + '"' + (ok ? '' : ' disabled') + '><b>' + t + '</b>' + (s.id ? (ok ? II.money(ID[s.id][5][i]) : 'Not sold') : 'inches') + '</button>'; }).join('');
    $('[data-wek]').innerHTML = CATS.map(function (c) { return '<button type="button" data-wk="' + c[0] + '" aria-pressed="' + (!q && c[0] === cat) + '">' + esc(c[1]) + '</button>'; }).join('');
    $('[data-weg]').innerHTML = l.slice(0, shown).map(function (id) { var used = on(id), z = fit(id, s.z); return '<li><button type="button" data-wpick="' + id + '"' + (used ? ' disabled' : '') + '><img src="' + thumb(id) + '" alt="" loading="lazy" width="160" height="160">' + (used ? 'On your wall' : esc(ID[id][2]) + (z !== s.z ? '<br>only ' + II.SZ[z].t : '')) + '</button></li>'; }).join('') + (l.length > shown ? '<li class="wb-m"><button type="button" data-wmore>Show more</button></li>' : '') + (l.length ? '' : '<li class="wb-m">Nothing found. Try another name.</li>');
    $('[data-wremove]').hidden = !s.id;
  }
  function open(i) { edit = i; cat = own; shown = 24; $('#wb-q').value = ''; draw(); $('[data-weg]').scrollTop = 0; $('[data-wetitle]').focus({ preventScroll: true }); if (sec.getBoundingClientRect().width < 1016) sec.scrollIntoView({ block: 'start' }); }
  function done(i) { edit = -1; draw(); if (pool[i]) pool[i].focus({ preventScroll: true }); }
  sec.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset, i = edit;
    if (d.wspot != null) { if (+d.wspot === edit) done(edit); else open(+d.wspot); }
    else if (d.wl != null) { setLay(+d.wl); $('[data-wl="' + d.wl + '"]').focus({ preventScroll: true }); }
    else if (d.wfill != null) { similar.concat(ALL.map(function (a) { return a[0]; })).some(function (id) { var k = empty(); if (k < 0) return true; if (!on(id) && sold(id, spots[k].z)) spots[k].id = id; return false; }); draw(); }
    else if (d.wdone != null) done(i);
    else if (d.wsize != null) { spots[i].z = +d.wsize; draw(); $('[data-wsize="' + d.wsize + '"]').focus({ preventScroll: true }); }
    else if (d.wk) { cat = +d.wk; shown = 24; $('#wb-q').value = ''; panel(); $('[data-weg]').scrollTop = 0; $('[data-wk="' + d.wk + '"]').focus({ preventScroll: true }); }
    else if (d.wmore != null) { shown += 24; panel(); }
    else if (d.wpick) { var was = spots[i].id, id = +d.wpick; spots[i] = { id: id, z: fit(id, spots[i].z) }; bench = bench.filter(function (x) { return x !== id; }); var next = empty(); if (!was && next >= 0) { edit = next; var top = $('[data-weg]').scrollTop; draw(); $('[data-weg]').scrollTop = top; } else done(i); }
    else if (d.wremove != null) { spots[i].id = 0; done(i); }
  });
  sec.addEventListener('change', function (e) { // size changed right in the list, without opening the poster
    var k = e.target.dataset.wrow; if (k == null) return; touched = true; spots[+k].z = +e.target.value; draw(); $('[data-wrow="' + k + '"]').focus({ preventScroll: true });
  });
  $('#wb-q').addEventListener('input', function () { shown = 24; panel(); });
  sec.addEventListener('keydown', function (e) { if (e.key === 'Escape' && edit >= 0) { e.preventDefault(); done(edit); } });

  // page: "Try it on a wall" scrolls here, and the bar at the bottom sells the set once there are two or more posters on the wall
  var line = doc('[data-stickline]'), add2 = doc('[data-add2]'), form = doc('[data-buy]'), many = 0, state = [];
  function stick(n, sum, cta) { many = n > 1 && touched ? n : 0; state = [n + ' posters, ' + II.money(sum), cta]; paint(); }
  function paint() { if (many) { line.textContent = state[0]; add2.textContent = state[1]; } else { add2.textContent = 'Add to cart'; form.dispatchEvent(new Event('input')); } }
  var touched = false; sec.addEventListener('click', function () { touched = true; }, true);
  form.addEventListener('input', function () { if (many) paint(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-add2],[data-try]'); if (!t) return;
    if (t.hasAttribute('data-try')) { e.preventDefault(); e.stopPropagation(); sec.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
    else if (many) { e.preventDefault(); e.stopPropagation(); $('[data-addset]').click(); }
  }, true);
  // while the set's own button is on screen, the bar at the bottom steps aside
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { document.body.classList.toggle('wb-seen', e[0].isIntersecting); }, { rootMargin: '-90px 0px 0px' }).observe($('[data-addset]'));
  setLay(1);
})();
