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
  $$('[data-addset]').forEach(function (b) { b.onclick = function () { var l = b.dataset.addset.split(','); l.forEach(function (x) { x = x.split('.'); add(+x[0], +x[1], 1); }); toast(l.length + ' posters are in your cart. <a href="' + R + 'cart/index.html">See cart</a>'); }; });

  // ---- poster page
  var pdp = $('[data-pdp]'); if (pdp) (function () {
    var p = ID[pdp.dataset.pdp], main = $('[data-main]'), form = $('[data-buy]');
    $$('.th button').forEach(function (b, n) { b.onclick = function () { main.src = b.dataset.src; main.width = b.dataset.w; main.height = b.dataset.h; main.alt = b.dataset.alt; main.classList.toggle('raw', n > 0); $$('.th button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }; });
    if (!form) return; var qty = $('#qty'), rs = $$('input[name=size]', form);
    function cur() { return +rs.filter(function (r) { return r.checked; })[0].value; }
    function q() { return Math.max(1, Math.min(99, parseInt(qty.value, 10) || 1)); }
    function show() { var s = cur(), d = II.dim(p, s), f = $('[data-sceneposter]'); $('[data-total]').textContent = money(p.price[s] * q()); f.style.setProperty('--w', d.w); f.style.setProperty('--h', d.h); $$('[data-z]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.z === s)); }); $('[data-stickline]').textContent = d.t + ', ' + money(p.price[s] * q()); }
    function pick(s) { rs.forEach(function (r) { if (+r.value === s && !r.disabled) r.checked = true; }); show(); }
    var h = II.SZ.map(function (s) { return s.k; }).indexOf(location.hash.slice(1)); if (h >= 0) pick(h); else show();
    form.addEventListener('input', show); qty.addEventListener('change', function () { qty.value = q(); show(); });
    $$('[data-z]').forEach(function (b) { b.onclick = function () { pick(+b.dataset.z); }; });
    function go() { add(p.id, cur(), q()); added(p, cur(), q()); }
    form.addEventListener('submit', function (e) { e.preventDefault(); go(); }); $('[data-add2]').onclick = go;
    $('[data-try]').onclick = function () { location.href = R + 'build-a-wall/index.html?add=' + p.id + '.' + cur(); };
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
      var t = st.items.reduce(function (a, i) { return a + ID[i.id].price[i.s]; }, 0), c = st.items.length; $('[data-bn]').textContent = c + (c === 1 ? ' poster' : ' posters'); $('[data-btotal]').textContent = money(t); $('[data-ball]').disabled = !c; save();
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
  var totals = function () { return '<div><span>Subtotal</span><span>' + money(total()) + '</span></div><div><span>Shipping</span><span>Free</span></div><div class="all"><span>Total</span><span>' + money(total()) + '</span></div>'; };
  var cb = $('[data-cart]'); if (cb) (function () {
    function draw() { var L = lines(); if (!L.length) { cb.innerHTML = '<div class="none"><h2>Your cart is currently empty.</h2><p>Before you proceed to checkout, you need to add some products to your shopping cart. You will find a lot of interesting products on our "Shop" page.</p><p><a class="btn" href="' + R + 'shop/index.html">Return to shop</a></p></div>'; return; }
      cb.innerHTML = '<div class="cg"><ul>' + L.map(function (x, n) { return '<li class="ci" style="--t:' + x.p.tone[0] + ';--tt:' + x.p.tone[1] + '"><a class="cf" href="' + II.url(x.p, R) + '" tabindex="-1" aria-hidden="true">' + frame(x) + '</a><div><h2><a href="' + II.url(x.p, R) + '">' + esc(x.p.name) + '</a></h2><p>' + x.d.t + ', ' + money(x.p.price[x.l.s]) + ' each</p></div><div class="pr2">' + money(x.sum) + '</div><div class="qx"><label for="q' + n + '">Quantity</label><input id="q' + n + '" type="number" min="1" max="99" value="' + x.l.q + '" data-q="' + n + '"><button class="lnk" data-rm="' + n + '">Remove</button></div></li>'; }).join('') + '</ul><div class="tot">' + totals() + '<a class="btn main" href="' + R + 'checkout/index.html">Go to checkout</a><p class="small">Import tax and duty are not included. Your country may ask for them.</p></div></div>'; }
    draw(); cb.addEventListener('change', function (e) { if (e.target.dataset.q) { var c = cart(); c[+e.target.dataset.q].q = Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1)); set('cart', c); count(); draw(); } });
    cb.addEventListener('click', function (e) { var n = e.target.dataset.rm; if (n == null) return; var old = cart(), c = cart(), p = ID[c[+n].id]; c.splice(+n, 1); set('cart', c); count(); draw(); toast(esc(p.subject) + ' was removed.', function () { set('cart', old); count(); draw(); }); });
  })();
  function check(f) { var bad = null; $$('input[required],select[required]', f).forEach(function (i) { var m = !i.value.trim() ? 'Fill in: ' + $('label[for=' + i.id + ']').textContent.toLowerCase() + '.' : i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value.trim()) ? 'Write the email like name@example.com.' : ''; var e = $('#' + i.id + '-e'); if (e) { e.textContent = m; i.setAttribute('aria-describedby', e.id); } i.setAttribute('aria-invalid', String(!!m)); if (m && !bad) bad = i; }); if (bad) bad.focus(); return !bad; }
  var co = $('[data-checkout]'); if (co) { var L = lines(), os = $('[data-osum]'); if (!L.length) { os.innerHTML = '<p>Your cart is currently empty.</p><p><a href="' + R + 'shop/index.html">Return to shop</a></p>'; $('button', co).disabled = true; } else os.innerHTML = '<ul>' + L.map(function (x) { return '<li><img src="' + II.img(x.p, 160, R) + '" width="56" height="56" alt=""><span>' + esc(x.p.subject) + '<br><span class="soft">' + x.d.t + (x.l.q > 1 ? ', ' + x.l.q + ' pieces' : '') + '</span></span><b>' + money(x.sum) + '</b></li>'; }).join('') + '</ul><div class="tot">' + totals() + '</div>';
    co.addEventListener('submit', function (e) { e.preventDefault(); if (check(co)) { set('last', cart()); set('cart', []); location.href = 'order-received/index.html'; } }); }
  var dn = $('[data-done]'); if (dn) { var last = get('last', []).filter(valid); dn.innerHTML = last.length ? '<h2>Thank you. Your order has been received.</h2><p>This is a preview: no order was sent and nothing was paid. In the finished shop, the order number and the confirmation email come here.</p><div class="done-w">' + last.map(function (l) { return frame({ p: ID[l.id], d: II.dim(ID[l.id], l.s) }); }).join('') + '</div><p><a class="btn" href="' + R + 'shop/index.html">Back to the posters</a></p>' : '<h2>No order here</h2><p>Orders show here after the checkout.</p><p><a class="btn" href="' + R + 'shop/index.html">See all posters</a></p>'; }
  $$('[data-demo]').forEach(function (f) { f.noValidate = true; f.addEventListener('submit', function (e) { e.preventDefault(); $('.msg', f).textContent = check(f) ? f.dataset.demo : ''; }); });
})();
