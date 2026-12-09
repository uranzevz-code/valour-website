/* Home swipe rows (Featured + the three categories).
   1. Slide-in: each row waits until it scrolls into view, then its title and its cards fade in while
      rising a little, one after another (styles in copy.css). It plays once; after that nothing moves.
   2. Phones and tablets: each row slides to the next piece by itself while it is on screen, and stops
      for good at the last piece. It stops as soon as the visitor touches it, and starts again a few
      seconds after they let go (unless it already reached the end).
   Nothing moves for visitors who ask their device for reduced motion. */
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.rblock[data-rail]'));
  if (!blocks.length || !('IntersectionObserver' in window)) return;

  // 1. slide-in, once
  blocks.forEach(function (b) {
    b.classList.add('rn', 'rm', 'rw');      // start hidden straight away, without fading into it
    void b.offsetWidth;
    requestAnimationFrame(function () { b.classList.remove('rn'); });
    Array.prototype.forEach.call(b.querySelectorAll('.rail > *'), function (c, k) {
      c.style.setProperty('--d', (0.12 + Math.min(k, 6) * 0.09).toFixed(2) + 's');
    });
  });
  var seen = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.remove('rw');
    });
  }, { threshold: 0.2 });
  blocks.forEach(function (b) { seen.observe(b); });

  // 2. auto-swipe on touch screens, stopping at the end
  if (!matchMedia('(hover: none)').matches) return;
  blocks.forEach(function (b, n) {
    var rail = b.querySelector('.rail');
    if (!rail) return;
    var onScreen = false, pausedUntil = 0, done = false, timer;
    function pause(ms) { pausedUntil = Date.now() + ms; }
    ['touchstart', 'pointerdown', 'wheel'].forEach(function (t) {
      rail.addEventListener(t, function () { pause(60000); }, { passive: true });
    });
    ['touchend', 'pointerup', 'touchcancel'].forEach(function (t) {
      rail.addEventListener(t, function () { pause(5000); }, { passive: true });
    });
    new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; }, { threshold: 0.6 }).observe(rail);
    setTimeout(function () {
      timer = setInterval(function () {
        if (done || !onScreen || document.hidden || Date.now() < pausedUntil || b.classList.contains('rw')) return;
        var end = rail.scrollWidth - rail.clientWidth - 4;
        if (rail.scrollLeft >= end) { done = true; clearInterval(timer); return; }
        var first = rail.children[0];
        var gap = parseFloat(getComputedStyle(rail).columnGap) || 10;
        rail.scrollBy({ left: first.getBoundingClientRect().width + gap, behavior: 'smooth' });
      }, 3000);
    }, 2400 + n * 750);
  });
})();
