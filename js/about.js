/* Scroll motion shared by the About section and the welcome note (#guide). Sets --p (0..1 while an element crosses the screen) and
   --e (0..1 as it enters) on each [data-ab], turns the ring, and lights the lead text word by word.
   Does nothing when the visitor asks for reduced motion, so everything stays still and fully visible. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ['guide', 'about'].forEach(function (id) {
    var sec = document.getElementById(id);
    if (sec) run(sec);
  });

  function run(sec) {
    var els = Array.prototype.slice.call(sec.querySelectorAll('[data-ab]'));
    var ring = sec.querySelector('.ab-ring');
    var lead = sec.querySelector('[data-ab-words]');
    var words = [];
    if (lead) {
      lead.innerHTML = lead.textContent.trim().split(/\s+/).map(function (w) {
        return '<span class="w">' + w + '</span>';
      }).join(' ');
      words = Array.prototype.slice.call(lead.querySelectorAll('.w'));
    }
    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    var ticking = false, active = true;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
        el.style.setProperty('--e', clamp((vh - r.top) / (vh * 0.55)).toFixed(4));
      });
      var sr = sec.getBoundingClientRect();
      if (ring) sec.style.setProperty('--ring', ((vh - sr.top) * 0.06).toFixed(2));
      if (words.length) {
        var lr = lead.getBoundingClientRect();
        var lit = clamp((vh * 0.85 - lr.top) / (lr.height + vh * 0.3)) * words.length;
        for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < lit);
      }
    }
    function onScroll() { if (active && !ticking) { ticking = true; requestAnimationFrame(update); } }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { active = en[0].isIntersecting; if (active) onScroll(); }, { rootMargin: '200px 0px' }).observe(sec);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }
})();
