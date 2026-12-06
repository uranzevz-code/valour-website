/* Valour static copy: every interactive part of the store, in plain JavaScript.
   Product data lives in js/catalog.js (window.VALOUR_CATALOG). */
(function () {
  'use strict';

  var CAT = window.VALOUR_CATALOG || { products: [], styles: [] };
  var P = CAT.products || [];
  var STYLES = CAT.styles || [];
  var body = document.body;
  var ROOT = body.getAttribute('data-root') || '';
  var PAGE = body.getAttribute('data-page') || 'index.html';
  var IS_HOME = PAGE === 'index.html';
  var bySlug = {}, byId = {};
  P.forEach(function (p) { bySlug[p.slug] = p; byId[p.id] = p; });

  /* ---------- helpers ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function tr(x) { return x && typeof x === 'object' ? (x.en != null ? x.en : (x.mn || '')) : (x == null ? '' : String(x)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mnt(n) { return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(Math.round(n)) + '₮'; }
  function asset(u) { return !u ? '' : (/^(https?:|data:)/.test(u) ? u : ROOT + u); }
  function store(key, val) {
    try {
      if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  var URLS = {
    home: ROOT + 'index.html',
    products: ROOT + 'products/index.html',
    login: ROOT + 'login.html',
    product: function (slug, colorKey) { return ROOT + 'products/' + slug + '.html' + (colorKey ? '?color=' + encodeURIComponent(colorKey) : ''); },
    search: function (q) { return ROOT + 'search.html?q=' + encodeURIComponent(q); }
  };

  function soldOut(p) { return !p.variants.some(function (v) { return v.available; }); }
  function badge(p) { return soldOut(p) ? 'Sold out' : p.availability === 'PRE_ORDER' ? 'Pre-order' : p.isNew ? 'New' : ''; }
  function genderLabel(p) { return p.gender === 'MEN' ? 'Men' : p.gender === 'WOMEN' ? 'Women' : ''; }
  function variantsFor(p, colorId) {
    var vs = p.variants.filter(function (v) { return v.colorId === colorId; });
    return vs.sort(function (a, b) { return p.sizes.indexOf(a.size) - p.sizes.indexOf(b.size); });
  }
  function matches(p, style, gender) {
    var okStyle = !style || style === 'all' || (p.style && p.style.slug === style);
    var g = (gender || 'all').toUpperCase();
    var okGender = g === 'ALL' || p.gender === g || p.gender === 'UNISEX';
    return okStyle && okGender;
  }
  function colorHref(p, colorId) {
    var c = p.colors.filter(function (c) { return c.id === colorId; })[0];
    var first = p.colors[0];
    return URLS.product(p.slug, c && first && c.key !== first.key ? c.key : '');
  }
  function dropDate(iso) {
    try {
      var d = new Date(iso);
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ulaanbaatar', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
      var o = {}; parts.forEach(function (x) { o[x.type] = x.value; });
      return o.day + '.' + o.month + ' · ' + o.hour + ':' + o.minute + ' UB';
    } catch (e) { return ''; }
  }

  var HEART = '<svg width="16" height="15" viewBox="0 0 16 15" aria-hidden="true"><path d="M8 13.6S1.5 9.7 1.5 5.1A3.3 3.3 0 0 1 8 3.6a3.3 3.3 0 0 1 6.5 1.5C14.5 9.7 8 13.6 8 13.6Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"></path></svg>';
  var IMG_STYLE = 'position:absolute;height:100%;width:100%;left:0;top:0;right:0;bottom:0;color:transparent';

  function qaButtons(p, colorId) {
    var vs = variantsFor(p, colorId);
    var one = vs.length === 1;
    return vs.map(function (v) {
      return '<button type="button" class="qz"' + (v.available ? '' : ' disabled=""') + ' data-variant="' + esc(v.id) + '" aria-label="Add to bag: ' + esc(tr(p.name)) + ', size ' + esc(v.size) + '">' + (one ? 'Add' : esc(v.size)) + '</button>';
    }).join('');
  }

  function cardHTML(p) {
    var name = tr(p.name);
    var c0 = p.colors[0] ? p.colors[0].id : '';
    var href = URLS.product(p.slug);
    var b = badge(p);
    var vs = variantsFor(p, c0);
    var h = '<article class="card" data-slug="' + esc(p.slug) + '"><div class="cm"><a class="copen" aria-label="' + esc(name) + '" href="' + href + '"><span class="st">';
    h += p.colors.map(function (c) {
      return '<img alt="" loading="lazy" decoding="async"' + (c.id === c0 ? ' class="on"' : '') + ' style="' + IMG_STYLE + '" src="' + esc(asset(c.imageUrl)) + '">';
    }).join('');
    h += '</span></a>';
    if (b) h += '<span class="badge">' + b + '</span>';
    h += '<button type="button" class="wish cwish" aria-pressed="false" aria-label="Save to wishlist: ' + esc(name) + '">' + HEART + '</button>';
    if (!soldOut(p)) h += '<div class="qa' + (vs.length > 4 ? ' many' : '') + '"><b>Quick add</b>' + qaButtons(p, c0) + '</div>';
    h += '</div><div class="cmeta"><div class="crow"><a class="cn" href="' + href + '">' + esc(name) + '</a><span class="price">' + mnt(p.priceMnt) + '</span></div>';
    h += '<div class="crow2"><span class="mono muted">' + genderLabel(p) + '</span><span style="display:flex;margin-right:-6px">';
    h += p.colors.map(function (c) {
      var on = c.id === c0;
      return '<button type="button" class="sw' + (on ? ' on' : '') + '" style="background-color:' + esc(c.hex) + '" aria-label="' + esc(name) + ' — ' + esc(tr(c.name)) + '" aria-pressed="' + on + '"></button>';
    }).join('');
    h += '</span></div></div></article>';
    return h;
  }

  function cardProduct(card) {
    var slug = card.getAttribute('data-slug');
    if (!slug) {
      var a = $('.copen', card);
      var m = a && /products\/([a-z0-9-]+)\.html/.exec(a.getAttribute('href') || '');
      slug = m ? m[1] : '';
      card.setAttribute('data-slug', slug);
    }
    return bySlug[slug];
  }
  function cardColor(card, p) {
    var sws = $$('.sw', card);
    var i = sws.findIndex(function (s) { return s.classList.contains('on'); });
    return p.colors[i < 0 ? 0 : i];
  }

  /* ---------- toast ---------- */
  var toastBox = $('div[aria-live="polite"][role="status"]');
  if (!toastBox) { toastBox = document.createElement('div'); toastBox.setAttribute('aria-live', 'polite'); toastBox.setAttribute('role', 'status'); body.appendChild(toastBox); }
  var toastTimer;
  function toast(title, opts) {
    opts = opts || {};
    clearTimeout(toastTimer);
    var cls = 'vtoast' + (opts.error ? ' error' : '') + (opts.action ? '' : ' no-action');
    toastBox.innerHTML = '<div class="' + cls + '"' + (opts.error ? ' role="alert"' : '') + '><span>' + esc(title) + '</span>' + (opts.action ? '<button type="button" class="tbtn">' + esc(opts.action.label) + '</button>' : '') + '</div>';
    if (opts.action) $('.tbtn', toastBox).onclick = function () { opts.action.onClick(); toastBox.innerHTML = ''; };
    toastTimer = setTimeout(function () { toastBox.innerHTML = ''; }, opts.ms || 4000);
  }

  /* ---------- overlays: menu, search, bag ---------- */
  var hdr = $('.hdr'), burger = $('.burger'), menu = $('#site-menu');
  var srch = $('.srch'), scrim = $('.scrim'), bag = $('.drw.bag');
  var state = { menu: false, search: false, bag: false, scrolled: false, hidden: false };

  function paintHeader() {
    if (!hdr) return;
    hdr.className = ['hdr', state.scrolled && 'is-scrolled', state.hidden && !state.menu && 'is-hidden', state.menu && 'is-menu'].filter(Boolean).join(' ');
  }
  function setMenu(open) {
    state.menu = open;
    if (burger) {
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (menu) {
      menu.classList.toggle('is-open', open);
      if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
      $$('.mi', menu).forEach(function (b, n) { b.style.transitionDelay = open ? (0.32 + 0.06 * n).toFixed(2) + 's' : '0s'; });
    }
    paintHeader();
  }
  function paintOverlays() {
    if (srch) {
      srch.classList.toggle('is-open', state.search);
      if (state.search) srch.removeAttribute('inert'); else srch.setAttribute('inert', '');
    }
    if (scrim) scrim.classList.toggle('is-open', state.search || state.bag);
    if (bag) {
      bag.classList.toggle('is-open', state.bag);
      if (state.bag) bag.removeAttribute('inert'); else bag.setAttribute('inert', '');
    }
  }
  function setSearch(open) {
    state.search = open; if (open) state.bag = false;
    paintOverlays();
    if (open) { var i = $('#site-search'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 60); }
  }
  function setBag(open) {
    state.bag = open; if (open) { state.search = false; renderBag(); }
    paintOverlays();
    if (open) { var x = $('.dtop .xbtn'); if (x) x.focus({ preventScroll: true }); }
  }
  function closeOverlays() { state.search = false; state.bag = false; paintOverlays(); }

  function goToSection(id) {
    var wasOpen = state.menu || state.bag || state.search;
    setMenu(false); closeOverlays();
    if (!IS_HOME) { location.href = URLS.home + (id === 'top' ? '' : '#' + id); return; }
    setTimeout(function () {
      if (id === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
      else { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }, wasOpen ? 520 : 0);
  }
  function goTo(url) { setMenu(false); closeOverlays(); location.href = url; }

  // header scroll behaviour (same thresholds as the original)
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY, d = y - lastY; lastY = y;
    state.scrolled = y > 24;
    state.hidden = !(y < 180) && (d > 4 || (!(d < -4) && state.hidden));
    paintHeader();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // menu items and preview
  var menuItems = [{ go: function () { goTo(URLS.products); }, caption: 'Shop all', count: P.length + ' pieces', preview: firstImage(P.filter(function (p) { return p.isFeatured; })) || firstImage(P) }];
  STYLES.forEach(function (s) {
    menuItems.push({
      go: function () { goTo(URLS.products + '?style=' + encodeURIComponent(s.slug)); }, caption: s.name, count: s.productCount + ' pieces',
      preview: s.imageUrl || firstImage(P.filter(function (p) { return p.style && p.style.slug === s.slug; }))
    });
  });
  menuItems.push({ go: function () { goToSection('about'); }, caption: 'About Valour', count: 'Ulaanbaatar', preview: firstImage(P.slice(1)) });
  menuItems.forEach(function (it, i) {
    it.label = i === 0 ? 'Shop all' : i === menuItems.length - 1 ? 'About' : it.caption;
    it.mc = i === 0 ? '(' + P.length + ')' : i === menuItems.length - 1 ? '' : '(' + STYLES[i - 1].productCount + ')';
  });
  // the menu and the footer's Shop column list the categories from js/catalog.js
  (function renderNav() {
    var nav = menu && $('.mnav', menu);
    if (nav) nav.innerHTML = menuItems.map(function (it, i) {
      return '<button type="button" class="mi" style="transition-delay:0s"><span class="mono mn">' + String(i + 1).padStart(2, '0') + '</span><span class="mt">' + esc(it.label) + '</span><span class="mono mc">' + esc(it.mc) + '</span></button>';
    }).join('');
    var mpc = menu && $('.mpc', menu);
    if (mpc) mpc.innerHTML = menuItems.filter(function (it) { return it.preview; }).map(function (it, k) {
      return '<div class="mpi"><img alt="" loading="lazy" decoding="async"' + (k === 0 ? ' class="on"' : '') + ' style="' + IMG_STYLE + '" src="' + esc(asset(it.preview)) + '"></div>';
    }).join('');
    var shopCol = $('.ft .fcols > div');
    if (shopCol) shopCol.innerHTML = '<div class="mono fhead">Shop</div>' + STYLES.map(function (s) {
      return '<a class="lnk" href="' + URLS.products + '?style=' + encodeURIComponent(s.slug) + '">' + esc(s.name) + '</a>';
    }).join('') + '<a class="lnk" href="' + URLS.products + '">Shop all</a>';
  })();
  function firstImage(list) { var f = list.filter(function (p) { return p.colors[0] && p.colors[0].imageUrl; })[0]; return f ? f.colors[0].imageUrl : ''; }
  function previewMenu(n) {
    if (!menu) return;
    var imgs = $$('.mpc .mpi img', menu), k = 0;
    menuItems.forEach(function (it, i) { if (it.preview) { if (imgs[k]) imgs[k].classList.toggle('on', i === n); k++; } });
    var cap = $$('.mprev > .mono span', menu);
    var it = menuItems[n] || menuItems[0];
    if (cap[0]) cap[0].textContent = it.caption;
    if (cap[1]) cap[1].textContent = it.count;
  }
  $$('.mi', menu || document.createElement('div')).forEach(function (b, n) {
    b.addEventListener('mouseenter', function () { previewMenu(n); });
    b.addEventListener('focus', function () { previewMenu(n); });
    b.addEventListener('click', function () { if (menuItems[n]) menuItems[n].go(); });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (state.menu) setMenu(false);
    if (state.search || state.bag) closeOverlays();
  });

  /* ---------- search overlay ---------- */
  var POPULAR = ['Hoodie', 'Puffer', 'Knit', 'Denim', 'Loafer'];
  function searchProducts(q) {
    q = q.trim().toLowerCase();
    return P.filter(function (p) {
      return [p.name.en, p.name.mn, p.slug.replace(/-/g, ' ')].some(function (s) { return s && s.toLowerCase().indexOf(q) >= 0; });
    });
  }
  function renderSearch(q) {
    var box = $('.srch-body'); if (!box) return;
    var term = q.trim();
    if (term.length < 2) {
      box.innerHTML = '<div class="srch-pop"><span class="mono muted">Popular</span>' + POPULAR.map(function (w) { return '<button type="button" class="sub cap" data-pop="' + w + '">' + w + '</button>'; }).join('') + '</div>';
      return;
    }
    var res = searchProducts(term).slice(0, 6);
    if (!res.length) { box.innerHTML = '<p class="mono muted" style="margin:0">No pieces match “' + esc(term) + '”</p>'; return; }
    box.innerHTML = '<ul class="srch-list">' + res.map(function (p) {
      return '<li><a href="' + URLS.product(p.slug) + '"><span class="bth" style="flex-basis:56px;height:68px"><img alt="" loading="lazy" decoding="async" style="' + IMG_STYLE + '" src="' + esc(asset(p.colors[0] && p.colors[0].imageUrl)) + '"></span><span style="flex:1 1 0%;min-width:0"><span class="cn" style="display:block">' + esc(tr(p.name)) + '</span>' + (p.style ? '<span class="mono muted">' + esc(p.style.name || '') + '</span>' : '') + '</span><span class="price">' + mnt(p.priceMnt) + '</span></a></li>';
    }).join('') + '</ul><button type="button" class="cap lnk" data-allres="1">See all results →</button>';
  }
  var sInput = $('#site-search');
  if (sInput) {
    sInput.setAttribute('autocomplete', 'off');
    sInput.addEventListener('input', function () { renderSearch(sInput.value); });
    var sForm = sInput.form;
    if (sForm) sForm.addEventListener('submit', function (e) { e.preventDefault(); if (sInput.value.trim().length >= 2) goTo(URLS.search(sInput.value.trim())); });
  }

  /* ---------- bag ---------- */
  var BAG_KEY = 'valour_copy_bag';
  function bagItems() { return (store(BAG_KEY) || []).filter(function (it) { return byId[it.productId] && variantOf(it); }); }
  function variantOf(it) { var p = byId[it.productId]; return p && p.variants.filter(function (v) { return v.id === it.variantId; })[0]; }
  function saveBag(items) { store(BAG_KEY, items); paintBagCount(); if (state.bag) renderBag(); }
  function bagCount() { return bagItems().reduce(function (n, it) { return n + it.quantity; }, 0); }
  function paintBagCount() {
    var n = bagCount();
    $$('.hact > button.cap.lnk, .mfoot > button.cap.lnk:first-child').forEach(function (b) { b.textContent = 'Bag (' + n + ')'; });
    var top = $('.dtop .cap'); if (top) top.textContent = 'Bag (' + n + ')';
  }
  function addToBag(p, variantId) {
    var v = p.variants.filter(function (x) { return x.id === variantId; })[0];
    if (!v || !v.available) { toast('Sold out', { error: true }); return false; }
    var items = bagItems();
    var it = items.filter(function (x) { return x.variantId === variantId; })[0];
    if (it) it.quantity = Math.min(it.quantity + 1, 10); else items.push({ productId: p.id, variantId: variantId, quantity: 1 });
    saveBag(items);
    var c = p.colors.filter(function (c) { return c.id === v.colorId; })[0];
    toast(tr(p.name) + ' · ' + (c ? tr(c.name) : '') + ' · ' + v.size + ' — added', { action: { label: 'View bag', onClick: function () { setBag(true); } } });
    return true;
  }
  var CLOSE_X = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path></svg>';
  var couponMsg = '';
  function renderBag() {
    if (!bag) return;
    var items = bagItems();
    var n = items.reduce(function (s, it) { return s + it.quantity; }, 0);
    var h = '<div class="dtop"><span class="cap" style="font-size:12px">Bag (' + n + ')</span><button type="button" class="xbtn" aria-label="Close bag">' + CLOSE_X + '</button></div>';
    if (!items.length) {
      h += '<div class="bempty"><p class="serif" style="margin:0;font-size:42px;line-height:1">Your bag is empty.</p><button type="button" class="btn" data-go="shop"><span>Shop now</span></button></div>';
    } else {
      var sub = 0;
      h += '<div class="blist">' + items.map(function (it) {
        var p = byId[it.productId], v = variantOf(it);
        var c = p.colors.filter(function (c) { return c.id === v.colorId; })[0] || p.colors[0];
        var line = v.priceMnt * it.quantity; sub += line;
        var href = URLS.product(p.slug);
        return '<div class="bi" data-variant="' + esc(it.variantId) + '"><a class="bth" href="' + href + '" aria-label="' + esc(tr(p.name)) + '"><img alt="" loading="lazy" decoding="async" style="' + IMG_STYLE + '" src="' + esc(asset(c && c.imageUrl)) + '"></a>' +
          '<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:10px"><a class="cn" href="' + href + '">' + esc(tr(p.name)) + '</a><span class="price">' + mnt(line) + '</span></div>' +
          '<div class="mono muted" style="margin-top:6px">' + esc(c ? tr(c.name) : '') + ' · ' + esc(v.size) + (p.availability === 'PRE_ORDER' ? ' · Pre-order' : '') + '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px"><div class="qty"><button type="button" aria-label="Decrease quantity" data-q="-1">−</button><span aria-live="polite">' + it.quantity + '</span><button type="button" aria-label="Increase quantity" data-q="1"' + (it.quantity >= 10 ? ' disabled="" title="No more in stock"' : '') + '>+</button></div><button type="button" class="mono lnk" data-rm="1">Remove</button></div></div></div>';
      }).join('') + '</div>';
      h += '<div class="bfoot"><form class="bcoupon"><label class="sr" for="coupon-code">Promo code</label><input id="coupon-code" class="bcode" maxlength="32" autocomplete="off" placeholder="Promo code"><button type="submit" class="mono lnk" disabled="">Apply</button></form>' +
        (couponMsg ? '<p class="mono err" role="alert" style="margin:8px 0 0">' + esc(couponMsg) + ' <button type="button" class="lnk" data-clearcoupon="1">×</button></p>' : '') +
        '<dl class="btotals"><div><dt class="cap">Subtotal</dt><dd class="tabular-price">' + mnt(sub) + '</dd></div><div class="grand"><dt class="cap">Total</dt><dd class="tabular-price">' + mnt(sub) + '</dd></div></dl>' +
        '<p class="mono muted" style="margin:8px 0 18px">Delivery and payment at checkout — QPay · SocialPay</p>' +
        '<button type="button" class="btn block" data-checkout="1"><span>Checkout</span></button>' +
        '<button type="button" class="btn ghost block" style="height:50px;margin-top:8px" data-continue="1"><span>Continue shopping</span></button></div>';
    }
    bag.innerHTML = h;
    var code = $('#coupon-code', bag), apply = code && code.form.querySelector('button[type=submit]');
    if (code) code.addEventListener('input', function () { apply.disabled = !code.value.trim(); });
    if (code) code.form.addEventListener('submit', function (e) { e.preventDefault(); if (!code.value.trim()) return; couponMsg = 'That code doesn’t exist'; renderBag(); });
  }
  if (bag) bag.addEventListener('click', function (e) {
    var t = e.target.closest('button, a'); if (!t) return;
    if (t.matches('.dtop .xbtn') || t.hasAttribute('data-continue')) { setBag(false); return; }
    if (t.hasAttribute('data-go')) { goToSection(t.getAttribute('data-go')); return; }
    if (t.hasAttribute('data-checkout')) { goTo(URLS.login); return; }
    if (t.hasAttribute('data-clearcoupon')) { couponMsg = ''; renderBag(); return; }
    var row = t.closest('.bi'); if (!row) return;
    var vid = row.getAttribute('data-variant'), items = bagItems();
    var it = items.filter(function (x) { return x.variantId === vid; })[0]; if (!it) return;
    if (t.hasAttribute('data-rm')) items = items.filter(function (x) { return x !== it; });
    else if (t.hasAttribute('data-q')) {
      it.quantity += +t.getAttribute('data-q');
      if (it.quantity <= 0) items = items.filter(function (x) { return x !== it; });
      it.quantity = Math.min(it.quantity, 10);
    } else return;
    saveBag(items);
  });

  /* ---------- global clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t) return;

    if (t === burger) { setMenu(!state.menu); return; }
    if (t.matches('.hact .xbtn[aria-label="Search"]')) { setSearch(true); return; }
    if (t.matches('.srch .xbtn')) { setSearch(false); return; }
    if (t === scrim) { closeOverlays(); return; }
    if (t.matches('.hact > button.cap.lnk')) { setBag(true); return; }
    if (t.matches('.logo')) { e.preventDefault(); goToSection('top'); return; }
    if (t.matches('.mfoot > button.cap.lnk')) {
      if (/^Bag/.test(t.textContent)) { setMenu(false); setBag(true); } else goToSection('about');
      return;
    }
    if (t.closest('.ft') && t.tagName === 'BUTTON') {
      goToSection(/Back to top/i.test(t.textContent) ? 'top' : 'faq'); return;
    }
    if (t.hasAttribute('data-pop')) { goTo(URLS.search(t.getAttribute('data-pop'))); return; }
    if (t.hasAttribute('data-allres')) { goTo(URLS.search(sInput ? sInput.value.trim() : '')); return; }
    if (t.matches('.hctas .btn') && t.tagName === 'BUTTON') { goToSection('shop'); return; }

    // wishlist hearts: signed-out visitors are sent to sign in, like the original
    if (t.matches('.wish')) { e.preventDefault(); location.href = URLS.login; return; }

    // accordions (FAQ and product details): one open at a time per group
    if (t.matches('.acc-h')) {
      var group = t.closest('.accs');
      var open = !t.classList.contains('on');
      $$('.acc-h', group).forEach(function (h) {
        var on = open && h === t;
        h.classList.toggle('on', on); h.setAttribute('aria-expanded', String(on));
        var panel = h.parentNode.querySelector('.acc'); if (panel) panel.classList.toggle('on', on);
      });
      return;
    }

    // product cards: colour swatches and quick add
    var card = t.closest('.card');
    if (card) {
      var p = cardProduct(card); if (!p) return;
      if (t.matches('.sw')) {
        var sws = $$('.sw', card), i = sws.indexOf(t), c = p.colors[i];
        sws.forEach(function (s, k) { s.classList.toggle('on', k === i); s.setAttribute('aria-pressed', String(k === i)); });
        $$('.st img', card).forEach(function (im, k) { im.classList.toggle('on', k === i); });
        var href = colorHref(p, c.id);
        $$('.copen, .cn', card).forEach(function (a) { a.setAttribute('href', href); });
        var qa = $('.qa', card);
        if (qa) { qa.innerHTML = '<b>Quick add</b>' + qaButtons(p, c.id); qa.classList.toggle('many', variantsFor(p, c.id).length > 4); }
        return;
      }
      if (t.matches('.qz')) {
        var col = cardColor(card, p), vid = t.getAttribute('data-variant');
        if (!vid) {
          var vs = variantsFor(p, col.id);
          var size = (/size (.+)$/.exec(t.getAttribute('aria-label') || '') || [])[1];
          var v = vs.length === 1 ? vs[0] : vs.filter(function (x) { return x.size === (size || t.textContent.trim()); })[0];
          vid = v && v.id;
        }
        if (vid) addToBag(p, vid);
        return;
      }
    }
  });

  /* ---------- home: Featured row + one swipe row per category ---------- */
  var ARROW = '<svg width="15" height="10" viewBox="0 0 15 10" fill="none" aria-hidden="true"><path d="M1 5h13M10 1l4 4-4 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  var ROW_MAX = 8; // pieces per category row before the View all tile
  function setupHome() {
    // piece counts next to each category (hero lines and View all links)
    $$('[data-count]').forEach(function (el) {
      var s = STYLES.filter(function (x) { return x.slug === el.getAttribute('data-count'); })[0];
      el.textContent = s ? s.productCount : 0;
    });
    var blocks = $$('.rblock[data-rail]');
    if (!blocks.length) return;
    blocks.forEach(function (b) {
      var key = b.getAttribute('data-rail'), rail = $('.rail', b);
      if (key === 'featured') {
        var ids = window.VALOUR_FEATURED || [];
        var feat = ids.map(function (slug) { return bySlug[slug]; }).filter(Boolean);
        if (!feat.length) feat = P.filter(function (p) { return p.isFeatured; });
        rail.innerHTML = feat.map(cardHTML).join('');
      } else {
        var style = STYLES.filter(function (s) { return s.slug === key; })[0];
        var items = P.filter(function (p) { return p.style && p.style.slug === key; });
        rail.innerHTML = items.slice(0, ROW_MAX).map(cardHTML).join('') +
          '<a class="rmore" href="' + URLS.products + '?style=' + encodeURIComponent(key) + '"><span class="mono">' + items.length + ' pieces</span><span class="rmn">View all<br>' + esc(style ? style.name : key) + '</span>' + ARROW + '</a>';
      }
      rail.addEventListener('scroll', function () { railEnds(b); }, { passive: true });
      $$('.rbtn', b).forEach(function (btn) {
        btn.addEventListener('click', function () { rail.scrollBy({ left: (+btn.getAttribute('data-d')) * rail.clientWidth * 0.75, behavior: 'smooth' }); });
      });
    });
    function railEnds(b) {
      var r = $('.rail', b), btns = $$('.rbtn', b);
      if (btns.length < 2) return;
      btns[0].disabled = r.scrollLeft <= 2;
      btns[1].disabled = r.scrollLeft >= r.scrollWidth - r.clientWidth - 2;
    }
    var all = function () { blocks.forEach(railEnds); };
    window.addEventListener('resize', all);
    all();
  }

  /* ---------- store page (products/index.html) ---------- */
  var PRICE_BANDS = [{ min: null, max: 100000 }, { min: 100000, max: 200000 }, { min: 200000, max: 300000 }, { min: 300000, max: null }];
  var SORTS = [['newest', 'Newest'], ['popular', 'Most popular'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['rating', 'Top rated']];
  var PAGE_SIZE = 12;
  function readParams() {
    var q = new URLSearchParams(location.search);
    var list = function (k) { return (q.get(k) || '').split(',').filter(Boolean); };
    var num = function (k) { var v = q.get(k); return v === null || v === '' || isNaN(+v) ? null : +v; };
    var style = q.get('style'); if (!STYLES.some(function (s) { return s.slug === style; })) style = null;
    var gender = q.get('gender'); if (gender !== 'men' && gender !== 'women') gender = null;
    var sort = q.get('sort'); if (!SORTS.some(function (s) { return s[0] === sort; })) sort = 'newest';
    return { style: style, gender: gender, sizes: list('size'), colors: list('color'), minPrice: num('min'), maxPrice: num('max'), inStock: q.get('stock') === '1', minRating: num('rating'), sort: sort, page: Math.max(1, parseInt(q.get('page') || '1', 10) || 1) };
  }
  function toQuery(e) {
    var s = new URLSearchParams();
    if (e.style) s.set('style', e.style);
    if (e.gender) s.set('gender', e.gender);
    if (e.sizes.length) s.set('size', e.sizes.join(','));
    if (e.colors.length) s.set('color', e.colors.join(','));
    if (e.minPrice !== null) s.set('min', String(e.minPrice));
    if (e.maxPrice !== null) s.set('max', String(e.maxPrice));
    if (e.inStock) s.set('stock', '1');
    if (e.minRating !== null) s.set('rating', String(e.minRating));
    if (e.sort !== 'newest') s.set('sort', e.sort);
    if (e.page > 1) s.set('page', String(e.page));
    var str = s.toString();
    return str ? '?' + str : '';
  }
  function filterCount(e) { return e.sizes.length + e.colors.length + (e.minPrice !== null || e.maxPrice !== null ? 1 : 0) + (e.inStock ? 1 : 0) + (e.minRating !== null ? 1 : 0); }
  function toggle(arr, v) { return arr.indexOf(v) >= 0 ? arr.filter(function (x) { return x !== v; }) : arr.concat([v]); }
  var SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
  function sizeRank(s) { var i = SIZE_ORDER.indexOf(s); if (i >= 0) return i; if (!isNaN(+s)) return 100 + +s; return 1000; }

  function setupStore() {
    var root = $('main .sec .wrap'); if (!root || !$('.snav', root)) return;
    var panelOpen = null;
    function update(patch) {
      var cur = readParams(), next = Object.assign({}, cur, { page: 1 }, patch);
      history.pushState(null, '', location.pathname + toQuery(next));
      render();
    }
    function render() {
      var e = readParams();
      var style = STYLES.filter(function (s) { return s.slug === e.style; })[0] || null;
      if (panelOpen === null) panelOpen = filterCount(e) > 0;
      document.title = (style ? style.name : 'Shop all') + ' | VALOUR';

      // breadcrumb + heading
      var crumbs = $('.crumbs', root);
      if (crumbs) crumbs.innerHTML = '<span><a class="lnk" href="' + URLS.home + '">Home</a></span>' + (style
        ? '<span><span aria-hidden="true"> / </span><a class="lnk" href="' + URLS.products + '">Store</a></span><span><span aria-hidden="true"> / </span><span aria-current="page">' + esc(style.name) + '</span></span>'
        : '<span><span aria-hidden="true"> / </span><span aria-current="page">Store</span></span>');
      var h1 = $('.two h1', root); if (h1) h1.textContent = style ? style.name : 'Everything';
      var lede = $('.two .lede', root); if (lede) lede.textContent = style ? (style.description || '') : 'Every piece in the store — ready stock and pre-order.';

      // style + gender navigation
      var snav = $('.snav', root);
      var tab = function (on, label, attr) { return '<button type="button" class="snav-tab' + (on ? ' on' : '') + '" aria-pressed="' + on + '" ' + attr + '>' + esc(label) + '</button>'; };
      snav.innerHTML = (STYLES.length ? '<div class="snav-row snav-styles" role="group" aria-label="Style category">' + tab(!style, 'All', 'data-style=""') + STYLES.map(function (s) { return tab(style && style.slug === s.slug, s.name, 'data-style="' + esc(s.slug) + '"'); }).join('') + '</div>' : '') +
        '<div class="snav-card"><div class="mono muted">Style category</div><p class="snav-title">' + esc(style ? style.name : 'All styles') + '</p>' + (style && style.description ? '<p class="snav-desc">' + esc(style.description) + '</p>' : '') +
        '<div class="snav-row snav-gender" role="group" aria-label="Gender">' + tab(e.gender === null, 'All', 'data-gender=""') + tab(e.gender === 'men', 'Men', 'data-gender="men"') + tab(e.gender === 'women', 'Women', 'data-gender="women"') + '</div></div>';

      // products in scope, then filters
      var scope = P.filter(function (p) { return matches(p, e.style, e.gender); });
      var facetScope = P.filter(function (p) { return matches(p, e.style, null); });
      var list = scope.filter(function (p) {
        if (e.sizes.length && !p.sizes.some(function (s) { return e.sizes.indexOf(s) >= 0; })) return false;
        if (e.colors.length && !p.colors.some(function (c) { return e.colors.indexOf(c.key) >= 0; })) return false;
        if (e.minPrice !== null && p.priceMnt < e.minPrice) return false;
        if (e.maxPrice !== null && p.priceMnt >= e.maxPrice) return false;
        if (e.inStock && !(p.availability === 'READY_STOCK' && !soldOut(p))) return false;
        if (e.minRating !== null && !((p.ratingAvg || 0) >= e.minRating)) return false;
        return true;
      });
      var order = P.map(function (p) { return p.id; });
      list.sort(function (a, b) {
        if (e.sort === 'price-asc') return a.priceMnt - b.priceMnt;
        if (e.sort === 'price-desc') return b.priceMnt - a.priceMnt;
        if (e.sort === 'rating') return (b.ratingAvg || 0) - (a.ratingAvg || 0) || (b.ratingCount || 0) - (a.ratingCount || 0) || order.indexOf(a.id) - order.indexOf(b.id);
        if (e.sort === 'popular') return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || order.indexOf(a.id) - order.indexOf(b.id);
        return order.indexOf(a.id) - order.indexOf(b.id);
      });
      var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      var page = Math.min(e.page, pages);
      var shown = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

      // filter bar
      var old = $('.lctl', root); if (old) old.remove();
      var sizes = [], colors = [], seen = {};
      facetScope.forEach(function (p) {
        p.sizes.forEach(function (s) { if (sizes.indexOf(s) < 0) sizes.push(s); });
        p.colors.forEach(function (c) {
          var name = tr(c.name);
          if (!seen[c.key]) { seen[c.key] = { c: c }; colors.push(c); }
          else if (tr(seen[c.key].c.name) === tr(seen[c.key].c.name).toLowerCase() && name !== name.toLowerCase()) {
            colors[colors.indexOf(seen[c.key].c)] = c; seen[c.key].c = c; // prefer the capitalised name, as the original does
          }
        });
      });
      sizes.sort(function (a, b) { return sizeRank(a) - sizeRank(b); });
      colors.sort(function (a, b) { return tr(a.name).localeCompare(tr(b.name), 'en', { sensitivity: 'base' }); });
      var lres = $('.lres', root);
      if (!lres) { lres = document.createElement('div'); lres.className = 'lres'; root.appendChild(lres); }
      lres.setAttribute('aria-busy', 'false');
      if (facetScope.length) {
        var n = filterCount(e);
        var chip = function (on, label, attr) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" ' + attr + '>' + label + '</button>'; };
        var lctl = document.createElement('div');
        lctl.className = 'lctl';
        lctl.innerHTML = '<div class="lbar"><div class="lbar-r"><span class="mono muted" aria-live="polite">' + list.length + ' pieces</span>' +
          '<button type="button" class="sub cap" aria-expanded="' + panelOpen + '" aria-controls="filter-panel" data-panel="1">' + (panelOpen ? 'Hide filters' : 'Filters') + (n ? ' (' + n + ')' : '') + '</button>' +
          '<label class="lsort"><span class="sr">Sort</span><select class="mono">' + SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === e.sort ? ' selected=""' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label></div></div>' +
          '<div id="filter-panel" class="acc' + (panelOpen ? ' on' : '') + '"><div><div class="fpanel">' +
          (sizes.length ? '<fieldset><legend class="mono muted">Size</legend><div class="szs">' + sizes.map(function (s) { var on = e.sizes.indexOf(s) >= 0; return '<button type="button" class="sz' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-fsize="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div></fieldset>' : '') +
          (colors.length ? '<fieldset><legend class="mono muted">Colour</legend><div class="fcolors">' + colors.map(function (c) { var on = e.colors.indexOf(c.key) >= 0; return '<button type="button" class="fcolor' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-fcolor="' + esc(c.key) + '"><span class="dot" style="background-color:' + esc(c.hex) + '"></span>' + esc(tr(c.name)) + '</button>'; }).join('') + '</div></fieldset>' : '') +
          '<fieldset><legend class="mono muted">Price</legend><div class="fchips">' + PRICE_BANDS.map(function (b, k) {
            var on = e.minPrice === b.min && e.maxPrice === b.max;
            var label = b.min === null ? 'Under ' + mnt(b.max) : b.max === null ? mnt(b.min) + ' and up' : mnt(b.min) + ' – ' + mnt(b.max);
            return chip(on, label, 'data-fprice="' + k + '"');
          }).join('') + '</div></fieldset>' +
          '<fieldset><legend class="mono muted">Availability</legend><div class="fchips">' + chip(e.inStock, 'In stock only', 'data-fstock="1"') + chip(e.minRating === 4, '4★ &amp; up', 'data-frating="1"') + '</div></fieldset>' +
          (n ? '<button type="button" class="mono lnk" style="align-self:flex-end" data-fclear="1">Clear all</button>' : '') +
          '</div></div></div>';
        root.insertBefore(lctl, lres);
        $('select', lctl).addEventListener('change', function (ev) { update({ sort: ev.target.value }); });
      }

      // results
      if (!shown.length) {
        lres.innerHTML = '<div style="padding:96px 0;text-align:center"><p class="serif" style="margin:0;font-size:34px">Nothing matches those filters.</p><p class="mono muted" style="margin:12px 0 0">Try removing a filter or two.</p></div>';
      } else {
        var pager = '';
        if (pages > 1) {
          var link = function (pg, rel, label) { return '<a class="btn ghost" rel="' + rel + '" href="' + location.pathname + toQuery(Object.assign({}, e, { page: pg })) + '" data-page="' + pg + '"><span>' + label + '</span></a>'; };
          pager = '<nav class="pager" aria-label="Page">' + (page > 1 ? link(page - 1, 'prev', 'Previous') : '<span></span>') + '<span class="mono muted">Page ' + page + ' of ' + pages + '</span>' + (page < pages ? link(page + 1, 'next', 'Next') : '<span></span>') + '</nav>';
        }
        lres.innerHTML = '<div class="pgrid g4" style="margin-top:40px">' + shown.map(cardHTML).join('') + '</div>' + pager;
      }
    }
    root.addEventListener('click', function (ev) {
      var t = ev.target.closest('button, a'); if (!t) return;
      var e = readParams();
      if (t.hasAttribute('data-style')) update({ style: t.getAttribute('data-style') || null });
      else if (t.hasAttribute('data-gender')) update({ gender: t.getAttribute('data-gender') || null });
      else if (t.hasAttribute('data-panel')) { panelOpen = !panelOpen; render(); }
      else if (t.hasAttribute('data-fsize')) update({ sizes: toggle(e.sizes, t.getAttribute('data-fsize')) });
      else if (t.hasAttribute('data-fcolor')) update({ colors: toggle(e.colors, t.getAttribute('data-fcolor')) });
      else if (t.hasAttribute('data-fprice')) {
        var b = PRICE_BANDS[+t.getAttribute('data-fprice')];
        var on = e.minPrice === b.min && e.maxPrice === b.max;
        update(on ? { minPrice: null, maxPrice: null } : { minPrice: b.min, maxPrice: b.max });
      }
      else if (t.hasAttribute('data-fstock')) update({ inStock: !e.inStock });
      else if (t.hasAttribute('data-frating')) update({ minRating: e.minRating === 4 ? null : 4 });
      else if (t.hasAttribute('data-fclear')) update({ sizes: [], colors: [], minPrice: null, maxPrice: null, inStock: false, minRating: null });
      else if (t.hasAttribute('data-page')) { ev.preventDefault(); history.pushState(null, '', t.getAttribute('href')); render(); window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); }
    });
    window.addEventListener('popstate', render);
    render();
  }

  /* ---------- search results page ---------- */
  function setupSearchPage() {
    if (PAGE !== 'search.html') return;
    var q = (new URLSearchParams(location.search).get('q') || '').trim();
    var wrap = $('main .sec .wrap'); if (!wrap) return;
    var head = '<div class="mono eyebrow">(—) Search</div>';
    if (q.length < 2) { wrap.innerHTML = head + '<h1 class="serif h2 md">Type at least 2 letters</h1>'; document.title = 'Search | VALOUR'; return; }
    var res = searchProducts(q);
    document.title = 'Search | VALOUR';
    if (!res.length) { wrap.innerHTML = head + '<h1 class="serif h2 md">No pieces match “' + esc(q) + '”</h1><p class="body" style="margin-top:22px">Check the spelling or try a broader word like “jacket” or “knit”.</p>'; return; }
    wrap.innerHTML = head + '<h1 class="serif h2 md">Results for “' + esc(q) + '”</h1><p class="mono muted" style="margin-top:22px">' + res.length + ' pieces</p><div class="pgrid g4" style="margin-top:32px">' + res.map(cardHTML).join('') + '</div>';
    if (sInput) sInput.value = q;
  }

  /* ---------- product page ---------- */
  var RECENT_KEY = 'valour_copy_recent';
  function setupProduct() {
    var m = /^products\/([a-z0-9-]+)\.html$/.exec(PAGE);
    if (!m || m[1] === 'index') return;
    var p = bySlug[m[1]]; if (!p) return;
    var pdp = $('.pdp'); if (!pdp) return;

    // recently viewed (stored on this device only)
    var recent = (store(RECENT_KEY) || []).filter(function (id) { return id !== p.id; });
    var shownRecent = recent.map(function (id) { return byId[id]; }).filter(Boolean).slice(0, 4);
    store(RECENT_KEY, [p.id].concat(recent).slice(0, 12));
    if (shownRecent.length) {
      var sec = document.createElement('section');
      sec.className = 'sec'; sec.style.paddingTop = '0px';
      sec.innerHTML = '<div class="wrap"><div class="mono eyebrow">(—) Recently viewed</div><div class="row4" style="margin-top:32px">' + shownRecent.map(cardHTML).join('') + '</div></div>';
      $('main').appendChild(sec);
    }

    var gallery = [];
    p.colors.forEach(function (c) {
      var imgs = c.images && c.images.length ? c.images : [{ url: c.imageUrl, alt: c.imageAlt }];
      imgs.forEach(function (im, i) { gallery.push({ colorId: c.id, index: i }); });
    });
    var key = new URLSearchParams(location.search).get('color');
    var start = p.colors.filter(function (c) { return c.key === key; })[0] || p.colors[0];
    var st = { color: start ? start.id : '', index: 0, size: p.sizes.length === 1 ? p.sizes[0] : null, shake: 0, phase: 'idle' };

    var stage = $('.pstage', pdp);
    var stageImgs = $$('.psi img', pdp), thumbs = $$('.pthumb', pdp), sws = $$('.bsw', pdp);
    var szs = $('.szs', pdp);
    var priceEl = $('.pinfo .tabular-price', pdp);
    var avail = $('.avail', pdp);
    var colourLab = $('.qlab .mono', pdp);
    var buyBtns = $$('.pbuy .btn', pdp);

    function cur() { return p.colors.filter(function (c) { return c.id === st.color; })[0] || p.colors[0]; }
    function chosenVariant() { return variantsFor(p, st.color).filter(function (v) { return v.size === st.size; })[0]; }
    function paint() {
      var c = cur(), vs = variantsFor(p, st.color), v = chosenVariant();
      var any = vs.some(function (x) { return x.available; });
      gallery.forEach(function (g, i) {
        var on = g.colorId === c.id && g.index === st.index;
        if (stageImgs[i]) stageImgs[i].classList.toggle('on', on);
        if (thumbs[i]) { thumbs[i].classList.toggle('on', on && g.colorId === st.color); thumbs[i].setAttribute('aria-pressed', String(on)); }
      });
      sws.forEach(function (b, i) { var on = p.colors[i] && p.colors[i].id === st.color; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      if (colourLab) colourLab.textContent = 'Colour — ' + tr(c.name);
      if (priceEl) priceEl.textContent = mnt(v ? v.priceMnt : p.priceMnt);
      if (avail) {
        var x = !any ? { cls: 'out', label: 'Sold out' } : p.availability === 'PRE_ORDER' ? { cls: 'po', label: 'Pre-order' } : v && v.lowStock ? { cls: 'po', label: 'Few left' } : { cls: '', label: 'Ready stock' };
        avail.innerHTML = '<i class="' + x.cls + '"></i>' + x.label;
      }
      if (szs) {
        szs.className = 'szs' + (st.shake > 0 ? (st.shake % 2 ? ' shA' : ' shB') : '');
        szs.innerHTML = vs.map(function (x) { var on = st.size === x.size; return '<button type="button" class="sz' + (on ? ' on' : '') + '" aria-pressed="' + on + '"' + (x.available ? '' : ' disabled=""') + ' data-size="' + esc(x.size) + '">' + esc(x.size) + '</button>'; }).join('');
        var err = szs.nextElementSibling && szs.nextElementSibling.matches('.err') ? szs.nextElementSibling : null;
        if (st.shake > 0 && !err) { err = document.createElement('div'); err.className = 'mono err'; err.setAttribute('role', 'alert'); err.style.marginTop = '12px'; err.textContent = 'Choose a size first'; szs.parentNode.insertBefore(err, szs.nextSibling); }
        if (st.shake === 0 && err) err.remove();
      }
      if (buyBtns[0]) {
        var b = buyBtns[0];
        b.className = 'btn block' + (st.phase === 'busy' ? ' busy' : '') + (st.phase === 'done' ? ' done' : '');
        b.disabled = !any;
        var label = !any ? 'Sold out' : st.phase === 'busy' ? 'Adding…' : st.phase === 'done' ? 'Added to your bag' : v ? 'Add to bag — ' + mnt(v.priceMnt) : 'Select a size';
        b.innerHTML = '<span>' + esc(label) + '</span><span class="bar"></span>';
      }
      if (buyBtns[1]) buyBtns[1].style.display = any ? '' : 'none';
    }
    function pickColor(colorId, index) {
      st.color = colorId; st.index = index || 0;
      var c = cur(), first = p.colors[0];
      var q = c && first && c.key !== first.key ? '?color=' + encodeURIComponent(c.key) : '';
      history.replaceState(null, '', location.pathname + q);
      paint();
    }
    function needSize() { if (chosenVariant()) return true; st.shake++; paint(); return false; }
    thumbs.forEach(function (b, i) { b.addEventListener('click', function () { pickColor(gallery[i].colorId, gallery[i].index); }); });
    sws.forEach(function (b, i) { b.addEventListener('click', function () { pickColor(p.colors[i].id, 0); }); });
    if (szs) szs.addEventListener('click', function (e) { var b = e.target.closest('.sz'); if (!b || b.disabled) return; st.size = b.getAttribute('data-size'); st.shake = 0; paint(); });
    if (buyBtns[0]) buyBtns[0].addEventListener('click', function () {
      if (st.phase === 'busy' || !needSize()) return;
      var v = chosenVariant(); st.phase = 'busy'; paint();
      setTimeout(function () { st.phase = addToBag(p, v.id) ? 'done' : 'idle'; paint(); setTimeout(function () { st.phase = 'idle'; paint(); }, 1900); }, 600);
    });
    if (buyBtns[1]) buyBtns[1].addEventListener('click', function () { if (!needSize()) return; if (addToBag(p, chosenVariant().id)) setBag(true); });
    if (stage) {
      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = stage.getBoundingClientRect();
        stage.classList.add('zooming');
        stage.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100) + '%');
        stage.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100) + '%');
      });
      stage.addEventListener('pointerleave', function () { stage.classList.remove('zooming'); stage.style.removeProperty('--zx'); stage.style.removeProperty('--zy'); });
    }
    if (start && start.id !== (p.colors[0] && p.colors[0].id)) pickColor(start.id, 0); else paint();
  }

  /* ---------- sign-in pages (no server in this copy) ---------- */
  function setupAuth() {
    $$('.pw-eye').forEach(function (b) {
      b.addEventListener('click', function () {
        var input = document.getElementById(b.getAttribute('aria-controls'));
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        b.setAttribute('aria-pressed', String(show));
        b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });
    $$('form.auth-form').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        toast('Accounts aren’t connected in this copy yet', { error: true });
      });
    });
  }

  paintBagCount();
  renderBag();
  renderSearch('');
  setupHome();
  setupStore();
  setupSearchPage();
  setupProduct();
  setupAuth();
})();
