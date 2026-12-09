/* Home category photos on touch screens (no hover): light one section at a time, like hovering on
   desktop, and show the hover look for a moment when a section is tapped. Desktop is untouched. */
(function () {
  var wrap = document.querySelector('.hcats');
  if (!wrap || !window.matchMedia || !matchMedia('(hover: none)').matches) return;
  var cats = Array.prototype.slice.call(wrap.querySelectorAll('.hcat'));
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // tap: blur + zoom + Shop now, then open the category
  cats.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (still || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      wrap.classList.remove('cyc');
      a.classList.add('tap');
      setTimeout(function () { location.href = a.href; }, 420);
    });
  });
  // coming back with the browser's Back button: clear the tap look
  window.addEventListener('pageshow', function () { cats.forEach(function (a) { a.classList.remove('tap'); }); });

  if (still) return;
  var i = -1, timer = null, visible = true, ready = false;
  function step() {
    i = (i + 1) % cats.length;
    cats.forEach(function (a, k) { a.classList.toggle('lit', k === i); });
    wrap.classList.add('cyc');
  }
  function start() { if (ready && !timer) { step(); timer = setInterval(step, 3400); } }
  function stop() { clearInterval(timer); timer = null; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0.25 }).observe(wrap);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (visible) start(); });
  // wait for the opening wipe-up and title animations to finish
  setTimeout(function () { ready = true; if (visible) start(); }, 2300);
})();
