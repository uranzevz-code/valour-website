/* The three category rows of the welcome note: they light up in turn while on screen, and pointing at one
   (or reaching it with the keyboard) holds it. Same on phones and desktop. The scroll motion of the section
   is in js/about.js. Without GSAP or with reduced motion only pointing lights a category. */
(function () {
  var sec = document.getElementById('guide');
  if (!sec) return;
  var all = function (q) { return Array.prototype.slice.call(sec.querySelectorAll(q)); };
  var list = sec.querySelector('.gd-list'), links = all('.gd-list a');
  var now = 0, HOLD = 3.6;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var live = !!(window.gsap && 'IntersectionObserver' in window) && !still;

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

  /* ---- turns: a line fills above the current category, then the next one takes over ---- */
  var bars = links.map(function (a) {
    var b = document.createElement('span');
    b.className = 'gd-bar'; b.setAttribute('aria-hidden', 'true');
    a.parentNode.appendChild(b);
    return b;
  });
  var fill = null, seen = false, held = false;
  function clearBars() {
    if (fill) { fill.kill(); fill = null; }
    bars.forEach(function (b, k) { if (k !== now) gsap.to(b, { scaleX: 0, transformOrigin: '100% 50%', duration: 0.7, ease: 'power3.inOut', overwrite: true }); });
  }
  function turn() {
    clearBars();
    if (!seen || held) return;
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
  }, { rootMargin: '0px 0px -25% 0px' }).observe(list);
})();
