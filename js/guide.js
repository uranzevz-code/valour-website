/* Welcome note on the home page (GSAP, in js/vendor).
   Entrance, once per part as it comes on screen: the title rises word by word, a seam is sewn under it
   stitch by stitch, the text rises line by line, the category lines draw in.
   After that the three categories light up in turn; pointing at one (or reaching it with the keyboard)
   holds it. Same on phones and desktop.
   Without GSAP or with reduced motion everything is simply visible and only pointing lights a category. */
(function () {
  var sec = document.getElementById('guide');
  if (!sec) return;
  var all = function (q) { return Array.prototype.slice.call(sec.querySelectorAll(q)); };
  var list = sec.querySelector('.gd-list'), links = all('.gd-list a');
  var now = 0, HOLD = 3.6;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var live = !!(window.gsap && window.SplitText && 'IntersectionObserver' in window) && !still;

  function show(i) {
    now = i;
    links.forEach(function (a, k) { a.classList.toggle('on', k === i); });
  }

  if (!live) {
    links.forEach(function (a, i) {
      a.addEventListener('mouseenter', function () { show(i); });
      a.addEventListener('focus', function () { show(i); });
    });
    return;
  }
  gsap.registerPlugin(SplitText);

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
  }).observe(list);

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
  var stitch = sec.querySelector('.gd-stitch'), thread = sec.querySelector('.gd-thread');
  var paras = all('.gd-body p'), rows = all('.gd-list li');

  gsap.set([eye, title].concat(paras), { autoAlpha: 0 });
  gsap.set(thread, { strokeDasharray: '1000 1000', strokeDashoffset: 1000 });
  gsap.set(rows, { '--gd-hair': 'rgba(245,245,243,0)' });
  gsap.set(links, { autoAlpha: 0, y: 34 });

  once(title, 14, function () {
    gsap.to(eye, { autoAlpha: 1, duration: 1.4, ease: 'power2.out' });
    rise(title, 'words', { yPercent: 125, rotate: 5, transformOrigin: '0% 100%', duration: 1.7, ease: 'expo.out', stagger: 0.11 });
  });
  once(stitch, 14, function () {
    gsap.to(thread, { strokeDashoffset: 0, duration: 3.2, ease: 'power1.inOut', delay: 0.6 });
  });
  paras.forEach(function (p, k) {
    once(p, 14, function () {
      rise(p, 'lines', { yPercent: 110, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.11, delay: k * 0.15 });
    });
  });
  once(list, 14, function () {
    gsap.to(rows, { '--gd-hair': 'rgba(245,245,243,.2)', duration: 1.2, stagger: 0.14 });
    gsap.to(links, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'expo.out', stagger: 0.14, clearProps: 'transform,opacity,visibility' });
    gsap.delayedCall(1.2, function () { ready = true; turn(); });
  });
})();
