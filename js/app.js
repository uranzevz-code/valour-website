/* VALOUR — store behaviour (menu, filters, product panel, bag, category picker). */
(function () {
  'use strict';

  var P = window.VALOUR_PRODUCTS || [];
  var TYPES = window.VALOUR_TYPES || [];
  var DROP = window.VALOUR_DROP || [];
  var CAT = { gorp: 'Gorpcore', old: 'Old Money', street: 'Street' };
  var GEN = { uni: 'Unisex', men: 'Men', women: 'Women', acc: 'Accessories' };
  var TYPE = {}; TYPES.forEach(function (t) { TYPE[t[0]] = t[1]; });
  var DROP_AT = Date.UTC(2026, 11, 12, 12, 0, 0); // 12 Dec 2026, 20:00 Ulaanbaatar

  var root = document.getElementById('top');
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return n.toLocaleString('en-US') + '₮'; };
  var find = function (id) { for (var i = 0; i < P.length; i++) if (P[i].id === id) return P[i]; return P[0]; };
  var ARROW = '<svg width="15" height="10" viewBox="0 0 15 10" fill="none" aria-hidden="true"><path d="M1 5h13M10 1l4 4-4 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CROSS = '<svg width="10" height="10" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

  var s = {
    menu: false, qv: false, bagOpen: false, cs: false,
    qvId: P[0] && P[0].id, qvColor: 0, qvSize: null, adding: 'idle', acc: 0,
    fCat: 'all', fGen: 'all', fType: 'all', tick: 0,
    csCat: 'gorp', csGen: null,
    sel: {}, bag: loadBag(), hov: 0
  };

  /* ---------- saved bag (stays after page reload) ---------- */
  function loadBag() {
    try { var b = JSON.parse(localStorage.getItem('valour-bag') || '[]'); return Array.isArray(b) ? b.filter(function (x) { return x && x.id && find(x.id).id === x.id; }) : []; } catch (e) { return []; }
  }
  function saveBag() { try { localStorage.setItem('valour-bag', JSON.stringify(s.bag)); } catch (e) { /* storage blocked: bag still works this visit */ } }

  /* ---------- filters ---------- */
  function genMatch(p, g) {
    if (g === 'all') return true;
    if (g === 'acc') return p.gen === 'acc';
    return p.gen === g || p.gen === 'uni' || p.gen === 'acc'; // accessories are for everyone
  }
  function match(p, cat, gen, type) {
    return (cat === 'all' || p.cat === cat) && genMatch(p, gen) && (type === 'all' || p.type === type);
  }
  function count(fn) { return P.filter(fn).length; }

  /* ---------- open / close panels ---------- */
  function sync() {
    root.setAttribute('data-menu', s.menu ? '1' : '0');
    root.setAttribute('data-qv', s.qv ? '1' : '0');
    root.setAttribute('data-bag', s.bagOpen ? '1' : '0');
    root.setAttribute('data-cs', s.cs ? '1' : '0');
    root.setAttribute('data-ov', (s.qv || s.bagOpen || s.cs) ? '1' : '0');
    $('burger').setAttribute('aria-label', s.menu ? 'Close menu' : 'Open menu');
    $('burger').setAttribute('aria-expanded', String(s.menu));
    $('menu').setAttribute('aria-hidden', String(!s.menu));
    $('qv').setAttribute('aria-hidden', String(!s.qv));
    $('bag').setAttribute('aria-hidden', String(!s.bagOpen));
    $('csh').setAttribute('aria-hidden', String(!s.cs));
    updateHeader();
  }
  function closeAll() { s.qv = false; s.bagOpen = false; s.cs = false; sync(); }

  function scrollToId(id, delay) {
    setTimeout(function () {
      var el = document.getElementById(id);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, delay || 0);
  }
  function nav(id, cat, gen, type) {
    var wasOpen = s.menu || s.qv || s.bagOpen || s.cs;
    s.menu = false; s.bagOpen = false; s.qv = false; s.cs = false;
    if (cat) { s.fCat = cat; s.fGen = gen || 'all'; s.fType = type || 'all'; s.tick++; renderShop(); }
    sync();
    scrollToId(id, wasOpen ? 520 : 0);
  }

  /* ---------- product cards ---------- */
  function cardHTML(p) {
    var ci = s.sel[p.id] || 0;
    var one = p.sizes.length === 1;
    var imgs = p.images.map(function (src, i) { return '<img class="' + (i === ci ? 'on' : '') + '" src="' + esc(src) + '" alt="" loading="lazy">'; }).join('');
    var sizes = p.sizes.map(function (z) { return '<button class="qz" data-act="quick-add" data-id="' + p.id + '" data-size="' + esc(z) + '" aria-label="Add ' + esc(p.name) + ', size ' + esc(z) + '">' + esc(one ? 'Add' : z) + '</button>'; }).join('');
    var colors = p.colors.map(function (c, i) { return '<button class="sw' + (i === ci ? ' on' : '') + '" style="background-color: ' + esc(c[1]) + '" data-act="swatch" data-id="' + p.id + '" data-i="' + i + '" aria-label="' + esc(p.name + ' in ' + c[0]) + '" aria-pressed="' + (i === ci) + '"></button>'; }).join('');
    return '<article class="card" data-pid="' + p.id + '">' +
      '<div class="cm">' +
      '<button class="copen" data-act="open-qv" data-id="' + p.id + '" aria-label="Quick view: ' + esc(p.name) + '"><span class="st">' + imgs + '</span></button>' +
      (p.badge ? '<span class="badge">' + esc(p.badge) + '</span>' : '') +
      '<div class="qa' + (p.sizes.length > 4 ? ' many' : '') + '"><b>Quick add</b>' + sizes + '</div>' +
      '</div>' +
      '<div style="display: flex; flex-direction: column; gap: 6px">' +
      '<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><button class="cn" data-act="open-qv" data-id="' + p.id + '">' + esc(p.name) + '</button><span style="font-size: 12px; font-weight: 500; white-space: nowrap">' + fmt(p.price) + '</span></div>' +
      '<div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 8px"><span class="mono" style="color: #6B6B68">' + esc(CAT[p.cat]) + ' · ' + esc(GEN[p.gen]) + '</span><span style="display: flex; margin-right: -6px">' + colors + '</span></div>' +
      '</div></article>';
  }

  function renderDrop() {
    $('dropRow').innerHTML = DROP.map(function (id) { return cardHTML(find(id)); }).join('');
  }

  var CATS = [['all', 'All'], ['gorp', 'Gorpcore'], ['old', 'Old Money'], ['street', 'Street']];
  var GENS = [['all', 'All'], ['men', 'Men'], ['women', 'Women'], ['acc', 'Accessories']];
  function buildTabs() {
    $('catTabs').innerHTML = '<span class="pill" id="pill"></span>' + CATS.map(function (c) { return '<button class="tab" aria-pressed="false" data-act="tab-cat" data-cat="' + c[0] + '">' + c[1] + '</button>'; }).join('');
    $('genTabs').innerHTML = GENS.map(function (g) { return '<button class="gf" aria-pressed="false" data-act="tab-gen" data-gen="' + g[0] + '">' + g[1] + '</button>'; }).join('');
  }

  function renderShop() {
    var items = P.filter(function (p) { return match(p, s.fCat, s.fGen, s.fType); });
    var grid = $('shopGrid');
    grid.className = 'grid g4 t' + (s.tick % 2);
    grid.innerHTML = items.map(cardHTML).join('');
    $('noItems').hidden = items.length > 0;
    bind('shopCount', items.length);

    var catIdx = Math.max(0, CATS.map(function (c) { return c[0]; }).indexOf(s.fCat));
    $('pill').style.transform = 'translateX(' + (catIdx * 100) + '%)';
    Array.prototype.forEach.call($('catTabs').querySelectorAll('.tab'), function (b) { var on = b.getAttribute('data-cat') === s.fCat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    Array.prototype.forEach.call($('genTabs').querySelectorAll('.gf'), function (b) { var on = b.getAttribute('data-gen') === s.fGen; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    $('typeChips').innerHTML = s.fType !== 'all'
      ? '<button class="tchip cap" data-act="clear-type" aria-label="Remove filter: ' + esc(TYPE[s.fType]) + '">' + esc(TYPE[s.fType]) + CROSS + '</button>'
      : '';
  }

  function setCat(cat) {
    if (s.fCat === cat) return;
    s.fCat = cat; s.tick++; renderShop();
  }

  function pickSwatch(id, i) {
    s.sel[id] = i;
    var cards = document.querySelectorAll('.card[data-pid="' + id + '"]');
    Array.prototype.forEach.call(cards, function (card) {
      Array.prototype.forEach.call(card.querySelectorAll('.st img'), function (im, k) { im.className = k === i ? 'on' : ''; });
      Array.prototype.forEach.call(card.querySelectorAll('.sw'), function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); });
    });
  }

  /* ---------- product details panel ---------- */
  function openQv(id) {
    var p = find(id);
    s.qv = true; s.qvId = id; s.qvColor = s.sel[id] || 0; s.qvSize = p.sizes.length === 1 ? p.sizes[0] : null;
    s.adding = 'idle'; s.acc = 0; s.bagOpen = false; s.menu = false; s.cs = false;
    renderQv(true); sync();
  }
  function renderQv(full) {
    var q = find(s.qvId), qc = s.qvColor || 0;
    if (full) {
      $('qvCode').textContent = 'VLR / ' + q.id.charAt(0).toUpperCase() + '0' + q.id.slice(1) + ' / FW26';
      $('qvStage').innerHTML = q.images.map(function (src, i) { return '<img class="' + (i === qc ? 'on' : '') + '" src="' + esc(src) + '" alt="' + esc(q.name + ' in ' + q.colors[i][0]) + '">'; }).join('');
      $('qvCat').textContent = CAT[q.cat] + ' — ' + GEN[q.gen];
      $('qvName').textContent = q.name;
      $('qvPrice').textContent = fmt(q.price);
      $('qvAvail').textContent = q.avail;
      $('qvAvailDot').className = q.avail === 'Pre-order' ? 'po' : '';
      $('qvDesc').textContent = q.desc;
      $('qvNeed').hidden = true;
      renderAccs();
    }
    Array.prototype.forEach.call($('qvStage').querySelectorAll('img'), function (im, i) { im.className = i === qc ? 'on' : ''; });
    $('qvColorName').textContent = q.colors[qc][0];
    $('qvColors').innerHTML = q.colors.map(function (c, i) { return '<button class="bsw' + (i === qc ? ' on' : '') + '" style="background-color: ' + esc(c[1]) + '" data-act="qv-color" data-i="' + i + '" aria-label="' + esc(c[0]) + '" aria-pressed="' + (i === qc) + '"></button>'; }).join('');
    $('qvSizes').innerHTML = q.sizes.map(function (z) { var on = s.qvSize === z; return '<button class="sz' + (on ? ' on' : '') + '" data-act="qv-size" data-size="' + esc(z) + '" aria-pressed="' + on + '">' + esc(z) + '</button>'; }).join('');
    renderAddBtn();
  }
  function renderAddBtn() {
    var q = find(s.qvId);
    var b = $('qvAdd');
    b.className = 'btn' + (s.adding === 'busy' ? ' busy' : (s.adding === 'done' ? ' done' : ''));
    $('qvAddLabel').textContent = s.adding === 'busy' ? 'Adding…' : (s.adding === 'done' ? 'Added to your bag' : (s.qvSize ? 'Add to bag — ' + fmt(q.price) : 'Select a size'));
  }
  function renderAccs() {
    var accs = [
      ['Size & fit', 'Fits true to size. Between sizes? Send us your height on Instagram and we’ll help you choose.'],
      ['Delivery & pre-order', 'Ready-stock pieces ship from Ulaanbaatar. Pre-order pieces are secured with a deposit, with a clear arrival window and shipment updates along the way.'],
      ['Payment', 'Pay with QPay or SocialPay at checkout.']
    ];
    $('qvAccs').innerHTML = accs.map(function (a, i) {
      var on = s.acc === i;
      return '<div class="acc-i"><button class="acc-h' + (on ? ' on' : '') + '" data-act="acc" data-i="' + i + '" aria-expanded="' + on + '"><span class="cap">' + esc(a[0]) + '</span><svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 1v10M1 6h10" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>' +
        '<div class="acc' + (on ? ' on' : '') + '"><div><p>' + esc(a[1]) + '</p></div></div></div>';
    }).join('');
  }
  var shk = 0, ta, tb;
  function addFromQv() {
    if (s.adding === 'busy') return;
    if (!s.qvSize) {
      $('qvNeed').hidden = false;
      shk++;
      var z = $('qvSizes'); z.classList.remove('shA', 'shB'); void z.offsetWidth; z.classList.add(shk % 2 ? 'shA' : 'shB');
      return;
    }
    var id = s.qvId, ci = s.qvColor, size = s.qvSize;
    clearTimeout(ta); clearTimeout(tb);
    s.adding = 'busy'; renderAddBtn();
    ta = setTimeout(function () {
      var p = find(id);
      addItem(id, ci, size);
      s.adding = 'done'; renderAddBtn();
      toast(p.name + ' · ' + p.colors[ci][0] + ' · ' + size + ' — added');
      tb = setTimeout(function () { s.adding = 'idle'; renderAddBtn(); }, 1900);
    }, 750);
  }

  /* ---------- bag ---------- */
  function addItem(id, ci, size) {
    var key = id + '|' + ci + '|' + size;
    var hit = null;
    s.bag.forEach(function (b) { if (b.key === key) hit = b; });
    if (hit) hit.qty += 1; else s.bag.push({ key: key, id: id, ci: ci, size: size, qty: 1 });
    saveBag(); renderBag(true);
  }
  function quickAdd(id, size) {
    var ci = s.sel[id] || 0, p = find(id);
    addItem(id, ci, size);
    toast(p.name + ' · ' + p.colors[ci][0] + ' · ' + size + ' — added');
  }
  function changeQty(key, d) {
    s.bag = s.bag.map(function (b) { return b.key === key ? { key: b.key, id: b.id, ci: b.ci, size: b.size, qty: b.qty + d } : b; }).filter(function (b) { return b.qty > 0; });
    saveBag(); renderBag();
  }
  function renderBag(bump) {
    var total = 0, n = 0;
    $('bagList').innerHTML = s.bag.map(function (b) {
      var p = find(b.id);
      total += p.price * b.qty; n += b.qty;
      return '<div class="bi"><div class="bth"><img src="' + esc(p.images[b.ci]) + '" alt=""></div><div style="flex: 1; min-width: 0">' +
        '<div style="display: flex; justify-content: space-between; gap: 10px"><span class="cn">' + esc(p.name) + '</span><span style="font-size: 12px; font-weight: 500; white-space: nowrap">' + fmt(p.price * b.qty) + '</span></div>' +
        '<div class="mono" style="margin-top: 6px; color: #6B6B68">' + esc(p.colors[b.ci][0] + ' · ' + b.size) + '</div>' +
        '<div style="display: flex; align-items: center; justify-content: space-between; margin-top: 14px">' +
        '<div class="qty"><button data-act="qty" data-key="' + esc(b.key) + '" data-d="-1" aria-label="Decrease quantity">−</button><span>' + b.qty + '</span><button data-act="qty" data-key="' + esc(b.key) + '" data-d="1" aria-label="Increase quantity">+</button></div>' +
        '<button class="mono lnk" data-act="remove" data-key="' + esc(b.key) + '">Remove</button></div></div></div>';
    }).join('');
    var empty = s.bag.length === 0;
    $('bagEmpty').hidden = !empty;
    $('bagList').hidden = empty;
    $('bagFoot').hidden = empty;
    $('subtotal').textContent = fmt(total);
    bind('bagCount', n);
    $('fab').setAttribute('aria-label', 'Open bag, ' + n + (n === 1 ? ' item' : ' items'));
    if (bump) { var f = $('fab'); f.classList.remove('bump'); void f.offsetWidth; f.classList.add('bump'); }
  }

  var tt;
  function toast(msg) {
    clearTimeout(tt);
    $('toastMsg').textContent = msg;
    root.setAttribute('data-toast', '1');
    tt = setTimeout(function () { root.setAttribute('data-toast', '0'); }, 2800);
  }

  /* ---------- category picker: wardrobe → Men / Women → clothing type ---------- */
  function openPicker(cat, gen) {
    s.csCat = cat; s.menu = false; s.qv = false; s.bagOpen = false;
    var name = CAT[cat] || 'All';
    $('csTitle1').textContent = name;
    $('csAllName').textContent = name;
    var inCat = function (p) { return cat === 'all' || p.cat === cat; };
    bind('cs-men', count(function (p) { return inCat(p) && (p.gen === 'men' || p.gen === 'uni' || p.gen === 'acc'); }));
    bind('cs-women', count(function (p) { return inCat(p) && (p.gen === 'women' || p.gen === 'uni' || p.gen === 'acc'); }));
    bind('cs-all', count(inCat));
    if (gen) pickerGen(gen, true); else pickerStep(1, true);
    s.cs = true; sync();
  }
  function pickerStep(n, instant) {
    var a = $('csPane1'), b = $('csPane2');
    if (instant) { a.style.transition = b.style.transition = 'none'; }
    a.className = 'cpane' + (n === 1 ? '' : ' off l');
    b.className = 'cpane' + (n === 2 ? '' : ' off r');
    if (instant) { void a.offsetWidth; a.style.transition = b.style.transition = ''; }
    $('csBack').hidden = n === 1;
    $('csCrumb').textContent = n === 1 ? CAT[s.csCat] || 'All' : (CAT[s.csCat] || 'All') + ' — ' + GEN[s.csGen];
    var focusEl = (n === 1 ? a : b).querySelector('button');
    if (s.cs && focusEl && !instant) setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 350);
  }
  function pickerGen(gen, instant) {
    s.csGen = gen;
    var cat = s.csCat;
    $('csTitle2').textContent = GEN[gen];
    var all = count(function (p) { return match(p, cat, gen, 'all'); });
    var rows = '<button class="ct" data-act="cs-type" data-type="all"><span class="ctn">All ' + esc(GEN[gen]) + '</span><span class="mono cth"></span><span class="mono ctc">' + all + '</span>' + ARROW + '</button>';
    rows += TYPES.map(function (t) {
      var n = count(function (p) { return match(p, cat, gen, t[0]); });
      return '<button class="ct' + (n ? '' : ' zero') + '" data-act="cs-type" data-type="' + t[0] + '"><span class="ctn">' + esc(t[1]) + '</span><span class="mono cth">' + esc(t[2]) + '</span><span class="mono ctc">' + n + '</span>' + ARROW + '</button>';
    }).join('');
    $('csTypes').innerHTML = rows;
    pickerStep(2, instant);
  }

  /* ---------- header hide on scroll ---------- */
  var lastY = window.scrollY || 0, hide = false, sc = false;
  function updateHeader() { root.setAttribute('data-hide', (hide && !s.menu) ? '1' : '0'); root.setAttribute('data-sc', sc ? '1' : '0'); }
  window.addEventListener('scroll', function () {
    var y = window.scrollY || 0, dy = y - lastY; lastY = y;
    if (y < 180) hide = false; else if (dy > 4) hide = true; else if (dy < -4) hide = false;
    sc = y > 24;
    updateHeader();
  }, { passive: true });

  /* ---------- countdown ---------- */
  function tick() {
    var left = Math.max(0, DROP_AT - Date.now());
    var pad = function (v) { return (v < 10 ? '0' : '') + v; };
    $('cdD').textContent = pad(Math.floor(left / 864e5));
    $('cdH').textContent = pad(Math.floor(left / 36e5) % 24);
    $('cdM').textContent = pad(Math.floor(left / 6e4) % 60);
    $('cdS').textContent = pad(Math.floor(left / 1e3) % 60);
    $('cdTimer').hidden = left <= 0;
    $('cdLive').hidden = left > 0;
  }

  /* ---------- menu preview on hover ---------- */
  var PV = [['Drop 005 — Altitude', '4 new pieces'], ['Gorpcore', ''], ['Old Money — Timeless style', ''], ['Street style', ''], ['Accessories', ''], ['About Valour', 'Ulaanbaatar']];
  function menuHover(i) {
    if (s.hov === i) return; s.hov = i;
    Array.prototype.forEach.call($('mpc').querySelectorAll('img'), function (im, k) { im.className = k === i ? 'on' : ''; });
    var counts = [null, count(function (p) { return p.cat === 'gorp'; }), count(function (p) { return p.cat === 'old'; }), count(function (p) { return p.cat === 'street'; }), count(function (p) { return p.gen === 'acc'; })];
    $('pvCap').textContent = PV[i][0];
    $('pvCount').textContent = PV[i][1] || (counts[i] + ' pieces');
  }
  Array.prototype.forEach.call(document.querySelectorAll('.mi'), function (a, i) {
    a.style.transitionDelay = '0s';
    var h = function () { menuHover(i); };
    a.addEventListener('mouseenter', h); a.addEventListener('focus', h);
  });
  function menuDelays() {
    Array.prototype.forEach.call(document.querySelectorAll('.mi'), function (a, i) { a.style.transitionDelay = s.menu ? (0.32 + i * 0.06).toFixed(2) + 's' : '0s'; });
  }

  /* ---------- newsletter ---------- */
  var nshk = 0;
  $('newsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = ($('nl-email').value || '').trim();
    var err = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) err = 'Enter a valid email address';
    else if (!$('nl-consent').checked) err = 'Tick the box to join the list';
    var form = $('newsForm');
    if (err) {
      $('newsErr').textContent = err; $('newsErr').hidden = false;
      nshk++; form.classList.remove('shA', 'shB'); void form.offsetWidth; form.classList.add(nshk % 2 ? 'shA' : 'shB');
      return;
    }
    form.hidden = true; $('newsDone').hidden = false;
  });
  $('nl-email').addEventListener('input', function () { $('newsErr').hidden = true; });
  $('nl-consent').addEventListener('change', function () { $('newsErr').hidden = true; });

  /* ---------- text bindings ---------- */
  function bind(key, val) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-bind="' + key + '"]'), function (el) { el.textContent = val; });
  }

  /* ---------- one click handler for the whole page ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act'), d = el.dataset;
    if (el.tagName === 'A') e.preventDefault();
    switch (act) {
      case 'toggle-menu': s.menu = !s.menu; s.qv = false; s.bagOpen = false; s.cs = false; menuDelays(); sync(); break;
      case 'go': nav(d.to); menuDelays(); break;
      case 'shop': nav('shop', d.cat, d.gen); menuDelays(); break;
      case 'pick-cat': openPicker(d.cat, d.gen); menuDelays(); break;
      case 'cs-gen': pickerGen(d.gen); break;
      case 'cs-back': pickerStep(1); break;
      case 'cs-all': nav('shop', s.csCat, 'all', 'all'); break;
      case 'cs-type': nav('shop', s.csCat, s.csGen, d.type); break;
      case 'clear-type': s.fType = 'all'; s.tick++; renderShop(); break;
      case 'tab-cat': setCat(d.cat); break;
      case 'tab-gen': if (s.fGen !== d.gen) { s.fGen = d.gen; s.tick++; renderShop(); } break;
      case 'open-bag': s.bagOpen = true; s.qv = false; s.menu = false; s.cs = false; root.setAttribute('data-toast', '0'); menuDelays(); sync(); break;
      case 'close-all': closeAll(); break;
      case 'open-qv': openQv(d.id); break;
      case 'swatch': pickSwatch(d.id, +d.i); break;
      case 'quick-add': quickAdd(d.id, d.size); break;
      case 'qv-color': s.qvColor = +d.i; renderQv(false); break;
      case 'qv-size': s.qvSize = d.size; $('qvNeed').hidden = true; renderQv(false); break;
      case 'qv-add': addFromQv(); break;
      case 'acc': s.acc = s.acc === +d.i ? -1 : +d.i; renderAccs(); break;
      case 'qty': changeQty(d.key, +d.d); break;
      case 'remove': s.bag = s.bag.filter(function (x) { return x.key !== d.key; }); saveBag(); renderBag(); break;
      case 'checkout': toast('Checkout connects to QPay & SocialPay in the live store'); break;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && (s.qv || s.bagOpen || s.cs || s.menu)) { s.menu = false; menuDelays(); closeAll(); }
  });

  /* ---------- start ---------- */
  bind('totalCount', P.length);
  bind('cnt-gorp', count(function (p) { return p.cat === 'gorp'; }));
  bind('cnt-old', count(function (p) { return p.cat === 'old'; }));
  bind('cnt-street', count(function (p) { return p.cat === 'street'; }));
  bind('cnt-acc', count(function (p) { return p.gen === 'acc'; }));
  buildTabs(); renderDrop(); renderShop(); renderBag(); tick();
  setInterval(tick, 1000);
  sync();
})();
