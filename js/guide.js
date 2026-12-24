/* Welcome note on the home page (GSAP, in js/vendor).
   Entrance, once per part as it comes on screen: the title rises word by word, the photo opens and is
   sewn onto the burgundy stitch by stitch, the text rises line by line, the category lines draw in.
   After that the three categories take turns in the photo frame; pointing at one (or reaching it with
   the keyboard) shows it and holds it. Same on phones and desktop.
   Without GSAP or with reduced motion everything is simply visible and only pointing switches the photo. */
(function () {
  var sec = document.getElementById('guide');
  if (!sec) return;
  var all = function (q) { return Array.prototype.slice.call(sec.querySelectorAll(q)); };
  var list = sec.querySelector('.gd-list'), links = all('.gd-list a'), pics = all('.gd-pic');
  var now = 0, HOLD = 4.6;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var live = !!(window.gsap && window.ScrollTrigger && window.SplitText && 'IntersectionObserver' in window) && !still;

  function mark(i) {
    now = i;
    links.concat(pics).forEach(function (el) { el.classList.toggle('on', el.dataset.g === links[i].dataset.g); });
  }

  if (!live) {
    links.forEach(function (a, i) {
      a.addEventListener('mouseenter', function () { mark(i); });
      a.addEventListener('focus', function () { mark(i); });
    });
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  sec.classList.add('gd-live');
  var inner = pics.map(function (p) { return p.firstElementChild; });
  var top = 1;
  gsap.set(pics[0], { zIndex: top });

  /* ---- photo switch: the next one wipes up over the last while it settles, then keeps drifting ---- */
  function settle(i) {
    gsap.killTweensOf(inner[i]);
    gsap.fromTo(inner[i], { scale: 1.3 }, { scale: 1.08, duration: 1.9, ease: 'expo.out' });
    gsap.to(inner[i], { scale: 1, duration: 7, ease: 'none', delay: 1.9 });
  }
  function show(i) {
    if (i === now) return;
    mark(i);
    gsap.set(pics[i], { zIndex: ++top });
    gsap.fromTo(pics[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25, ease: 'expo.inOut', overwrite: true });
    settle(i);
  }

  /* ---- turns: a line fills above the current category, then the next one takes over ---- */
  var bars = links.map(function (a) {
    var b = document.createElement('span');
    b.className = 'gd-bar'; b.setAttribute('aria-hidden', 'true');
    a.parentNode.appendChild(b);
    return b;
  });
  var fill = null, ready = false, seen = false, held = false;
  function clearBars() {
    if (fill) { fill.kill(); fill = null; }
    bars.forEach(function (b, k) { if (k !== now) gsap.to(b, { scaleX: 0, transformOrigin: '100% 50%', duration: 0.7, ease: 'power3.inOut', overwrite: true }); });
  }
  function turn() {
    clearBars();
    if (!ready || !seen || held) return;
    gsap.killTweensOf(bars[now]);
    fill = gsap.fromTo(bars[now], { scaleX: 0, transformOrigin: '0% 50%' }, {
      scaleX: 1, duration: HOLD, ease: 'none',
      onComplete: function () { fill = null; show((now + 1) % links.length); turn(); }
    });
  }
  function hold(i) {
    held = true; show(i); clearBars();
    gsap.to(bars[i], { scaleX: 1, transformOrigin: '0% 50%', duration: 0.6, ease: 'power3.out', overwrite: true });
  }
  function release() { if (held) { held = false; turn(); } }
  links.forEach(function (a, i) {
    a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hold(i); });
    a.addEventListener('focus', function () { if (a.matches(':focus-visible')) hold(i); });
    a.addEventListener('blur', release);
  });
  list.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') release(); });
  new IntersectionObserver(function (en) {
    var v = en[en.length - 1].isIntersecting;
    if (v !== seen) { seen = v; turn(); }
  }).observe(sec.querySelector('.gd'));

  /* ---- entrances ---- */
  function once(el, amount, play) {
    var io = new IntersectionObserver(function (en) {
      if (!en[en.length - 1].isIntersecting) return;
      io.disconnect(); play();
    }, { rootMargin: '0px 0px -' + amount + '% 0px' });
    io.observe(el);
  }
  // split only when it plays, so the lines match the screen; put the plain text back afterwards
  function rise(el, type, opts) {
    gsap.set(el, { autoAlpha: 1 });
    var o = { type: type, mask: type, aria: 'none' };
    if (type === 'words') o.wordsClass = 'gd-w'; // extra room in the mask for the big letters' tails
    var sp = new SplitText(el, o);
    opts.onComplete = function () { sp.revert(); };
    gsap.from(sp[type], opts);
  }

  var eye = sec.querySelector('.gd-eye'), title = sec.querySelector('.gd-title');
  var frame = sec.querySelector('.gd-frame'), box = sec.querySelector('.gd-pics'), thread = sec.querySelector('.gd-thread');
  var paras = all('.gd-body p'), rows = all('.gd-list li');

  gsap.set([eye, title].concat(paras), { autoAlpha: 0 });
  gsap.set(box, { clipPath: 'inset(50% 0% 50% 0%)' });
  gsap.set(thread, { strokeDasharray: '1000 1000', strokeDashoffset: 1000 });
  gsap.set(rows, { '--gd-hair': 'rgba(246,237,234,0)' });
  gsap.set(links, { autoAlpha: 0, y: 26 });

  once(title, 14, function () {
    gsap.to(eye, { autoAlpha: 1, duration: 1.4, ease: 'power2.out' });
    rise(title, 'words', { yPercent: 125, rotate: 5, transformOrigin: '0% 100%', duration: 1.7, ease: 'expo.out', stagger: 0.11 });
  });
  once(frame, 22, function () {
    gsap.to(box, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' });
    settle(0);
    gsap.to(thread, { strokeDashoffset: 0, duration: 3.4, ease: 'power1.inOut', delay: 0.9 });
    gsap.delayedCall(1.6, function () { ready = true; turn(); });
  });
  paras.forEach(function (p, k) {
    once(p, 12, function () {
      rise(p, 'lines', { yPercent: 110, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.09, delay: k * 0.15 });
    });
  });
  once(list, 10, function () {
    gsap.to(rows, { '--gd-hair': 'rgba(246,237,234,.24)', duration: 1.2, stagger: 0.12 });
    gsap.to(links, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity,visibility' });
  });

  /* ---- depth: the photo travels a little slower than its frame ---- */
  gsap.set(pics, { top: '-7%', bottom: '-7%' });
  gsap.fromTo(pics, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
})();
