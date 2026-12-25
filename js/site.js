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
  // Mongolian text for the bag: colour names from the catalog, and the one-size label
  function mn(x) { return x && typeof x === 'object' ? (x.mn || tr(x)) : tr(x); }
  function sizeMn(s) { return s === 'One size' ? 'Нэг размер' : s; }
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
  function genderLabel(p) { return p.gender === 'MEN' ? 'Эрэгтэй' : p.gender === 'WOMEN' ? 'Эмэгтэй' : ''; }
  function variantsFor(p, colorId) {
    var vs = p.variants.filter(function (v) { return v.colorId === colorId; });
    return vs.sort(function (a, b) { return p.sizes.indexOf(a.size) - p.sizes.indexOf(b.size); });
  }
  /* ---------- store structure: category → Men / Women → clothing type, plus collections ---------- */
  var TYPES = window.VALOUR_TYPES || {};
  var TYPE_NAMES = window.VALOUR_TYPE_NAMES || {}; // English type name → the Mongolian name shown
  function typeName(n) { return TYPE_NAMES[n] || n; }
  var COLLECTIONS = window.VALOUR_COLLECTIONS || [];
  var BEST = window.VALOUR_BEST_SELLERS || [];
  var GENDERS = [['men', 'Эрэгтэй'], ['women', 'Эмэгтэй']];
  function slugify(s) { return String(s || '').toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function styleOf(slug) { return STYLES.filter(function (s) { return s.slug === slug; })[0] || null; }
  function collectionOf(slug) { return COLLECTIONS.filter(function (c) { return c.slug === slug; })[0] || null; }
  function genderName(g) { return g === 'men' ? 'Эрэгтэй' : g === 'women' ? 'Эмэгтэй' : ''; }
  function typesOf(style, gender) {
    var t = TYPES[style];
    return t && gender && t[gender] ? t[gender].map(function (n) { return { slug: slugify(n), name: typeName(n) }; }) : [];
  }
  function typeOf(style, gender, slug) { return typesOf(style, gender).filter(function (t) { return t.slug === slug; })[0] || null; }
  // a product's clothing type for men or women ("type" can differ by gender for unisex pieces)
  function productType(p, gender) { var t = p.type; if (t && typeof t === 'object') t = t[gender]; return slugify(t); }
  function inCollection(p, slug) {
    if (slug === 'new-arrivals') return !!p.isNew;
    if (slug === 'sale') return p.compareAtPriceMnt > p.priceMnt;
    if (slug === 'best-sellers') return BEST.indexOf(p.slug) >= 0;
    return true;
  }
  // o = { style, collection, gender: 'men' | 'women', type }; missing keys match everything
  function matchesNav(p, o) {
    if (o.style && !(p.style && p.style.slug === o.style)) return false;
    if (o.collection && !inCollection(p, o.collection)) return false;
    if (o.gender && p.gender !== o.gender.toUpperCase() && p.gender !== 'UNISEX') return false;
    if (o.type && productType(p, o.gender || 'men') !== o.type && productType(p, o.gender || 'women') !== o.type) return false;
    return true;
  }
  function countNav(o) { return P.filter(function (p) { return matchesNav(p, o); }).length; }
  function shopHref(o) {
    var q = new URLSearchParams();
    ['collection', 'style', 'gender', 'type'].forEach(function (k) { if (o[k]) q.set(k, o[k]); });
    var s = q.toString();
    return URLS.products + (s ? '?' + s : '');
  }
  function crumbsHTML(parts, wrapped) {
    return parts.map(function (c, i) {
      var last = i === parts.length - 1;
      var x = (i ? '<span aria-hidden="true"> / </span>' : '') + (last ? '<span aria-current="page">' + esc(c[0]) + '</span>' : '<a class="lnk" href="' + c[1] + '">' + esc(c[0]) + '</a>');
      return wrapped ? '<span>' + x + '</span>' : x;
    }).join('');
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
      return '<button type="button" class="qz"' + (v.available ? '' : ' disabled=""') + ' data-variant="' + esc(v.id) + '" aria-label="Сагсанд нэмэх: ' + esc(tr(p.name)) + ', размер ' + esc(v.size) + '">' + (one ? 'Нэмэх' : esc(v.size)) + '</button>';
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
    if (!soldOut(p)) h += '<div class="qa' + (vs.length > 4 ? ' many' : '') + '"><b lang="mn">Сагслах</b>' + qaButtons(p, c0) + '</div>';
    var was = p.compareAtPriceMnt > p.priceMnt ? '<s class="muted cmp">' + mnt(p.compareAtPriceMnt) + '</s>' : '';
    h += '</div><div class="cmeta"><div class="crow"><a class="cn" href="' + href + '">' + esc(name) + '</a><span class="price">' + was + mnt(p.priceMnt) + '</span></div>';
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
      // after the menu has closed, start again from the category list next time
      clearTimeout(menuResetTimer);
      if (!open) menuResetTimer = setTimeout(function () { if (!state.menu && menuLevel.cat) showMenuLevel(null); }, 1000);
    }
    paintHeader();
  }
  var menuResetTimer;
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

  /* ---------- menu: one calm step at a time ----------
     Step 1: the three categories (big) and the collections (small).
     Step 2: a category's Men / Women tabs and its clothing types, each with a piece count. */
  var GENDER_KEY = 'valour_copy_gender';
  var menuLevel = { cat: null, gender: store(GENDER_KEY) === 'women' ? 'women' : 'men' };
  var mnav = menu && $('.mnav', menu);
  var CHEV = '<svg class="mgo" width="9" height="14" viewBox="0 0 9 14" fill="none" aria-hidden="true"><path d="M1.5 1.5L7 7l-5.5 5.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  var BACK = '<svg width="14" height="10" viewBox="0 0 15 10" fill="none" aria-hidden="true"><path d="M14 5H1M5 1L1 5l4 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  function pieces(n) { return n + ' бараа'; }
  function firstImage(list) { var f = list.filter(function (p) { return p.colors[0] && p.colors[0].imageUrl; })[0]; return f ? f.colors[0].imageUrl : ''; }
  // desktop preview pictures next to the menu
  var previews = [{ key: 'all', caption: 'Бүх бараа', count: pieces(P.length), img: firstImage(P.filter(function (p) { return p.isFeatured; })) || firstImage(P) }];
  STYLES.forEach(function (s) {
    previews.push({ key: s.slug, caption: s.name, count: pieces(countNav({ style: s.slug })), img: s.imageUrl || firstImage(P.filter(function (p) { return matchesNav(p, { style: s.slug }); })), photo: !!s.imageUrl });
  });
  COLLECTIONS.forEach(function (c) {
    var list = P.filter(function (p) { return inCollection(p, c.slug); });
    previews.push({ key: c.slug, caption: c.name, count: pieces(list.length), img: firstImage(list) });
  });

  function menuTop(enter) {
    var links = COLLECTIONS.slice(0, 2).map(function (c) { return [c.slug, c.name, shopHref({ collection: c.slug }), countNav({ collection: c.slug })]; })
      .concat([['all', 'Бүх бараа', URLS.products, P.length]])
      .concat(COLLECTIONS.slice(2).map(function (c) { return [c.slug, c.name, shopHref({ collection: c.slug }), countNav({ collection: c.slug })]; }));
    return '<div class="mlv' + (enter ? ' enter' : '') + '">' + STYLES.map(function (s, i) {
      return '<button type="button" class="mi" style="transition-delay:0s" data-mcat="' + esc(s.slug) + '" data-prev="' + esc(s.slug) + '"><span class="mono mn">' + String(i + 1).padStart(2, '0') + '</span><span class="mt">' + esc(s.name) + '</span><span class="mono mc">(' + countNav({ style: s.slug }) + ')</span>' + CHEV + '</button>';
    }).join('') +
      '<div class="mi mcols" style="transition-delay:0s">' + links.map(function (l) {
        return '<a class="cap lnk" data-prev="' + esc(l[0]) + '" href="' + l[2] + '">' + esc(l[1]) + '<span class="mono">' + l[3] + '</span></a>';
      }).join('') + '</div></div>';
  }
  function menuSub(slug, enter) {
    var s = styleOf(slug), g = menuLevel.gender;
    var typeRows = typesOf(slug, g).map(function (t) {
      var n = countNav({ style: slug, gender: g, type: t.slug });
      return '<li><a' + (n ? '' : ' class="none"') + ' href="' + shopHref({ style: slug, gender: g, type: t.slug }) + '"><span>' + esc(t.name) + '</span><span class="mono">' + n + '</span></a></li>';
    }).join('');
    return '<div class="msub' + (enter === 'all' ? ' enter' : '') + '">' +
      '<button type="button" class="mback mono" data-mback="1">' + BACK + '<span>Бүх ангилал</span></button>' +
      '<p class="mst">' + esc(s.name) + '</p>' +
      (s.description ? '<p class="msd" lang="mn">' + esc(s.description) + '</p>' : '') +
      '<div class="mgen" role="group" aria-label="Эрэгтэй эсвэл эмэгтэй">' + GENDERS.map(function (x) {
        var on = x[0] === g;
        return '<button type="button" class="mgt' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-mgen="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<ul class="mtypes' + (enter === 'list' ? ' enter' : '') + '"><li class="mall"><a href="' + shopHref({ style: slug, gender: g }) + '"><span>' + genderName(g) + ' бүх бараа</span><span class="mono">' + countNav({ style: slug, gender: g }) + '</span></a></li>' + typeRows + '</ul>' +
      '<a class="cap lnk msall" href="' + shopHref({ style: slug }) + '">' + esc(s.name) + ' бүх бараа — эрэгтэй, эмэгтэй (' + countNav({ style: slug }) + ')</a>' +
      '</div>';
  }
  function showMenuLevel(slug, focus) {
    if (!mnav) return;
    var back = menuLevel.cat && !slug;
    menuLevel.cat = slug && styleOf(slug) ? slug : null;
    mnav.innerHTML = menuLevel.cat ? menuSub(menuLevel.cat, focus ? 'all' : '') : menuTop(back && focus);
    mnav.classList.toggle('is-sub', !!menuLevel.cat);
    mnav.scrollTop = 0;
    if (menuLevel.cat) previewMenu(menuLevel.cat);
    if (focus) {
      var f = menuLevel.cat ? $('.mback', mnav) : $('[data-mcat="' + focus + '"]', mnav);
      if (f) f.focus({ preventScroll: true });
    }
  }
  function previewMenu(key) {
    if (!menu) return;
    var it = previews.filter(function (x) { return x.key === key && x.img; })[0];
    if (!it) return;
    $$('.mpc .mpi', menu).forEach(function (d) { var im = $('img', d); if (im) im.classList.toggle('on', d.getAttribute('data-key') === key); });
    var cap = $$('.mprev > .mono span', menu);
    if (cap[0]) cap[0].textContent = it.caption;
    if (cap[1]) cap[1].textContent = it.count;
  }
  // the menu and the footer's Shop column list the categories and collections from js/catalog.js
  (function renderNav() {
    if (mnav) {
      showMenuLevel(null);
      mnav.addEventListener('click', function (e) {
        var t = e.target.closest('button, a'); if (!t) return;
        if (t.hasAttribute('data-mcat')) { showMenuLevel(t.getAttribute('data-mcat'), true); return; }
        if (t.hasAttribute('data-mback')) { showMenuLevel(null, menuLevel.cat); return; }
        if (t.hasAttribute('data-mgen')) {
          menuLevel.gender = t.getAttribute('data-mgen'); store(GENDER_KEY, menuLevel.gender);
          mnav.innerHTML = menuSub(menuLevel.cat, 'list');
          var b = $('[data-mgen="' + menuLevel.gender + '"]', mnav); if (b) b.focus({ preventScroll: true });
        }
      });
      var hover = function (e) { var t = e.target.closest && e.target.closest('[data-prev]'); if (t) previewMenu(t.getAttribute('data-prev')); };
      mnav.addEventListener('mouseover', hover);
      mnav.addEventListener('focusin', hover);
    }
    var mpc = menu && $('.mpc', menu);
    if (mpc) mpc.innerHTML = previews.filter(function (it) { return it.img; }).map(function (it, k) {
      return '<div class="mpi' + (it.photo ? ' photo' : '') + '" data-key="' + esc(it.key) + '"><img alt="" loading="lazy" decoding="async"' + (k === 0 ? ' class="on"' : '') + ' style="' + IMG_STYLE + '" src="' + esc(asset(it.img)) + '"></div>';
    }).join('');
    var shopCol = $('.ft .fcols > div');
    if (shopCol) shopCol.innerHTML = '<div class="mono fhead">Shop</div>' + STYLES.map(function (s) {
      return '<a class="lnk" href="' + shopHref({ style: s.slug }) + '">' + esc(s.name) + '</a>';
    }).join('') + COLLECTIONS.map(function (c) {
      return '<a class="lnk" href="' + shopHref({ collection: c.slug }) + '">' + esc(c.name) + '</a>';
    }).join('') + '<a class="lnk" href="' + URLS.products + '">Бүх бараа</a>';
  })();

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
      var st = p.style && styleOf(p.style.slug);
      var types = p.type && typeof p.type === 'object' ? [p.type.men, p.type.women] : [p.type];
      return [p.name.en, p.name.mn, p.slug.replace(/-/g, ' '), st && st.name].concat(types, types.map(function (t) { return t && typeName(t); })).some(function (s) { return s && s.toLowerCase().indexOf(q) >= 0; });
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
      var st = p.style && styleOf(p.style.slug);
      return '<li><a href="' + URLS.product(p.slug) + '"><span class="bth" style="flex-basis:56px;height:68px"><img alt="" loading="lazy" decoding="async" style="' + IMG_STYLE + '" src="' + esc(asset(p.colors[0] && p.colors[0].imageUrl)) + '"></span><span style="flex:1 1 0%;min-width:0"><span class="cn" style="display:block">' + esc(tr(p.name)) + '</span>' + (st ? '<span class="mono muted">' + esc(st.name) + '</span>' : '') + '</span><span class="price">' + mnt(p.priceMnt) + '</span></a></li>';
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
    $$('.hact > button.cap.lnk, .mfoot > button.cap.lnk:first-child').forEach(function (b) { b.textContent = 'Сагс (' + n + ')'; });
    var top = $('.dtop .cap'); if (top) top.textContent = 'Сагс (' + n + ')';
  }
  function addToBag(p, variantId) {
    var v = p.variants.filter(function (x) { return x.id === variantId; })[0];
    if (!v || !v.available) { toast('Дууссан', { error: true }); return false; }
    var items = bagItems();
    var it = items.filter(function (x) { return x.variantId === variantId; })[0];
    if (it) it.quantity = Math.min(it.quantity + 1, 10); else items.push({ productId: p.id, variantId: variantId, quantity: 1 });
    saveBag(items);
    var c = p.colors.filter(function (c) { return c.id === v.colorId; })[0];
    toast('Сагсанд нэмэгдлээ — ' + tr(p.name) + ' · ' + (c ? mn(c.name) : '') + ' · ' + sizeMn(v.size), { action: { label: 'Сагс үзэх', onClick: function () { setBag(true); } } });
    return true;
  }
  var CLOSE_X = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path></svg>';
  var couponMsg = '';
  function renderBag() {
    if (!bag) return;
    var items = bagItems();
    var n = items.reduce(function (s, it) { return s + it.quantity; }, 0);
    var h = '<div class="dtop"><span class="cap" style="font-size:12px">Сагс (' + n + ')</span><button type="button" class="xbtn" aria-label="Сагс хаах">' + CLOSE_X + '</button></div>';
    if (!items.length) {
      h += '<div class="bempty"><p class="serif" style="margin:0;font-size:42px;line-height:1">Таны сагс хоосон байна.</p><button type="button" class="btn" data-go="shop"><span>Дэлгүүр үзэх</span></button></div>';
    } else {
      var sub = 0;
      h += '<div class="blist">' + items.map(function (it) {
        var p = byId[it.productId], v = variantOf(it);
        var c = p.colors.filter(function (c) { return c.id === v.colorId; })[0] || p.colors[0];
        var line = v.priceMnt * it.quantity; sub += line;
        var href = URLS.product(p.slug);
        return '<div class="bi" data-variant="' + esc(it.variantId) + '"><a class="bth" href="' + href + '" aria-label="' + esc(tr(p.name)) + '"><img alt="" loading="lazy" decoding="async" style="' + IMG_STYLE + '" src="' + esc(asset(c && c.imageUrl)) + '"></a>' +
          '<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:10px"><a class="cn" href="' + href + '">' + esc(tr(p.name)) + '</a><span class="price">' + mnt(line) + '</span></div>' +
          '<div class="mono muted" style="margin-top:6px">' + esc(c ? mn(c.name) : '') + ' · ' + esc(sizeMn(v.size)) + (p.availability === 'PRE_ORDER' ? ' · Урьдчилсан захиалга' : '') + '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px"><div class="qty"><button type="button" aria-label="Тоог хасах" data-q="-1">−</button><span aria-live="polite">' + it.quantity + '</span><button type="button" aria-label="Тоог нэмэх" data-q="1"' + (it.quantity >= 10 ? ' disabled="" title="Үлдэгдэл хүрэлцэхгүй"' : '') + '>+</button></div><button type="button" class="mono lnk" data-rm="1">Устгах</button></div></div></div>';
      }).join('') + '</div>';
      h += '<div class="bfoot"><form class="bcoupon"><label class="sr" for="coupon-code">Промо код</label><input id="coupon-code" class="bcode" maxlength="32" autocomplete="off" placeholder="Промо код"><button type="submit" class="mono lnk" disabled="">Ашиглах</button></form>' +
        (couponMsg ? '<p class="mono err" role="alert" style="margin:8px 0 0">' + esc(couponMsg) + ' <button type="button" class="lnk" data-clearcoupon="1">×</button></p>' : '') +
        '<dl class="btotals"><div><dt class="cap">Барааны дүн</dt><dd class="tabular-price">' + mnt(sub) + '</dd></div><div class="grand"><dt class="cap">Нийт дүн</dt><dd class="tabular-price">' + mnt(sub) + '</dd></div></dl>' +
        '<p class="mono muted" style="margin:8px 0 18px">Хүргэлт, төлбөрийн мэдээллээ захиалахдаа оруулна — QPay · SocialPay</p>' +
        '<button type="button" class="btn block" data-checkout="1"><span>Захиалах</span></button>' +
        '<button type="button" class="btn ghost block" style="height:50px;margin-top:8px" data-continue="1"><span>Үргэлжлүүлэн үзэх</span></button></div>';
    }
    bag.innerHTML = h;
    var code = $('#coupon-code', bag), apply = code && code.form.querySelector('button[type=submit]');
    if (code) code.addEventListener('input', function () { apply.disabled = !code.value.trim(); });
    if (code) code.form.addEventListener('submit', function (e) { e.preventDefault(); if (!code.value.trim()) return; couponMsg = 'Ийм код олдсонгүй'; renderBag(); });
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
      if (/^Сагс/.test(t.textContent)) { setMenu(false); setBag(true); } else goToSection('about');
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
        if (qa) { qa.innerHTML = '<b lang="mn">Сагслах</b>' + qaButtons(p, c.id); qa.classList.toggle('many', variantsFor(p, c.id).length > 4); }
        return;
      }
      if (t.matches('.qz')) {
        var col = cardColor(card, p), vid = t.getAttribute('data-variant');
        if (!vid) {
          var vs = variantsFor(p, col.id);
          var size = (/размер (.+)$/.exec(t.getAttribute('aria-label') || '') || [])[1];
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
    var style = q.get('style'); if (!styleOf(style)) style = null;
    var collection = q.get('collection'); if (!collectionOf(collection)) collection = null;
    var gender = q.get('gender'); if (gender !== 'men' && gender !== 'women') gender = null;
    var type = q.get('type'); if (!typeOf(style, gender, type)) type = null; // a type needs a category and Men or Women
    var sort = q.get('sort'); if (!SORTS.some(function (s) { return s[0] === sort; })) sort = 'newest';
    return { style: style, collection: collection, gender: gender, type: type, sizes: list('size'), colors: list('color'), minPrice: num('min'), maxPrice: num('max'), inStock: q.get('stock') === '1', minRating: num('rating'), sort: sort, page: Math.max(1, parseInt(q.get('page') || '1', 10) || 1) };
  }
  function toQuery(e) {
    var s = new URLSearchParams();
    if (e.collection) s.set('collection', e.collection);
    if (e.style) s.set('style', e.style);
    if (e.gender) s.set('gender', e.gender);
    if (e.type) s.set('type', e.type);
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
    var root = $('main .sec .wrap'); if (!root || !$('.snav') || !window.ValourWheel) return;
    var panelOpen = null;
    var snav = $('.snav'), hero = $('.shero');
    snav.innerHTML = '<div class="snav-wheel"></div><div class="snav-wheel"></div><div class="snav-wheel"></div>';
    var slots = $$('.snav-wheel', snav);
    // a ring that just came to rest updates the page a moment later, so the snap itself stays smooth
    var soon = function (patch) { requestAnimationFrame(function () { setTimeout(function () { update(patch); }, 40); }); };
    var wGenre = window.ValourWheel(slots[0], { label: 'Ангилал', onSelect: function (v) { soon({ style: v || null, collection: null, type: null }); } });
    var wGender = window.ValourWheel(slots[1], { label: 'Эрэгтэй эсвэл эмэгтэй', onSelect: function (v) { soon({ gender: v || null }); } });
    var wType = window.ValourWheel(slots[2], { label: 'Хувцасны төрөл', onSelect: function (v) { soon({ type: v || null }); } });
    var heroNow = {};
    function paintHero(h) {
      if (!hero) return;
      if (h.img && h.img !== heroNow.img) {
        var bg = $('.shero-bg', hero), im = new Image();
        im.alt = ''; im.decoding = 'async';
        im.onload = function () {
          bg.appendChild(im);
          requestAnimationFrame(function () { requestAnimationFrame(function () { im.classList.add('on'); }); });
          setTimeout(function () { $$('img', bg).slice(0, -1).forEach(function (o) { bg.removeChild(o); }); }, 1400);
        };
        im.src = h.img;
      }
      // only a new genre animates the title; Men/Women/type just change the small line above it
      if (h.eye !== heroNow.eye) $('.shero-eye', hero).textContent = h.eye;
      if (h.title !== heroNow.title) {
        $('.shero-t', hero).textContent = h.title;
        var d = $('.shero-d', hero); d.textContent = h.text; if (h.mn) d.setAttribute('lang', 'mn'); else d.removeAttribute('lang');
        if (heroNow.title) { var inn = $('.shero-in', hero); inn.classList.remove('swap'); void inn.offsetWidth; inn.classList.add('swap'); }
      }
      heroNow = h;
    }
    function update(patch) {
      var cur = readParams(), next = Object.assign({}, cur, { page: 1 }, patch);
      history.pushState(null, '', location.pathname + toQuery(next));
      render();
    }
    function render() {
      var e = readParams();
      var style = styleOf(e.style), coll = collectionOf(e.collection);
      var head = style || coll, type = typeOf(e.style, e.gender, e.type);
      if (panelOpen === null) panelOpen = filterCount(e) > 0;
      document.title = (type ? type.name + ' — ' : '') + (head ? head.name : 'Бүх бараа') + ' | VALOUR';

      // title section: name + one short line over a blurred photo of the current part of the store
      var nav0 = { style: e.style, collection: e.collection, gender: e.gender, type: e.type };
      var first0 = P.filter(function (p) { return matchesNav(p, nav0); })[0];
      var pic = style ? style.imageUrl : P[0] && P[0].colors[0] ? P[0].colors[0].imageUrl : (STYLES[0] || {}).imageUrl; // one photo per genre: it never changes with Men/Women/type
      paintHero({
        eye: e.gender ? [genderName(e.gender), type ? type.name : ''].filter(Boolean).join(' · ') : head ? (style ? 'Ангилал' : 'Цуглуулга') : 'Дэлгүүр',
        title: head ? head.name : 'Бүх бараа', // owner: the genre stays the title; the type shows in the small line above
        text: head ? (head.description || '') : 'Бэлэн болон захиалгын бүх хувцас хэрэглэл.',
        mn: true, img: asset(pic)
      });

      // three steps, each a ring: genre > gender > clothing type
      wGenre.set([{ value: '', label: 'Бүгд' }].concat(STYLES.map(function (s) { return { value: s.slug, label: s.name }; })), e.style || '');
      wGender.set([{ value: '', label: 'Бүгд' }, { value: 'men', label: 'Эрэгтэй' }, { value: 'women', label: 'Эмэгтэй' }], e.gender || '');
      var types = style && e.gender ? typesOf(style.slug, e.gender) : [];
      if (types.length) {
        wType.set([{ value: '', label: 'Бүгд', count: countNav({ style: style.slug, gender: e.gender }) }].concat(types.map(function (t) {
          var n = countNav({ style: style.slug, gender: e.gender, type: t.slug });
          return { value: t.slug, label: t.name, count: n, dim: !n };
        })), e.type || '');
      } else {
        wType.hint(style ? 'Эрэгтэй, эмэгтэйгээ сонгоно уу' : 'Ангиллаа сонгоно уу');
      }

      // products in scope, then filters
      var nav = { style: e.style, collection: e.collection, gender: e.gender, type: e.type };
      var scope = P.filter(function (p) { return matchesNav(p, nav); });
      var facetScope = P.filter(function (p) { return matchesNav(p, { style: e.style, collection: e.collection }); });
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
      var best = function (p) { var i = BEST.indexOf(p.slug); return i < 0 ? 999 : i; };
      list.sort(function (a, b) {
        if (e.sort === 'price-asc') return a.priceMnt - b.priceMnt;
        if (e.sort === 'price-desc') return b.priceMnt - a.priceMnt;
        if (e.sort === 'rating') return (b.ratingAvg || 0) - (a.ratingAvg || 0) || (b.ratingCount || 0) - (a.ratingCount || 0) || order.indexOf(a.id) - order.indexOf(b.id);
        if (e.sort === 'popular' || e.collection === 'best-sellers') return best(a) - best(b) || (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || order.indexOf(a.id) - order.indexOf(b.id);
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
      lres.style.animation = 'none'; void lres.offsetWidth; lres.style.animation = ''; // the grid fades in softly instead of flashing
      if (facetScope.length && scope.length) {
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
      if (!scope.length) {
        // an empty part of the store: say so kindly and offer the step above
        var up = type ? ['data-type=""', head.name + ' — ' + genderName(e.gender) + ' бүх бараа']
          : head && e.gender ? ['data-gender=""', head.name + ' бүх бараа'] : ['data-style=""', 'Бүх барааг үзэх'];
        lres.innerHTML = '<div class="lempty" lang="mn"><p class="serif" style="margin:0;font-size:34px">Одоогоор бараа алга.</p><p class="mono muted" style="margin:12px 0 0">Энэ ангилалд удахгүй шинэ бараа ирнэ.</p><button type="button" class="btn ghost" ' + up[0] + '><span>' + esc(up[1]) + '</span></button></div>';
      } else if (!shown.length) {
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
      if (t.closest('.crumbs') && t.tagName === 'A' && t.pathname === location.pathname) { ev.preventDefault(); history.pushState(null, '', t.getAttribute('href')); render(); }
      else if (t.hasAttribute('data-style')) update({ style: t.getAttribute('data-style') || null, collection: null, type: null });
      else if (t.hasAttribute('data-coll')) { var c = t.getAttribute('data-coll'); update({ collection: e.collection === c ? null : c, style: null, type: null }); }
      else if (t.hasAttribute('data-gender')) update({ gender: t.getAttribute('data-gender') || null }); // the type stays when the other gender has it too
      else if (t.hasAttribute('data-type')) update({ type: t.getAttribute('data-type') || null });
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

    // breadcrumb from the store structure: Home / Store / Category [/ Men or Women / Type] / Piece
    var crumbs = $('.crumbs'), st0 = p.style && styleOf(p.style.slug);
    if (crumbs && st0) {
      var g = p.gender === 'MEN' ? 'men' : p.gender === 'WOMEN' ? 'women' : null;
      var trail = [['Нүүр', URLS.home], ['Дэлгүүр', URLS.products], [st0.name, shopHref({ style: st0.slug })]];
      var ty = g && typeOf(st0.slug, g, productType(p, g));
      if (g) trail.push([genderName(g), shopHref({ style: st0.slug, gender: g })]);
      if (ty) trail.push([ty.name, shopHref({ style: st0.slug, gender: g, type: ty.slug })]);
      trail.push([tr(p.name), '']);
      crumbs.innerHTML = crumbsHTML(trail, false);
    }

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
        if (st.shake > 0 && !err) { err = document.createElement('div'); err.className = 'mono err'; err.lang = 'mn'; err.setAttribute('role', 'alert'); err.style.marginTop = '12px'; err.textContent = 'Эхлээд размераа сонгоно уу'; szs.parentNode.insertBefore(err, szs.nextSibling); }
        if (st.shake === 0 && err) err.remove();
      }
      if (buyBtns[0]) {
        var b = buyBtns[0];
        b.className = 'btn block' + (st.phase === 'busy' ? ' busy' : '') + (st.phase === 'done' ? ' done' : '');
        b.disabled = !any;
        var label = !any ? 'Дууссан' : st.phase === 'busy' ? 'Нэмж байна…' : st.phase === 'done' ? 'Сагсанд нэмэгдлээ' : v ? 'Сагсанд нэмэх — ' + mnt(v.priceMnt) : 'Размераа сонгоно уу';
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
        b.setAttribute('aria-label', show ? 'Нууц үгийг нуух' : 'Нууц үгийг харуулах');
      });
    });
    $$('form.auth-form').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        toast('Бүртгэл одоогоор нээгдээгүй байна', { error: true });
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
