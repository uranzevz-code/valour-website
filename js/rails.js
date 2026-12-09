/* Home swipe rows (Featured + the three categories).
   1. Mystery reveal: each row stays hidden until it scrolls into view, then the cards float up one by
      one, each piece shows as a black silhouette, then lights up and sharpens (styles in copy.css).
   2. Floating: while the page scrolls, the cards drift up and down a few pixels in a gentle wave.
   3. Phones and tablets: each row swipes itself one piece at a time while it is on screen; it stops as
      soon as the visitor touches it and starts again a few seconds after they let go.
   Nothing moves for visitors who ask their device for reduced motion. */
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.rblock[data-rail]'));
  if (!blocks.length || !('IntersectionObserver' in window)) return;
  var touch = matchMedia('(hover: none)').matches;

  // 1. reveal
  blocks.forEach(function (b) {
    // start hidden straight away (no fade into the hidden state)
    b.classList.add('rn', 'rm', 'rw');
    void b.offsetWidth;
    requestAnimationFrame(function () { b.classList.remove('rn'); });
    Array.prototype.forEach.call(b.querySelectorAll('.rail > *'), function (c, k) {
      c.style.setProperty('--d', (0.18 + Math.min(k, 6) * 0.13).toFixed(2) + 's');
    });
  });
  var seen = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      var b = e.target;
      seen.unobserve(b);
      b.classList.remove('rw');
      setTimeout(function () { b.classList.add('rd'); }, 3200);
    });
  }, { threshold: 0.22 });
  blocks.forEach(function (b) { seen.observe(b); });

  // 2. floating wave
  var ticking = false;
  function float() {
    ticking = false;
    var vh = window.innerHeight, amp = window.innerWidth < 761 ? 7 : 12;
    blocks.forEach(function (b) {
      var r = b.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var p = (vh - r.top) / (vh + r.height);
      Array.prototype.forEach.call(b.querySelectorAll('.rail > *'), function (c, k) {
        c.style.setProperty('--fy', (Math.sin(k * 0.95 + p * 5.5) * amp).toFixed(1) + 'px');
      });
    });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(float); } }, { passive: true });
  float();

  // 3. auto-swipe on touch screens
  if (!touch) return;
  blocks.forEach(function (b, n) {
    var rail = b.querySelector('.rail');
    if (!rail) return;
    var onScreen = false, pausedUntil = 0;
    function pause(ms) { pausedUntil = Date.now() + ms; }
    ['touchstart', 'pointerdown', 'wheel'].forEach(function (t) {
      rail.addEventListener(t, function () { pause(60000); }, { passive: true });
    });
    ['touchend', 'pointerup', 'touchcancel'].forEach(function (t) {
      rail.addEventListener(t, function () { pause(5000); }, { passive: true });
    });
    new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; }, { threshold: 0.6 }).observe(rail);
    setTimeout(function () {
      setInterval(function () {
        if (!onScreen || document.hidden || Date.now() < pausedUntil || b.classList.contains('rw')) return;
        var first = rail.children[0];
        if (!first) return;
        var gap = parseFloat(getComputedStyle(rail).columnGap) || 10;
        var stepPx = first.getBoundingClientRect().width + gap;
        var end = rail.scrollWidth - rail.clientWidth - 4;
        rail.scrollTo({ left: rail.scrollLeft >= end ? 0 : rail.scrollLeft + stepPx, behavior: 'smooth' });
      }, 3000);
    }, 2400 + n * 750);
  });
})();
